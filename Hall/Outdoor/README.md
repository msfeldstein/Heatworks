# Heatworks   /   Outdoor Works

Launch **F:\Heatworks\Play Outdoor.cmd**. The Unreal editor runs in game mode. A cold start may take several minutes. For the previous indoor version use **Play Assembly Hall.cmd**.

## Utility career

Choose **Utility career** to run Alder Valley for twelve months. Begin with Riverbend, expand to five stations, bid on power contracts, reinforce the network and operate your own peak shifts. Open **Stations** to edit a leased plant in 3D. Career checkpoints are independent of the sandbox.

See the [player guide](Utility%20Career.md) for dispatch rules, storage, annual targets and saves. Run `node Outdoor/test_utility.cjs` for settlement and checkpoint tests. Bundle with `python bundle.py --outdoor --test --career-tests --shift-tests` for the combined Unreal QA run. Use the isolated launch below. The career script writes only to the QA slots, simulates both winning and insolvent years and records views 49–61. Running it twice also checks cross-process recovery of the June checkpoint. Success ends with `OUTDOOR UTILITY DONE`.

## Control room

Open **Control room** beside **Test plant**. Start with **North Fork** for a hybrid tower and two duty pumps plus an automatic spare, or choose **My assembly** to operate a working design. Clear **Include equipment failures** to practice dispatch with weather changes alone.

1. Press **Start shift**. The 06:00–14:00 shift takes about four minutes at 1×. Use Space to pause the clock. The camera, live machinery and controls still work while paused.
2. Follow the dashed grid order. Use the forecast button to ramp early. It sets heat immediately as a command, and the plant moves five percentage points toward it per five simulated minutes. Trim heat with **+** and **−**. A percentage of heat input can give a different percentage of net export because auxiliaries and cooling conditions vary.
3. Watch for weather and equipment alarms. One crew can work on one incident at a time. Send the crew and resume for repairs to progress. Automatic standby pumps can maintain export. A trip latches the unit offline until the solver allows a restart and you choose **Reconnect grid**. Try a lower heat input after losing fans or **Auto** for an unattainable vacuum. The restart suggestion estimates available airflow, then checks the new setting with the solver.
4. Stay within 5% of the original full-load net MW on either side of the order for at least 80% of intervals. Lose at most 15 minutes. The score separately awards 55 points for tracking (linear loss up to 20% of full load per interval), 25 for uptime and 20 for energy delivered.
5. Review the report, replay, or return to the assembly. Escape opens the exit prompt. Shifts use a temporary copy. Leaving discards progress and restores the original plant, selection and camera. The shift has no autosave.

### Operating model

Each five-minute interval settles the previous solved operating point, then applies the next controls and events. Heat, available steam, gas turbine generation and geothermal brine scale with load at fixed source conditions. The solver reevaluates the train, pump curves, fan availability, cooling, house demand and fuel at each changed point. The 55–100% range, uniform ramp, instant restart, weather presets, tariff multipliers, failure timing and repair durations are game assumptions. The model omits startup energy, detailed thermal transients, source-specific ramp constraints and repair expenses.

Only delivered MWh up to the order earn the assembly tariff times the scheduled multiplier. Operating margin deducts fuel and O&M including water. Annual costs are allocated over the scenario's operating hours. Offline intervals accrue fixed O&M with zero sales, fuel and variable costs. Capital recovery is excluded from shift margin.

For checks, run `node Outdoor/test_shift.cjs` and `python bundle.py --outdoor --test --shift-tests` from Hall. The isolated Unreal QA launch runs the shift checks, logs `OUTDOOR SHIFT DONE` on success and saves views 41–46 with the interface. Allow enough time for the full test sequence when using benchmark mode.

## Equipment gallery

Open [Equipment gallery](../../Equipment%20gallery.html) for the 30 Unreal renders grouped by family. Click a view to enlarge it and use the arrow keys to step through the group. In Outdoor Works, click a placed item and choose **Inspect alone**. Orbit or zoom in, then press **Esc** to return to the plant. This mode leaves connections and the operating calculation intact.

