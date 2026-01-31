# Qwen3-TTS Voice Cloning Web Demo

Qwen3-TTSを使用したボイスクローン（声質模倣）のWebデモアプリケーションです。

## 機能

- 🎤 **ブラウザ上での音声録音**: マイクで参照音声を録音
- 📁 **ファイルアップロード**: 既存の音声ファイルを使用
- 📜 **台本モード**: 用意された台本を読み上げて録音（推奨）
- ⚡ **遅延ロード**: モデルは初回リクエスト時にロード、5分間無操作でアンロード
- 🔗 **音声結合**: 長いテキストから生成された複数の音声ファイルを自動結合

## セットアップ

```bash
# 仮想環境の作成と有効化
python3 -m venv .venv
source .venv/bin/activate

# 依存パッケージのインストール
pip install mlx-audio fastapi uvicorn python-multipart jinja2 pydub
```

## 使い方

```bash
# サーバー起動
source .venv/bin/activate
uvicorn web_demo.app:app --host 0.0.0.0 --port 8000
```

ブラウザで http://localhost:8000 にアクセス

### 手順

1. **参照音声を録音**: 台本を読み上げて録音するか、音声ファイルをアップロード
2. **生成テキストを入力**: 読み上げさせたいテキストを入力
3. **音声を生成**: ボタンをクリックして生成

## 技術スタック

- **バックエンド**: FastAPI
- **フロントエンド**: HTML5 / CSS3 / JavaScript
- **TTS モデル**: [Qwen3-TTS-12Hz-1.7B-Base-8bit](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit)
- **音声処理**: pydub

## ファイル構成

```
qwen3-tts/
├── web_demo/
│   ├── app.py              # FastAPI バックエンド
│   ├── templates/
│   │   └── index.html      # フロントエンド
│   └── static/
│       ├── style.css       # スタイル
│       └── script.js       # JavaScript (録音・API通信)
└── README.md
```
