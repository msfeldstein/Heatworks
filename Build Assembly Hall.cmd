@echo off
setlocal
cd /d "%~dp0"
set "UE=%ProgramFiles%\Epic Games\UE_5.9"
if exist "F:\Epic Games\UE_5.9\Engine\Build\BatchFiles\Build.bat" set "UE=F:\Epic Games\UE_5.9"
if defined HEATWORKS_UE set "UE=%HEATWORKS_UE%"
set "TEMP=%~dp0Setup\BuildTemp"
if not exist "%TEMP%" mkdir "%TEMP%"
set "TMP=%TEMP%"
call "%~dp0Hall\Outdoor\solver.cmd"
if errorlevel 1 goto failed
copy /Y "%~dp0Hall\Outdoor\sim.wasm" "%~dp0Game\Preview\sim.wasm" >nul
if errorlevel 1 goto failed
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
