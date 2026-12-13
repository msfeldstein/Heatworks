# Outdoor Works • construction and engineering

## Starting point

Reference run on the development PC, Unreal 5.9 game mode, 1536 × 900, December 12, 2026. The original outdoor yard layout has automatic routing, an electrical solver, turbine branch and blade-row calculations, pump curves, reserve dispatch and a physical-length charge. The eight complete input and output records in [before.json](before.json) are the original examples without user data.

| Design | Export MW | Flow kg/s | Efficiency % | Pipe m |
|---|---:|---:|---:|---:|
| Riverbend | 180.95 | 139.21 | 36.19 | 414 |
| Nuclear | 1,079.77 | 1,433.48 | 31.76 | 436 |
| Combined cycle | 651.71 | 145.00 | 56.49 | 395 |
| Flash | 49.94 | 91.51 | 21.13 | 343 |
| Split LP | 173.77 | 165.50 | 34.75 | 405 |
| Twin train | 168.32 | 135.97 | 33.66 | 1,076 |
| Supercritical | 188.86 | 134.54 | 37.77 | 414 |
| Ultra-supercritical | 193.54 | 131.80 | 38.71 | 414 |

In the original version, the steam route from boiler to HP turbine carried 139.21 kg/s through a 480 mm line. The PWR used the same line for 1,433.48 kg/s. Changes to these routes affected a cost allowance but had no effect on admission pressure or enthalpy. Cooling losses used one Darcy friction factor of 0.017 and one loss coefficient per quarter turn. Feedwater losses were implicit in pump efficiency. The original solver represented the final liquid lift upstream of the first closed heater in its pressure group, regardless of the visual feed pump location.

The yard uses a 600 × 400 m plot and a world scale of 100 Unreal units per metre. A steel framed deck, an 80 m base tower and a 14 m condenser establish the scale. Most services were uniformly colored, even on long unsupported spans. The initial capture is [Before.png](Before.png).

### Starting performance

Native game with the isolated QA slot, offscreen renderer, benchmark mode and warm control resources. The embedded controls took 1.50 / 1.80 / 2.30 ms for median / p95 / p99 steady solves and 25.50 / 28.50 / 30.10 ms to rebuild the scene description (25 repetitions). The camera animation callback interval was 16.70 / 16.80 / 16.80 ms across 150 frames. This last figure is the control surface cadence, separate from GPU frame rate. These are measurements on one PC, not minimum specifications.

## Engineering references

