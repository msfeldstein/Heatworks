# Heatworks • Unreal Outdoor Works

[Launch Outdoor Works](<../Play Outdoor.cmd>) · [Sandbox guide](Outdoor/Sandbox/Guide.md) · [Station gallery](Outdoor/Sandbox/Gallery.md) · [Engineering notes](Outdoor/Sandbox/Dispatch.md) · [Verification](Outdoor/Sandbox/Verification.md)

**Plans → Station gallery** opens 17 editable examples. Try **Northbank → Run station** to operate four units together, or **High Line → Tour** for a closer look at the turbine deck. Press **N** for the valley survey and **Shift + K** to edit a flythrough. The **?** button opens the illustrated guide. Tours and trial dispatch return to your draft. **Build copy** replaces it as one undoable edit.

## Earlier indoor Assembly Hall

Double-click [Play Assembly Hall.cmd](<../Play Assembly Hall.cmd>). Give the engine time to open the game and load the local interface. This is a UE 5.9 Win64 Development build launched through UnrealEditor in game mode. [Play Unreal.cmd](<../Play Unreal.cmd>) still opens the earlier River Bend prototype.

[View the starter plant rendered by Unreal](<../Unreal Assembly Hall.png>)

## First run

1. Click **Test plant**. The starter coal retrofit should reach 180.20 MW net with one open heater. Select **CW pump 11** to inspect the cooling circuit.
2. Stop the plant, select a turbine, then use **Focus** or **Edit blade rows**. Use **Home** to frame the assembly again. Click **Connect** for steam, water, drain, bleed and shaft ports.
3. Open the project name menu for **Pump redundancy**, the twin-train design and the four heat sources. Try tripping the lead pump and watching the reserve take its place. The [pump guide](../Game/Pumps.md) covers curves and cavitation.
4. Use **Save as** before exploring alternatives. **Empty floor** starts a new plant. Undo and redo also work with disconnected or invalid designs.
5. For the earlier site workflows choose **Site view**. Try **Design → Build turbine & heaters**, cooling comparisons, dispatch, contracts and charts. **3D Assembly** returns to the hall.

Drag the floor to orbit, right-drag to pan and scroll to zoom. Drag machines or place them from the parts rack. Keys **1 / 2** switch modes, **R** rotates, **E / Q** raise and lower, **C** copies and **G** toggles snapping. Select a pipe in Move mode to cut it or insert equipment.

[Assembly guide](../Game/Assembly.md) · [Generators and shafts](../Game/Shafts.md) · [Turbine trains](../Game/Parallel.md) · [Cooling](../Game/Cooling.md) · [Cycle diagrams](../Game/Diagrams.md) · [Engineering audit](<../Game/Engineering audit.md>)

## Files and architecture

- `Saved/Designs` contains Draft.json, Assemblies.json, Site.json and Trains.json as those features are used. Back up this folder to keep your projects. This edition has its own saves, separate from browser storage and the original Unreal prototype. Site transfers preserve cycle settings and rebuild the simplified site's default mechanical layout.
- **Export states** writes timestamped CSV files to `Saved/Exports`.
- Unreal renders both 3D environments, including instanced parts, lathed vessels, continuous swept pipe meshes, lighting and shadows. The parts catalogue, inspectors, pump curves, diagrams, editing logic and hit tests share code with the offline client through Unreal's embedded Chromium interface. The C++ thermodynamic solver runs as the shared WebAssembly build. The component geometry is representative, with simplified clearances and materials. Steam sprites and markers are overlays.
- For C++ changes close the game and use [Build Assembly Hall.cmd](<../Build Assembly Hall.cmd>). For interface changes run `python bundle.py` here and relaunch. Shared files live in `../Game/Preview`. The bundle script requires the current compiled `sim.wasm`. Changes to the portable solver require rebuilding that module first.
- For isolated checks run `python bundle.py --test`, then start this project with `-game -HallQA`. The test uses a separate `Saved/HallQA` directory, runs the shared hall regression suite and checks disk saves and CSV export. Check the Unreal log for **HALL REGRESSION pass** and **NATIVE SAVE pass**. The scene capture is in `Saved/Screenshots/WindowsEditor`.
