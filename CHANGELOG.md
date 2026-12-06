# Changelog

All notable changes to **OpenScribe** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-12-06

### Added
- **System-Wide Dictation Engine:** Global Push-to-Talk (`Right Ctrl`, `Left Ctrl`, `Caps Lock`, `F8`) and Toggle Mode (`Ctrl+Shift+Space` / `F8`) powered by `uiohook-napi` and Electron `globalShortcut`.
- **Win32 Clipboard Text Injection:** Instant pasting into the active focused application (`user32.dll` `keybd_event` via `koffi`, with WScript/PowerShell fallbacks) while preserving clipboard contents (`src/main/injector.ts`).
- **4 Direct BYOK Speech Providers:**
  - Google Gemini (`gemini-2.5-flash`) with multimodal code-switching prompt and smart list formatting
  - Groq Cloud (`whisper-large-v3-turbo`)
  - Sarvam AI (`saaras:v3`) for Bengali, Hindi, and Indian English
  - OpenAI (`whisper-1`)
- **Standalone Offline BYOK Mode:** Users downloading the Windows `.exe` release can skip server sign-in via *"Continue Offline (100% Free Local BYOK)"* and run 100% locally with their own keys.
- **Floating Quick Bar & 60fps Audio HUD:** Non-activating transparent bottom capsule that expands on hover and animates live microphone waveforms (`src/renderer/overlay/HUD.tsx`, `WaveformCanvas.tsx`).
- **Tactile Web Audio Feedback:** Crisp 35ms tick on hotkey press and subtle 180ms chime on release (`src/renderer/overlay/soundEffects.ts`).
- **AI Meeting Notetaker:**
  - Dual-audio capture (microphone + system audio loopback via Electron `desktopCapturer`)
  - Auto-detection for Google Meet, Zoom, and Microsoft Teams windows (`src/main/meetingDetector.ts`)
  - Continuous ~4.5s live chunk streaming into speaker-tagged turns (`Transcript` tab)
  - Structured meeting summaries with bulleted topics, key decisions, action items, Markdown export, and interactive **Ask AI** Q&A (`+ Summary` tab)
  - Resilient 3-tier JSON parser (`extractJsonFromText`) for handling long LLM outputs reliably
- **Style Studio & Smart Formatting:** Foreground window category detection (`personal`, `work`, `email`, `other`), customizable presets (`Formal`, `Casual`, `very casual`, `Action-Oriented`, etc.), vocal disfluency cleanup, stutter deduplication, and point-by-point list formatting (`src/main/formatter.ts`).
- **Windows x64 NSIS/Inno Setup Installer:** Standalone `OpenScribe-Setup-1.0.0.exe` packaged via `electron-builder` and Inno Setup (`build-installer.ps1`, `installer.iss`).
