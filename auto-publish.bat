@echo off
chcp 65001 >nul
set "PATH=%~dp0..\_tools\node-v22.24.0-win-x64;%PATH%"
if exist "C:\Users\qpd9w\.qoder-cn\bin\git\bin\git.exe" set "PATH=C:\Users\qpd9w\.qoder-cn\bin\git\bin;%PATH%"
cd /d "%~dp0"
node scripts\auto-publish.mjs
pause
