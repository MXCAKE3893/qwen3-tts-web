let mediaRecorder = null;
let audioChunks = [];
let recordedBlob = null;

const SCRIPTS = [
    "こんにちは、私の声をコピーしてください。今日はとても良い天気ですね。音声合成の技術は日々進化しています。",
    "おはようございます。本日もよろしくお願いいたします。この文章を自然に読み上げてみてください。",
    "人工知能による音声合成は、様々な分野で活用されています。あなたの声を学習して、同じように話すことができます。",
    "明日の天気は晴れのち曇りでしょう。気温は二十度前後になる見込みです。傘は必要ないかもしれません。",
    "音声クローン技術のデモンストレーションへようこそ。この録音を元に、あなたの声で好きな文章を読み上げます。"
];

let currentScriptIndex = 0;

const btnRecordMode = document.getElementById('btn-record-mode');
const btnUploadMode = document.getElementById('btn-upload-mode');
const recordPanel = document.getElementById('record-panel');
const uploadPanel = document.getElementById('upload-panel');
const btnRecord = document.getElementById('btn-record');
const recordLabel = document.getElementById('record-label');
const recordingIndicator = document.getElementById('recording-indicator');
const recordedAudio = document.getElementById('recorded-audio');
const refAudioFile = document.getElementById('ref-audio-file');
const uploadedAudio = document.getElementById('uploaded-audio');
const ttsText = document.getElementById('tts-text');
const speedSlider = document.getElementById('speed');
const speedValue = document.getElementById('speed-value');
const btnGenerate = document.getElementById('btn-generate');
const resultSection = document.getElementById('result-section');
const resultAudio = document.getElementById('result-audio');
const loading = document.getElementById('loading');
const useScript = document.getElementById('use-script');
const scriptPanel = document.getElementById('script-panel');
const customTextPanel = document.getElementById('custom-text-panel');
const scriptText = document.getElementById('script-text');
const btnNewScript = document.getElementById('btn-new-script');
const refTextCustom = document.getElementById('ref-text-custom');
const refTextUpload = document.getElementById('ref-text-upload');

useScript.addEventListener('change', () => {
    if (useScript.checked) {
        scriptPanel.classList.remove('hidden');
        customTextPanel.classList.add('hidden');
    } else {
        scriptPanel.classList.add('hidden');
        customTextPanel.classList.remove('hidden');
    }
});

btnNewScript.addEventListener('click', () => {
    currentScriptIndex = (currentScriptIndex + 1) % SCRIPTS.length;
    scriptText.textContent = SCRIPTS[currentScriptIndex];
});

btnRecordMode.addEventListener('click', () => {
    btnRecordMode.classList.add('active');
    btnUploadMode.classList.remove('active');
    recordPanel.classList.remove('hidden');
    uploadPanel.classList.add('hidden');
});

btnUploadMode.addEventListener('click', () => {
    btnUploadMode.classList.add('active');
    btnRecordMode.classList.remove('active');
    uploadPanel.classList.remove('hidden');
    recordPanel.classList.add('hidden');
});

btnRecord.addEventListener('click', async () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
        btnRecord.classList.remove('recording');
        recordLabel.textContent = '録音開始';
        recordingIndicator.classList.add('hidden');
    } else {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder = new MediaRecorder(stream);
            audioChunks = [];

            mediaRecorder.ondataavailable = (e) => {
                audioChunks.push(e.data);
            };

            mediaRecorder.onstop = () => {
                recordedBlob = new Blob(audioChunks, { type: 'audio/wav' });
                const url = URL.createObjectURL(recordedBlob);
                recordedAudio.src = url;
                recordedAudio.classList.remove('hidden');
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            btnRecord.classList.add('recording');
            recordLabel.textContent = '停止';
            recordingIndicator.classList.remove('hidden');
        } catch (err) {
            alert('マイクへのアクセスが拒否されました。ブラウザの設定を確認してください。');
            console.error(err);
        }
    }
});

refAudioFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const url = URL.createObjectURL(file);
        uploadedAudio.src = url;
        uploadedAudio.classList.remove('hidden');
    }
});

speedSlider.addEventListener('input', () => {
    speedValue.textContent = speedSlider.value;
});

function getRefText() {
    if (btnRecordMode.classList.contains('active')) {
        if (useScript.checked) {
            return scriptText.textContent.trim();
        } else {
            return refTextCustom.value.trim();
        }
    } else {
        return refTextUpload.value.trim();
    }
}

btnGenerate.addEventListener('click', async () => {
    const text = ttsText.value.trim();
    const refTextValue = getRefText();

    if (!text) {
        alert('読み上げテキストを入力してください。');
        return;
    }
    if (!refTextValue) {
        alert('参照音声の文字起こしを入力してください。');
        return;
    }

    let audioFile = null;
    if (btnRecordMode.classList.contains('active')) {
        if (!recordedBlob) {
            alert('まず声を録音してください。');
            return;
        }
        audioFile = new File([recordedBlob], 'recording.wav', { type: 'audio/wav' });
    } else {
        if (!refAudioFile.files[0]) {
            alert('参照音声ファイルを選択してください。');
            return;
        }
        audioFile = refAudioFile.files[0];
    }

    loading.classList.remove('hidden');
    btnGenerate.disabled = true;

    const formData = new FormData();
    formData.append('text', text);
    formData.append('ref_text', refTextValue);
    formData.append('speed', speedSlider.value);
    formData.append('ref_audio', audioFile);

    try {
        const response = await fetch('/generate', {
            method: 'POST',
            body: formData
        });

        if (response.ok) {
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            resultAudio.src = url;
            resultSection.classList.remove('hidden');
            resultSection.scrollIntoView({ behavior: 'smooth' });
        } else {
            const data = await response.json();
            alert(data.error || '音声生成に失敗しました。');
        }
    } catch (err) {
        console.error(err);
        alert('エラーが発生しました。');
    } finally {
        loading.classList.add('hidden');
        btnGenerate.disabled = false;
    }
});
