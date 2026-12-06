# X (Twitter) Launch Thread

## Tweet 1 (Hook)
I got tired of voice-typing tools charging \$20/mo and mangling Bengali/Hindi + English code-switching.

So I open-sourced **OpenScribe** (MIT):
Your Voice. Your AI. Your Control.

- Free BYOK (Gemini, Groq, Sarvam, OpenAI)
- Hold `Right Ctrl` anywhere on Windows
- Live Meeting Notetaker + Smart Lists

https://github.com/DibyenduCode/OpenScribe

[Attach screenshot: dashboard-dictations.png]

---

## Tweet 2 (Multilingual Code-Switching)
As developers, we don't speak one pure language at a time. We say:
"এই PR টা merge করে CI workflow চেক করো"
or
"bhai code push करने से पहले env check कर लेना"

OpenScribe preserves Indic + English code-switching verbatim instead of translating your words.

---

## Tweet 3 (BYOK Freedom)
No subscription middleman.

Paste your own API key from:
- Google Gemini (`gemini-2.5-flash`)
- Groq (`whisper-large-v3-turbo`)
- Sarvam AI (`saaras:v3`)
- OpenAI (`whisper-1`)

Choose "Continue Offline (100% Free Local BYOK)" on first launch and start dictating in 60 seconds.

[Attach screenshot: providers-byok.png]

---

## Tweet 4 (Smart Formatting & Style Studio)
Raw transcripts are noisy. OpenScribe detects your active foreground window via Win32 (`WhatsApp`, `Slack`, `Outlook`, `VS Code`) and formats accordingly:
- Strips fillers (`um`, `uh`, `মানে`) & stutters
- Turns dictated points into clean bullet/numbered lists
- Plays a subtle 35ms tick on press & soft chime on release

[Attach screenshot: style-studio.png]

---

## Tweet 5 (AI Meeting Notetaker)
Need notes from Google Meet, Zoom, or Teams?

OpenScribe captures mic + system audio loopback simultaneously, streams speaker-tagged turns live, and generates structured summaries + Markdown exports.

[Attach screenshot: meeting-notetaker.png]

---

## Tweet 6 (Call to Action)
Download the Windows `.exe` or star & contribute on GitHub:
https://github.com/DibyenduCode/OpenScribe

Next on the roadmap: local offline `whisper.cpp` / ONNX models + DPAPI key encryption (`safeStorage`). PRs and ideas welcome!
