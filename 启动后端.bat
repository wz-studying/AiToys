@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0AiToysApi"

where go >nul 2>nul
if errorlevel 1 (
    echo [错误] 未找到 Go，请先安装 Go 并配置 PATH
    pause
    exit /b 1
)

rem Config hot-reload:
rem   - sensitive values live in config\postgres.env (git-ignored)
rem   - non-sensitive structure lives in config\<APP_ENV>.yml
rem   - edit files, then restart this script; no rebuild needed
if not exist "config\postgres.env" (
    echo [错误] 未找到 config\postgres.env
    echo [提示] 请参考 config\postgres.env.example 手动创建并填入本地数据库密码
    pause
    exit /b 1
)

rem APP_ENV selects the yml: dev (default) or prod
if "%APP_ENV%"=="" set "APP_ENV=dev"

if not exist "config\%APP_ENV%.yml" (
    echo [错误] 未找到 config\%APP_ENV%.yml
    echo [提示] 请检查 APP_ENV 环境变量，或确认配置文件是否存在
    pause
    exit /b 1
)

rem Load config\postgres.env into the process environment (DB, JWT_SECRET, ...)
for /f "usebackq eol=# tokens=1,* delims==" %%A in ("config\postgres.env") do (
    if not "%%~A"=="" set "%%~A=%%~B"
)
if "%JWT_SECRET%"=="" (
    echo [错误] config\postgres.env 未配置 JWT_SECRET
    echo [提示] 填入至少 32 位的随机字符串后重试
    pause
    exit /b 1
)

rem Stop any previous instance so the new build can bind the port
taskkill /F /IM aitoysapi.exe >nul 2>nul

rem Format
echo [格式化] go fmt ./...
go fmt ./...
if errorlevel 1 (
    echo [错误] 格式化失败
    pause
    exit /b 1
)

rem Package: build the backend executable into the project directory
set "BIN=%~dp0AiToysApi\aitoysapi.exe"
echo [打包] 正在构建后端...
go build -o "%BIN%" .
if errorlevel 1 (
    echo [错误] 打包失败
    pause
    exit /b 1
)
echo [打包] 完成: %BIN%

echo [启动] 后端服务：http://localhost:8080
echo [提示] 健康检查：http://localhost:8080/health
echo [环境] %APP_ENV%  (config\%APP_ENV%.yml + config\postgres.env)
"%BIN%"
pause
