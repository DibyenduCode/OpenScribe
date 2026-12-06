# OpenScribe Positioning & Messaging Guide

## Brand Identity
- **Product Name:** OpenScribe
- **Tagline:** **Your Voice. Your AI. Your Control.**
- **Category:** Open-Source BYOK AI Voice Typing & Meeting Assistant (Windows Desktop)
- **License:** MIT

---

## Target Audiences & Value Propositions

| Audience Segment | Primary Pain Point | How OpenScribe Solves It |
| :--- | :--- | :--- |
| **Global Developers** | Paying \$12–\$25/mo for simple voice-to-text wrappers; losing editor focus | Free MIT BYOK client (`Right Ctrl` anywhere), direct API calls, non-focus-stealing HUD |
| **Indian & South Asian Developers** | Tools break on Hinglish / Banglish technical code-switching | Multimodal code-switching prompts + Sarvam AI (`saaras:v3`) & Gemini `2.5-flash` support |
| **Bengali & Hindi Professionals** | Forced auto-translation into English when dictating notes/messages | Strict script preservation (`auto`, `বাংলা`, `हिन्दी`, `EN`) + Bengali/Hindi list formatting |
| **Content Creators & Writers** | Messy transcripts full of `"um"`, `"uh"`, `"মানে"`, and run-on paragraphs | Auto-cleanup engine, stutter removal, and Style Studio presets (`Formal`, `Casual`, `Bulleted`) |
| **Open-Source Enthusiasts** | Closed-source black boxes hiding where audio goes | Fully inspectable Electron + TypeScript repo, clear `SECURITY.md`, zero telemetry |

---

## Core Messaging Pillars

1. **Zero Subscription Lock-In (True BYOK):** Bring your own Gemini, Groq, Sarvam, or OpenAI key. Pay providers directly (or stay within their free tiers).
2. **Code-Switching First:** Built from day one for speakers who naturally blend Bengali, Hindi, and English technical vocabulary.
3. **System-Wide, Editor-Friendly UX:** Non-activating HUD, clipboard-preserving Win32 paste, and collision cancellation (`Ctrl+C`/`Ctrl+V`).
4. **Honest Security Boundaries:** No hidden trackers, keys stay local on disk in Offline BYOK mode, and external audio transmission is documented transparently in `SECURITY.md`.

---

## Messaging Don'ts (Strict Guidelines)
- **Do NOT** claim "100% offline transcription" yet (current providers require HTTPS API access; offline Whisper/ONNX is explicitly marked as *Planned* in `ROADMAP.md`).
- **Do NOT** claim "zero data leaves your device" when using cloud AI APIs—always clarify *keys stay local; audio is sent directly to your selected provider*.
- **Do NOT** invent download counts, star counts, latency benchmarks not measured, or fake user quotes.
