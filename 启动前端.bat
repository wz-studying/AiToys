@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0AiToysApp"

set "PNPM=pnpm"
where pnpm >nul 2>nul
if not errorlevel 1 goto pnpm_ready

rem corepack 需要写 Node 安装目录，无权限时会 EPERM，失败就跳过
call corepack enable pnpm >nul 2>nul
where pnpm >nul 2>nul
if not errorlevel 1 goto pnpm_ready

rem 不落盘安装，直接用 npm exec 临时运行锁定版本
echo [提示] 未找到 pnpm，改用 npm exec 运行 pnpm@12.5.1...
set "PNPM=npm exec --yes pnpm@12.5.1 --"

:pnpm_ready

rem 依赖是否已装齐（以 expo 为标记，本地装 pnpm 也会建 node_modules）
if not exist "node_modules\expo" (
    echo [提示] 首次运行，正在安装依赖...
    call %PNPM% install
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

rem Format（项目未配置格式化器时跳过）
if exist "node_modules\.bin\prettier.cmd" (
    echo [格式化] prettier --write
    call %PNPM% exec prettier --write "src/**/*.{ts,tsx,js,jsx,json}"
    if errorlevel 1 (
        echo [错误] 格式化失败
        pause
        exit /b 1
    )
) else (
    echo [格式化] 跳过：未安装 prettier
)

rem Type check（编译前检查）
echo [检查] tsc --noEmit
call %PNPM% exec tsc --noEmit
if errorlevel 1 (
    echo [错误] 类型检查失败
    pause
    exit /b 1
)

echo [启动] 前端开发服务器：http://localhost:8081
call %PNPM% start
pause
