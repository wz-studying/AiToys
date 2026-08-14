@echo off
chcp 65001 > nul
set ANDROID_SDK=D:\Android\Sdk
set JAVA_HOME=D:\java\jdk-17
set PROJECT_DIR=D:\project\AiToys\AiToysApp
set GRADLE_USER_HOME=D:\gradle-cache

cd /d "%PROJECT_DIR%"
cd android

echo Running Gradle with stacktrace...
set ANDROID_HOME=%ANDROID_SDK%
gradlew.bat assembleDebug --stacktrace --no-daemon

pause
