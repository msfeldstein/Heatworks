@echo off
setlocal
rem Heatworks build command. Wraps Hall\bundle.py and passes arguments through.
rem --solver rebuilds sim.wasm first; an outdoor bundle builds it when missing.
cd /d "%~dp0"
set "ARGS="
set "SOLVER="
set "OUTDOOR="
:next
if "%~1"=="" goto run
if /i "%~1"=="--solver" (set "SOLVER=1") else (
  if /i "%~1"=="--outdoor" set "OUTDOOR=1"
  set "ARGS=%ARGS% %1"
)
shift
goto next
:run
if defined OUTDOOR if not exist "%~dp0Hall\Outdoor\sim.wasm" set "SOLVER=1"
if defined SOLVER (
  call "%~dp0Hall\Outdoor\solver.cmd"
  if errorlevel 1 exit /b 1
)
cd /d "%~dp0Hall"
python bundle.py%ARGS%
exit /b %ERRORLEVEL%
