@echo off
cd /d "%~dp0"
setlocal
set "adb=adb.exe"
if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" set "adb=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"
if exist "%~dp0platform-tools\adb.exe" set "adb=%~dp0platform-tools\adb.exe"
"%adb%" reverse tcp:8080 tcp:8080
if errorlevel 1 (
  echo Check Android SDK Platform-Tools and allow USB debugging on Quest.
  pause
  exit /b 1
)
node server.cjs
if errorlevel 1 pause
