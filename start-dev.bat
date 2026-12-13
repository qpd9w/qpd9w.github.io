@echo off
set "PATH=%~dp0..\_tools\node-v22.24.0-win-x64;%PATH%"
cd /d "%~dp0"
call pnpm dev
