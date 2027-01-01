@echo off
cd /d "%~dp0"
if not exist ".venv\pret.txt" (
  echo Lance d'abord "Lancer.bat" une fois, pour installer les bibliotheques.
  pause
  exit /b 1
)
".venv\Scripts\python.exe" -m pip install "pyinstaller>=6.22,<7" || goto erreur
".venv\Scripts\python.exe" -m PyInstaller --noconfirm --clean --onefile --windowed --name Image3D-AD5X --collect-data pyvista main.py || goto erreur
echo.
echo Termine : le programme est dans le dossier "dist", fichier Image3D-AD5X.exe
pause
exit /b 0

:erreur
echo.
echo La construction a echoue : le message d'erreur est juste au-dessus.
pause
exit /b 1
