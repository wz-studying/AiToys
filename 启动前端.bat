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

echo [启动] 前端开发服务器：http://localhost:8081
pnpm start
pause
