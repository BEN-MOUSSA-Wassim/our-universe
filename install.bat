@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
if exist ".venv\Scripts\python.exe" goto packages
set "PYTHON=py -3"
%PYTHON% -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 goto create
set "PYTHON=python"
%PYTHON% -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if errorlevel 1 goto missing
:create
echo Creation de l'environnement local .venv ...
%PYTHON% -m venv .venv
if errorlevel 1 goto failure
:packages
set "PYTHON=.venv\Scripts\python.exe"
%PYTHON% -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if errorlevel 1 goto missing
echo Installation locale de Pillow, pillow-heif et imageio-ffmpeg ...
%PYTHON% -m pip --disable-pip-version-check install -r requirements.txt
if errorlevel 1 goto failure
%PYTHON% -c "from PIL import features; from pillow_heif import register_heif_opener; register_heif_opener(); assert features.check('webp')"
if errorlevel 1 goto failure
echo Installation terminee. Lancez start.bat pour ouvrir OUR UNIVERSE.
popd
exit /b 0
:missing
echo Python 3.10 ou plus recent est requis. Verifiez aussi la version de .venv.
goto fail
:failure
echo Installation incomplete. Verifiez Python et la connexion a Internet.
echo Le catalogue fourni reste consultable avec start.bat et Python 3.10 ou plus recent.
:fail
popd
if /i not "%~1"=="--quiet" pause
exit /b 1
