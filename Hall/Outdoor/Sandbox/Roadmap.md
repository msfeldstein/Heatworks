# Heatworks · sandbox 0.2–0.6

Active development in the Unreal project. Career, saved designs and the public preview are separate. Check a task only after integration and testing. Record partial progress and remaining limits with evidence in the relevant update log.

## 0.2 · Plant Designer

In progress. [Controls and test evidence](PlantDesigner.md). The interactive CAD, terrain, hall and routing additions are integrated. Fabrication, grading, access checks and route comparisons have dedicated test evidence. Remaining work includes general junctions, detailed cross-system checks and the end-to-end run.

- [ ] CAD editing. Existing translation grips, coordinates, parallel views, snapping and selection sets. Add rotation grips, fine increments, driving dimensions and constraints, simultaneous views, arbitrary clipping, transparent and exploded views, nested assembly tree, layers, mirrored and linked instances, structural grid and foundation snapping.
- [ ] Piping. Connect tees, wyes, reducers, manifolds, editable spools, flanges and welds. Material, schedule, insulation and jacket choices. Slopes, underground runs, sleeves, expansion loops and joints, supports, anchors and hangers. Rack routing with price, pressure, distance and access objectives.
- [ ] Civil. Excavation, grading and condenser pits. Foundations, pedestals, structural grids, steel, elevated floors, grating, stairs, lifts, cranes, removable roof bays, laydown and pull space, trays, conduits, ventilation and finishes. Fit, generate and then edit a turbine hall. Check access, removal paths and penetrations.

## 0.3 · Connected Systems

In progress. [Controls, assumptions and verification](ConnectedSystems.md). Local and station P&ID editing, shared cooling, AC networks, steam, condensate, heaters, bypasses and district heat are integrated. SteamSuite passed all 24 groups. Remaining work includes commissioning circuits without a standalone local rating, testing additional shared-condenser and isolated-island arrangements, expanded geometry and full end-to-end testing.

- [ ] Flow network. Multiple boilers and shared headers, cross-connected pumps, shared towers, condensers and feed systems, LP groups, selectable stage bleeds, series and parallel heaters, separate drains and condensate, isolation and bypass, process steam and district heating. Allow incomplete, failed and unconventional models. Conserve mass, energy and pressure across unit boundaries.
- [ ] Electrical and editing. Shared buses and auxiliary loads. P&ID and 3D construction edit the same connections and parts. Keep identities stable through duplication, undo, saving and unit switching. Diagnose dead ends, conflicting boundaries and solution failures.

## 0.4 · Living Power Station

In progress. [Operating guide, simplifications and test evidence](LivingPowerStation.md). A warm or cold dynamic trial, operator desk, controls and trends are integrated. DynSuite passed all 25 automated groups. CrossSuite and DynCross also exercised transient junctions, service switching, cross-unit sensing and compound rules. Further validation of the shared dynamics, process display, end-to-end workflow and standalone build is open.

- [ ] Instant and dynamic modes. Inventories and levels, inertia, pressure, heat transfer, speed and coastdown, vacuum, startup, warmup, cooldown, synchronizing, load response and changing weather. Test time stepping and return to equilibrium.
- [ ] Control room. Editable instruments, valves, actuators, PID loops, variable speed drives, pump sequencing, logic, permissives, alarms, trend history and custom displays. Diagnose and stabilize an oscillating feedwater loop.

## 0.5 · Industrial Realism

In progress. [Equipment notebook](IndustrialRealism.md). The water-cooled condenser has an optional physical bundle editor with adjustable geometry, hydraulic and thermal response, air extraction, hotwell storage and a cutaway. The turbine workshop now drives casing size, annulus, blade and steam geometry, rotating hardware, pressure schedules and duty. Physical separator and reheater shells now affect the cold line, drains, tube bank duty, downstream turbine pressure and cost. VesselSuiteC passed 28 groups. Secondary heating steam connections, other equipment, environments, presentation and end-to-end testing remain open.

- [ ] Equipment sizing drives dimensions, routing, access and costs. Turbine casing, split flow, blades, diaphragms, rotor, bearings, exhaust, seals, turning gear, moisture separation, reheat and last stage. Condenser bundles, tube design, waterboxes, passes, shells, pressure zones, hotwell, air removal, fouling and plugging.
- [ ] Steam generators, deaerators, heater zones, pump stages, impellers, motors, generators, compressor and gas turbines, multi-pressure HRSG, tower fill and fans, water treatment, switchgear and motor controls. Inspect and configure each family.
- [ ] Environment. Larger terrains and diverse playing conditions in river valley, Great Lakes, desert, mountain, coastal harbor, volcanic and boreal locations. Geology, vegetation, wetland, shores, water, reflections, settlements and distant infrastructure. Sun, clouds, haze, rain, storms, snow, fog, seasons and engineering consequences.
- [ ] Presentation. First-person inspection, local machinery audio and vibration. Concrete, metal, fasteners, joints, identification bands, equipment tags, cladding, weathering, signs, cables and lighting. Check detail and rendering cost at eye level and from across a station.

## 0.6 · Engineering Lab

In progress. The [condenser, rotor and reheater validation](IndustrialRealism.md) and [dynamic network trials](LivingPowerStation.md) cover portions of the physics and failures. Full reference checks, studies, output formats and optimization remain open.

- [ ] Independent benchmarks. Off-design maps, pressure vs flow, two-phase and leakage, physical exchangers and condenser vacuum, hydraulic balance, terminal temperature differences and drain approaches, blowdown and makeup, cooling psychrometrics, degradation, transformer and generator performance and auxiliary demand.
- [ ] Interactive study tools. T–s and h–s, Sankey and exergy, composite curves, pump vs system curves, heat balances, maps, scenario copies, comparison and reports.
- [ ] Faults. Manual and seeded random fan or pump outage, plugging, fouling, stuck valves, sensor drift, vibration, turbine degradation, feeder loss, limited water and extreme weather. Systematic single outage report and capacity recovery.
- [ ] Sensitivity and constrained multiobjective optimization over heater count, bleed pressures, reheat, condenser area, tower sizing, pumps, pipes, exhaust and redundancy. Compare cost, efficiency, footprint, reliability and water. Try 1,000 MWe at summer conditions with a water cap and one circulating pump out.

## Completion run

Lakeshore copy → excavate → condenser below floor → HP, moisture separation/reheat, three double-flow LPs and generator → framed hall → feed heating and redundant pumps → rack and penetration routing → second unit on common cooling → first-person inspection → operate, diagnose, revise and compare. Test from a clean sandbox and a restored save. Repeat regression suites and independent numerical checks. Verify Unreal interaction, visuals, performance and a packaged standalone build. Document remaining approximations. No public release or career work implied.
