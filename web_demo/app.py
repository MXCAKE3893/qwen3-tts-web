import asyncio
import tempfile
import time
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, UploadFile, Form, File
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from starlette.requests import Request

MODEL_NAME = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit"
MODEL_UNLOAD_TIMEOUT = 300  # 5分

_model = None
_last_used = 0.0
_unload_task: asyncio.Task | None = None


def get_model():
    """モデルを遅延ロードして返す"""
    global _model, _last_used
    if _model is None:
        from mlx_audio.tts.utils import load_model
        print("[INFO] モデルをロード中...")
        _model = load_model(MODEL_NAME)
        print("[INFO] モデルのロードが完了しました。")
    _last_used = time.time()
    _schedule_unload()
    return _model


def unload_model():
    """モデルをアンロードしてメモリを解放"""
    global _model
    if _model is not None:
        print("[INFO] モデルをアンロード中...")
        del _model
        _model = None
        import gc
        gc.collect()
        print("[INFO] モデルをアンロードしました。")


def _schedule_unload():
    """一定時間後にモデルをアンロードするタスクをスケジュール"""
    global _unload_task

    async def _unload_after_timeout():
        global _last_used
        while True:
            await asyncio.sleep(60)
            if _model is not None and (time.time() - _last_used) > MODEL_UNLOAD_TIMEOUT:
                unload_model()
                break

    if _unload_task is None or _unload_task.done():
        _unload_task = asyncio.create_task(_unload_after_timeout())


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    unload_model()


app = FastAPI(lifespan=lifespan)

BASE_DIR = Path(__file__).resolve().parent
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")
templates = Jinja2Templates(directory=BASE_DIR / "templates")


@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


@app.post("/generate")
async def generate(
    text: str = Form(...),
    ref_text: str = Form(...),
    speed: float = Form(1.0),
    ref_audio: UploadFile = File(...),
):
    from mlx_audio.tts.generate import generate_audio
    from fastapi.responses import Response
    from pydub import AudioSegment
    import io

    model = get_model()

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp_ref:
        content = await ref_audio.read()
        tmp_ref.write(content)
        ref_audio_path = tmp_ref.name

    try:
        with tempfile.TemporaryDirectory() as tmp_dir:
            generate_audio(
                model=model,
                text=text,
                ref_audio=ref_audio_path,
                ref_text=ref_text,
                voice="serena",
                file_prefix=str(Path(tmp_dir) / "output"),
                lang_code="ja",
                speed=speed,
            )
            
            output_files = sorted(Path(tmp_dir).glob("output_*.wav"))
            if output_files:
                combined = AudioSegment.empty()
                for wav_file in output_files:
                    audio = AudioSegment.from_wav(str(wav_file))
                    combined += audio
                
                buffer = io.BytesIO()
                combined.export(buffer, format="wav")
                audio_data = buffer.getvalue()
                
                return Response(
                    content=audio_data,
                    media_type="audio/wav",
                    headers={"Content-Disposition": "attachment; filename=generated.wav"}
                )
    finally:
        Path(ref_audio_path).unlink(missing_ok=True)

    return {"error": "音声生成に失敗しました"}


