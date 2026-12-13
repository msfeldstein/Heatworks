# Heatworks • Coal cooling costs and house power

These reference calculations apply to the coal retrofit. [Sources.md](Sources.md) details the other sources and New build adjustments.

## Circulating water in the Assembly Hall

[View the CW pump](<../Cooling loop.png>) · [Build a circuit](Assembly.md)

The [DOE Mechanical Science handbook, Figure 10](https://www.energy.gov/sites/default/files/2026-04/DOE-HDBK-1018-93_VOL2.pdf#page=100) illustrates the flow pattern used for the tower. The pump draws from the cold basin and discharges through the condenser. The warm return goes to a higher distribution inlet. The condensate and feedwater lines stay separate. In river mode the intake and downstream outfall are distinct ports on one boundary module. Direct air cooling uses a dry equipment connection, fans and no water pump.

Select a cooler or condenser and click **Connect cooling loop**, or place and pipe the **CW pump** manually. One pump station represents all operating circulating-water pumps on the shared condenser. Startup requires a complete circuit and enough motor input capacity. Switching to direct air removes the pump station and its lines. Undo restores the design. A connected older draft gets a pump automatically if space and part limits permit.

Select **Pump workshop** to configure individual units. See [pump equations and limits](Pumps.md). Automatic sizing uses the nominal electrical allowance below and 80% wire-to-water efficiency for towers or 70% for river. An applied curve replaces automatic sizing. The circulating bank's calculated power replaces the original pump allowance and keeps the separate fan load. The default 5 MW input limit is raised to 25 MW on the nuclear example. Pump capital and maintenance remain bundled in the system allowance.

Wet-tower demand is estimated as rejected MW divided by 4.18 MJ/(m³ K) and an assumed 10 K water rise. Hybrid scales this duty by the modeled evaporation ratio 0.63/1.65 as a proxy for wet duty. This flow estimate is distinct from makeup demand and does not set condenser pressure. River mode uses the selected intake flow and calculates the temperature rise. Both internal water paths count toward the hall's pipe length. Site view groups them under one connection and uses reference pump settings.

## Outdoor site comparisons

Open **Compare cooling systems** in Design or Finance. Each row re-solves the same design, including condenser pressure, heat balance and plant cash flow. Select **Use** to change the actual cooler. **Costly new intake** and **Keep existing tower** are comparison-only sensitivities. They do not change a design or save.

## Construction estimates in 2023 dollars

The [EPRI comparison, slide 49](https://www.mcilvainecompany.com/Decision_Tree/subscriber/Tree/DescriptionTextLinks/EPRIlarge.pdf#page=49) gives a common basis for four systems on a coal steam station rejecting 2,500 million Btu/h. The game uses a fixed nominal 275 MW thermal cooling design across all operating points. Each system gets the same linear multiplier of 275 × 3.41214163 ÷ 2,500 for size and 304.7 ÷ 232.957 for inflation. The price year is assumed to be the publication year, 2013. The [BLS annual CPI-U series](https://www.bls.gov/cpi/tables/supplemental-files/historical-cpi-u-202312.pdf#page=4) is a broad inflation measure. Actual construction indexes and local bids can move differently.

| System | Published range ($M) | Game range ($M) | Midpoint ($M) |
|---|---:|---:|---:|
| Direct river, 100 m route | 10–15 | 4.91–7.36 | 6.14 |
| Wet tower and condenser | 20–25 | 9.82–12.27 | 11.05 |
| Hybrid | 40–75 | 19.64–36.82 | 28.23 |
| Air-cooled condenser | 60–100 | 29.46–49.09 | 39.27 |

These are planning allowances for complete cooling systems. The game charges each midpoint once and recovers it over 20 years at 7% real. Startup, land, demolition, interest during construction, permits, exceptional civil works, local taxes and major replacements are outside the explicit model. Published scopes vary. The ranges are indicative, not statistical confidence intervals.

The river system includes one intake and outfall. All three flow settings use the same nominal capital at a given location. Moving Cooling changes the combined branch length L in metres. The capital multiplier is 1 + (1.906 ÷ 33.226) × (L ÷ 100 − 1). The fraction is a proxy from a wet system in [NETL exhibit 3-14](https://netl.doe.gov/projects/files/CostAndPerformanceImpactofDryandHybridCoolingSystemsFinalReport_061919.pdf#page=56), applied as a game assumption to river lines. The separate internal route penalty above 260 m remains $5,000 and 2 kW per extra metre.

[US EPA, chapter 8, pp. 8-40–41](https://www.epa.gov/sites/default/files/2015-04/documents/cooling-water_phase-4_tdd_2014.pdf#page=239) found a new once-through intake could bring capital to parity with closed-cycle cooling. The costly intake case substitutes the wet capital range for the river range. Keeping the existing tower sets its new investment to zero while retaining its operating expenses. The two sensitivities hold operating performance fixed. The installed game contract uses all-new cooling equipment and treats the original boiler, steam turbines and generator as sunk assets.

## Operating expenses

- **River** uses EPA's freshwater traveling-screen O&M reference at 132,500 gpm from the same chapter. Annual dollars equal 1.60 × (304.7 ÷ 214.537) × 15,850.32314 × flow in m³/s × (0.4 + 0.6 × utilization). This uses the gross screen allowance before EPA's conversion credit and interprets the variable part as a full-year rate. It covers intake service only. General plant maintenance remains in station O&M. River water is returned downstream, with no modeled abstraction fee or downstream evaporation. Withdrawal can be large even when site consumption is zero.
- **Wet tower** uses 2% of capital annually as a proxy for chemicals and routine maintenance from the [EPA large tower analysis](https://www.epa.gov/sites/default/files/2015-04/documents/cooling-water_phase-1_tdd_2001.pdf). Major periodic overhauls are excluded.
- **Hybrid and air** use 1.5% annual maintenance from the [Carnegie Mellon IECM hybrid report, Tables 1 and 3](https://www.cmu.edu/epp/iecm/rubin/PDF%20files/2016/Anderson%20et%20al%20IECM%20water%20report%202016.pdf#page=17), extended as a proxy for air cooling. Its water rate is $0.30/m³ in 2012 dollars, multiplied by 304.7 ÷ 229.594. The game estimates wet and hybrid evaporation at 1.65 and 0.63 m³/h per MW of rejected heat, respectively. Four cycles of concentration imply purchased makeup of 4/3 of evaporation including blowdown. Direct air cooling uses zero cooling water. These are steady-state approximations.
- **Common O&M** starts from the existing [EIA coal proxy, case 1](https://www.eia.gov/analysis/studies/powerplants/capitalcost/pdf/capital_cost_AEO2025.pdf#page=24) at 180,000 kW × $61.60/kW-year and $6.40/net MWh. To avoid counting cooling twice, a modeled wet reference is removed from this all-in benchmark. Deduct 2% of the wet capital midpoint from fixed cost and the cost of 275 × 1.65 × 4/3 m³/h divided by 180 net MW from variable cost. This allocation is an assumption. Add actual modeled cooling service and water, plus heater upkeep of 1.5% of heater investment. Coal usage is 500 MW HHV × 3.41214163 MMBtu/MWh × operating hours.
- **Annual plant result** equals net grid sales less fuel, total O&M and annual capital recovery on all upgrades. The comparison shows the market value of pump and fan power for reference. It is already reflected in net sales. The difference versus wet also includes changes in turbine output due to condenser pressure.

## From gross generator power to grid export

[NETL B12A, exhibit 3-66](https://netl.doe.gov/projects/files/CostandPerformanceBaselineFossilEnergyPlantsVolume1BituminousCoalNaturalGastoElectricity_052125.pdf#page=198) reports a 686 MW gross coal unit. Multiply each of these reference loads in MW by the ratio of the simulated gross output to 686.

| House load | Reference MW |
|---|---:|
| Coal, pulverizers and ash | 4.39 |
| Boiler air and draft fans | 12.64 |
| Emissions equipment and reagents | 4.77 |
| General services, including HVAC and turbine auxiliaries | 3.25 |
| Transformer losses | 2.15 |
| Wet circulation pumps, wet option only | 5.30 |
| Wet fans, wet option only | 2.74 |

The game calculates the electric feed and condensate train from steam-table pump work and 96% motor efficiency. This replaces the reference pump arrangement. The reference plant has a turbine-driven boiler feed pump. Hybrid cooling uses 2% of gross from IECM, with 30% of wet circulation power attributed to pumps and the rest to fans. Air cooling uses the EPRI slide 47 midpoints of 157.5 kW per 16 MW thermal cell, scaled continuously.

For direct river operation, [EPA §2.5.2](https://www.epa.gov/sites/default/files/2015-04/documents/cooling-water_phase-1_tdd_2001.pdf#page=63) gives a 50 ft head and 70% wire-to-water efficiency. A game friction adjustment around a 100 m reference uses 6.1 ft per 1,000 ft at design flow. Head in metres is 15.24 + 0.0061 × (L − 100) × (flow ÷ 8)². Electrical MW equals 9.81 × flow × head ÷ 700. Discharge temperature rises by rejected MW ÷ (4.18 × flow). The first pressure bin with at least 6 K terminal difference sets turbine backpressure.

Net export equals gross electric output less all house loads and losses. Annual internal energy equals house MW × 8,760 × utilization. The model treats utilization as full-load operating hours, excludes offline power and applies the same weather for the entire forecast. It is a game model for comparing designs, not a site engineering or financial feasibility study.

## Reproducible check

Connect Feed pump to Boiler. Select Open, Mild, 42.4% run time, $65/MWh electricity and $2.51/MMBtu coal. Keep the initial layout. The wet tower exports 180.20 MW and the 8 m³/s river design exports 185.42 MW. Their annual results are about $10.39M and $12.89M. The difference calculated before rounding is $2.49M/year. At 6 m³/s the river temperature rise exceeds the fictional limit. At 10 m³/s the withdrawal exceeds it. During a heatwave, none of these river options can pass the same one-heater design.

