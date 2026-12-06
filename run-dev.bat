@echo off
title OpenScribe Live Dev Server
cd /d "%~dp0"
echo ===================================================
echo   Starting OpenScribe Live Dev Environment...
echo   Close this window or press Ctrl+C to stop.
echo ===================================================
set ELECTRON_RUN_AS_NODE=
npm run dev
pause
