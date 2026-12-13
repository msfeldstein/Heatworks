# Heatworks 0.12 | Pump workshop

[Play offline](<../Play Heatworks.html>) · [3D pump bank](<../Pump bank.png>) · [Curve editor](<../Pump workshop.png>) · [Outage test](<../Pump outage.png>)

## Try a single-pump outage

1. Open the project menu in the Assembly Hall and choose **Pump redundancy**. The cooling-water skid has three numbered pumps. Green shows a dispatched motor, amber an idle spare, gray an isolated unit and red a trip. **Focus** zooms in.
2. Open **Pump workshop**. P1 and P2 each supply about 3.07 m³/s at a shared head of 20.7 m. P3 is available on standby. The table shows the result of losing each running unit.
3. Select P1 and press **Trip P1**. The controller brings P3 on line. P2 and P3 still meet demand but the next single loss would leave insufficient capacity. Try **Require N+1 to start** to make this a startup fault.
4. Click **Apply pump bank**, then **Test plant**. The workshop previews the current hydraulic demand. Applying recomputes the entire plant. Changes are undoable. **Save as** retains all curves and trip states in this browser.
5. Try a cavitation fault by setting **Level m** to −12 on this skid. Compare available and required net positive suction head (NPSH) in **Efficiency & NPSH**. Undo or restore the original level of 2 m.

## Create a custom bank

Finish the steam and cooling circuits, then select a **CW pump** or **Feed pump**. A reference pump is sized automatically until you apply a custom bank. **Reset to automatic** removes the custom bank and restores automatic sizing. The shared condenser uses one CW skid. Each steam train has its own final feed skid. Internal units share suction and discharge headers and move together. The wellfield model includes geothermal reinjection in its own load. It has no separate boiler feed lift.

- **+ Parallel** copies the selected unit as a duty pump. **+ Standby** copies it as an automatic spare. Edit each copy independently. Each skid accepts one to six units.
- Each curve has 3–10 points in ascending flow and strictly descending head. Enter m³/s, metres **per stage**, wire-to-water efficiency in percent, and first-stage NPSH required in metres. The zero-flow point has zero useful efficiency. **+ Point** inserts an editable midpoint in the widest interval. All units can use different curves, speeds, motor input limits and numbers of stages.
- **Duty** requests normal operation. **Auto standby** permits automatic start. **Isolated** and **Tripped** exclude a unit. The controller tries to retain duty pumps, then starts or substitutes available spares until the duty is feasible. It does not optimize the electricity bill. A stopped pump draws zero power.
- The single-loss check removes each operating pump in turn and solves again at current demand. Healthy N+1 means every case can meet duty within its limits. An available standby alone does not guarantee that. This test covers individual pumps, not common electrical or piping failures.
- **Allow excess flow** is available for wet and hybrid towers. Otherwise a control valve limits delivery to demand. River withdrawal follows the intake selection. Feed demand follows the steam train. A shortfall, closed check valve on a commanded pump, overload, unsupported operating point or inadequate suction margin blocks startup unless a feasible standby combination takes over.

## How the model works

**Head and flow.** The solver interpolates each rated-speed curve linearly. For speed fraction r it scales flow by r and head by r². Stage count multiplies head. It assumes the same efficiency at corresponding flow points and approximates NPSH required with r². At each common head the controller adds the individual flows, treating reverse flow as zero. It solves the intersection with system head by bisection. A throttled operating point may have head above the system curve. The gap is throttling loss. Beyond the supplied range the solver flags a fault. See the [Hydraulic Institute operating-point guide](https://datatool.pumps.org/pump-fundamentals/combined.html).

**System resistance.** Required head is static lift plus the sum of suction and other losses multiplied by (flow / reference flow)². Both loss inputs are metres at reference flow. The CW reference head is inferred from the previous electrical benchmark, assumed efficiency and calculated cooling flow. The example curves and starting NPSH values are synthetic game assumptions. Replace them with measured values to study particular machines. The base tower duty uses a 10 K rise. Excess circulation reduces the indicated rise without changing the game's weather-based pressure bins.

**Suction.** Available NPSH equals (absolute supply pressure − vapor pressure) divided by density and gravity, plus source liquid level above the floor, less pump elevation and suction loss. Raising a skid changes elevation by 2 m per step. Pressure input 0 follows the supply, and temperature −1 follows the model. Open basins assume 101.325 kPa absolute. Wet and hybrid basin temperatures use 23, 14 or 30 °C across the three weather settings. River temperatures follow the intake. Feed suction defaults to the saturated state at the last open mixer or condenser. The overrides affect suction checks only. See [Hydraulic Institute pump principles](https://datatool.pumps.org/pump-fundamentals/pump-principles) and the [IAPWS saturation pressure equation](https://iapws.org/public/documents/6dGkr/Supp-sat.pdf#page=3).

**Cavitation.** The margin is available NPSH minus required NPSH at each unit's actual flow. Negative margin produces a cavitation-risk fault. A lower-than-requested positive margin also fails the reserve check. This steady-state screening model cannot predict bubble formation, noise, erosion, transient damage or the exact onset of cavitation. The default 1 m reserve is a gameplay setting.

**Power and heat.** Each running pump draws ρgQH divided by wire-to-water efficiency. CW power replaces the reference electrical load. The last feed lift uses the source pressure and liquid density from the train solver. The feed iteration uses the bank's power, the existing 96% motor efficiency and an equivalent lift efficiency. It treats mechanical losses and throttling as heat retained by the liquid, recomputes heater balances, and iterates steam flow at fixed heat duty. Earlier condensate and intermediate lifts keep their original efficiencies. Invalid configurations can display conditional results but cannot start.

**Scope.** These controls are available in both Assembly Hall editions. The outdoor site retains reference pump assumptions when copying a design. Pump input affects net export, annual revenue and operating results. Installed equipment and upkeep remain bundled in the existing plant allowances. Extra motors and standby units have no incremental purchase or maintenance price yet. The model does not calculate branch-by-branch pipe losses or simulate startup timing, water hammer, minimum-flow recirculation or wear.

