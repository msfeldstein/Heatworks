# Heatworks 0.6 • Engineering audit

This historical audit records version 0.6. See the [0.8 parallel turbine, blade row and cost tests](Parallel.md) for the current capabilities and remaining limitations. The [0.7 workshop and verification](Workshop.md) supersede the limits on turbine sections, reheat, heater selection, drains and backpressure for custom browser designs.

**Finding.** The current solver is useful for comparing steady-state steam cycles within its table of designs. It conserves steam-side energy in the tested cases and now distinguishes an impossible connection, an equipment limit, a water restriction and a commercial shortfall. Full plant feasibility, equipment safety, unrestricted process networks and general coverage of all thermal plant types remain outside this model.

**Try it.** In the browser open **Test → Troubleshoot a failed start**. The standard coal example has insufficient pump pressure, an unattainable condenser target in mild weather and too little cooling capacity. Dismiss the report. Set Pump head and Exhaust target to Auto and Sink capacity to Design + 15%. Start the sandbox. Save works on failed layouts. Undo can restore the previous plant.

[Failure report](<../Start diagnostics.png>) · [Working extraction plant](<../Heat and power.png>) · [Source inputs](Sources.md) · [Cooling](Cooling.md) · [Steam diagrams](Diagrams.md)

## Findings and corrections

| Area | What the audit found | Current behavior |
|---|---|---|
| Piping | Seven preapproved connections prevented experiments. | All 21 pairs of distinct tiles are drawable in either click order. Steam order follows the equipment roles. Extra lines appear red. The report identifies missing and extra pairs. Rewire applies the selected train to placed equipment. |
| Turbine configuration | Every layout evaluated the same three-section expansion. | All seven nonempty ordered subsets of HP, IP and LP can run. Single-casing paths expand directly to exhaust. Two-casing paths use their own crossover pressure, efficiency choices and bleed calculation. Idle groups produce zero work. The slots stand for appropriately selected casings. An existing HP turbine cannot necessarily be used as a full-range machine. |
| Cogeneration | No useful heat outlet. | Two or three casings support extraction at the last casing inlet. Single-casing backpressure operates against a 1, 3 or 5 bar absolute process header. The process heat exchanger replaces the condenser and cooling circuit. |
| Equipment feasibility | No pump rating, no rejection capacity check and no way to request an unachievable vacuum. | A selected differential-pressure ceiling, condenser target or sink nameplate can prevent operation. A one-casing plant fails with crossover reheat or heaters selected. Extraction cannot consume the remaining exhaust flow. |
| Commercial logic | Low profit and bad physics had the same outcome. | Contract checks output, investment and annual result. Sandbox waives those three tests. Both need an operable layout and must meet the fictional water limits. A blocked design dispatches no electricity. Conditional calculations in its report describe the selected reference train. |
| Coal operating cost | The old fixed charge used 250 MW while construction and the wet reference used 180 MW. | The fixed charge now uses 180 MW. At $61.60/kW-year this reduces annual O&M by $4.312M at every utilization. The model still scales a larger coal benchmark. |
| Steam quality | Wet exhaust was reported without a wear warning. | A 12% moisture advisory identifies cases worth reviewing. It is a screening assumption, not a universal turbine limit. The default nuclear and flash examples trigger it. Blade design, moisture separation and erosion rates require more data. |
| Software | Extra curves pushed the browser module over the synchronous loading limit. | The local preview loads its embedded WebAssembly asynchronously. Old 20-, 22- and 23-value browser saves acquire default controls. Structural input checks still reject corrupt saves. |

## Results with the same coal heat input

Select the initial site, mild weather, a wet tower and default efficiencies. Connect the return. Use an open heater with reheat for the first three examples. The last row has no heater or reheater. Heat is assumed fully useful. Figures are **simulated**, rounded to two decimals.

| Case | Net MW | Process MW thermal | Useful energy / 500 MW HHV | Result |
|---|---:|---:|---:|---|
| HP → IP → LP | 180.20 | 0 | 36.04% | Contract passes at default operation |
| HP → LP | 173.52 | 0 | 34.70% | Operable in Sandbox, below the 180 MW goal |
| HP → LP with 25% takeoff | 134.05 | 97.71 | 46.35% | Operable in Sandbox |
| HP only, 3 bar process return | 117.32 | 325.69 | 88.60% | Operable in Sandbox, no cooling tower required |

With the two-casing open heater, asking for 80% extraction leaves insufficient steam. Only 75.34% is available after feedwater heating in this case. The report caps its reference calculation at available mass and blocks starting. Useful energy is net electricity plus recovered heat divided by thermal input. A higher percentage does not imply more electricity or more profit.

## Equations and limits

