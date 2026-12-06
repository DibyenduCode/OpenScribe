<div align="center">
  <img src="assets/icon.png" width="112" height="112" alt="OpenScribe Logo" />

  <h1>OpenScribe</h1>

  <h3><strong>Your Voice. Your AI. Your Control.</strong></h3>

  <p>
    Free, open-source, Bring-Your-Own-Key (BYOK) AI voice typing & meeting notetaker for Windows.<br />
    Speak naturally in <strong>Bengali (বাংলা)</strong>, <strong>Hindi (हिन्दी)</strong>, <strong>English</strong>, or mixed code-switching — anywhere on your PC.
  </p>

  <p>
    <a href="https://github.com/DibyenduCode/OpenScribe/releases/latest/download/OpenScribe-Setup-1.0.0.exe"><strong>⬇️ Download Windows Installer (.exe)</strong></a>
    &nbsp;•&nbsp;
    <a href="#application-screenshots">Screenshots</a>
    &nbsp;•&nbsp;
    <a href="#first-time-setup">Setup Guide</a>
    &nbsp;•&nbsp;
    <a href="ROADMAP.md">Roadmap</a>
    &nbsp;•&nbsp;
    <a href="CONTRIBUTING.md">Contribute</a>
  </p>

  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-0d9488.svg" alt="License: MIT" /></a>
    <img src="https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20(x64)-0f172a.svg" alt="Platform: Windows 10/11 x64" />
    <img src="https://img.shields.io/badge/Architecture-Electron%2033%20%2B%20React%2019%20%2B%20TypeScript-1e293b.svg" alt="Stack: Electron + React + TypeScript" />
    <img src="https://img.shields.io/badge/Pricing-100%25%20Free%20BYOK-059669.svg" alt="100% Free BYOK" />
  </p>
</div>

---

## About OpenScribe

Most voice dictation apps lock you into \$12–\$25/month subscriptions, break when you mix English technical jargon with Bengali or Hindi, and hide how your audio is processed.

**OpenScribe** connects your Windows desktop directly to the speech AI provider of your choice using **your own API key (BYOK)**. Hold a single hotkey (`Right Ctrl`), speak naturally into any app—VS Code, Chrome, WhatsApp, Notion, Word, or Slack—and OpenScribe formats your speech and pastes it right at your cursor.

---

## Key Features

- **System-Wide Dictation (`Push-to-Talk` & `Toggle`):** Type with your voice into any active Windows application without losing window focus.
- **Native Code-Switching Preservation:** Speak naturally in Bengali, Hindi, English, or mixed sentences (e.g., *"এই build টা test করে GitHub-এ push করো"*) without forced translation.
- **Smart Point & List Auto-Formatting:** Automatically formats dictated items, numbered points (`Point 1`, `১ নম্বর`, `bullet point`), and inline lists onto clean new lines.
- **Application-Aware Style Studio:** Detects your foreground Windows app (`WhatsApp`, `Slack`, `Outlook`, `VS Code`) and applies `Formal`, `Casual`, `very casual`, `Action-Oriented`, or `Bulleted` styles alongside vocal filler cleanup (`um`, `uh`, `মানে`, `ইয়ে`) and stutter deduplication.
- **AI Meeting Notetaker:** Automatically detects Google Meet, Zoom, and Microsoft Teams windows, captures both microphone and remote system audio loopback, streams live speaker turns every ~4.5 seconds, and generates structured summaries, key decisions, action items, `.md` exports, and interactive Q&A.
- **Non-Activating 60fps Audio HUD & Tactile Chimes:** Minimal bottom capsule expands on hover, displays a live Canvas audio waveform while recording, and plays subtle synthesized press/release Web Audio cues.
- **Standalone Offline BYOK Mode:** Runs directly on your machine with no server account required.

---

## Supported Languages

| Mode / Script | Code | Behavior |
| :--- | :---: | :--- |
| **Auto-Detect (Multilingual)** | `auto` | Preserves Bengali, Hindi, and English code-switching verbatim without forced translation |
| **Bengali (বাংলা)** | `bn` | Transcribes in Bengali Unicode script (`বাংলা`) |
| **English** | `en` | Transcribes in English Latin script |
| **Hindi (हिन्दी)** | `hi` | Transcribes in Devanagari script (`हिन्दी`) |

---

## Supported AI Providers

