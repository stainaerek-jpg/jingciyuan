@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>nul || (
  echo [错误] 未找到 Node.js，请先安装 Node.js 22 或更高版本。
  pause
  exit /b 1
)
if not exist node_modules call npm.cmd install || goto :error
call npm.cmd run pack:win || goto :error
echo 构建完成，文件位于 release 目录。
pause
exit /b 0

:error
echo [错误] Windows 打包失败，请查看上方信息。
pause
exit /b 1
