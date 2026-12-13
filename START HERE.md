# Heatworks | Outdoor Works

## Play now

**[Launch Outdoor Works](<Play Outdoor.cmd>)** runs the latest Unreal 5.9 sandbox. Use **Plans → Station gallery** to try 17 plant designs. Start with **Northbank → Run station** or **Lakeshore → Tour**. **?** opens the sandbox guide.

[Outdoor guide](Hall/Outdoor/Sandbox/Guide.md) · [Measured results](Hall/Outdoor/Sandbox/Verification.md)

## Earlier editions

**Unreal 5.9** · [Play Assembly Hall](<Play Assembly Hall.cmd>) opens the 3D sandbox and workshops. Choose **Test plant** or pick a machine and select **Focus** to inspect it. [Read the Unreal guide](Hall/README.md).

[Play River Bend](<Play Unreal.cmd>) opens the earlier outdoor prototype with keyboard controls. [See those controls](#unreal-engine-59-on-this-pc).

**Browser** · The original offline edition has its own saved projects.

Open [Play Heatworks.html](<Play Heatworks.html>) in Chrome or Edge with WebGL enabled. The page runs locally. It embeds its 3D renderer, license, and compiled C++ model. No server, setup or internet connection is needed.

The **3D Assembly Hall** opens first. Click **Test plant** to run the starter build, or **Empty floor** to build your own. Drag components from the rack. Click a highlighted socket to attach a new component. Use **Connect** to join ports and shafts and **Move** to select a pipe and insert equipment. Click the project name to load coal, nuclear, combined-cycle, geothermal or twin-train examples. **Save as** keeps independent local copies.

**Try the Pump workshop.** Open the assembly name menu and choose **Pump redundancy**. Click **Pump workshop**, trip P1 and watch P3 take over. Select a cooling or feed pump in your own working design to edit curves, change speed and stages, add parallel units or test suction conditions.

[Pump guide](Game/Pumps.md) · [3D pump bank](<Pump bank.png>) · [Workshop screenshot](<Pump workshop.png>) · [Outage example](<Pump outage.png>)

**Cooling water now has two paths.** Select a wet tower, hybrid tower or river intake and choose **Connect cooling loop** to add the CW pump and lines. Select the pump to change the motor limit or efficiency. Existing connected drafts get the new loop when opened. The air cooler uses fans alone.

[See the cooling loop](<Cooling loop.png>) · [Cooling assumptions](Game/Cooling.md)

**Generators are required in the hall.** In an older draft, use **Connect** to join gold sockets on adjacent turbine ends, then select an end turbine and click **Attach generator**. Repeat for each independent shaft. Select **Coal steam** from the project menu to load the new starter layout. Use **Save as** first to keep your own version.

[Generator and piping guide](Game/Shafts.md) · [Generator screenshot](<Generator.png>) · [Build a plant step by step](Game/Assembly.md) · [See the hall](<Assembly hall.png>) · [View live test results](<Assembly test.png>)

## Original site and contracts

Choose **Site view** to return to the outdoor site. The remaining site controls below also work alongside the new hall. Use **3D Assembly** to return to your draft.

1. Use the selected **Pipe** tool. Click **Feed pump**, then **Boiler** to close the return line.
2. Change **Heater train** in Design. **Open** clears 180 MW. Compare the other trains in Finance.
3. Select **Compare cooling systems** to see six choices. **Finance → Inspect house loads** shows the electricity used inside the station. Commission when the Site checks pass. Try **Dry summer** or **Clear for free build** under Site.
4. Drag to orbit, Shift-drag to pan, use the wheel to zoom and Home to reset the camera. The 1–9 keys select tools. Z undoes the previous edit. Place the same tool on a new tile to move that machine. Click two connected machines with Pipe to disconnect them.
5. Save and Load use one local browser slot for this file. Clearing browser data or moving the file can make that save unavailable.

## Parallel trains and blade rows

Open **Design → Build turbine & heaters**. Choose **+ Parallel train** and change B's steam percentage. Train A receives the rest. Click **Rows** beside a section to add and configure stators and rotors. **Finance → Turbines & reheat** shows incremental hardware costs. For retrofits, select what is already installed. Use Site view for these controls in either Assembly Hall edition.

[Reproduce a two-train example](Game/Parallel.md) · [Workshop screenshot](<Parallel trains.png>) · [Chart for train B](<Branch chart.png>) · [Hardware costs](<Train costs.png>)

## Design a custom steam train

Open **Design → Build turbine & heaters**. Split a section with **+**. Select its turbine in the diagram and add a heater. Change pressures, efficiency, reheat, bleed sources, drain destinations and heater order. Use **Save copy** to keep several named trains and **Apply design** to use one on the site. The **Train library** includes an editable double-reheat coal example.

[Workshop guide and verification](Game/Workshop.md) · [See the editor](<Steam workshop.png>) · [See a custom chart](<Custom chart.png>)

## Try a design that fails

Open **Test → Troubleshoot a failed start**. Read the faults, dismiss the report, then change Pump head and Exhaust target to Auto and Sink capacity to Design + 15%. Start the plant again. You can also add an extra connection, save the failed layout, then reconnect the intended route.

**Sandbox** on the Test tab waives the power target, profit test and budget. Water and equipment limits still apply. Try **Heat & power · two casings** and **Backpressure · single casing** for two ways to trade electrical output for useful heat. Press F in Unreal to open its test menu.

[Read the engineering audit](<Game/Engineering audit.md>) · [See a failed start](<Start diagnostics.png>) · [See heat and power results](<Heat and power.png>)

## Explore the thermodynamic cycle

Click **Cycle charts** at the top. Switch between T–s, h–s and p–h. Select a numbered state or hover over a curve to see its properties. **Export states** writes the selected plant's state table as a CSV.

Try **Coal → Subcritical** with one Open heater. Click **Pin reference** and change **Steam class** to **Supercritical** or **Ultra-supercritical**. Watch the heating path clear the saturation dome. Compare power, efficiency and cost against the dashed reference. Chart controls change the design. **Undo** restores the last edit. Older saves start with subcritical coal and the revised class-specific construction estimate.

[View the chart comparison](<Cycle comparison 0.6.png>) • [Read about steam conditions, costs and tests](Game/Diagrams.md)

## Try the other heat sources

Choose **Design → Heat source** for Nuclear, Natural gas or Geothermal. **Retrofit** assumes your selected plant already exists. **New build** finances the entire installation. In **Finance**, set run time to 85% and choose a power sale price. The standard cost per MWh gives the break-even price for construction. Try $180/MWh to test all four new builds with the middle fuel tier and a wet tower. This is an illustrative scenario.

**Compare new plants** forecasts different plant sizes at the current operating settings. **Build** selects one and includes construction costs. Nuclear adds a moisture separator and 258 °C reheat. Gas includes a combustion turbine and heat recovery steam generator. Geothermal flashes hot brine and automatically removes reheat and feedwater heaters. Connect **Reinjection** to **Wellfield** for the return line. Undo restores the prior design.

[Read the source benchmarks, formulas and worked comparison](Game/Sources.md) or [view the comparison screenshot](<Plant comparison 0.6.png>). The river example below uses the coal site. Intake flow and water allowances change for other plant sizes.

## Direct river cooling

Choose **Design → Heat sink → Direct river**. A pump house replaces the cooling tower. The blue pipe carries river water from a screened intake to the condenser. The orange pipe returns warmer water at a separate outfall. The river water stays separate from the steam circuit. The cooling pipe tool connects the two water lines as one route. Move Cooling nearer the eastern bank to reduce pipe length and pumping head. The Unreal source uses the settings River 8, River 6 and River 10 in its Cooling control.

Try mild weather with one open heater and 8 m³/s. Then test 6 m³/s and 10 m³/s, and check the Site tab. A slow flow can overheat the discharge while a high flow can exceed the withdrawal allowance. Water withdrawal and site consumption are separate. The lab assumes all water returns and omits downstream evaporation. [EIA cooling overview](https://www.eia.gov/TODAYinEnergy/detail.php?id=3950)

The game assigns cold / mild / hot intake temperatures of 8 / 18 / 27 °C and withdrawal ceilings of 11 / 9 / 7 m³/s. A maximum 10 °C rise and 34 °C outfall apply. These are fictional contract limits. At each pressure point the solver computes the temperature rise as rejected MW ÷ (4.18 × intake m³/s) and requires at least 6 K between the condensing steam and warm water. Violations prevent commissioning.

## Cooling economics and house loads

See [Cooling costs and house power](Game/Cooling.md) for the published benchmarks, adjustments and calculation details. In the standalone comparison, **Use** selects a cooling choice. The two alternative cost cases show the effect of a costly new intake or keeping an existing wet tower. They do not modify the actual design. In the Unreal source, the two top-left buttons change source and investment. Use B to change coal steam class. Hold T, H or P for cycle charts. Hold V for a full-plant comparison. Holding C shows the six new-system forecasts and the active electrical breakdown.

The coal retrofit mission prices a complete replacement cooling system. Its $50M upgrade budget includes cooling, heaters and extended routes. A $65/MWh electricity tariff is selected by default. Older saved designs keep their selected prices and are re-evaluated with the new model when loaded. Power targets are 180 MW in mild or cold weather and 175 MW in a heatwave. For Dry summer try Hybrid with Open + 1 LP.

The Finance tab shows station O&M once, with a separate breakdown for upkeep and purchased makeup water. Gross power minus electrical demand and losses determines net efficiency, heat rate, revenue and the commissioning check. The cost of foregone sales from house power is already in the lower grid revenue. The on-site route length shown next to commissioning excludes the separate river intake and outfall piping.

## Unreal Engine 5.9 on this PC

Run **Play Unreal.cmd** for the River Bend outdoor site. Use **Build Unreal.cmd** after changing the C++ source. Close the game before rebuilding. The scripts use the Win64 Development Editor target and run UnrealEditor with `-game`. A separate packaged release is still planned.

1. With **Connect** selected, click **Feed pump** and then **Boiler**. Left-click **Heaters** once to choose **Open** and try **Commission**. Right-click reverses a setting.
2. Press **F** for diagnostics and sandbox rules. Hold **T**, **H** or **P** for cycle plots, **C** for cooling and house loads, or **V** for plant costs. Use **Q/E** to orbit, **W/S** to tilt and the mouse wheel to zoom.
3. Choose **Example** for a connected station or **Clear** to build a new one. Unreal uses its own save under `Game\Saved`. Open **Play Assembly Hall.cmd** for the sandbox and detailed workshops.

### Verified starter run

With the coal retrofit, mild weather and wet tower, closing the return line gave 169.30 MW net. Adding one open heater brought the plant online at 180.20 MW net. The in-game upgrade estimate increased from $11.05 million to $18.83 million. The commissioned plant showed 192.81 MW gross, 12.61 MW of house loads, 42.92% cycle efficiency and 36.04% net efficiency. These are simulation results for this scenario.

The engine files live in `F:\Epic Games\UE_5.9`. Epic tracks the original path under `%USERPROFILE%\Epic Games` through a Windows directory junction. Keep the junction and F drive available for launcher updates. The launch scripts also direct the local derived data cache to F.

The C++ toolchain uses Visual Studio 2026 Build Tools, MSVC 14.50, Windows SDK 26100 and .NET Framework 4.8 SDK. The main tools are under `F:\Heatworks\Tools`. Windows keeps some shared SDK and installer components on C. A full Visual Studio IDE is optional for this workflow.

[Install Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/install-unreal-engine) • [UE 5.9 platform requirements](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes) • [Visual Studio command-line options](https://learn.microsoft.com/en-us/visualstudio/install/command-line-parameter-examples-for-installation).

## Project and verification

- **Game/Heatworks.uproject** contains a C++ game module, runtime-generated 3D station, controls and HUD. The project uses the engine Entry map. Press Play to spawn the station. No external art pack is required.
- **Game/Source/Heatworks/Station.cpp** is the shared portable C++ solver. Custom trains solve from a water property mesh. The standard model includes 10,988 single- and two-casing paths, 9,600 non-coal IF97 paths, 9,216 supercritical and ultra-supercritical coal paths, and 4,608 original coal paths from the companion Rankine lab. The generated data is already in the project. The optional regeneration command is `python Tools/import_cycle.py "path to Cycle Lab.html"` from Game.
- **Game/Preview** is a distinct Three.js client, using the same C++ solver compiled to WebAssembly with Zig 0.15.2. Three.js r160 is bundled under its MIT license. The browser includes a guided intro, two scenarios, automatic routed pipes, a dispatch report and animated flows. The Unreal hall shares the control code and solver with this client. It uses Unreal for world rendering and keeps separate saves.
- **Game/Tools/rebuild_preview.cmd** rebuilds the preview using the verified portable Zig compiler on F:, Python and Node. **Tools/test_solver.js** checks energy, auxiliary power and cash balances across the original 746,496 coal combinations and 127,872 four-source cases. **Tools/test_diagrams.js** checks another 29,280 cases including all three coal classes. **Tools/test_audit.js** checks piping, equipment faults and heat recovery. **Tools/test_train.js** checks the custom workshop. **Tools/test_parallel.js** covers shared flows, blade rows and hardware pricing. **Tools/test_play.js** is for injection into a separate test copy with an isolated browser profile, as it exercises the save slot.
- Browser testing covered both contracts, save/load, empty-site construction, disconnection through removal, undo and the finance panel. The Windows C++ solver test ran 1,306,368 cases. Of those, 166,735 met the contract requirements.

## Boundaries

This build models coal, pressurized-water nuclear, combined-cycle natural gas and single-flash geothermal. The browser workshop supports up to three independent parallel paths with a common steam supply and exhaust pressure. Each has 1–16 sections across three turbine groups and 0–12 heaters. Each section accepts up to eight stator-rotor pairs. A failed layout can still show a conditional forecast for its intended train. Commissioning requires a working circuit, feasible equipment settings and compliance with scenario water limits. Contracts add commercial checks.

The calculation is steady state. Backpressure follows weather and cooling bins. Cooling costs and auxiliary loads combine published benchmarks with simplified sizing, routing and operating assumptions. The original outdoor site allows one of each major machine and automatically routes pipes without clearance checks. Heater packages are mounted on the feed pump. Additional cycles, blade geometry, arbitrary networks, dynamic startup, long-term dispatch, final assets and a packaged Unreal release remain future work.

The original design plan and economic assumptions are in the accompanying Heatworks PDF. The forecast includes 2023-dollar coal and nonfuel operating costs, heater upkeep and capital recovery. Reference costs are scenario estimates, not vendor offers.
