@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
if not exist "dist\index.html" goto noapp
set "PYTHON=.venv\Scripts\python.exe"
%PYTHON% -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 goto ready
set "PYTHON=py -3"
%PYTHON% -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 goto ready
set "PYTHON=python"
%PYTHON% -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if errorlevel 1 goto missing
:ready
echo OUR UNIVERSE - Gardez cette fenetre ouverte. Utilisez Ctrl+C pour arreter.
%PYTHON% -c "from tools.import_photos import imaging; imaging(); from PIL import features; assert features.check('webp')" >nul 2>&1
if errorlevel 1 goto portable
%PYTHON% server.py --scan --open
goto done
:portable
echo Consultation du catalogue existant. Pour importer des photos et videos, lancez install.bat.
%PYTHON% server.py --open
:done
if errorlevel 1 goto error
popd
exit /b 0
:noapp
echo Le dossier dist est absent. Extrayez l'archive complete ou lancez build.bat.
goto fail
:missing
echo Installez Python 3.10 ou plus recent pour Windows, puis relancez start.bat.
goto fail
:error
echo Echec du lancement. Si le serveur est deja actif, ouvrez http://127.0.0.1:4173/
:fail
popd
pause
exit /b 1
