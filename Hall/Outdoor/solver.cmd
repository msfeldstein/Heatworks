@echo off
setlocal
cd /d "%~dp0..\..\Game"
set "ZIG=zig"
if exist "..\Tools\zig-x86_64-windows-0.15.2\zig.exe" set "ZIG=..\Tools\zig-x86_64-windows-0.15.2\zig.exe"
if defined HEATWORKS_ZIG set "ZIG=%HEATWORKS_ZIG%"
"%ZIG%" c++ -target wasm32-freestanding -nostdlib -Wl,--no-entry -Wl,--export-memory -Wl,-z,stack-size=524288 -O2 -g0 -fno-exceptions -fno-rtti -fno-builtin -o ../Hall/Outdoor/sim.wasm Preview/bridge.cpp
exit /b %ERRORLEVEL%
