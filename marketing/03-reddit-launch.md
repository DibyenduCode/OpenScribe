# Reddit Launch Posts

## Subreddit Targets
1. `r/opensource`
2. `r/developersIndia`
3. `r/electronjs`
4. `r/ProductivityApps`

---

## Post Variant A (`r/opensource` & `r/electronjs`)

### Title
`I built OpenScribe: an MIT-licensed, BYOK AI voice typing app for Windows with native Bengali/Hindi/English code-switching`

### Body
Hey everyone,

I just open-sourced **OpenScribe** (`v1.0.0`), a Windows desktop dictation tool & meeting notetaker built with **Electron 33, React 19, and TypeScript**.

Instead of paying a monthly fee for voice typing, you plug in your own free or paid API key from:
- **Google Gemini (`gemini-2.5-flash`)**
- **Groq (`whisper-large-v3-turbo`)**
- **Sarvam AI (`saaras:v3`)** — tuned specifically for Indian regional languages
- **OpenAI (`whisper-1`)**

**What it does:**
- Hold `Right Ctrl` anywhere (VS Code, Chrome, Notepad, Discord, Outlook) -> speak -> release to auto-paste at your cursor.
- Keeps Bengali, Hindi, and English mixed sentences verbatim without forcing translation.
- Formats spoken lists (`Point 1`, `১ নম্বর`, `bullet point`) onto clean lines and strips disfluencies (`um`, `uh`, `মানে`).
- **AI Meeting Notetaker:** Records mic + system loopback audio during Google Meet / Zoom / Teams calls and outputs structured summaries + speaker transcripts.
- **Zero forced login:** Click *"Continue Offline (100% Free Local BYOK)"* on first launch.

GitHub + `.exe` installer: https://github.com/DibyenduCode/OpenScribe  
Looking for contributors (especially on local Whisper/ONNX runtime and macOS/Linux ports)!

---

## Post Variant B (`r/developersIndia`)

### Title
`Built a free open-source voice typing app for Windows that handles Hinglish / Bengali-English code-switching without forced translation`

### Body
Most voice typing tools break as soon as you mix Hindi or Bengali with English tech words—either translating *"repo push karo"* weirdly or mangling terms like `useEffect` and `localhost`.

I built **OpenScribe** (MIT open-source) so Indian & global devs can dictate directly inside VS Code, WhatsApp Web, Slack, or Gmail using their own **Gemini**, **Groq**, or **Sarvam (`saaras:v3`)** API key:
- Hold `Right Ctrl` anywhere -> speak naturally -> release to type.
- Supports **Auto Code-Switching**, **বাংলা**, **हिन्दी**, and **English**.
- Includes a **Meeting Notetaker** (captures Google Meet / Zoom audio) and **Style Studio** (adapts tone per app).
- 100% free BYOK—no monthly subscription.

Repo & Windows `.exe`: https://github.com/DibyenduCode/OpenScribe  
Would love feedback on Hindi/Bengali accuracy with Sarvam vs Gemini!
