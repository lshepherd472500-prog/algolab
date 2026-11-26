@echo off
rem AlgoLab launcher: static file server, then open the browser.
rem Double-clicking dist\index.html will NOT work (module scripts are blocked
rem under file://). This is only a file server, not a backend.
cd /d "%~dp0"

if not exist "dist\index.html" (
  echo [AlgoLab] dist\index.html not found.
  echo [AlgoLab] Run "pnpm build" first.
  pause
  exit /b 1
)

start "" "http://127.0.0.1:4173/"
node "tools\serve.mjs" dist 4173
pause
