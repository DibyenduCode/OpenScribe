# Contributing to OpenScribe

Thank you for your interest in contributing to **OpenScribe**! Whether you are fixing a bug, improving Bengali/Hindi/English formatting heuristics, adding a new speech-to-text provider, or refining the UI, every contribution is welcome.

---

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Pull Request Guidelines](#pull-request-guidelines)
- [Reporting Bugs & Requesting Features](#reporting-bugs--requesting-features)

---

## Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md) before participating in discussions, issues, or pull requests.

---

## Prerequisites

Before working on the codebase locally, ensure you have:

- **Windows 10 (Build 19041+) or Windows 11 (x64)** — Windows API hooks (`user32.dll` via `koffi`, `uiohook-napi`) target Windows desktop windowing and keyboard injection.
- **Node.js 20+** and **npm** (check with `node -v` and `npm -v`).
- **Git** (`git --version`).
- At least one free API key (for live testing) from [Google AI Studio](https://aistudio.google.com/app/apikey), [Groq Console](https://console.groq.com/keys), or [Sarvam AI](https://dashboard.sarvam.ai/).

---

## Getting Started

### 1. Fork the Repository

1. Visit https://github.com/DibyenduCode/OpenScribe.
2. Click the **Fork** button in the top-right corner to create your personal copy.

### 2. Clone Your Fork

```bash
git clone https://github.com/<your-username>/OpenScribe.git
cd OpenScribe
```

Add the upstream repository so you can keep your fork up to date:

```bash
git remote add upstream https://github.com/DibyenduCode/OpenScribe.git
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the Application Locally

Start Vite + Electron in development mode:

```bash
npm run dev
```

To test the TypeScript compiler and production Vite bundle:

```bash
npm run build
```

To build the unpacked Electron bundle without recompiling native C++ modules:

```bash
npx electron-builder --dir
```

*(Full Windows installer packaging via Inno Setup is defined in [`build-installer.ps1`](build-installer.ps1) and [`installer.iss`](installer.iss).)*

---

## Project Structure

```text
OpenScribe/
├── assets/                   # App icons (.ico, .png)
├── docs/screenshots/         # Documentation screenshots
├── src/
│   ├── main/                 # Electron Main process (Node.js)
│   │   ├── appDetector.ts    # Active foreground window title detection (koffi + user32.dll)
│   │   ├── config.ts         # Persistent local config (%APPDATA%/OpenScribe/config.json)
│   │   ├── formatter.ts      # Smart lists, auto-cleanup, and app style presets
│   │   ├── hotkeys.ts        # Global push-to-talk & toggle hotkeys (uiohook-napi)
│   │   ├── index.ts          # App lifecycle, IPC handlers, transcription pipeline
│   │   ├── injector.ts       # Clipboard + Ctrl+V Win32 injection
│   │   ├── meetingDetector.ts# Detects Google Meet, Zoom, and Teams windows
│   │   ├── windows.ts        # Dashboard, HUD Overlay, Meeting Prompt, and Tray
│   │   └── providers/        # Gemini, Groq, Sarvam, OpenAI, Cloud, Meeting Summarizer
│   ├── preload/index.ts      # contextBridge API (window.electronAPI)
│   ├── renderer/
│   │   ├── dashboard/        # Main React Studio UI, AuthModal, ProfileView
│   │   ├── overlay/          # Floating HUD capsule, audio/meeting recorders, sound effects
│   │   └── prompt/           # Floating Meeting Notetaker detection pill
│   └── types/index.ts        # Shared TypeScript interfaces
├── website/                  # Static project landing page (HTML5/CSS3/JS)
└── marketing/                # Open-source launch & community assets
```

---

## Development Workflow

### 1. Create a Feature Branch

Always branch off an updated `main`:

```bash
git checkout main
git pull upstream main
git checkout -b feat/your-feature-name
```

Use descriptive branch prefixes such as `feat/`, `fix/`, `docs/`, or `chore/`.

### 2. Follow Coding Standards

- Keep Electron security intact: `nodeIntegration: false`, `contextIsolation: true`, and expose IPC strictly through [`src/preload/index.ts`](src/preload/index.ts).
- **Never hardcode or commit API keys, tokens, or local `config.json` files.**
- Run TypeScript verification before pushing:

```bash
npx tsc --noEmit
npm run build
```

### 3. Commit and Push

```bash
git add .
git commit -m "feat: concise description of your change"
git push origin feat/your-feature-name
```

---

## Pull Request Guidelines

1. Open a Pull Request targeting the `main` branch of `DibyenduCode/OpenScribe`.
2. Fill out [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md) clearly.
3. Explain **what** changed, **why** it is needed, and **how** you tested it (`npx tsc --noEmit`, `npm run build`, manual Windows verification).
4. Keep PRs focused—one bug fix or feature per PR makes reviews faster.

---

## Reporting Bugs & Requesting Features

- **Bug Report:** Use the [Bug Report template](.github/ISSUE_TEMPLATE/bug_report.yml).
- **Feature Request:** Use the [Feature Request template](.github/ISSUE_TEMPLATE/feature_request.yml).
- **Security Issues:** Do **not** open a public issue. Follow [`SECURITY.md`](SECURITY.md).
