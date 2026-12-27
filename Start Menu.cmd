@echo off
cd /d "%~dp0"
call npm.cmd run dev --workspace=@bw-mons/web -- --port 3088
if errorlevel 1 pause
