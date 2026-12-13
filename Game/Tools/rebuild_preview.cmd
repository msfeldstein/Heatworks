@echo off
setlocal
cd /d "%~dp0.."
set "ZIG_GLOBAL_CACHE_DIR=F:\Heatworks\Tools\ZigCache"
"F:\Heatworks\Tools\zig-x86_64-windows-0.15.2\zig.exe" c++ -target wasm32-freestanding -nostdlib -Wl,--no-entry -Wl,--export-memory -Wl,-z,stack-size=524288 -O2 -fno-exceptions -fno-rtti -fno-builtin -o Preview/sim.wasm Preview/bridge.cpp
if errorlevel 1 exit /b 1
python Tools/bundle.py
if errorlevel 1 exit /b 1
node Tools/test_solver.js
if errorlevel 1 exit /b 1
node Tools/test_diagrams.js
if errorlevel 1 exit /b 1
node Tools/test_audit.js
if errorlevel 1 exit /b 1
node Tools/test_train.js
if errorlevel 1 exit /b 1
node Tools/test_parallel.js
