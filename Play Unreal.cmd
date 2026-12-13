@echo off
setlocal
cd /d "%~dp0"
set "UE=%ProgramFiles%\Epic Games\UE_5.9"
if exist "F:\Epic Games\UE_5.9\Engine\Build\BatchFiles\Build.bat" set "UE=F:\Epic Games\UE_5.9"
if defined HEATWORKS_UE set "UE=%HEATWORKS_UE%"
if exist "%~1\Engine\Binaries\Win64\UnrealEditor.exe" set "UE=%~1"
set "UE-LocalDataCachePath=%~dp0Tools\DerivedDataCache"
if not exist "%UE%\Engine\Binaries\Win64\UnrealEditor.exe" goto missing
if not exist "%~dp0Game\Binaries\Win64\UnrealEditor-Heatworks.dll" goto compile
start "" "%UE%\Engine\Binaries\Win64\UnrealEditor.exe" "%~dp0Game\Heatworks.uproject" -game -windowed -ResX=1536 -ResY=900 -NoSplash
exit /b %ERRORLEVEL%
:compile
if /i "%~2"=="built" goto missing
call "%~dp0Build Unreal.cmd" "%UE%"
exit /b %ERRORLEVEL%
:missing
echo Could not launch Heatworks. Check the UE 5.9 installation and run Build Unreal.cmd.
pause
exit /b 1
