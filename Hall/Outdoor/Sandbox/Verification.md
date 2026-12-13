# Outdoor Works sandbox verification

[Guide](Guide.md) · [Station engineering](Dispatch.md) · [Model checks](Checks.json) · [Native runs](Native.json)

## Scope of the earlier editor tests

See the [Windows preview](https://github.com/sambisu85/Heatworks/releases) for the subsequent standalone build. The current Checks.json comes from the source checkout without personal drafts.

This cycle used the existing Unreal Engine 5.9 project, the Win64 Development editor in game mode, the embedded local controls and the C++ calculation engine compiled to WebAssembly. The 3D world renders in Unreal. Tests sent simulated pointer, wheel, key and button events through the live interface. Offscreen tests used the isolated OutdoorQA folder. The current sandbox was checked as a read-only copy, and the startup draft and nine utility source files were compared to their initial hashes. No utility campaign was started for testing.

Both **HeatworksHallEditor Win64 Development** and **HeatworksHall Win64 Shipping** compiled successfully. The build reported a missing optional Visual Studio editor-integration SDK and a dependency declaration warning from the engine's Fab plugin. The MSVC compiler and Windows SDK completed both builds. The Shipping receipt lists the production controls and all 17 gallery photos. The play shortcut still uses UnrealEditor with the game flag. Cooking a distributable, trusted signing, a standalone launch and testing on another computer remain separate work.

## Independent checks

The steam engine uses interpolated water properties. The [complete cycle comparison](Tests/verify_stations.py) independently calculates water and steam properties with [CoolProp HEOS](https://coolprop.org/fluid_properties/fluids/Water.html). It reconstructs the stage work and heater duties for the specific reference trains from the admission conditions, condenser pressure, efficiency assumptions and pressure and heat losses. It handles the moisture separator, reheat, parallel LP crossovers and hoods, independent expansion trains, an open feedwater mixer and Summit's closed heater with cascaded drain.

| Comparison | Result |
|---|---|
| [Gallery cycles](Cycles.json) | 16 single-unit designs × 3 climates × 4 thermal loads = 192 operating points. Maximum relative difference was 0.00505% for net MW, 0.00769% for rejected heat and 0.03452% for extraction fraction. |
| [Simple Rankine loops](HEOS.json) | Seven separate one-stage checks of the five reactor supplies, biomass and solar. Worst relative deviation across the measured outputs was about 0.00402%. |
| [Earlier reference problems](../Studio/verification.json) | 32 water states, 36 friction cases, nine coal cycles, four LP splits and four governed admission cases. |
| [Legacy plant checks](../Studio/regression.json) | Ten designs across 180 steady points, including 54 expected lockouts and 124 pinned routes. Maximum heat-balance residual was below 2 × 10⁻¹² MW. |
| Electrical | 3,922 assertions, 42 network points and 1,728 battery hours. |
| Heat and cooling | 5,647 assertions, including 1,296 solar heat profiles and all 112 row and column combinations for the configurable fan bank. |
| Station dispatch | 1,096 assertions, 81 operating mixes and 520 comparisons to exhaustive enumeration on small problems, half with a shared makeup constraint. |
| Site and camera | 90 road proposals, 576 water-budget previews and 8,640 camera samples. Checked legacy navigation at four sizes and inspected 24 equipment and gallery framing cases. |
| Views and diagrams | 155 steam charts, 30 liquid profiles, 52 machine captions and a 118-symbol, 234-line process schematic. |

These are software comparisons under specified boundary conditions. The full-cycle reference reuses source duty or imposed flow, the solved valve and pipe losses, backpressure, pump and generator efficiencies and non-feed auxiliary loads. A blocked weather case still has useful diagnostic state values. Actual plants can differ substantially from the game, especially at part load. The percentages above do not measure prediction error against real stations.

## Interactive runs and performance

Native Unreal checks included 1280 × 720, 1536 × 900, 1600 × 900, 1920 × 1080 and 2560 × 1440. [Native.json](Native.json) retains the run names, completion markers, viewport sizes and measured timings. The ten recorded runs produced 328 captures and 1,943 pass messages, including common startup tests repeated across runs. The record spans successive revisions during this cycle. Targeted reruns cover the last changes to placement and persistence.

- On the RTX 5070 system, a **92-machine, eight-unit** test delivered 4,336.83 MW in the model. The full station remained operable after changing the active unit through all eight blocks. The trial returned the original serialized assembly.
- The 2560 × 1440 offscreen benchmark orbited that plant for about 12 seconds. Across three complete 480-frame Unreal intervals, median frame time was 6.52–6.56 ms and p95 was 7.22–7.25 ms. Camera updates were about 60 Hz with a 16.7 ms median and 18.2 ms p95. The normal game has a 75 fps cap.
- The 1600 × 900 reference test recorded a 2.4 ms median solve and 4.3 ms median reused redraw. Opening the eight-unit editing scene took about 0.63 s in that run. Loading assets, generating new geometry, dispatch searches and captures can interrupt smooth motion. Offscreen benchmark results do not guarantee those rates in a normal window.
- The 1536 × 900 save test submitted a multi-unit copy, verified its serialized contents directly from the QA folder and opened the four units through the assembly library. An unknown entry survived a subsequent save, the name stayed reserved and the editor blocked writes to a malformed library.
- Cross-unit contact testing used two individually operable plants with a deliberately crossing line. The station rejected both units. The path tool repaired the collision, the station admitted both, and undo restored the crossing.
- The largest uploads use simplified placement previews and a per-layer geometry budget. Very dense stations can lose small secondary details. Campus switching, site visibility and custom piping deserve further stress testing on other GPUs.

![Eight-unit stress scene](Gallery/Extended.png)

## Reproduce the model checks

From **F:/Heatworks/Hall** on this development machine run the following commands in PowerShell. Rebuild controls after changes to the sources. Recompile the solver with **Outdoor/solver.cmd** first if its C++ inputs change.

```powershell
python bundle.py --outdoor
python Outdoor/Sandbox/Tests/check_release.py --draft
python windows_release.py check
```

The optional draft flag reads the local design and verifies the file digest afterward. The checker uses Node, Python and the local CoolProp installation. The native report script reads the retained test logs from the development machine. It does not start the game or rerun their interactions. Fixtures in [Tests](Tests/) are compiled only for the dedicated test page.
