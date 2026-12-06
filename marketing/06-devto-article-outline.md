# Dev.to Technical Article Outline

## Proposed Title
**Building a System-Wide Multilingual Voice Typing App on Windows with Electron, Win32 Hooks, and BYOK AI**

## Target Audience
Electron/TypeScript developers, indie hackers, Indic NLP enthusiasts, and open-source builders.

---

## Section Outline

### 1. The Problem: Subscriptions & Bilingual Code-Switching
- Why existing dictation tools struggle with Bengali-English and Hindi-English code-switching.
- Why a Bring-Your-Own-Key (BYOK) desktop architecture eliminates middleman latency and recurring costs.

### 2. Architecture Overview
- Diagram of Electron Main (`appDetector`, `hotkeys`, `injector`, `formatter`, `providers`) <-> `contextBridge` Preload <-> 3 Lightweight Renderers (`Dashboard`, `HUD Overlay`, `Meeting Prompt`).
- Enforcing `contextIsolation: true` and `nodeIntegration: false`.

### 3. Global Push-to-Talk Without Stealing Window Focus
- Using `uiohook-napi` to catch `Right Ctrl` (`keycode 3613`) globally without registering exclusive OS shortcuts.
- Implementing **collision cancellation**: cancelling recording if the user presses another key (`Ctrl+C`, `Ctrl+V`) while holding Ctrl.
- Keeping the floating HUD window non-focusable (`focusable: false`, `showInactive()`).

### 4. Instant Text Injection on Windows via `koffi`
- Why typing character-by-character fails for Unicode scripts (Bengali `বাংলা` and Devanagari `हिन्दी`).
- Using `koffi` to invoke `user32.dll` `keybd_event` (`Ctrl+V`) after writing UTF-8 text to Electron's `clipboard`, then restoring the user's previous clipboard after 450ms.

### 5. App-Aware Formatting & Multilingual Smart Lists
- Reading `GetForegroundWindow` + `GetWindowTextW` to classify Personal Messengers vs Work Chat vs Email vs General Editors.
- Regex heuristics in `formatter.ts` for Bengali/Hindi/English numbered steps (`১ নম্বর`, `Point 1`), bullet lists, and filler cleanup.

### 6. Capturing Dual-Audio Meetings with `desktopCapturer` Loopback
- Pairing microphone audio with Electron's `setDisplayMediaRequestHandler({ audio: 'loopback' })`.
- Streaming live ~4.5s chunks for speaker turns while storing the full WAV for final structured summarization.
- Handling malformed LLM JSON gracefully using a 3-tier repair parser (`extractJsonFromText`).

### 7. Lessons Learned & Open Source Roadmap
- Skipping `node-gyp` Visual Studio rebuilds in CI via `uiohook-napi` prebuilds (`npmRebuild: false`).
- Upcoming plans: Electron `safeStorage` encryption and fully local Whisper ONNX inference.
- Link to GitHub repo & `CONTRIBUTING.md`.
