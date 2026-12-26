@echo off
cd /d "%~dp0"
echo Preparando INVEST-HERO...
if not exist node_modules call npm install
call npm run servidor
pause
