# Heatworks 0.6 • Cycle charts and once-through boilers

Open **Cycle charts** in the top bar. Pin the current design, then change a control in the chart window or close it and edit the plant. The dashed reference persists until cleared or the page reloads. Deltas are current minus pinned. Efficiency changes are in percentage points. Changes to equipment settings apply to the plant immediately and can be undone with Undo. The inspector and pin leave the plant unchanged.

## Reading the diagrams

- **T–s** shows temperature versus specific entropy. Look for evaporation at nearly constant temperature on the subcritical boiler path. At supercritical pressure there is no liquid–vapor phase boundary to cross.
- **h–s** is the Mollier diagram. The enthalpy drop of each expansion section is the work per kg passing through that section in the model. The HP, IP and LP groups may carry different mass flows because of extraction and separation.
- **p–h** shows pressure on a logarithmic scale versus specific enthalpy. Heating and condensation follow constant-pressure lines in this model. Pressure is absolute throughout.

Hover near a curve for the nearest sampled state, or choose a numbered location. Export states saves the active design's numbered points in CSV format. Steam quality is the vapor mass fraction on or inside the saturation envelope. The CSV leaves quality blank outside that envelope. The pale diamond marks [water's critical point, 220.64 bar and 373.946 °C](https://iapws.org/public/documents/aWFHg/fundam.pdf#page=5).

Orange shows supplied heat, green shows expansion and blue shows cooling and pumps. Gold indicates feedwater heating or extraction. The nuclear separator moves from wet HP exhaust to dry vapor before optional reheat. Flash geothermal starts at separated steam and ends at the condenser. It has no closed boiler return loop. Gas charts display the steam bottoming cycle. Grid MW and net efficiency also include the gas turbine.

The charts follow the main steam and water paths. They omit separate drain lines, internal heater branches and secondary working fluids. Bleed markers show the actual extraction states. Connecting lines through pumps, the open mixer and the separator are guides between end states. Areas on these diagrams do not give total station power. The solver balances mass and enthalpy with electric pump loads, losses and any extractions.

## Compare coal steam classes

Choose Coal, one open heater, reheat enabled, 30 and 7 bar turbine splits, default group efficiencies, wet cooling and mild weather. Pin Subcritical, then select another steam class. Each run uses 500 MW HHV input and 450 MW of steam-side heat including reheat. For the cost column set run time to 85% at the middle coal price.

| Steam class | Main / hot reheat °C | Main bar | Steam cycle | Grid efficiency | Grid MW | Pump load MW | New build $/MWh |
|---|---:|---:|---:|---:|---:|---:|---:|
| Subcritical | 540 | 140 | 42.92% | 36.04% | 180.20 | 2.71 | 81.03 |
| Supercritical | 593 | 241 | 45.21% | 37.93% | 189.64 | 4.37 | 84.26 |
| Ultra-supercritical | 649 | 276 | 46.67% | 39.15% | 195.74 | 4.74 | 84.04 |

The original subcritical design stays available. Both once-through options follow [NETL process modeling design parameters, exhibit 4-1](https://www.netl.doe.gov/projects/files/QGESSProcessModelingDesignParameters_013112.pdf#page=10). Ultra-supercritical is a high-temperature design case. The game holds boiler efficiency constant for comparison. A change of steam class selects a different design. It does not simulate a live pressure ramp or a physical boiler conversion. Nuclear, gas and flash retain their distinct reference designs. Switching away from coal resets the coal choice to subcritical.

**New build economics.** The original $4,103/kW coal benchmark is for an ultra-supercritical unit in [EIA case 1](https://www.eia.gov/analysis/studies/powerplants/capitalcost/pdf/capital_cost_AEO2025.pdf#page=24). Version 0.5 assigns this rate to that class. The game assumes 5% above supercritical for ultra-supercritical and 15% below supercritical for subcritical. These are illustrative points within the [IEA cost comparisons, box 3](https://iea.blob.core.windows.net/assets/c43bc244-0050-45ec-807c-d870ae9241a7/TechnologyRoadmapHighEfficiencyLowEmissionsCoalFiredPowerGeneration_WEB_Updated_March2013.pdf#page=16). Therefore earlier coal saves show a lower subcritical new-build estimate when recalculated. The normal cooling swap, heater investment and routing costs still apply. Retrofit assumes the chosen boiler already exists. Only New build finances the full installation. Neither mode explicitly prices advanced-material maintenance or service life.

## Reproduction and checks

The common C++ model chooses one of 34,412 path rows using the design settings and the solved condenser pressure. IF97 properties come from CoolProp 8.1.0. The chart and power model share the same row. Heat input curves are sampled in enthalpy and include saturated endpoints below critical pressure. Turbine curves sample log-spaced pressure with each group's original efficiency. Curves are drawn between those samples. The generator verifies the existing tables before adding the new classes.

- With CoolProp available, run **python Tools/diagrams.py** from Game to regenerate chart data and new boiler tables. The bundled data works offline without Python. On this PC the optional package directory is F:\Heatworks\Tools\steamdeps.
- **node Tools/test_diagrams.js** verifies 29,280 design cases including the original 23,424 three-casing paths and 5,856 river checks. It compares main and exhaust states, quality, pressure, enthalpy, work and mass-flow-dependent balances to the C++ engine. **python Tools/validate_supercritical.py** compares 768 cases to CoolProp HEOS. The largest absolute efficiency difference in 0.5 was below 0.004 percentage points. That checks property calculations under the same assumptions, not plant accuracy.
- Both Assembly Hall editions provide selectable states, pinned overlays, CSV export and in-chart editing. Unreal writes exports to `Hall/Saved/Exports`. In the older Unreal River Bend prototype use **B** on coal to change steam class. Hold **T**, **H** or **P** to see the corresponding chart and hover to inspect.

