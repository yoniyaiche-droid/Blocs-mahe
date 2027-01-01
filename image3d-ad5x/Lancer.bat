@echo off
cd /d "%~dp0"
if exist ".venv\pret.txt" goto lancer

set "PY="
for %%V in (3.13 3.14 3.12 3.15 3.11 3.10) do if not defined PY py -%%V -c "pass" >nul 2>nul && set "PY=py -%%V"
if not defined PY python -c "import sys; sys.exit(not (3,10) <= sys.version_info[:2] <= (3,15))" >nul 2>nul && set "PY=python"
if not defined PY goto sanspython

echo Premiere installation : quelques minutes, une seule fois...
%PY% -m venv .venv || goto erreur
".venv\Scripts\python.exe" -m pip install --upgrade pip
".venv\Scripts\python.exe" -m pip install -r requirements.txt || goto erreur
echo ok> ".venv\pret.txt"

:lancer
start "" ".venv\Scripts\pythonw.exe" main.py %1
exit /b 0

:sanspython
echo.
echo Python n'est pas installe. Installe Python 3.13 (64 bits) depuis https://www.python.org/downloads/
echo puis double-clique de nouveau sur ce fichier.
pause
exit /b 1

:erreur
echo.
echo L'installation a echoue. Verifie la connexion Internet, puis relance ce fichier.
pause
exit /b 1
