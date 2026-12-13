# Station engineering and cost boundaries

[Sandbox guide](Guide.md) · [Reactor supplies](Supply.md) · [Renewables and cooling cells](Heat.md) · [Transformers, storage and export](Electrical.md) · [Verification](Verification.md)

## A station versus a train

A **unit** owns its heat source, steam trains, extraction heaters, feed-pump banks, condenser, cooling equipment and generator or export network. One active unit can include several independent expansions fed from a common source, or a common high-pressure path feeding several low-pressure casings. These are different steam-flow problems. [Train calculations](../../../Game/Parallel.md) cover the assumptions.

A **station** combines up to eight of those independent models. Net export, house loads, cooling demand, heat input, cost and sales add across contributing units. Net efficiency is aggregate export divided by aggregate heat input. It is never the arithmetic mean of unit efficiencies. Each unit retains its own conditions and process settings. The forecast’s levelized cost divides total annualized costs by annual net energy. Where prices are available, installed hardware and fixed service for idle or excluded units remain in the cost base.

Buildings and civil works belong to the unit in which they were constructed. A roadway can span more than one unit. Shared pipe headers, condenser hydraulics, generator buses, grid stability, transients and startup dynamics between independent units are outside this model. Keep components in the same unit when they need an actual hydraulic or electrical connection.

## Dispatch experiment

Open **Units → Run station → Dispatch board**. An online unit uses one of 46 heat inputs from 55% through 100% in one-point increments. Off is a separate state. Held units keep their settings. Tripped units contribute no power. The board can apply one weather case to every unit or keep their individual design climates.

**Match target** prefers reaching demand within the larger of 0.5 MW and 0.5% surplus. Among those points it minimizes running cost, makeup or thermal input as selected. If low-load limits force a larger surplus, it prefers the least excess. Large searches group nearby export values after 22,000 candidate combinations, retaining low-cost, high-output and, with a water ceiling, low-water alternatives. This approximation can miss a better mix. Final numbers use unrounded solved points. The best available shortfall is shown when the search misses the target.

| Northbank trial at 975 MW | Unit heat settings in station order | Net MW | Makeup m³/h | Variable $/h |
|---|---|---:|---:|---:|
| Minimum running cost | 92 / Off / Off / 71 | 975.03 | 4,632.46 | 8,853.82 |
| Minimum cost under a 4,600 m³/h cap | 84 / 59 / Off / 61 | 975.17 | 4,598.50 | 11,251.30 |
| Minimum makeup | 78 / 99 / Off / 94 | 975.12 | 4,575.87 | 12,846.45 |

![Cost and water trial](Gallery/Dispatch.png)

The final column includes fuel and variable service. The board adds about **$21,723/h** of standing service for these four purchased units, independent of which ones are on. Operating margin values all output at the selected electricity price and subtracts running and standing costs. Capital recovery belongs in the forecast and annual studies. The dispatch board presents separate steady points, with no minimum run duration, ramping, charging schedule or time-coupled salt inventory. Battery and solar schedules have their own daily studies.

## Water accounting

The per-unit **Water budget** panel previews six loads in each of three climates. Blank inputs use the existing design or weather assumptions. A value, including zero, overrides that field in all three climates. **Apply to each unit** copies the same independent allowance to each unit. The station board’s separate optional ceiling is a combined makeup constraint on the target search. A manual combination can intentionally exceed it.

- The original wet system uses 1.65 m³/h evaporated per rejected MW and the hybrid uses 0.63. Makeup equals evaporation × concentration / (concentration − 1). The difference leaves as blowdown. The default water charge is $0.30 × 304.7 / 229.594 per m³ of makeup. Repricing changes the annual water bill without repricing the reference plant's fixed costs.
- A river circuit takes the selected intake flow and returns it in full. Temperature rise in kelvin equals rejected MW divided by 4.18 times flow in m³/s. The original water temperatures are 18, 8 and 27 °C. The default rise limit is 10 K and the outfall limit is 34 °C. These are fictional scenario values. Permits and site-specific studies establish actual limits.
- Moving the Cascades example from its original position inland changes the paired external pipe length from about **164 to 2,784 m**. At mild weather and nominal load the cooling pump requirement rises from **1.34 to 2.69 MW**. The long-distance case uses the same screening-level slope for friction and installed cost, which is increasingly uncertain away from the reference site.
- Dry cooling avoids the simulated river and tower water use. Its air temperature, fan demand and condenser performance still affect net output.

![Water budget](Gallery/Water.png)

The [original cooling assumptions](../../../Game/Cooling.md), [pump calculations](../../../Game/Pumps.md), [power sources](../../../Game/Sources.md) and [pipe studies](../Studio/Engineering.md) give underlying data and limitations.

## Physical interference and civil allowances

A pair of units with intersecting equipment envelopes or pipe cylinder penetration over 10 mm is unavailable for station dispatch. Gaps under 180 mm prompt review. The scan uses conservative machinery envelopes, pipe centerlines and radii. It cannot detect every collision involving a cable, building, buried object or detail mesh. The road search uses straight orthogonal runs with a turning penalty and checks low obstructions. Verify turning space and access by inspection.

Purchased site elements have incremental game costs. A [24 × 24 inch panel of carbon-steel bar grating](https://www.grainger.com/product/Carbon-Steel-Bar-Grating-Smooth-49N065) at $97.01 gives a reference material price near $261/m². Framing is estimated from member lengths and nominal masses. Fabrication and erection use a $5.85/kg assumption plus height and span adjustments. Floor type, stair treads, railings, support pitch, foundations and rack tiers change the total. [Access pricing](access_model.js) and [building allowances](hall_model.js) are transparent game estimates. Fitted turbine buildings and cranes use area, enclosure and span allowances. Natural woodland and the automatically drawn base apron are scenery.

Those prices do not establish a construction budget. The game does not calculate structural capacity, dynamic loads, licensing, worker protection, release dispersion, environmental impacts or detailed electrical faults. Reactor sections are explanatory artwork, and source cost proxies can have materially different scopes from historic plant projects.
