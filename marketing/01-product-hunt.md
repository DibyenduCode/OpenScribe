# Product Hunt Launch Copy — OpenScribe

## Product Name
**OpenScribe**

## Tagline (<= 60 characters)
`Your Voice. Your AI. Your Control.` (33 chars)
*(Alternative: `Open-source BYOK voice typing in Bengali, Hindi & English`)*

## Short Description
Free, open-source Bring-Your-Own-Key (BYOK) AI voice typing and meeting notetaker for Windows. Hold `Right Ctrl` in any app, speak naturally with Bengali/Hindi/English code-switching, and keep full control over your API keys.

## Topics
- Productivity
- Open Source
- Developer Tools
- Artificial Intelligence
- Windows

## Maker's First Comment

Hey Product Hunt!

I built **OpenScribe** because most modern voice-to-text tools had two frustrating gaps:
1. They charge \$12–\$25/month subscriptions just to forward your audio to Gemini or Whisper.
2. They break completely when South Asian developers speak naturally—mixing Bengali or Hindi grammar with English technical jargon (like *"এই file টা commit করে GitHub এ push করো"*). Either they translate everything into clunky English or mangle code words.

So I built an open-source, MIT-licensed **Windows Desktop client** built with **Electron + React + TypeScript** where you stay in control:

- **Bring Your Own Key (BYOK):** Plug in your own key from **Google Gemini (`gemini-2.5-flash`)**, **Groq (`whisper-large-v3-turbo`)**, **Sarvam AI (`saaras:v3`)**, or **OpenAI (`whisper-1`)**. Audio goes straight from your PC to the provider you select.
- **Code-Switching Without Translation:** Preserves Bengali, Hindi, and English in the same sentence verbatim.
- **System-Wide Dictation (`Right Ctrl`):** Hold to record, release to auto-format and paste directly into VS Code, Chrome, Slack, WhatsApp, or Word using native Win32 keyboard injection.
- **Smart Lists & Style Studio:** Automatically formats spoken bullet points/steps (`Point 1`, `১ নম্বর`), cleans fillers, and adapts tone (`Formal`, `Casual`, `very casual`) based on your active foreground window.
- **Meeting Notetaker:** Captures microphone + system loopback audio for Google Meet, Zoom, and Teams, streaming live speaker turns and generating structured summaries.

No subscription lock-in. Click **"Continue Offline (100% Free Local BYOK)"** after installing the Windows `.exe` and start dictating in under a minute.

Repo & Windows Installer: https://github.com/DibyenduCode/OpenScribe

I would love feedback from developers, multilingual speakers, and open-source contributors!
