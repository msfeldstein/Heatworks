# Heatworks 0.12 • Assembly hall

[Play offline](<../Play Heatworks.html>) · [See the hall](<../Assembly hall.png>) · [Connect pipes](<../Pipe assembly.png>) · [Test a plant](<../Assembly test.png>) · [Two parallel trains](<../Twin turbines.png>)

The game opens in a 3D sandbox. On the first visit, the boiler, three turbines, reheater, open feedwater heater, feed pump, circulating-water pump, condenser, generator and wet tower are connected. Click **Test plant** to watch the flows. Select any turbine for its shaft output and steam conditions. Choose **Cycle charts** in the test panel for the solved paths. If the panel is closed, click the status at the bottom left to reopen it.

[Generator tutorial and engineering references](Shafts.md) · [Generator inspector](<../Generator.png>)

**Opening a 0.9 draft?** Join adjacent turbine ends with **Connect** and use **Attach generator** on a free end of each shaft. You can also start with a working example from the project menu.

**Pump workshop** opens on a CW or feed pump after the circuit is complete. [Try an outage](Pumps.md) in the Pump redundancy example or build a custom bank of up to six parallel units.

## Build a plant from an empty floor

1. Click **Empty floor**. Undo brings the previous assembly back. Click **Top** for a plan view or drag the floor to orbit.
2. Drag a boiler from Parts to the left side of the floor. You can also click a part, move the translucent preview and click again to place it.
3. Select an LP turbine and click the highlighted orange socket on the boiler. The part snaps into place and steam routes to its top inlet. If there is too little space, place it elsewhere and use **Connect**. The final turbine automatically expands to the condenser pressure.
4. Place a condenser, feed pump and cooling tower. Choose **Connect**. Click two sockets or drag from one to the other. A filled dot means the port is in use. Connect orange steam from the turbine to the condenser. Connect blue water from the condenser to the pump, then from the pump back to the boiler. In **Move**, select the tower and click **Connect cooling loop**. To pipe it yourself, place **CW pump** from Cooling. Connect the turquoise basin outlet to pump suction, discharge to condenser cold water in, then the coral warm outlet to the tower distribution inlet. Both paths are required. [See the cooling loop](<../Cooling loop.png>). Existing automatic connections need no additional piping.
5. Switch to **Move**, select the turbine, and click **Attach generator**. Leave room to one side of the shaft. Click **Test plant**. Click any reported fault to focus the part or review the plant settings. A particular design can be thermodynamically valid and still fail a cooling or water limit. The hall ignores contract output, investment ceilings and profitability requirements.
6. Stop the plant, switch to **Move** and select a steam pipe. Insert an HP turbine upstream of the LP turbine, then insert a reheater between them. Connect the HP shaft to a free, aligned LP end or attach a separate generator. Select a blue line upstream of the pump to insert a feedwater heater. Connect a red bleed from the HP turbine to the heater. Change the HP outlet pressure and watch the forecast.
7. Try feeding that heater from the final turbine instead. The plant cannot start. Restore the earlier bleed or undo. An open circuit or failed plant can still be saved.

## Controls

| Input | Action |
|---|---|
| Left drag on equipment | Move it with connected pipes attached |
| Drag clear floor | Orbit |
| Right drag or Shift-drag | Pan |
| Mouse wheel or + / − beside Top | Zoom |
| Home / crosshair | Frame the whole assembly |
| 1 / 2 | Move / Connect |
| R | Turn 90° |
| Q / E | Lower / lift by 2 m |
| C | Copy the selected part and its settings |
| G | Toggle grid and socket snapping |
| Delete | Remove selected equipment or cut a selected pipe |
| Escape | Cancel placement or leave Connect |
| Ctrl Z / Ctrl Y | Undo / redo |

