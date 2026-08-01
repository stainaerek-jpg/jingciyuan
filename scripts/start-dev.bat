@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>nul || (
  echo [错误] 未找到 Node.js，请先安装 Node.js 22 或更高版本。
  pause
  exit /b 1
)
if not exist node_modules (
  echo 首次运行，正在安装依赖...
  call npm.cmd install || goto :error
)
call npm.cmd run dev
exit /b %errorlevel%

:error
echo [错误] 启动失败，请查看上方信息。
pause
exit /b 1
