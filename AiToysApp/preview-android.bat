@echo off
chcp 65001 > nul
REM AiToys Android Preview Script

set ANDROID_SDK=D:\Android\Sdk
set JAVA_HOME=D:\java\jdk-17
set APP_PACKAGE=com.anonymous.AiToysApp
set ADB=%ANDROID_SDK%\platform-tools\adb.exe
set PROJECT_DIR=D:\project\AiToys\AiToysApp

REM Fix: Set Gradle cache to ASCII path to avoid Chinese username issues
set GRADLE_USER_HOME=D:\gradle-cache
if not exist "D:\gradle-cache" mkdir "D:\gradle-cache"

echo.
echo ============================================
echo    AiToys Android Preview
echo ============================================
echo.

REM Check environment
echo [1] Checking environment...

if not exist "%ADB%" (
    echo [ERROR] ADB not found: %ADB%
    pause
    exit /b 1
)
echo     ADB OK

if not exist "%JAVA_HOME%\bin\javac.exe" (
    echo [ERROR] JDK not found: %JAVA_HOME%
    pause
    exit /b 1
)
echo     JDK OK

REM ADB server
echo.
echo [2] Starting ADB server...
"%ADB%" start-server
echo.

REM Check emulator
echo [3] Checking emulator...
for /f "tokens=*" %%i in ('"%ADB%" devices 2^>nul') do (
    echo     %%i
)
echo.
echo Is emulator running? (y/n)
set /p EMU=
if /i not "%EMU%"=="y" (
    echo Please start emulator first
    echo Then run this script again
    pause
    exit /b 0
)

REM Wait for device
echo.
echo [4] Waiting for emulator...
"%ADB%" wait-for-device
timeout /t 2 /nobreak > nul
echo     Ready

REM Setup Android project
echo.
echo [5] Setup Android project...
cd /d "%PROJECT_DIR%"

if not exist "android" (
    echo     Running expo prebuild...
    call npx expo prebuild --platform android
    if errorlevel 1 (
        echo [ERROR] Prebuild failed
        pause
        exit /b 1
    )
)

echo     Creating local.properties...
(
    echo sdk.dir=%ANDROID_SDK%
) > "android\local.properties"
echo     Done

REM Build
echo.
echo [6] Building APK...
echo     This takes 5-15 minutes on first run
echo.

set ANDROID_HOME=%ANDROID_SDK%
call npx expo run:android --variant debug --no-install

if errorlevel 1 (
    echo [ERROR] Build failed
    pause
    exit /b 1
)

REM Install
echo.
echo [7] Installing APK...
set APK=%PROJECT_DIR%\android\app\build\outputs\apk\debug\app-debug.apk

if not exist "%APK%" (
    echo [ERROR] APK not found
    pause
    exit /b 1
)

"%ADB%" install "%APK%"
if errorlevel 1 (
    echo [ERROR] Install failed
    pause
    exit /b 1
)

REM Launch
echo.
echo [8] Launching app...
"%ADB%" shell am start -n "%APP_PACKAGE%/%APP_PACKAGE%.MainActivity"

echo.
echo ============================================
echo    Done!
echo ============================================
pause
