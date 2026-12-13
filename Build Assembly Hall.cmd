@echo off
setlocal
cd /d "%~dp0"
set "UE=F:\Epic Games\UE_5.9"
set "TEMP=%~dp0Setup\BuildTemp"
if not exist "%TEMP%" mkdir "%TEMP%"
set "TMP=%TEMP%"
python "%~dp0Hall\bundle.py"
if errorlevel 1 goto failed
call "%UE%\Engine\Build\BatchFiles\Build.bat" HeatworksHallEditor Win64 Development -Project="%~dp0Hall\HeatworksHall.uproject" -WaitMutex -MaxParallelActions=6
if errorlevel 1 goto failed
call "%~dp0Play Assembly Hall.cmd"
exit /b %ERRORLEVEL%
:failed
echo Close open Unreal games and check the build log above.
pause
exit /b 1
