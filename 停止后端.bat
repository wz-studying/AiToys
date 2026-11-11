@echo off
chcp 65001 >nul
setlocal

rem Stop backend: kill aitoysapi.exe and free port 8080

taskkill /F /IM aitoysapi.exe >nul 2>nul
if errorlevel 1 (
    echo [INFO] aitoysapi.exe was not running.
) else (
    echo [DONE] aitoysapi.exe stopped.
)

rem Free port 8080 if something else still holds it
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":8080" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%p >nul 2>nul
)

echo [DONE] Backend stopped.
pause
