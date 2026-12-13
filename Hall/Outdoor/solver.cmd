@echo off
setlocal
cd /d "%~dp0..\..\Game"
"F:\Heatworks\Tools\zig-x86_64-windows-0.15.2\zig.exe" c++ -target wasm32-freestanding -nostdlib -Wl,--no-entry -Wl,--export-memory -Wl,-z,stack-size=524288 -O2 -fno-exceptions -fno-rtti -fno-builtin -o ../Hall/Outdoor/sim.wasm ../Hall/Outdoor/OutdoorBridge.cpp
exit /b %ERRORLEVEL%
