# Hacker News — Show HN Submission

## Title
`Show HN: OpenScribe – Open-source BYOK voice typing for Windows (Bengali, Hindi, English)`

## URL
`https://github.com/DibyenduCode/OpenScribe`

## Body (Keep concise, technical, and honest)
Hi HN,

I built **OpenScribe**, an MIT-licensed Electron + React + TypeScript desktop app for Windows that lets you dictate system-wide using your own speech API keys (Google Gemini, Groq, Sarvam AI, or OpenAI).

### Why I built it
Commercial voice dictation apps typically require monthly subscriptions and often fail on bilingual code-switching—for example, mixing Bengali or Hindi with English developer terms (e.g., *"bhai code push karne se pehle env check kar lena"*). Often they silently translate non-English words or transliterate technical terms.

### Technical architecture
- **Global Hotkeys (`uiohook-napi` + `globalShortcut`):** Push-to-Talk (`Right Ctrl` by default) starts audio capture in a non-activating floating HUD window so focus stays inside your editor/browser. Tapping any other key while holding cancels recording so `Ctrl+C` / `Ctrl+V` still work normally.
- **Active Window Detection (`koffi` + `user32.dll`):** Reads `GetForegroundWindow` / `GetWindowTextW` to classify personal messengers, work chats, email clients, or general editors and apply matching formatting presets (`src/main/formatter.ts`).
- **Provider Routing (`src/main/providers/`):** Sends in-memory WAV buffers directly over HTTPS to Gemini (`gemini-2.5-flash`), Groq (`whisper-large-v3-turbo`), Sarvam (`saaras:v3`), or OpenAI (`whisper-1`). No OpenScribe server is required in Offline BYOK mode.
- **Win32 Clipboard Injection:** Temporarily writes formatted text to the clipboard and triggers `keybd_event` `Ctrl+V` via `koffi`, restoring the prior clipboard text after 450ms.
- **Meeting Notetaker:** Uses Electron's `desktopCapturer` (`audio: 'loopback'`) alongside microphone capture, streams ~4.5s chunks for live speaker turns, and parses long Gemini summary JSON with a multi-tier bracket-repair fallback.

### Known limitations & roadmap
- Currently Windows 10/11 (x64) only (`user32.dll` + `uiohook-napi`).
- API keys in `config.json` are currently plain local JSON; OS DPAPI encryption via Electron `safeStorage` and local offline Whisper (`whisper.cpp` / ONNX) are next on the roadmap (`ROADMAP.md`).

Source & Windows `.exe`: https://github.com/DibyenduCode/OpenScribe  
Happy to answer questions on the code-switching prompts, Win32 injection quirks, or Electron packaging!
