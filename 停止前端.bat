@echo off
chcp 65001 >nul
setlocal

rem Stop frontend: kill Expo / Metro node processes and free port 8081

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$ErrorActionPreference='SilentlyContinue';" ^
    "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | " ^
    "Where-Object { $_.CommandLine -match 'expo|metro|AiToysApp' } | " ^
    "ForEach-Object { Write-Host ('[STOP] node.exe PID=' + $_.ProcessId); Stop-Process -Id $_.ProcessId -Force }"

for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":8081" ^| findstr "LISTENING"') do (
    echo [STOP] freeing port 8081 (PID=%%p)
    taskkill /F /PID %%p >nul 2>nul
)

echo [DONE] Frontend stopped.
pause
