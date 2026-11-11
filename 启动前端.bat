@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0AiToysApp"

where pnpm >nul 2>nul
if errorlevel 1 (
    echo [错误] 未找到 pnpm，请先安装：npm install -g pnpm
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [提示] 首次运行，正在安装依赖...
    pnpm install
    if errorlevel 1 (
        echo [错误] 依赖安装失败
        pause
        exit /b 1
    )
)

rem Stop any previous Expo / Metro instance so port 8081 is free
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$ErrorActionPreference='SilentlyContinue';" ^
    "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | " ^
    "Where-Object { $_.CommandLine -match 'expo|metro|AiToysApp' } | " ^
    "ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"

for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":8081" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%p >nul 2>nul
)

echo [启动] 前端开发服务器：http://localhost:8081
pnpm start
pause
