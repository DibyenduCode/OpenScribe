<p align="center">
  <img src="assets/icon.png" width="128" height="128" alt="OpenScribe Logo" />
</p>

# OpenScribe 🎙️✨

**OpenScribe** is an ultra-lightweight, 100% Free & Open-Source Bring-Your-Own-Key (**BYOK**) AI Voice Typing desktop application for Windows, built on **Electron**, **React**, **TypeScript**, and **Tailwind CSS**.

---

## ⬇️ Download for Windows (.exe)

Download and install the standalone Windows x64 setup directly from GitHub Releases:

- **Latest Installer:** [**Download OpenScribe-Setup-1.0.0.exe**](https://github.com/DibyenduCode/OpenScribe/releases/latest/download/OpenScribe-Setup-1.0.0.exe)
- **All Releases:** [GitHub Releases](https://github.com/DibyenduCode/OpenScribe/releases)

### How to Use After Installing:
1. Run `OpenScribe-Setup-1.0.0.exe` and complete the setup wizard.
2. On launch, choose **"Continue Offline (100% Free Local BYOK)"** (or sign in to your OpenScribe server account if you have one).
3. Go to **AI Providers (BYOK)** and paste your free API key from [Google AI Studio (Gemini)](https://aistudio.google.com/app/apikey), [Groq Cloud](https://console.groq.com/keys), [Sarvam AI](https://dashboard.sarvam.ai/), or [OpenAI](https://platform.openai.com/api-keys).
4. Place your cursor in any app (VS Code, Chrome, WhatsApp, Word, Notepad), hold **`Right Ctrl`** to speak, and release to auto-type!

---

## 🌟 Key Features

- **100% Free & Open Source**: No cloud accounts, no subscriptions, zero tracking. All keys and dictation history remain 100% local on your PC.
- **BYOK (Bring Your Own Key)**:
  - **Google Gemini** (`gemini-2.5-flash` / `gemini-1.5-flash`) — Free tier available via Google AI Studio.
  - **Sarvam AI** (`saaras:v3`) — SOTA Indic speech recognition for Bengali, Hindi, and Indian English.
  - **Groq Cloud** (`whisper-large-v3-turbo`) — Blazing fast inference (~250ms).
  - **OpenAI** (`whisper-1`) — Industry-standard Whisper model.
- **Flawless Bengali, English & Hindi Code-Switching**:
  - Auto-detection preserves spoken language without unwanted translation.
  - Seamlessly handles mixed sentences (e.g. *"এই file টা open করো"* or *"Google Chrome browser kholo"*).
- **Ultra-Premium Obsidian Dark UI**:
  - Non-activating floating HUD pill with 60fps HTML5 Canvas audio waveform visualizer.
  - Does not steal focus from your active document or code editor.
  - Instant injection via native Windows keyboard events.
- **Dual Dictation Modes**:
  - **Push-to-Talk (Hold)**: Hold `Right Ctrl` anywhere to speak. Release to auto-type.
  - **Toggle Mode**: Single press shortcut to start/stop.

---

## 🚀 Quick Start (Development)

```bash
# Install dependencies
npm install

# Build & compile
npm run build

# Start live dev server
npm run dev
```

---

## 📦 Packaging Installer

To generate the standalone Windows installer (`OpenScribe-Setup-1.0.0.exe`):

```bash
npm run package
# Compile Inno Setup:
# & "ISCC.exe" installer.iss
```

The resulting setup will be generated in `dist_installer/OpenScribe-Setup-1.0.0.exe`.

---

## 🛡️ License

MIT License — Free forever for the community.