- [IAPWS industrial formulation IF97](https://iapws.org/technical-guidance/release/IF97-Rev) defines the steam and water property basis. The property grid uses CoolProp's IF97 backend. Its independent comparison uses the HEOS backend.
- [EPA EPANET 2.2, sections 3.1 and 12.1](https://19january2021snapshot.epa.gov/sites/static/files/2020-05/documents/epanet_userss_manual_2.2.0.pdf#page=32) gives the friction regimes, an initial roughness for new steel and example local loss factors. Applying water fitting factors to steam is a game approximation.
- [Spirax Sarco pipe sizing](https://www.spiraxsarco.com/learn-about-steam/steam-distribution/pipes-and-pipe-sizing?sc_lang=en-GB) provides indicative velocity bands and a worked steam sizing example. Velocity is a screening aid. Exhaust hoods and crossover passages need different treatment.
- [US DOE steam distribution insulation](https://www1.eere.energy.gov/manufacturing/tech_assistance/pdfs/steam2_return_lines.pdf) gives a bare steel heat loss reference at 75°F without wind.
- [US DOE Improving Pumping System Performance](https://www.energy.gov/sites/prod/files/2014/05/f16/pump.pdf) discusses system curves and the consequences of running multiple pumps. NPSH depends on absolute pressure, vapor pressure, elevation and suction losses.

This game is for experimentation. Its balance models and representative geometry cannot certify plant performance, equipment sizing, structural loading or code compliance.

### Additional references

- [Turbine off-design equation 6](https://tuprints.ulb.tu-darmstadt.de/21155/1/energies-14-07285.pdf#page=7) provides the form of Stodola’s ellipse law used at the first stage of each train.
- [University of Iowa on hydraulic and energy grade lines](https://stern.lab.uiowa.edu/sites/stern.lab.uiowa.edu/files/2025-02/Chapter5.pdf#page=38) describes the relationship between total and static head. The yard uses absolute pressure to calculate vapor margin.
- [ASHRAE Fundamentals 2017, chapter 22, table 13](https://handbook.ashrae.org/Handbooks/F17/SI/f17_ch22/f17_ch22_si.aspx) gives linear expansion values. [Spirax Sarco expansion and support](https://www.spiraxsarco.com/learn-about-steam/steam-distribution/pipe-expansion-and-support?sc_lang=en-GB) provides a worked check. [MIT pressure cylinders](https://wikis.mit.edu/confluence/download/attachments/50800370/10_08_2009.pdf?api=v2&modificationDate=1255114142000&version=2#page=38) provides the stress basis.
- Source costs retain the [EIA reference case estimates](https://www.eia.gov/analysis/studies/powerplants/capitalcost/pdf/capital_cost_AEO2025.pdf#page=24). See the [technology assumptions](../../../Game/Sources.md), [cooling benchmarks](../../../Game/Cooling.md), [train cost notes](../../../Game/Shafts.md) and [pump bank notes](../../../Game/Pumps.md) for earlier reference cases. Outdoor Works adds the line and condenser calculations below.

## What the outdoor solver does

1. The solver follows connected ports. A train needs a path to the condenser and a coupled generator. Parallel LP casings split mass according to editable weights. Individual crossover pressures, inlet enthalpies, blade work, hood pressures and exhaust enthalpies determine the mixed return. A missing generator, disconnected cooling return or closed valve remains an editable design.
2. One centerline determines length, elbow angle, support locations, fitting stations, cost, collision tests, flow animation and pressure loss. The flow area of N barrels of inside diameter D is NπD²/4. The rendered corridor groups them. Exhaust annuli have a separate area with a capped visual hood.
3. Pressure loss uses dynamic pressure multiplied by fL/D + ΣK. Darcy friction uses 64/Re to 2,000 and Swamee–Jain above 4,000 with a smooth blend through transition. The steam calculation updates fluid properties between short intervals. Each installed fitting applies at its mounted location, each elbow at mid-arc. A pure resistance drops pressure at constant enthalpy. Cylindrical conduction, convection and radiation determine heat leakage. The outside convection coefficient is 7 W/(m² K).
4. The condenser uses a single condensing temperature, finite cooling capacity rate C and effectiveness 1 − exp(−UA/C). Area, cleanliness, approach and coolant flow affect required saturation temperature. Automatic backpressure is bounded to 5–50 kPa absolute. Air and hybrid sections use approximate coefficients. Natural draft can eliminate tower fans. Evaporation, blowdown, makeup and once-through withdrawal are separate quantities.
5. The solver updates pump head, motor power, transfer losses and condensing pressure against the cycle. Unresolved iteration fails after 22 passes. Liquid friction contributes to lift. The hydraulic grade plot resolves elevation separately for suction, discharge and warm return. NPSH margin at the eye differs from minimum static pressure margin along the line. The warm return uses an atmospheric outlet. Added suction allowance is near the pump.
6. Feedwater can pass through the final open mixer, a feed pump and then a closed HP bank with drain cascades. Older designs with the final pump downstream of closed heaters keep their equivalent internal lift. The inspector warns about this convention. Intermediate liquid lifts remain lumped.
7. Throttled dispatch calibrates the first stage to design flow for each train. Maximum flow is proportional to effective nozzle area times the square root of (P₁² − P₂²)/(P₁v₁). The inlet valve is isenthalpic. The model solves admission pressure and checks capacity. Later section pressures remain controlled setpoints.
8. Station accounting separates gross and net generation, shaft work, pump work to the fluid, electrical drive demand, cooling fans, site systems, transformer losses, process heat, line heat and condenser duty. The steam balance is evaluated separately from the gas topping unit. A small residual establishes internal consistency only.

## Repeatable results

[Machine-readable suite](regression.json) · [Independent checks](verification.json) · [Test implementation](checks.cjs)

**Riverbend No. 1** in mild weather at full heat with standard wet cooling uses 139.18 kg/s of main steam. Gross electricity is 192.42 MW. House loads consume 11.83 MW, including 1.50 MW circulating pumps and 2.71 MW cycle pumps. Net export is 180.59 MW from 500 MW input, or 36.12%. Steam and feedwater lines leak about 89 kW to air.

### Main steam bore

Change only the first pipe’s internal bore. The cost column is the entire yard's incremental charge after allowance.

| Bore mm | Peak m/s | Δp bar | Heat kW | Export MW | Yard charge $M |
|---:|---:|---:|---:|---:|---:|
| 200 | 117.75 | 11.09 | 9.31 | 179.309 | 1.694 |
| 250 | 71.00 | 3.74 | 10.93 | 180.234 | 1.729 |
| 350 | 35.40 | 0.78 | 14.06 | 180.587 | 1.794 |
| 450 | 21.32 | 0.25 | 17.14 | 180.648 | 1.856 |
| 700 | 8.80 | 0.04 | 24.65 | 180.669 | 1.937 |

Changing from 450 to 700 mm costs about $81,000 for about 21 kW more at this point. The larger outside area loses more heat. Small bores can trigger a velocity warning well before they prevent a solve.

### Cooling and annual cost

Use Checks → Annual comparison → Selected conditions. The reference case runs 3,714.24 hours per year at $65/MWh. The table uses full new-build investment in game 2023 USD. Cooling capital covers only the sink. O&M covers the station, including its water bill. Fuel costs about $15.91M/year in all four cases.

| Sink | Export MW | Cooling $M | O&M $M/yr | Cost $/MWh | Makeup ML/yr | River withdrawal GL/yr |
|---|---:|---:|---:|---:|---:|---:|
| Wet tower | 180.59 | 11.05 | 15.45 | 132.23 | 2,101 | 0 |
| Hybrid | 174.11 | 28.23 | 15.02 | 138.98 | 816 | 0 |
| Air cooled | 172.62 | 39.27 | 14.84 | 141.60 | 0 | 0 |
| River | 184.48 | 7.64 | 14.66 | 127.89 | 0 | 106.97 |

The river case returns warmed water. The game's heatwave limit blocks the wet and river cases in the hot summer scenario for half the scheduled hours. The hybrid case stays available. When moving the Cascades station from X = 286 m to 97 m, the river pair length rises from 164 to 542 m. Source capital rises from $4.40M to $5.31M and circulating power rises from 1.345 to 1.567 MW.

The annual study charges capital at 7% real over 20 years, giving a 9.4393% annual recovery factor. Fixed service continues all year. Each bin earns revenue and incurs operating costs only when feasible. Base cost and fixed service use the mild nameplate design. Seasonal baseload assigns 60%, 25% and 15% of scheduled hours to mild, cold and heatwave conditions. Other illustrative schedules are in [annual.js](annual.js). The study ignores starts, ramp rates, forced outage probabilities, debt schedules, heat sales and market dispatch. The pin is an in-memory copy.

The yard uses estimated game rates by service, bore, wall, finish, insulation, elbow family, supports and fittings. A $1.43M allowance is deducted from eligible pipework. Hardware, site works and 0.8% annual upkeep on incremental yard cost enter the station ledger. Added heat transfer area, site work and pipe accessories use scenario coefficients. Benchmark costs and reference years differ. A real project requires local bids and a specific site.

## Limits

- The heat balance is steady state. The game omits reactor primary dynamics, multi-pressure HRSG internals, well depletion, water hammer, compressible choking, blade aerodynamics, wind, local thermal bridges and condensate holdup.
- LP shares are specified, with separately evaluated losses. The crossover is a virtual distribution header. Coincident geometry can share a cost segment. A full pressure-network solution could produce different branch fractions. Air lines are illustrative. Unconnected closed-heater drains can use an implicit hotwell return.
- Clearance uses envelopes, an 18 cm separation screen, finite fitting lengths and a tube-pull check. Shared endpoints and some support or foundation interactions are excluded. Unmounted accessories still cost money and add distributed resistance. The search samples corridors and ranks a subset. It cannot prove a global optimum or constructability.
- Thermal growth assumes free steel expansion at mean fluid temperature. Values above 304 °C are extrapolated. Hoop stress uses differential pressure. It omits fatigue, buckling, welds, corrosion allowance, restraints and creep. A drawn loop adds developed length. It has no certified flexibility rating.
- Flow animations emphasize direction. Apparent blade speed, acoustic levels and vapor density are artistic choices.

## Independent verification

The [HEOS comparison](verify_physics.py) recomputes one-open-heater balances for three boiler classes at three cooling flows, with the game's geometry, heat leaks, losses and efficiencies as boundary conditions. It uses a separate equation of state and balance calculation. It also checks condenser duty using log-mean temperature difference. The largest relative net-power difference across the nine cases was 0.0063%. That measures numerical agreement for those inputs. It does not establish predictive accuracy for a real plant.

- 32 water states yielded maximum relative property differences below 0.036%. In 36 friction tests the largest difference from laminar or iterated Colebrook results was 2.69%.
- The DOE bare-steel example was 850 million Btu per 100 ft per year. The calculated value was 869.2. A 50 mm jacket reduced the computed loss by 91.5% under those assumptions.
- The 130 mm saturated-steam sizing example gave 130.28 mm. The additional superheated case gave 114.70 mm.
- Four parallel LP splits and four governing points agreed with independent property calculations to within 0.01% relative for total LP power and governor flow. Free growth over 100 m between 15 and 265 °C was 318 mm against the approximate 330 mm worked example.
- All 180 points across ten designs passed gross-to-net, efficiency and steam-balance tests. Of these, 54 were blocked by operating limits. The largest absolute steam residual was below 2 × 10⁻¹² MW. All 124 non-shaft routes retained length within 1 cm when pinned.

Run **node Outdoor/Studio/checks.cjs** in Hall after **python bundle.py --outdoor**. Add **--draft** to check the current draft read-only. Run **python Outdoor/Studio/verify_physics.py** with the project's CoolProp installation available. Results omit user data.

## Regression coverage

The tests below use different case generators. Their counts overlap and should be read separately.

| Test | Coverage |
|---|---|
| MSVC station core | 1,306,368 legacy station cases with energy, auxiliary load and annual profit assertions. 166,735 met the contract |
| Network audit | 2,097,152 connection masks and 171,052 extraction and backpressure states in the earlier tile topology |
| Custom trains | 378 comparisons against fixed paths, 500 off-grid designs and 1,440 parallel train cases |
| Diagram trace | 29,280 designs and 1,112,796 sample checks |
| Control templates | 155 steam chart combinations, 30 liquid profiles, 52 cutaway captions and incomplete plants |
| Station controls | 746,496 dispatch points and 127,872 multi-source steam, cooling, load and investment checks |
| Mesh checks | Rotated ports and shafts, fan staging, impeller rows, gasket centers, materials and parallel pump layouts |
| Local audio | Synthesized stereo panning, peak level and coast-down to silence. Unattended tests used the engine's -nosound flag |

The older model tests in [Game/Tools](../../../Game/Tools) were run against Outdoor/sim.wasm by substituting the module path in memory. The C++ station test built against the current Station.cpp. These legacy sweeps do not enumerate all possible 3D plants. The 180-point test above used actual outdoor layouts. [panels.cjs](panels.cjs) exercises template logic without rendering. The native checks below cover the interaction itself.

## Reproducing the Unreal checks

Run the bundle command inside Hall, then launch the project through the Unreal 5.9 editor executable in game mode with **-Outdoor -HallQA -RenderOffscreen -unattended -nosound -NoP4 -windowed -ResX=1536 -ResY=900**. Use **-BENCHMARK -FPS=60** with a sufficiently long benchmark duration for the machine. End markers are required. An engine exit code alone does not establish success.

| Log in Setup | Flags after python bundle.py --outdoor --test |
|---|---|
| StudioFinalCareer.log | --career-tests --shift-tests |
| StudioMechanical.log | --plant-regression |
| StudioCertification.log | --studio-tests --studio-input --studio-site --studio-duty --studio-wires --studio-projects --studio-tours --studio-timing |
| StudioFinish.log | --studio-tests --studio-input |

Run one test target at a time. The isolated slots live under Saved/OutdoorQA. The four commands share the same test target and QA slots. Use **-abslog** with the absolute log file path. Run [native_report.py](native_report.py) to check end markers, key assertions, game artifacts and timing. Build the player resources with **python bundle.py --outdoor**. The normal [launcher](<../../../Play Outdoor.cmd>) uses the production controls and player slots.

All five commission drafts use a separate pair of alternating, checksummed files. Edits to the sandbox retain its own undo history. The commissioning tests verify that sandbox and utility files are unchanged while projects are running. The tour check restores the exact sandbox model and verifies that adopting a design can be undone. The application defers writing the original draft until an edit.

## Rendering and interaction

The local runtime is Unreal Engine 5.9 Development, started in game mode. Unreal draws the 3D meshes, physically based materials, swept spools, light fixtures, landscape and motion. The embedded controls handle layout, editing and hit tests. A C++ solver compiled to WebAssembly computes cycle states locally. The normal game does not require a separate web browser. Distribution still requires packaging and testing a signed application on other machines.

The workbench tracks the active camera, streams a temporary mesh transform during a drag, and previews proposed pipe centerlines. After a pause of 170 ms it solves the trial design and shows the change in net MW and cost. The drag itself leaves the original assembly untouched until release. The equipment cache invalidates on changes to geometry, framing, connections, pump dispatch and section view.

The following values are in milliseconds at 1536 × 900 with an RTX 5070. Each entry shows median / p95 / p99. The scene measurement describes work in the controls to prepare geometry. The solver now performs more calculations per edit.

| Operation | Starting build | Final full suite |
|---|---|---|
| Solve | 1.50 / 1.80 / 2.30 | 2.40 / 2.80 / 2.90 |
| Rebuild scene description | 25.50 / 28.50 / 30.10 | 5.40 / 6.30 / 6.50 |
| Camera callback interval | 16.70 / 16.80 / 16.80 | 16.70 / 16.80 / 16.80 |

Synthetic pointer handlers took 0.30 ms median and 1.40–2.50 ms p95 for moving a train, and 0.10 / 0.60 ms for moving a waypoint. This timing excludes display latency, including the deliberate pause before recalculation.

Across 41 native benchmark windows in the full construction suite, the median window showed 156.9 rendered frames/s. Median window p95 frame time was 10.95 ms. The 99 uploads averaged 1.07 ms. The worst frame took 685 ms. A different motion run recorded a single 13.29 s stall during simultaneous compilation and solver sweeps. The cause is unconfirmed. Frame captures, startup and periods with no editing are included. These are offscreen test results on this PC. The visible game has different presentation and frame pacing.

Native screenshots were checked at 1280 × 720, 1536 × 900 and 1920 × 1080 over the course of development. The final construction and motion suites ran at 1536 × 900. See [native test evidence](native_results.json) for run details, result markers and production file hashes.

[Back to the illustrated guide](PlayerGuide.md)
