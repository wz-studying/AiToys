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

rem 配置热读取：
rem   - 敏感配置在 config/postgres.env（不提交 Git）
rem   - 非敏感结构在 config\dev.yml
rem   - 修改上述文件后，重启本脚本即可生效，无需重新编译
if not exist "config\postgres.env" (
    echo [错误] 未找到 config\postgres.env
    echo [提示] 请参考 config\postgres.env.example 手动创建并填入本地数据库密码
    pause
    exit /b 1
)

rem 环境：dev（读 config\dev.yml） / prod（读 config\prod.yml）
if "%APP_ENV%"=="" set "APP_ENV=dev"

if not exist "config\%APP_ENV%.yml" (
    echo [错误] 未找到 config\%APP_ENV%.yml
    echo [提示] 请检查 APP_ENV 环境变量，或确认配置文件是否存在
    pause
    exit /b 1
)

set "BIN=%~dp0AiToysApi\aitoysapi.exe"

echo [编译] 正在构建后端...
go build -o "%BIN%" .
if errorlevel 1 (
    echo [错误] 编译失败
    pause
    exit /b 1
)

echo [启动] 后端服务：http://localhost:8080
echo [提示] 健康检查：http://localhost:8080/health
echo [环境] %APP_ENV%  （配置：config\%APP_ENV%.yml + config\postgres.env）
"%BIN%"
pause
