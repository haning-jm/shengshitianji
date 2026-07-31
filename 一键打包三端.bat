@echo off
cd /d "%~dp0"
call npm run release:all
pause
