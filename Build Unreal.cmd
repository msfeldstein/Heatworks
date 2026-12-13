@echo off
setlocal
cd /d "%~dp0"
set "UE=%ProgramFiles%\Epic Games\UE_5.9"
if exist "F:\Epic Games\UE_5.9\Engine\Build\BatchFiles\Build.bat" set "UE=F:\Epic Games\UE_5.9"
if defined HEATWORKS_UE set "UE=%HEATWORKS_UE%"
if exist "%~1\Engine\Build\BatchFiles\Build.bat" set "UE=%~1"
if not exist "%UE%\Engine\Build\BatchFiles\Build.bat" goto missing
set "PROJ=%~dp0Game\Heatworks.uproject"
if not exist "%~dp0Setup\BuildTemp" mkdir "%~dp0Setup\BuildTemp"
set "TEMP=%~dp0Setup\BuildTemp"
set "TMP=%TEMP%"
call "%UE%\Engine\Build\BatchFiles\Build.bat" HeatworksEditor Win64 Development -Project="%PROJ%" -WaitMutex -MaxParallelActions=6
if errorlevel 1 goto failed
call "%~dp0Play Unreal.cmd" "%UE%" built
exit /b %ERRORLEVEL%
:missing
echo Set HEATWORKS_UE to your Unreal Engine 5.9 installation.
echo Install it with Epic Games Launcher, or drag your installed UE_5.x directory onto this script.
pause
exit /b 2
:failed
echo Editor build failed. Review the UnrealBuildTool errors above.
pause
exit /b 1
