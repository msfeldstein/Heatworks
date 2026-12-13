@echo off
setlocal
cd /d "%~dp0"
set "UE=%ProgramFiles%\Epic Games\UE_5.9"
if exist "F:\Epic Games\UE_5.9\Engine\Build\BatchFiles\Build.bat" set "UE=F:\Epic Games\UE_5.9"
if defined HEATWORKS_UE set "UE=%HEATWORKS_UE%"
set "UE-LocalDataCachePath=%~dp0Tools\DerivedDataCache"
if not exist "%UE%\Engine\Binaries\Win64\UnrealEditor.exe" goto missing
if not exist "%~dp0Hall\Binaries\Win64\UnrealEditor-HeatworksHall.dll" goto missing
if not exist "%~dp0Hall\Content\Controls\yard.html" goto missing
start "" "%UE%\Engine\Binaries\Win64\UnrealEditor.exe" "%~dp0Hall\HeatworksHall.uproject" -game -Outdoor -windowed -ResX=1536 -ResY=900 -NoSplash -NoP4
exit /b %ERRORLEVEL%
:missing
echo Verify the Unreal 5.9 installation and run Build Outdoor.cmd.
pause
exit /b 1
