# Heatworks · Outdoor Works

Build a thermal power station in a 3D river valley, then find out whether it runs. Lay out a turbine train, split the steam between LP casings, connect feedwater heaters and compare river cooling with a cooling tower. Watch how pump loads, water limits and fuel prices change net power and cost.

**[Windows x64 preview](https://github.com/sambisu85/Heatworks/releases/tag/v0.1.0-preview.1)** · [Player guide](Hall/Outdoor/Sandbox/Guide.md) · [17 stations](Hall/Outdoor/Sandbox/Gallery.md) · [Engineering notes](Hall/Outdoor/Sandbox/Dispatch.md)

![Northbank from the river crossing](Hall/Outdoor/Sandbox/Gallery/Northbank.png)

## Play

Download the Windows ZIP under **Assets**, extract the entire archive and launch **HeatworksHall.exe**. Keep the Engine and HeatworksHall folders beside it. The standalone game includes its runtime. The preview is unsigned and Windows may block it. Keep your security settings enabled.

Open **Plans → Station gallery → Lakeshore** and choose **Build copy** to edit the design. Left-drag to orbit, middle-drag to pan and scroll to zoom. Select a machine and press **F** to frame it. Open **?** for the illustrated controls.

For a dispatch challenge, choose **Northbank → Run station**, press **D** and match **975 MW**. Cap makeup water at **4,600 m³/h** and match again. Which units change output? Compare the price of each MWh.

| Reactor cutaway | Station schematic |
| --- | --- |
| ![Reactor interior](Hall/Outdoor/Sandbox/Gallery/PHWR.png) | ![Process flow](Hall/Outdoor/Sandbox/Gallery/Scheme.png) |

The calculations are for simulation and play. [Model checks](Hall/Outdoor/Sandbox/Checks.json) and [test notes](Hall/Outdoor/Sandbox/Verification.md) describe the scope and approximations. Do not use game results for plant design or operation.

## Build from source on Windows

Use a short checkout path. Install Unreal Engine 5.9, Visual Studio with the Game development with C++ workload and Windows SDK, Python 3.12 and Zig 0.15.2. Put Python and Zig on PATH. For custom install paths set `HEATWORKS_UE` to the engine installation directory containing Engine, and `HEATWORKS_ZIG` to zig.exe.

1. Run **Build Outdoor.cmd** from the checkout. It compiles the C++ solver to WebAssembly, bundles the local controls, builds the Unreal editor module and launches the game.
2. Use **Play Outdoor.cmd** for subsequent launches. Rebuild after source changes.
3. For standalone packaging, close the editor and run `python Hall/windows_release.py build`, followed by `python Hall/windows_release.py package`. Look under Releases for the staged game.

To run the model tests separately, install Node.js 24 and use the following in PowerShell from the checkout root. The suite uses bundled station examples and writes a new Checks.json.

```powershell
python -m pip install CoolProp==8.1.0
.\Hall\Outdoor\solver.cmd
.\BUIDL.cmd --outdoor
python Hall/Outdoor/Sandbox/Tests/check_release.py
```

## Record a flythrough on Linux

`BUIDL` is the build command on every platform. It wraps `Hall/bundle.py`, passes its arguments through and compiles the solver first when an outdoor bundle needs it (`BUIDL.cmd` on Windows). On Linux, install Python 3, Node.js 22 or later, Google Chrome or Chromium, ffmpeg, and Zig 0.15.2 or clang with lld.

```bash
./BUIDL --outdoor --test --flythrough-reel
node Linux/record_flythrough.mjs --station Lakeshore --out Releases/Lakeshore.mp4
```

The recorder opens the isolated QA page in headless Chrome. `Linux/host.js` stands in for the Unreal host: it answers the same `window.ue.hall` calls and draws the submitted scene with three.js behind the controls. The regression suite runs first. The reel then loads a gallery station, plays its saved flythrough or an automatic flight, and captures every frame from the timeline, so the video follows the editor preview exactly. Name any gallery station with `--station`, and add `--auto` to replace its saved shots with the generated flight. `--save-design FILE` writes the rendered station. Replay it, or a player's `Hall/Saved/OutdoorDesigns/Draft.json`, with `--design FILE` to render the same frames again. `--seconds`, `--fps`, `--speed`, `--size 1920x1080`, `--hud` and `--frames DIR` adjust the output. Rendering uses software WebGL, about one second per 1536 × 900 frame. The Linux view has no valley terrain or animated machinery. Use Unreal for final-quality images.

**Hall** contains the active Unreal project. **Game** includes the simulation code and earlier prototypes. Some historical guides refer to local exports outside this repository. Builds, personal designs, toolchains and caches are excluded. Run `git config --local core.hooksPath .githooks` to enable the included check for locally generated secrets before committing.

## Credits

[Landscape credits](Hall/Outdoor/ValleyAssets/CREDITS.md) · [Rough Concrete by Dimitrios Savva](https://polyhaven.com/a/rough_concrete) (CC0) · [three.js MIT license](Game/Preview/LICENSE)

Unreal® Engine, Copyright 1998 – 2026, Epic Games, Inc. All rights reserved. Unreal® is a trademark or registered trademark of Epic Games, Inc. in the United States of America and elsewhere.

No general license is granted for the original game code or artwork. Third-party materials retain their respective terms.
