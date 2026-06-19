@echo off
chcp 65001 >nul
echo ========================================
echo   体刻 - 小程序开发环境启动
echo ========================================
echo.

:: 1. 启动后端
echo [1/2] 启动后端服务...
start "体刻-后端" /MIN cmd /c "cd /d %USERPROFILE%\WorkBuddy\2026-05-24-20-18-27\体刻\server && %USERPROFILE%\.workbuddy\binaries\node\versions\22.12.0\node.exe src\app.js"
echo        后端已启动 → http://localhost:3001

:: 2. 启动微信开发者工具
echo [2/2] 启动微信开发者工具...
set PROJECT_DIR=%USERPROFILE%\WorkBuddy\2026-05-24-20-18-27\体刻\miniprogram

:: 尝试多个可能的安装路径
if exist "C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat" (
    call "C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat" open --project "%PROJECT_DIR%"
) else if exist "%LOCALAPPDATA%\微信开发者工具\cli.bat" (
    call "%LOCALAPPDATA%\微信开发者工具\cli.bat" open --project "%PROJECT_DIR%"
) else if exist "%APPDATA%\Tencent\微信web开发者工具\cli.bat" (
    call "%APPDATA%\Tencent\微信web开发者工具\cli.bat" open --project "%PROJECT_DIR%"
) else (
    echo.
    echo [提示] 请手动打开微信开发者工具
    echo        项目目录: %PROJECT_DIR%
    echo.
    start "" "%PROJECT_DIR%"
)

echo.
echo ========================================
echo   后端: http://localhost:3001
echo   开发者工具已启动，请扫码登录
echo ========================================
pause