Red previews can indicate an overlap. Overlapping modules can be placed for experiments, but block operation. Outside the hall, placing is disabled. Click a line in Move mode to cut it or splice in compatible equipment. Repeat a port pair to disconnect. A new line replaces the old one on a single-use socket. A turbine may feed multiple heaters. Closed heater drains return to the hotwell unless routed to the purple drain inlet of an upstream heater. Pipe connections define the cycle. Gold shaft connections determine which generator receives the work.

## Projects and experiments

Click the current assembly name for six editable examples, the empty floor and your saved copies. Heat-source examples demonstrate different steam conditions. Directly exchanging a boiler for a lower-temperature source retains the existing turbine and reheater settings, so it can fail. Open **Plant settings** for branch count, steam split, weather, cooling limits, investment scope and operating assumptions. Each turbine's inspector has its own **Edit blade rows** control.

The hall autosaves the latest draft locally. **Save as** keeps independent named copies in the same browser at this file location. Clearing browser storage or moving the HTML file may make them inaccessible. **Site view** returns to the previous site without overwriting it. **3D Assembly** returns to the hall. The hall upgrades older connected cooling lines to separate paths and adds a pump where there is space. Site view also keeps the prior single-station Save and the train library.

**Copy design to site** in Settings or the test panel transfers the calculated cycle and operating settings onto the standard site tiles. **Rebuild from site** in the assembly library expands the site's train settings into a new, automatically arranged set of connected parts. It rebuilds connections and positions, including a fresh complete circuit for a site with missing map pipes. It does not reconstruct broken site piping. In Site view, use **Test** for single-header backpressure designs. The hall currently uses a condenser and can also extract process steam. The site uses integrated generators at 98.5% efficiency and a standard cooling pump. Its two cooling lines share one tool connection. Rebuilding creates fresh generators with default ratings. The two views can give different generation, piping costs and auxiliary loads.

## Modeling limits

- One source, one condenser and one shared cooling system. Set up to three paths with matching A, B or C outlets and returns. Each path needs 1–16 turbine sections, 0–12 heaters and one final feed pump bank immediately before the heat source. Other required pump lifts are included by the solver. Open and closed heaters take their order from the blue path. Branches do not exchange bleeds or drains.
- Use up to eight stator and rotor pairs per section. See [workshop equations](Workshop.md) and [parallel flow and cost assumptions](Parallel.md). Flash geothermal uses a reinjection return and no external reheater or feedwater heaters. The 3D equipment is representative and does not specify actual plant dimensions.
- The hall uses the same C++ steam and economic calculations as the site. A directed graph is checked before solving. The model uses the physical routed pipe lengths, including elevation changes, at two metres per scene unit. Above 260 m the existing model adds $5,000 per extra metre and 0.002 MW per extra metre. River intake and outfall lengths use the reference site position. The simplified route model does not check every pipe intersection, clearance, structural support, valve, individual pipe loss or transient suction condition.
- Commissioning checks steady-state operating points. The moving markers indicate flow paths. They do not predict transit time, startup, thermal inertia or equipment damage. Fixture colors and proportions are visual aids.
- [Unreal Assembly Hall](../Hall/README.md) shares the controls and calculations with the offline edition. It uses Unreal for rendering and keeps projects in `Hall/Saved/Designs`.

## Verification

**Tools/test_hall.js** runs inside a temporary, instrumented Chrome copy with a separate browser storage profile. It checks the four heat sources, blank-floor construction, socket snapping, nozzle directions, shared and independent generators, overloads, alignment, pump overloads, custom curves, shared flow, standby transfer, N+1, cavitation risk, feed lift and energy balance, wet, hybrid, dry and river circuits, older assemblies, shaft and pipe disconnection and repair, ray picking and dragging, lift, rotation, duplication, blade settings, inserting a heater, failed extraction, parallel flow, local saves, charts and a round trip through Site view. **Tools/test_play.js** checks the previous site controls separately. Both browser checks passed along with the solver, chart, commissioning, train and parallel regression suites and the six-section CoolProp HEOS comparison.

