@echo off
cd /d "%~dp0"

if not exist ".env.accounts" (
  echo [Wordframe] Missing .env.accounts
  pause
  exit /b 1
)

if exist ".env.caddy.exe" if exist ".env.caddyfile" (
  tasklist /FI "IMAGENAME eq .env.caddy.exe" 2>nul | find /I ".env.caddy.exe" >nul
  if errorlevel 1 (
    echo [Wordframe] Starting Caddy in background...
    powershell -NoProfile -Command "Start-Process -FilePath '%~dp0.env.caddy.exe' -ArgumentList 'run','--config','%~dp0.env.caddyfile' -WorkingDirectory '%~dp0' -WindowStyle Hidden -RedirectStandardOutput '%~dp0.env.caddy-out.log' -RedirectStandardError '%~dp0.env.caddy-error.log'"
  ) else (
    echo [Wordframe] Caddy is already running.
  )
)

echo [Wordframe] Starting Node server on http://127.0.0.1:8084 ...
node --env-file=.env.accounts server.cjs

if errorlevel 1 (
  echo.
  echo [Wordframe] Server exited with an error.
  pause
)
