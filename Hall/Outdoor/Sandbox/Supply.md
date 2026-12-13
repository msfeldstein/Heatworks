# Steam supply and plant economics

These are editable engineering examples for a game. Heatworks solves the water and steam side. A reactor icon defines an external heat budget and a steam condition. It has no fuel-physics, safety, control, radioactive inventory or accident model. Interiors are illustrative sections with simplified geometry and deliberately exaggerated spacing, pipe thicknesses and travel times. They do not represent an actual station layout.

## Starting points

Open **Plans → Nuclear stations**. **Add unit** leaves existing units in place. **Edit plant** loads the selected example into the current yard as one undoable edit. **Compare costs** evaluates all five designs at mild weather, 85% duty, nominal heat and the middle fuel setting. Select a reactor in your own plant and use **Compare steam supplies** for a different experiment. It keeps the installed hardware, pressure choices and reheat settings. Applying a supply also preserves your operating settings. The case may fail, for example when a requested reheat temperature exceeds the steam supply's limit.

| Example | Reactor MWt | Heat to steam MWt | Main bar absolute | Main °C | Reheat ceiling °C | Net reference MW |
|---|---:|---:|---:|---:|---:|---:|
| Lakeshore · PWR | 3,400 | 3,400 | 57.6 | saturated 272.94 | 258 | 1,078 |
| Estuary · advanced BWR | 3,926 | 3,926 | 71.7 | saturated 287.46 | 270 | 1,315 |
| Willow · compact BWR | 870 | 870 | 71.7 | saturated 287.46 | 270 | 300 |
| North Channel · heavy water | 2,155.9 | 2,064 | 47 | saturated 260.10 | 245 | 665 |
| High Moor · gas cooled | 1,700 | 1,683 | 159 | superheated 538 | 538 | 595 |

- The original four-loop PWR uses the [INL secondary-cycle diagram](https://sai.inl.gov/content/uploads/29/2024/12/nuclear_to_support_net_final.pdf#page=47) and the assumptions in [Plant benchmarks](../../../Game/Sources.md). The [NRC illustrations](https://www.nrc.gov/education-regulatory-research/the-student-corner/multimedia/animated-images-of-plants-pwr-and-bwr) show the distinction between boiling the turbine steam directly and generating it across tubes.
- The [ABWR design summary](https://nuclear.gepower.com/content/dam/gepower-nuclear/global/en_US/documents/ABWR%20General%20Description%20Book.pdf#page=129) gives thermal output and steam pressure. The [Kashiwazaki-Kariwa 6 record](https://world-nuclear.org/nuclear-reactor-database/details/kashiwazaki%20kariwa-6) provides a net power comparison.
- The [BWRX-300 summary, table 21-2](https://www.gevernova.com/content/dam/gevernova-nuclear/global/en_us/documents/carbon-free-power/005N9751-BWRX-300-General-Description.pdf#page=123) supplies the compact reactor thermal and electrical ratings, pressure and approximate auxiliary range. A bank of fan cells appears in this example.
- The [IAEA CANDU comparison, table LXVI](https://www-pub.iaea.org/MTCD/publications/PDF/TRS407_scr/D407_scr3.pdf#page=121) gives the steam pressure and the approximate containment size. The [IAEA design balance, table 4](https://www-pub.iaea.org/MTCD/Publications/PDF/TE-2058web.pdf#page=21) separates reactor power from steam-generator input. The example adds 17 MW of pump heat and deducts 105.9 MW of moderator heat and 3 MW of other losses. The 665 MW reference is an approximate scaling basis.
- The [UK national report, pages 177 and 178](https://assets.publishing.service.gov.uk/media/6a8422833bd75b81e2329adc/10th-CNS-uk-national-report.pdf#page=177) lists Torness at 1,700 MWt, 645 MW gross, 595 MW net and 159 bar at 538 °C. The game assumes 99% reaches the steam plant and uses those inlet conditions at the start of the main line, so the turbine sees additional player-designed losses. The reference is a comparison point. The game does not force the calculated export to match it.

All reheat consumes the same steam heat budget. Wet reactor examples separate moisture ideally after the first expansion, then route separator liquid to the condenser. The gas-cooled train uses a superheated inlet and ordinary turbine reheat without automatic separation. Reheat ceilings other than the PWR are scenario choices. The direct designs use vessel pressure as the starting steam boundary. All equipment downstream of that boundary, including valves and the governor, can lower pressure. The heat balance in Checks is the steam-cycle balance. Net efficiency uses reactor heat, including losses outside that cycle.

## Financial assumptions

The [EIA AEO2025 study, cases 9 and 10](https://www.eia.gov/analysis/studies/powerplants/capitalcost/pdf/capital_cost_AEO2025.pdf#page=24) provides US estimates in 2023 dollars. The large US PWR proxy is $7,861/kW, $156.20/kW-year fixed and $2.52/MWh variable. The small modular case uses $8,936/kW, $121.99/kW-year and $3.19/MWh. Each rate scales from the net reference in the table, with variable expenses following actual production. These extrapolations cannot price a specific ABWR, PHWR, AGR or compact BWR project. Use them to compare options within the sandbox. The cost model replaces the benchmark wet cooling allowance, adds the selected condenser adjustment, steam train and heater changes, pipework and site works, and recovers capital at 7% real over 20 years. It omits construction schedules, financing during construction, decommissioning and site-specific labor, permitting and infrastructure.

The nominal nuclear fuel charge follows [EIA Table 8.4](https://www.eia.gov/electricity/Annual/table.php?t=epa_08_04.html) at $6.40 per reference MWhe in 2023. The sensitivity options are $4 and $10. Annual fuel equals that price times the reference net rating, load fraction and hours. It does not get cheaper when a line loss reduces export at the same heat input. Fuel form and enrichment costs are outside the game. Each station unit has its own estimate, with no bulk discount or shared cooling allowance.

| Fixed house-load assumptions, MW | Circulation or primary services | Ventilation | Treatment | General |
|---|---:|---:|---:|---:|
| PWR | 24 | 6 | 4 | 13 |
| Advanced BWR | 6 | 3.5 | 2 | 6.5 |
| Compact BWR | 0.8 | 1.7 | 1.1 | 3.9 |
| Heavy water | 17 | 3.1 | 2.9 | 6 |
| Gas cooled | 21 | 3 | 2 | 5 |

These splits are modeling assumptions for representative base loads. Circulating-water pumps, cooling fans, cycle pumps, electrical losses and other line penalties are added separately from the actual design. The predominantly gas-circulation allowance is deliberately larger in the gas-cooled plant. Near full load the compact example falls inside the supplier's 10–30 MW auxiliary range. The British example produces more electricity than the station comparison above. Its generic turbine, reheat, heating and cooling system do not reproduce the historical unit.

## Independent checks

[HEOS results](HEOS.json) compare each source in a single-expansion calibration loop, separate from the named example's regenerative train. [The test](Tests/verify_supply.py) reads the actual compiled model's source and sink pressures, pressure losses, heat leakage, pump and turbine efficiencies and other electrical loads. It independently reconstructs fluid properties, mass flow, pump work, isentropic expansion, moisture, heat rejection, gross power, net power and efficiency using [CoolProp HEOS](https://coolprop.org/fluid_properties/fluids/Water.html). This checks the Rankine calculation at those boundaries. It does not validate the pressure losses, component ratings, reactor behavior or costs independently.

[Complete gallery cycle checks](Cycles.json) include regeneration, reheating, moisture separation and the split exhaust configurations. [Verification](Verification.md) lists the boundary conditions and maximum deviations.
