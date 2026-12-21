@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
node -e "const [M,m]=process.versions.node.split('.').map(Number); process.exit((M===20 && m>=19) || M>22 || (M===22 && m>=12) ? 0 : 1)" >nul 2>&1
if errorlevel 1 goto missing
call npm.cmd --version >nul 2>&1
if errorlevel 1 goto missing
call npm.cmd ci --no-audit --no-fund
if errorlevel 1 goto fail
call npm.cmd run build
if errorlevel 1 goto fail
echo Application compilee dans dist. Lancez start.bat.
popd
exit /b 0
:missing
echo Pour recompiler, installez Node.js 22.12 ou plus recent et npm.
:fail
popd
pause
exit /b 1