| Provider | Default Model | Best For | Key / Endpoint |
| :--- | :--- | :--- | :--- |
| **Google Gemini** | `gemini-2.5-flash` | Multimodal code-switching, smart lists, & Meeting Notetaker | [Google AI Studio](https://aistudio.google.com/app/apikey) (Direct HTTPS) |
| **Groq Cloud** | `whisper-large-v3-turbo` | Ultra-low-latency Whisper transcription | [Groq Console](https://console.groq.com/keys) (Direct HTTPS) |
| **Sarvam AI** | `saaras:v3` | Indian regional & Indic phonetics (`bn-IN`, `hi-IN`, `en-IN`) | [Sarvam Dashboard](https://dashboard.sarvam.ai/) (Direct HTTPS) |
| **OpenAI** | `whisper-1` | Industry-standard Whisper speech recognition | [OpenAI Platform](https://platform.openai.com/api-keys) (Direct HTTPS) |
| **OpenScribe Cloud** *(Optional)* | Managed Relay | Zero-config server relay if connected to a self-hosted/team server | Configured via optional server login |

---

## Application Screenshots

> Captured directly from the OpenScribe Desktop Studio UI.

| Dictation Studio (Multilingual Feed) | Meeting Notetaker (Summary & Transcript) |
| :---: | :---: |
| ![OpenScribe Dictation Studio](docs/screenshots/dashboard-dictations.png) | ![OpenScribe Meeting Notetaker](docs/screenshots/meeting-notetaker.png) |

| Style Studio (App-Aware Formatting) | AI Providers (BYOK Setup) |
| :---: | :---: |
| ![OpenScribe Style Studio](docs/screenshots/style-studio.png) | ![OpenScribe BYOK Providers](docs/screenshots/providers-byok.png) |

---

## Installation

### Option A: Windows Installer (Recommended for Users)

1. Download **`OpenScribe-Setup-1.0.0.exe`** from the [Latest GitHub Release](https://github.com/DibyenduCode/OpenScribe/releases/latest/download/OpenScribe-Setup-1.0.0.exe).
2. Run the installer and follow the setup wizard (requires **Windows 10 Build 19041+** or **Windows 11 x64**).
3. Launch **OpenScribe** from the Desktop or Start Menu shortcut.

### Option B: Build from Source (For Developers)

**Prerequisites:** Windows 10/11 (x64), [Node.js 20+](https://nodejs.org/), and Git.

```bash
# 1. Clone the repository
git clone https://github.com/DibyenduCode/OpenScribe.git
cd OpenScribe

# 2. Install dependencies
npm install

# 3. Run in development mode (Vite + Electron)
npm run dev

# 4. Typecheck and build production bundles
npm run build
```

To package an unpacked Windows app or compile the Inno Setup installer:

```bash
npx electron-builder --dir
# Or run the full Windows installer script (requires Inno Setup 6):
powershell -ExecutionPolicy Bypass -File .\build-installer.ps1
```

---

## First-Time Setup

1. When OpenScribe launches for the first time, click **"Continue Offline (100% Free Local BYOK)"** at the bottom of the welcome modal *(or sign in if you run your own OpenScribe server)*.
2. You will land in **AI Providers (BYOK)**.
3. Select your preferred provider (e.g., **Google Gemini**, **Groq**, **Sarvam AI**, or **OpenAI**).

---

## API Key Configuration

1. Generate a free or paid API key from your chosen provider:
   - **Gemini:** https://aistudio.google.com/app/apikey
   - **Groq:** https://console.groq.com/keys
   - **Sarvam AI:** https://dashboard.sarvam.ai/
   - **OpenAI:** https://platform.openai.com/api-keys
2. Paste the key into the corresponding provider input field in **AI Providers (BYOK)** and click **Test** to verify connectivity.
3. Make sure the radio button next to your configured provider is selected (or switch anytime from the top **Engine** dropdown).

*(Note: Meeting Notetaker summarization and Ask AI currently require either a **Google Gemini** BYOK key or an active **OpenScribe Cloud** session.)*

---

## Usage Instructions

### System-Wide Voice Typing
1. Click into any text field in any application (VS Code, Chrome, WhatsApp Desktop, Word, Notepad).
2. **Hold** your trigger key (`Right Ctrl` by default) until you hear the subtle crisp start tick and see the bottom **Listening...** waveform HUD.
3. Speak naturally in Bengali, Hindi, English, or a mix.
4. **Release** the key. You will hear a soft chime while the audio transcribes and automatically pastes at your cursor.

*(Alternatively, hover over the bottom capsule pill on your screen to click the **Mic** or **Notetaker** buttons directly.)*

### Meeting Notetaker
1. Open **Meeting Notetaker** in the left sidebar (or click the popup pill when Google Meet / Zoom / Microsoft Teams is detected).
2. Click **Record** to capture both your microphone and system audio loopback.
3. Watch live speaker turns stream into the **Transcript** tab while recording, then click **Stop & Summarize** to generate structured headings, key decisions, action items, and **Ask AI** answers.

---

## Keyboard Shortcuts

| Shortcut | Mode / Context | Action |
| :--- | :--- | :--- |
| `Right Ctrl` *(hold & release)* | Push-to-Talk *(Default)* | Hold to record speech, release to transcribe & paste |
| `Left Ctrl` / `Caps Lock` / `F8` | Push-to-Talk *(Configurable)* | Alternative trigger keys configurable in **Hotkeys & Modes** |
| `Right Ctrl` + any other key (e.g. `Ctrl+C`, `Ctrl+V`) | Push-to-Talk collision safety | Automatically cancels recording so normal copy/paste shortcuts work |
| `Ctrl+Shift+Space` *(or `F8` if selected)* | Toggle Mode | Press once to start recording, press again to stop & paste |
| `Win+Alt+M` / `Ctrl+Alt+M` / `Alt+M` | Global | Toggle Meeting Notetaker prompt / recording |

---

## Architecture Overview

```text
+-----------------------------------------------------------------------------+
|                        Electron Main Process (Node.js)                      |
|                                                                             |
|  HotkeyManager (uiohook-napi) ---> WindowManager (HUD, Prompt, Dashboard)   |
|  MeetingDetector (tasklist)   ---> Audio Loopback (desktopCapturer)         |
|  AppDetector (koffi user32)   ---> Formatter (Smart Lists, Style, Cleanup)  |
|  Provider Router              ---> HTTPS -> Gemini / Groq / Sarvam / OpenAI |
|  TextInjector (user32 keybd)  ---> Clipboard Paste into Active Window       |
+-----------------------------------------------------------------------------+
                                      ^
                                      | contextBridge IPC (window.electronAPI)
                                      v
+-----------------------------------------------------------------------------+
|                    Renderer Processes (React 19 + Vite)                     |
|                                                                             |
|  Dashboard Studio  |  Floating 60fps HUD Overlay  |  Meeting Prompt Pill    |
+-----------------------------------------------------------------------------+
```

---

## Privacy & Security

- **Local BYOK Keys:** Your BYOK API keys and local history are saved on your Windows machine in `%APPDATA%\OpenScribe\config.json` and are never sent to any OpenScribe server in Offline BYOK mode.
- **Direct Provider Transmission:** Audio WAV payloads are sent directly over HTTPS from your PC to whichever third-party AI provider you enable (Google Gemini, Groq, Sarvam AI, or OpenAI). Audio is buffered in memory and not persisted as audio files on disk.
- **Zero Telemetry:** No third-party analytics or crash-tracking SDKs are bundled in this repository.
- **Sandboxed Electron Windows:** `contextIsolation: true` and `nodeIntegration: false` are enforced across all windows.

Read the full breakdown in [SECURITY.md](SECURITY.md).

---

## Contributing

Contributions of all kinds—bug fixes, Bengali/Hindi/English formatting improvements, new providers, tests, and documentation—are welcome!

- Start with our [Contributing Guide](CONTRIBUTING.md)
- Read our [Code of Conduct](CODE_OF_CONDUCT.md)
- Browse [`good first issue`](https://github.com/DibyenduCode/OpenScribe/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) tickets

---

## Roadmap

See [ROADMAP.md](ROADMAP.md) for **Completed**, **In Progress**, **Planned** (including local offline Whisper/ONNX support and DPAPI key encryption via `safeStorage`), and **Community Requested** items.

---

## License

OpenScribe is open-source software licensed under the [MIT License](LICENSE).

---

## Support & Community

- **Report a Bug:** [Open a Bug Report](https://github.com/DibyenduCode/OpenScribe/issues/new?template=bug_report.yml)
- **Request a Feature:** [Open a Feature Request](https://github.com/DibyenduCode/OpenScribe/issues/new?template=feature_request.yml)
- **Security Vulnerabilities:** Please follow [SECURITY.md](SECURITY.md) instead of filing a public issue.
- **Releases & Updates:** [GitHub Releases](https://github.com/DibyenduCode/OpenScribe/releases)
