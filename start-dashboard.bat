@echo off
cd /d "%~dp0"
set PORT=8000

rem --- folder of this script, without the trailing backslash ---
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"

rem --- Start the local server (uses built-in PowerShell, no install needed) ---
start "Dashboard server" /min powershell -ExecutionPolicy Bypass -File "%ROOT%\serve.ps1" -Port %PORT% -Root "%ROOT%"

rem --- Give the server a moment, then open the dashboard in your browser ---
timeout /t 2 /nobreak >nul
start "" "http://localhost:%PORT%/index.html"

exit /b
