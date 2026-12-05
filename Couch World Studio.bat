@echo off
rem Opens the Couch World Studio: the game on the left, the controls on the right. Close this window to stop it.
cd /d "%~dp0"
set VITE_SOLO=1
if not exist src\cast_glb.ts call npm run embed
start "" cmd /c "ping -n 5 127.0.0.1 >nul & start http://localhost:5199/studio.html"
call npx vite --host --port 5199 --strictPort
