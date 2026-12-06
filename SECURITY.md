# Security & Privacy Policy

OpenScribe is designed around a **Bring-Your-Own-Key (BYOK)** architecture so users retain direct control over which AI services process their voice. This document accurately describes what stays local, what is transmitted over the network, and how to report security vulnerabilities.

---

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `1.0.x` (Current `main`) | Yes |
| `< 1.0.0` | No |

---

## Data Handling & Privacy Architecture

Transparency matters. Below is the exact data flow verified in the OpenScribe source code:

### 1. What Stays Strictly Local on Your PC
- **API Keys (`api_keys`):** Stored in `%APPDATA%\OpenScribe\config.json` on your local Windows machine when using BYOK mode (`gemini`, `groq`, `sarvam`, `openai`). OpenScribe does **not** transmit your BYOK API keys to any OpenScribe server.
- **Audio Recordings:** Audio is captured in memory as WAV buffers (`audioRecorder.ts`, `meetingRecorder.ts`) for transcription and is **not** permanently saved as audio files on disk.
- **Local History & Meeting Notes (`history`, `meetings`):** Stored locally inside `%APPDATA%\OpenScribe\config.json` in standalone BYOK offline mode.
- **No Built-in Analytics / Telemetry:** The desktop repository contains no third-party analytics SDKs (no Google Analytics, Mixpanel, Sentry, or telemetry beacons).

### 2. What Is Sent to Third-Party AI Providers (When Dictating or Summarizing)
When you dictate or summarize a meeting using a BYOK provider, OpenScribe sends the **WAV audio payload** (and transcription/formatting prompt) directly over HTTPS to the provider you chose:
- **Google Gemini:** `https://generativelanguage.googleapis.com/v1beta/models/...`
- **Groq Cloud:** `https://api.groq.com/openai/v1/audio/transcriptions`
- **Sarvam AI:** `https://api.sarvam.ai/speech-to-text`
- **OpenAI:** `https://api.openai.com/v1/audio/transcriptions`

Each provider handles submitted audio according to its own privacy policy and API terms.

### 3. Optional Cloud Sync / Server Mode
- If you explicitly sign in to an OpenScribe server (`auth_token` present) rather than using **Continue Offline (100% Free Local BYOK)**, the desktop client syncs your transcripts/meeting notes and profile status to your configured server endpoint (`http://localhost/openscribe/api` by default in local builds).
- In **Offline BYOK Mode** (`offline_byok: true`), no server sync calls are made.

### 4. Electron Security Boundaries
- `contextIsolation: true` and `nodeIntegration: false` are enforced across Dashboard, Overlay HUD, and Meeting Prompt windows (`src/main/windows.ts`).
- External links opened from the renderer validate `http:` / `https:` URLs and open in the system browser via `shell.openExternal`, while unexpected internal navigation is blocked.

---

## Reporting a Vulnerability

If you discover a security vulnerability (such as an IPC privilege escalation, arbitrary command/injection flaw, or credential leak):

1. **Do NOT open a public GitHub issue.**
2. Report privately using GitHub's **Private Vulnerability Reporting** ("Security" tab -> "Report a vulnerability") on https://github.com/DibyenduCode/OpenScribe/security, or contact the maintainer privately.
3. Please include steps to reproduce, affected files/versions, and potential impact.

We aim to acknowledge reports within **72 hours** and coordinate a patch before public disclosure.
