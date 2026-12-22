@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist dist-web\vr.html call npm run build:web
node tools\headset.mjs %*
pause
