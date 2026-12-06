# OpenScribe Product Roadmap

This roadmap tracks OpenScribe's real development status and future direction. Features are only marked **Completed** once implemented and verified in the repository.

---

## Completed

- [x] **System-Wide Push-to-Talk & Toggle Hotkeys:** Global keyboard hook (`Right Ctrl`, `Left Ctrl`, `Caps Lock`, `F8`) with automatic cancellation when typing shortcut combos (`Ctrl+C`, `Ctrl+V`).
- [x] **Multi-Provider BYOK Engine:** Native support for Google Gemini (`gemini-2.5-flash`), Groq (`whisper-large-v3-turbo`), Sarvam AI (`saaras:v3`), and OpenAI (`whisper-1`).
- [x] **Multilingual & Code-Switching Preservation:** Prompts and language routing for Bengali (`bn`), Hindi (`hi`), English (`en`), and mixed speech (`auto`).
- [x] **Floating Capsule HUD & Audio Feedback:** Non-activating bottom overlay with 60fps HTML5 Canvas waveform and Web Audio API start/stop chimes.
- [x] **Smart List & Vocal Cleanup Formatting:** Automatic detection of sequential/bulleted points, hesitation filler removal, and stutter deduplication.
- [x] **Application-Aware Style Studio:** Foreground window detection on Windows for Personal Messengers, Work Chats, Email clients, and General Apps.
- [x] **Meeting Notetaker (Live Transcript + Structured Summary):** Dual-audio capture (mic + loopback), automatic Meet/Zoom/Teams detection, live chunk transcription, structured summary dossier, `.md` export, and interactive Q&A.
- [x] **Standalone Offline BYOK Mode & Windows `.exe` Installer:** Out-of-the-box `.exe` installer (`OpenScribe-Setup-1.0.0.exe`) with zero required login.

---

## In Progress

- [ ] **Automated CI & Validation Pipeline:** GitHub Actions build validation (`tsc --noEmit` + Vite/Electron bundle checks) and contributor templates.
- [ ] **Community Documentation & Public Project Landing Page:** Static documentation site and contributor onboarding guides.
- [ ] **Automated Unit Test Coverage:** Adding isolated unit tests for `formatter.ts` (smart list/cleanup edge cases) and `extractJsonFromText` (`meetingSummarizer.ts`).

---

## Planned

- [ ] **Fully Local / Offline Whisper & Sherpa-ONNX Runtime:** Run speech-to-text completely offline on CPU/GPU using local Whisper (`whisper.cpp` / ONNX) with zero external API calls.
- [ ] **OS Keychain / DPAPI Secret Encryption:** Encrypt stored `api_keys` using Electron `safeStorage` (Windows DPAPI) instead of plain JSON inside `%APPDATA%\OpenScribe\config.json`.
- [ ] **Custom Personal Dictionary & Snippets:** Let users define domain jargon, proper names, and voice-triggered text expansions (e.g., *"insert my calendar link"*).
- [ ] **Editable Model Picker & Custom OpenAI-Compatible Endpoints:** Allow users to enter custom `baseURL` endpoints (Ollama, vLLM, Azure OpenAI, Together AI) and pick exact model IDs in the UI.
- [ ] **Meeting Notetaker Support for Non-Gemini Engines:** Allow Groq + OpenAI or custom LLM backends to power Meeting Notetaker summaries and Q&A.
- [ ] **Auto-Updater & Signed Installer:** Code-sign Windows binaries and support seamless in-app updates via GitHub Releases.

---

## Community Requested

Want to propose or upvote a feature? Open a [Feature Request](https://github.com/DibyenduCode/OpenScribe/issues/new?template=feature_request.yml) or share your idea in [Discussions](https://github.com/DibyenduCode/OpenScribe/discussions)!

- [ ] **macOS & Linux Support:** Cross-platform audio loopback and accessibility text injection (`CGEvent` / `xdotool` / `ydotool`).
- [ ] **Additional Indic & Global Languages:** Tamil, Telugu, Marathi, Urdu, Spanish, French, and Arabic presets.
- [ ] **Custom Hotkey Recording UI:** Let users bind arbitrary key combinations (e.g., `Alt+Space`, `Fn`, or mouse side-buttons) instead of choosing from 4 preset keys.
- [ ] **Dark Mode for Desktop Studio Window:** Full light/dark theme toggle inside the main Dashboard window (matching the dark HUD overlay).