- **Cooling** includes natural draft, mechanical draft (the wet tower cell option), hybrid, dry and once-through river cooling. The concrete tower uses the [Hendrina reference dimensions](https://www.eskom.co.za/heritage/history-in-decades/escom-1963-1972/hendrina-power-station/). Its 116 m shell has a 51.3 m throat and 57 m lip. The base diameter is 80 m. The other arrangements draw on [Marley tower hardware](https://spxcooling.com/wp-content/uploads/M92-1315.pdf), [SPG dry cooling](https://spgdrycooling.com/products/air-cooled-condensers/) and [Evoqua intake screens](https://www.evoqua.com/siteassets/documents/products/filtration/ep-fish-lc.pdf). The dry cooler retains the game's single simplified cooling connection.
- **Heat supply** includes the boiler, American PWR, gas turbine with heat recovery and geothermal field. The steelwork, drums, separators and other details are representative. See the [Babcock & Wilcox product catalog](https://www.babcock.com/assets/PDF-Downloads/General-Company-Overview/E101-3126-BW-Product-Catalog-English-Babcock-Wilcox.pdf#page=7), [GE Vernova heat recovery designs](https://www.gevernova.com/gas-power/products/hrsg) and [DOE geothermal overview](https://www.energy.gov/sites/prod/files/GeothermalEnergyDevelopmentOverview_Presentation.pdf#page=17).
- **Turbine train** includes the HP, IP and LP casings, reheater and generator. **Show Blade rows** displays one through eight configured blade pairs. An empty row editor gives seven HP, six IP or five LP example pairs. Both sides of the LP display mirror the same path. Blade shapes, reaction angles, generator windings and reheater coils are illustrative.
- **Water systems** includes the condenser, feed and circulating water pumps, pump banks and both heaters. **Show Tube banks** lifts the condenser shell independently of the whole-plant Cut control.

The equipment envelopes are approximate. Small fittings and metalwork can extend beyond them. The rotating meshes add no separate cost. The cooling control and pump dispatch determine their electrical loads.

## One HP turbine feeding multiple LP turbines

Open the project name and choose **One HP → two LPs**. The example has one HP casing, one extraction to the heater, two LP casings on the same shaft and one generator. Select an LP and change **Steam share %**. The remaining casings divide the balance in proportion to their previous shares. **Equalize shares** restores equal flow.

- To build manually, use **Connect** to connect one HP, IP or reheater outlet to each LP inlet. Reuse that same outlet for the next connection. Connect every LP exhaust to the same condenser inlet for that train. Clicking a connected pair again removes only that branch.
- For a shortcut, select the upstream machine or an existing terminal LP and click **Add parallel LP**. It creates another LP and a separate generator in a free bay. Reconnect the shaft if you prefer a common generator. Each connected shaft must have exactly one generator, with adequate capacity.
- Leave the parallel train count unchanged. This arrangement shares one heat source path, upstream extraction system and feedwater return. A train can end in up to 16 parallel LP casings. Intermediate expansion, reheating and feedwater extraction belong upstream of this terminal bank. Incomplete or crossed exhausts can be saved but will block startup.
- Parallel LPs see the same inlet state and backpressure. Each casing has independent blade rows or efficiency. The solver splits available steam after upstream deductions, calculates individual work and combines exhaust enthalpies by mass for the condenser. The chart shows the equivalent expansion to the mixed exhaust state. The inspector, P&ID and flow animation use per-casing rates. Flow shares are user commands. The model assumes an ideal header and does not solve a pressure-drop network between LPs.
- Equipment pricing uses the existing incremental casing and blade-pair allowances. Coincident runs within a shared header count once toward installed pipe length. **Save as** preserves the full assembly. **Copy design to site** uses a single equivalent final expansion at the current pressure, rounded to the tile editor's efficiency precision. Individual LP settings and their separate charges stay in Outdoor Works.

[See the split example in Unreal](Views/SharedLP.png). For regression testing use `python bundle.py --outdoor --test --lp-tests` in Hall with the outdoor solver built, followed by the isolated native QA launch.

## Running equipment

Select **Test plant** on a valid assembly. Select a pump, turbine or generator and choose **Inspect alone**, then open the section. The same start and stop control works in inspection. The shaft keeps its angle when switching views. After stopping, watch the rotors coast. A pump bank shows each rotating motor fan and coupling. Single pumps also have impeller sections.

- All machines coupled to one generator share an animation clock. Discs and blades rotate with the shaft. The fixed vanes and stator remain stationary. Rotating stripes on the couplings and shrouds help show the motion.
- The **Pump workshop** speed percentage scales the displayed pump speed. Only dispatched units with positive flow turn. Apply a pump trip while online to see the standby transition. If the remaining units cannot satisfy the hydraulic checks, the plant stops.
- Select a six-cell wet tower, hybrid tower or dry cooler to see the fan controls. Click any numbered fan to isolate it. Click it again to return it to automatic or use **Restore all fans**. Automatic staging can leave fans idle. An isolated fan has a red hub. The plant trips if the remaining fans cannot provide the requested airflow. Restore enough cells and choose **Test plant** again.
- Rotation is slowed for visibility. Display speeds, acceleration and coast times are illustrative. The power and heat balances are steady-state values. Spin-up, coast-down, torque and grid synchronization are not simulated in the balances.

### Steam and feedwater in operation

Choose **Test plant** on a working layout. The moving highlights on steam, feedwater, extraction and drain lines follow each pipe from its outlet to the next inlet. Select a line to see the mass flow in kg/s. **Inspect alone** opens a single machine. Choose its section button, then use **Hide flow paths** to see the moving hardware on its own. Starting or stopping during inspection leaves the section open.

- **Gold** follows steam through the turbine train and reheater. The LP rotor splits the visible stream into two paths. **Red** marks extraction steam to the heaters.
- **Blue** follows condensate and feedwater. In the open heater, **Tray detail** shows spray falling against rising extraction steam. **Fit section** brings the storage tank back into view. In a closed heater the blue streams enter the lower channel and follow representative U-bends to the upper channel.
- **Violet** represents drain flow from the shell side of the closed heater, including any cascaded drains. An omitted drain line still returns to the hotwell in the solver. No external pipe is drawn for that implicit return.

Flow paths show direction, with relative speed and brightness scaled by solved mass flow. They use illustrative streamlines, slow motion and a reduced number of tubes. The visualization does not compute local velocities, turbulence, valve timing or liquid levels. Hiding paths leaves both the steady-state balance and rotating equipment unchanged.

**Unreal captures** · [Pipework](Views/FlowPlant.png) · [Crossover](Views/FlowCrossover.png) · [HP](Views/FlowHP.png) · [IP](Views/FlowIP.png) · [LP](Views/FlowLP.png) · [Reheater](Views/FlowReheat.png) · [Feed pump](Views/FlowFeed.png) · [Condenser](Views/FlowCondenser.png) · [Open heater](Views/FlowOpen.png) · [Spray trays](Views/FlowSpray.png) · [Closed heater](Views/FlowClosed.png)

From Hall, run `node Outdoor/test_streams.cjs` for the mass balance checks and `python bundle.py --outdoor --test --stream-tests` for the native QA sequence on frames 29–40. Rebuild the flow material using `Outdoor/process_finish.py` in the Unreal Python commandlet.

### Cooling in operation

Choose **Test plant**, select a wet or hybrid tower, and open **Inspect alone**. **Plume view** leaves space above the outlet for rising mist. **Basin view** looks through the supports or louvers at the falling water. The natural-draft tower emits across its open rim. The mechanical and hybrid towers only emit over operating cells. Cold weather increases visible mist. The hybrid plume dissipates more quickly. Stop a fan or the plant to see the last vapor drift away.

On the plant, moving bands on teal and coral pipes indicate cold supply and warm return. Select the condenser and choose **Inspect alone** and **Show Tube banks** to follow both passes. The band speed uses delivered cooling-pump flow divided by equivalent pipe area. The representative tubes use that same display speed. River channels show inward current at the screens and outward current at the discharge. Dry cooling has fan animation without water effects.

**Unreal captures** · [Natural draft](Views/RunningPlume.png) · [Basin](Views/RunningBasin.png) · [Mechanical draft](Views/RunningCells.png) · [Hybrid](Views/RunningHybrid.png) · [River running](Views/RunningRiver.png) · [River stopped](Views/RunningRiverStopped.png) · [Tube banks](Views/RunningTubes.png) · [Pipe loop](Views/RunningLoop.png)

These effects visualize the existing calculation. Foam, wind drift, plume density, and how quickly the water settles are illustrative. They do not predict atmospheric dispersion, local fluid velocities or water quality.

For the isolated Unreal render test, run `python bundle.py --outdoor --test --cooling-tests` from Hall and use the QA launch below. The sequence exercises all five cooling configurations and captures frames 31 through 40. To rebuild the material assets, run the Unreal Python commandlet with `Outdoor/cooling_finish.py` before rebuilding the native game.

### Cooling control assumptions

The airflow command is the ratio of solved heat rejection to cooling rating multiplied by 0.81 in mild weather, 0.62 in cold weather and 0.96 in a heatwave. Automatic staging starts enough identical fans to target at most 87% speed, allowing operation up to 100% when needed. These are game assumptions. The baseline electrical estimate remains calibrated to the station's existing cooling model. When fewer fans must supply the same airflow, aggregate power scales by the square of the ratio of scheduled to available running fan counts. This follows the idealized [DOE fan laws](https://www.energy.gov/sites/default/files/2014/05/f16/fan_sourcebook.pdf#page=22). A capacity shortfall caps each fan at full speed and blocks operation. Available airflow is a feasibility check and does not recalculate a degraded condenser pressure.

Run the isolated motion checks with `python bundle.py --outdoor --test --motion-tests` from the Hall directory and the native QA launch below. It uses screenshot numbers 31 through 40 and separate QA storage.

## Navigate the assembly

- **Orbit (O)** is the default. Hold the left button over a machine or pipe and drag to swing around the point marked by a small ring. Drag on empty space to orbit the view centre. Click without dragging to select.
- **Middle or right drag** slides the view left, right, up and down. At very close range the camera gives the drag extra travel. Hold **Shift** with middle or right drag for four times the speed. Shift + left drag also pans.
- **Roll the wheel** over a detail to zoom toward it. **F** frames your selection, and **Home** fits the whole plant.
- **Ctrl + left drag** repositions a machine. **Move (1)** makes ordinary left drags reposition machines until you return to Orbit. Dragging new parts from the rack and wiring ports still work directly.
- **Walk** uses first-person controls. Left drag looks around and middle drag moves along the ground. Press **Esc** to return to the turbine deck.

## Try the site

1. **Home** frames the current station. **Plot** shows all 600 × 400 m. **Valley** gives a low aerial view across the site toward the river. Drag to orbit or choose **Home** to get back to your equipment. **Grid** shows 5 m spacing and heavier 25 m lines. Snap uses 0.5 m steps. **G** switches to 0.05 m placement and turns off port snapping.
2. **Unit** frames the turbine train. Double-click a part or use **Focus**. Select a turbine, generator, condenser, pump or feedwater heater and click **Inspect alone** for an unobstructed orbit. **Esc** restores the plant. Open **Outdoor tour.html** and drag the slider in the deck, tube bundle or ground-level views to compare both versions. **Bldg** toggles the cladding around the machine hall. **Cut** hides the LP casing and connected lines, and opens the condenser. Tube groups are illustrative.
3. **Walk** starts near the selected equipment at 1.72 m eye height. Use WASD and drag to look. **Esc** returns to the turbine view. This inspection camera passes through geometry.
4. Drag equipment from the left rack, **R** rotates it and **Q/E** changes the base elevation in metres. Try putting the LP at 12 m on the same centre as a ground-level condenser. Connect the downward exhaust to the neck. Click a shaft end to attach machinery. Use the level and dimensions in the inspector to check the fit.
5. Choose the wet tower and switch **Tower form**. Compare fan draw and pump head. Select the CW pump to switch between elevated and buried mains. Dashes trace underground routes. Move the tower farther from the pump, select the CW pump and check the line head, NPSH and input power. Check **Plant settings** for the extra piping allowance. **Test plant** runs startup checks.
6. The project name opens the library. **Import Hall draft** reads a copy of your last indoor draft. Save the current outdoor design with **Save as** first to keep both versions. Import rearranges major equipment and doubles indoor coordinates for smaller parts. Check overlaps, shafts and pump curves. Ctrl+Z undoes the conversion. The original draft stays in Hall\Saved\Designs. Outdoor work saves in Hall\Saved\OutdoorDesigns. **Site view** is the separate simplified tile model.

## Scope and assumptions

See **Outdoor plant plan.html** in the Heatworks directory for the reference drawings, source links, scale comparisons and reasoning. Local dimensions in model.js are length × width × height in metres. The renderer maps 1 m to 100 Unreal centimetres.

- The natural draft tower uses the Hendrina reference shape, 116 m tall with an 80 m inlet, 51.3 m throat and 57 m rim. Its role as a shared sink is simplified. The alternative is a six-cell mechanical draft bank. Both use the same wet thermal and capital basis. Natural draft omits the wet fan load.
- The 14 × 9 × 11 m condenser is a proposed envelope around a roughly 10 m tube run. The 12 m deck leaves 1 m to the LP exhaust. Tube clearance is an advisory check along the positive local X axis. Other station envelopes, access steel and dimensions are representative. Sources use different structures. There is no automatic resizing of entire buildings to match duty.
- The outdoor model uses centreline lengths and excludes mechanical shafts. An assumed 260 m allowance is spread proportionately across services. The illustrative incremental costs per metre are $8,000 for steam, $3,500 for water, $1,800 for bleed, $1,400 for drains, $5,500 for air links and $5,000 for 2 m cooling mains scaled with equivalent diameter. They are game balancing assumptions, separate from the existing plant cost data.
- The cooling loop uses equivalent circular bores. Straight-run Darcy loss uses an assumed friction factor of 0.017. Fittings add a loss coefficient of 0.3 per equivalent right angle. Automatic sizing first deducts a reference 200 m and six bends, capped at 25% of the reference head. Static head stays in the pump system settings. The suction leg also reduces NPSH available. Pump workshop losses are separate from automatic routed losses. No blanket electrical penalty is applied for extra pipe. Full pressure-drop models for steam and feed lines are outside this build.
- Switchyard, roads, crew, river and turbine cladding are scenery. A river intake need not touch the bank. Above-grade equipment may be placed over roads. The turbine building is an inspection overlay with no collision, cost or automatic pipe penetrations.

## Rebuilding

Run **Build Outdoor.cmd** with Unreal closed to rebuild the outdoor WASM, controls and native game module. The outdoor overlay in build.py reuses the Assembly Hall controls and checks its integration points at bundle time. For an isolated test page run `python Hall\bundle.py --outdoor --test` with the outdoor solver built. Launch the game with `-Outdoor -HallQA -RenderOffscreen -unattended` for the isolated QA storage and scene renders.

### Regenerate the rack gallery

From the Hall directory, use `python bundle.py --outdoor --test --rack-shots` and run the native QA launch at 1920 by 1080 with `-abslog=F:\Heatworks\Setup\RackFinal.log`. Allow enough time for the regression checks and 30 views to finish. Run `python Outdoor/publish_rack.py RackFinal.log` to verify and publish the captures. The gallery references the images in `Hall/Outdoor/Views` relative to its location at the root of Heatworks. The playable launcher uses the regular controls, which contain no automated photo sequence.

## Equipment artwork

The HP and IP castings, LP exhaust hoods, generator and surface condenser are original representative designs. Axial sections, fasteners and finish parameters are in `Outdoor/sections.py`. It generates native profile tables and matching picking geometry as part of the outdoor bundle. `Outdoor/train.js` assembles the machines. The shell cutaway groups the thousands of tubes into a smaller visual sample. Hardware details do not independently change the thermodynamic or cost models. Detail density drops for large builds.

The outdoor material asset is `Content/Heatworks/M_EquipmentFinish.uasset`. It uses procedural world-space surface variation, individual roughness and metallic values, and approximate reflected sky fill. To regenerate it after editing `Outdoor/finish.py` or `Outdoor/metal.usf`, use UnrealEditor-Cmd with the Hall project and `-run=pythonscript -script=F:\Heatworks\Hall\Outdoor\finish.py -AllowCommandletRendering -RenderOffscreen -unattended -NoP4`. Run `node Outdoor/test_models.cjs` from Hall after bundling for the standalone geometry checks.

## Pumps and feedwater heaters

Select **Inspect alone** on a single pump or heater. The section button reveals a feed pump impeller stack, circulating pump impeller, spray trays or U-tubes. Closing the section restores the casing. The pump workshop controls the number of impellers in the single feed pump. An unconfigured pump without a solved duty displays a six-stage example. This section view leaves the calculation and connections intact.

Parallel banks use compact vertical units with common suction and delivery headers on the existing skid. Count the white ticks to identify each unit. Teal shows a selected pump at the calculated duty, amber shows an available standby, gray marks idle or isolated units and red marks a trip. The indicator follows hydraulic dispatch even before Test plant is clicked. The gauges and sight glasses are illustrative. Cutaway internals are representative, with fewer tubes and trays than an industrial vessel. These visual changes do not change the station solver, dimensions, connections or costs.

**Pumps and heaters.html** contains nine renders from the game. The models in Outdoor/water.js reuse the materials and tools from Outdoor/train.js. To capture the water gallery instead of the usual tour in automated QA, run python bundle.py --outdoor --test --water-shots from Hall and use the same offscreen QA launch. The standard game does not contain the automated tests.

## Process schematic

Click **P&ID** in the Outdoor Works top bar or press **P**. The full-screen drawing uses the placed machines and their connections. It also works for incomplete, stopped or failed plants. Select an equipment symbol, a line or an entry in the index. **Locate in 3D** returns to the associated machine or line. **Back to 3D** leaves the original selection and camera in place. **Esc** clears a selection, then closes the drawing.

- Drag the background to pan. Zoom around the pointer with the wheel or use the zoom buttons. **Home** or **Fit** frames the drawing. The index searches equipment names and tags. Selecting an entry in the index zooms to it.
- Use the service buttons to emphasize steam, feedwater, cooling or shafts. **Readings** toggles calculated indicators. **Line IDs** adds tags where there is room. Select any line to see its identifier, endpoints and applicable data. Equipment tags use the part number. Line IDs follow the current connection order and can change after editing.
- **Arrange** lets you move a symbol or swap two symbols on the drawing grid. **Reset** restores automatic placement. The layout survives closing and reopening the drawing during this session until the design name, connections, train count or part list changes. It is separate from saves. Moving a symbol does not change physical positions, routed lengths, costs or performance.
- Arrows mark the intended process direction even with the plant stopped. Lines crossing one another are independent. Dashed shafts carry mechanical power. Dotted drain returns represent the solver's default hotwell path. They have no placed pipe or 3D location.
- PI shows pressure, TI temperature or cooling-water rise, FI volumetric flow, and JI power. The selected equipment panel identifies the measurement point. Main pressure and temperature come from the heat source, turbine indicators show outlet pressure and the condenser shows backpressure. Pump duty and heater performance come from the current solution. Invalid topologies hide unavailable readings. Amber markers show startup issues, including required missing connections.
- This is a process schematic with P&ID-style symbols. The plant model does not define individual control valves, sensing hardware or control loops. The drawing omits decorative fittings, and arrows do not indicate measured transient flow.

**Process schematics.html** in the Heatworks folder is a separate read-only gallery of six solved cases. Use its dropdown to choose an example. It is independent of the active draft. The automated tests write only example data to the isolated OutdoorQA folder. After running QA, run python Outdoor/preview_process.py to refresh the gallery and node Outdoor/test_process.cjs for routing tests.

## Riverbend Valley

Outdoor Works builds the landscape locally from one fixed height field and a seeded set of tree meshes. Moving equipment, reloading a save or changing operating conditions preserves the same terrain. The build parcel stays level. The surrounding hills, woodland, river, utility line, shoreline and clouds are scenery. Water motion is a visual effect. The thermal model still uses the intake temperature, flow and pump settings in the plant design.

Open **F:\Heatworks\River valley.html** for the in-game views and comparisons. The **Plant overview**, **Turbine deck** and **Plot** comparisons use matching camera positions. Move the slider to the right to reveal the original site.

The terrain and groves are in [Valley.cpp](../Source/HeatworksHall/Valley.cpp). See the [map credits](ValleyAssets/CREDITS.md) for the original surface materials, foliage and sky panorama. The six Unreal material assets in Content/Heatworks are already generated. To rebuild just these assets after editing the landscape shader sources, use the Unreal Python commandlet with Outdoor/valley.py and -AllowCommandletRendering. To regenerate the landscape capture page, run `python bundle.py --outdoor --test --valley-shots` in the Hall folder and launch the game with -Outdoor -HallQA. The QA launch uses separate saves.

## Illinois PWR exterior

Choose **Nuclear** in the project menu or add a **Reactor** from the rack. Select the reactor and choose **Inspect alone**. Orbit over the cladding or zoom toward a fitting. Esc restores the rest of the plant. The reactor assembly represents one unit, so the model does not reproduce the two-unit site arrangements.

The circular wall, shallow roof behind a wide brown fascia, vertical supports and tan service buildings draw on [Byron photography from Northern Public Radio](https://www.northernpublicradio.org/specials/2018-09-20/theres-more-than-cooling-towers-inside-a-nuclear-power-plant), the [American Nuclear Society’s Byron view](https://www.ans.org/file/3748/Byron%20-%20looking%20East.JPG) and [Braidwood coverage in Canary Media](https://www.canarymedia.com/articles/enn/nuclear-plants-feel-the-heat-of-warming-water). The [NRC description of both Illinois stations](https://www.govinfo.gov/content/pkg/FR-2007-06-05/pdf/E7-10590.pdf#page=5) describes the concrete cylinder and shallow dome.

The [Westinghouse training manual comparison table](https://www.scribd.com/document/905648996/ML023040268-Part-4-of-4-Westinghouse-Technology-Manual-Course-NRC) lists a nominal diameter of 140 ft (42.67 m). The game treats that as a scale reference. The 44.8 m exterior drum, 51.2 m fascia, height of 56.65 m to the roof and 59 m to the marker are estimates based on proportions. The 68 × 56 m footprint includes original service wings sized for the sandbox. These are not surveyed station measurements.

The model has no internal reactor geometry. The existing cycle and cost calculations still apply. Larger footprints change pipe runs, so check overlaps and pipe lengths in older designs. Existing positions and links are retained even for an older reactor close to the site edge.

The concrete shader uses [Rough Concrete](https://polyhaven.com/a/rough_concrete) by Dimitrios Savva under [CC0](https://polyhaven.com/license). The material source is in Outdoor/reactor_finish.py and the reactor shader files. The original photo references are not distributed with the game.