- The thermodynamic states use [IAPWS IF97](https://iapws.org/technical-guidance/release/IF97-Rev). At a given pressure split, stage work follows inlet enthalpy less the outlet enthalpy computed using the group's isentropic efficiency. Pressure routing is fixed within each selected casing configuration. The generator efficiency is 98.5%. Pump and motor efficiencies are 82% and 96%.
- The [EPA steam turbine catalog](https://www.epa.gov/sites/default/files/2015-07/documents/catalog_of_chp_technologies_section_4._technology_characterization_-_steam_turbines.pdf#page=5) distinguishes backpressure and extraction-condensing arrangements. The game keeps the underlying heater bleeds fixed. Per kg diverted at the final turbine inlet, useful heat equals inlet enthalpy minus saturated-liquid enthalpy at the extraction pressure. Foregone work equals the diverted mass times the original final-section enthalpy drop. Returned liquid throttles to the hotwell. Nuclear separator drains bypass the downstream turbine.
- A backpressure case sends all steam exhaust to a process load and returns saturated liquid. No cooling-tower work or makeup is charged. Plants are idealized at steady state with full condensate return. No process line losses, exchanger pinch, demand curve or contract for heat is modeled. **Heat earns no cash in this release.** The displayed financial result omits customer infrastructure, heat sales and any casing-specific cost premium. Do not use the power-only cost column to rank CHP profitability.
- The outdoor site compares combined pump lift with an imposed test ceiling. The [Assembly Hall pump workshop](Pumps.md) also solves individual curves, parallel flow, suction margins and single-unit outages on a common header. Cavitation is screened as a risk at steady state. Geothermal reinjection is a fixed auxiliary load. Nonriver condenser minima use weather bins. The river model uses heat rejection, intake flow and a 6 K terminal difference. Physical thermal limits are checked separately from the in-game withdrawal, temperature and consumption rules. Sink sizes and pump ceilings are **test limits** without price effects. No transient collapse or startup sequence is simulated.
- Turbine moisture guidance is equipment-specific. See [World Geothermal Congress turbine assessment](https://www.worldgeothermal.org/pdf/IGAstandard/WGC/2020/26013.pdf#page=3). For this game's one-open-heater nuclear reference the exhaust is about 86.11% dry. The saturated flash plant gives 83.37%. Neither should be treated as an equipment approval. The model has no blade stress or minimum ventilation flow calculation.
- Diagram paths represent the main stream. They omit drain and customer piping. Power labels on blocked designs are conditional. Impossible routes are stored as proposals, never solved as arbitrary mixing networks. When connections are unsupported the reference calculation uses the selected train. Missing circuits, overdrawn extractions and forced settings cannot commission.

## Configuration coverage and remaining work

| Family or design choice | Coverage | Key gap |
|---|---|---|
| Subcritical, supercritical and ultra-supercritical coal | Three main conditions, no or single reheat, regenerative extraction | Double reheat, economizer and combustion balances, superheater limits, once-through startup and minimum load |
| Nuclear | PWR secondary steam, separator and optional reheat | BWR and other steam supplies, detailed separator and heater drain recovery, source transients |
| Gas | H-class combined cycle with an equivalent steam train | Open or simple gas cycle, actual multi-pressure HRSG, exhaust pinch, duct firing and part-load maps |
| Geothermal | Single flash on a fixed high-temperature field | [Dry steam and binary cycles](https://www.energy.gov/hgeo/geothermal/geothermal-electricity-generation), double flash, field depletion, gas removal and resource variation |
| Additional heat sources | No independent profiles | Biomass, waste heat, waste-to-energy, district boilers, [solar thermal with storage](https://www.energy.gov/cmei/systems/concentrating-solar-thermal-power-csp-power-cycles) and other fuels need source-specific heat balances and costs |
| Turbines and heat delivery | Seven condensing routes, extraction options and three one-casing process routes at three pressures | Arbitrary stage counts, parallel trains, multilevel steam headers, mechanical drives, bypass valves and independently sized heat users |
| Feedwater | Open mixer and zero to four closed heaters, or no heaters on trains with a crossover | Closed-only trains, alternate drain routing, high-pressure banks, deaerator vent losses, makeup and blowdown balance |
| Heat rejection | Wet, dry, hybrid and once-through river | Site-specific weather, seawater and pond systems, detailed exchanger sizing, fouling, seasonal flow and actual water permits |
| Economics and electrical | Net sales, fuel proxies, annualized investment, O&M and house loads | Plant-specific auxiliary curves, grid constraints, heat value, standby loads, startup costs, dispatch, availability and construction schedules |
| Other cycles | Water/steam only | Organic Rankine, supercritical CO₂, recuperated Brayton, Kalina and integrated gasification need additional fluid and equipment models |

A practical next engineering milestone would be a port-based network solver for splits, mixers, pressure losses, multiple steam headers and closed-heater drains. That would permit new topologies without adding one steam table per predefined route. Equipment maps, heat-exchanger pinch constraints and independent plant validation should precede more detailed operating claims.

## Verification record

| Check | Result |
|---|---|
| Pipe topology | All 2,097,152 undirected masks on seven placed machines checked in condensing mode. Seven matching ordered trains identified. Separate backpressure routing tests passed. |
| Train sweep | 171,052 cases across sources, steam classes, train arrangements, process takeoffs and pressure settings. 152,393 passed the tested Sandbox conditions and 18,659 requests exceeded available mass. These are controlled test cases, not a predicted field failure rate. |
| Property cross-check | 3,126 cases compared IF97 with CoolProp HEOS under identical assumptions. Maximum steam efficiency difference 0.00387 percentage points. This checks the property implementation. The two runs share the same simplified plant model. |
| Earlier regression suites | 746,496 original coal settings, 127,872 source and investment cases and 29,280 chart checks passed. These test sets overlap. |
| Browser | Isolated Chrome test covered contract play, hardware faults, miswiring, failed save/load, undo, repairs, CHP, process heat, charts and older saves. |
| Native code | Portable C++ solver and test translation units compiled with warnings treated as errors. Unreal HUD changes have not been built or tested in the editor. |

Run **node Tools/test_audit.js** and **python Tools/audit_properties.py** from Game for the new checks. CoolProp 8.1.0 is needed only for the Python work. See Tools/diagrams.py for table generation. The runtime contains 34,412 steam paths including 10,736 two-casing and 252 single-casing paths. Verification does not establish equipment suitability or real project costs.

