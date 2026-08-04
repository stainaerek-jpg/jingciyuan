@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" (
  echo [余光里] 正在安装本地依赖...
  call npm.cmd ci
  if errorlevel 1 exit /b 1
)
echo [余光里] 启动品牌内容中枢开发版...
call npm.cmd run dev
endlocal
