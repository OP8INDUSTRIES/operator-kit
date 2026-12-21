@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where py >nul 2>nul
if errorlevel 1 goto usepython
py -3 -I -B -S tools\local_ai.py
goto check
:usepython
python -I -B -S tools\local_ai.py
:check
if not errorlevel 1 exit /b 0
echo This option needs Python 3.9 or newer from python.org.
echo You can use START-HERE.html without Python.
pause
exit /b 1
