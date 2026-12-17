@echo off
cd /d "%~dp0"
call npm install || goto failed
call npm run build || goto failed
call npm run local || goto failed
exit /b
:failed
echo Check Node.js 22+, network access and the error above. See README.md for demo mode.
pause
