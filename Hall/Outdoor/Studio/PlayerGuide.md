# Heatworks • Outdoor Works
[Current sandbox guide](../Sandbox/Guide.md) · [New plant examples](../Sandbox/Gallery.md)

The following guide describes the earlier Studio build and its five original tours.

## First shift

[Launch Outdoor Works](<../../../Play Outdoor.cmd>)  ·  [Engineering notes](Engineering.md)  ·  [Test results](regression.json)

![Lakeshore at sunset](Gallery/92.png)

**Start with Tours → Lakeshore.** The Tours button is at the lower right of the yard. This opens a temporary running plant with a pressurized water reactor, one high-pressure turbine, a reheater, three low-pressure casings, a generator and a common condenser. Choose Power train to see the shared shaft. Select Rotor cutaway and use Next unit to follow the individual casings. Hide flow exposes the blades while they turn.

Drag to orbit, scroll to zoom, use left and right arrows to step through the tour, Space to pause, L to cycle lighting and H for a clean frame. The speaker cycles through four volume settings, starting muted. Esc returns to the previous yard. **Build a copy** replaces the working draft as one undoable edit. Use **Save as** first to keep a named version of your previous plant across restarts.

![Five live examples in the gallery](Gallery/98.png)

| Tour | What to investigate | Net output at the starting point |
|---|---|---:|
| Lakeshore | Measure the effect of unequal LP steam shares on a common shaft | 1,059.94 MW |
| Summit | Follow high-pressure feedwater through a closed heater. Its drain returns to the open heater | 193.71 MW |
| Canyon | Compare hybrid and wet cooling at full gas and steam output | 644.49 MW |
| Cascades | Inspect the separate river intake and discharge. Move the station inland to raise cost and pumping demand | 53.44 MW |
| Twin flow | Trace two independent turbine trains and generators to their shared heat sink | 167.80 MW |

### Cutaway views

[Lakeshore with steam](Gallery/93.png) · [Same rotor with flow hidden](Gallery/110.png) · [Summit closed heater](Gallery/95.png) · [Feed pump](Gallery/37.png) · [Circulating pump](Gallery/39.png)

In Lakeshore, LP turbine 04 passes about 345.4 kg/s and delivers 241.08 MW of shaft power on its own. The station gross figure includes its neighbors and generator losses. In Summit, select the closed heater to trace separate tube-side water and shell-side steam, then use Next unit to compare the open mixer.

## Build at plant scale

Drag equipment from **Parts** onto the 600 × 400 m plot. Use **Connect** and choose the first port. The list filters to compatible destinations. Check open ports after inserting a branch. A compatible port only establishes a connection. The startup checks evaluate flow direction, pressure, drive alignment, ratings and the rest of the cycle.

**Layout** gives the first selected part a colored three-axis handle. Drag the center on a horizontal plane or move one axis. Pause briefly during a drag to see a live estimate of output, installed pipe length and cost changes. Release to commit, or press Esc while holding the handle to cancel. Coordinates are in metres with X east, Z south and Y up.

![Moving a whole shaft train together](Gallery/74.png)

- Shift-click to extend a selection. B draws a box around equipment centers. **Shaft train** follows the drive couplings, while **Circuit** follows every connected link.
- Set the grid pitch, aisle gap, face alignment and socket snapping independently. Alt while dragging gives a 1 cm step. The arrow keys and Page Up / Page Down nudge the selection in Layout.
- Use **Turn**, **Duplicate** or **Remove** on the whole group. Internal connections and pinned routes travel with it. A copied train still needs the external steam and water connections. Change the number of parallel trains in plant settings as needed.
- **Save selection set** bookmarks the equipment IDs. **Bookmark camera** records the camera and its projection. These travel with the design. Measurements are fixed survey marks in world space.
- Std, L and XL scale the equipment, civil envelope and nozzles. Set the actual generator and turbine ratings separately.
- In **Site**, drag out a slab or draw roads, paths, barriers, drainage or lighting. Linear tools snap to the longer direction on a 1 m grid. Hand-drawn access lanes screen for obstructions. Each placement adds cost, even when it overlaps another.

## Fit a pipe

Select a line in **Pipes** or pick the pipe in 3D. **Shape → Compare paths** previews the current centerline and candidate corridors in plan and elevation. Compare length, loss, capital and net output. The proposed route can be installed even if it has a warning. Inspect the cause before relying on it.

![Comparing possible suction lines](Gallery/108.png)

**Pin editable waypoints** locks the automatic bends. Choose a numbered point and drag the handles or enter exact coordinates. Insert midway to split a span, or set an elevation and use **Pick point in 3D**. Direct joins allow a slope. A three-letter axis order makes square runs between targets. The curve option uses two tangent handles on opposing nozzles. **Return to automatic** clears the waypoints while retaining the pipe specification.

![Moving a pinned pipe bend with a live cost and power estimate](Gallery/75.png)

**Size** changes the internal diameter, parallel barrels, roughness, wall thickness, assembly temperature, elbow family and insulation. Use **Compare bore sizes** to see the tradeoff. **Growth & wall section** displays running weight, estimated hoop stress and free thermal growth. Insert a U-bend to explore extra length, support placement and flow resistance.

**Fittings** installs a gate, check, globe, strainer or meter. A target percentage requests a station along the pipe. The model moves the fitting to the closest straight with space. Use its distance button to frame the installed position. A closed valve blocks flow. Short runs with no suitable straight get a clearance warning.

![The process schematic with an installed valve](Gallery/106.png)

In **P&ID**, click the pipe. The sidebar lists its real bore, wall, losses and fittings in flow order. Select an installed fitting to jump back to it in 3D. Schematic symbols can be rearranged without moving physical equipment.

## Diagnose a failed design

Select **Commissioning → Over the crest** for the first guided problem. The warm return is intact. The cold suction line rises too high for atmospheric pressure to sustain the column.

1. Follow **Locate low pressure**. On the hydraulic graph, the gold line is elevation. When the hydraulic grade falls below the red vapor limit, a continuous water column is infeasible.
2. Jump to the minimum margin in 3D. Lower the high waypoints or compare other routes. Watch the suction pressure, pump demand and clearance checks together.
3. Open **Brief** and run the acceptance test. It checks two operating points and a capital limit. Reopen the project to continue, restore the best accepted design or save an independent copy.

![Pressure failure at a high point](Gallery/77.png)

The other four commissions cover shaft alignment and LP distribution, summer cooling limits, thermal performance under a budget, and N+1 cooling pump service. Every commission has its own draft and best result. **Back to sandbox** restores the previous assembly. An incomplete plant remains editable.

## Compare designs

Open **Checks** to inspect energy balance, condenser conductance, line quantities and costs. Use a colored data overlay to find the largest losses. Select a marker to go to that pipe. The steam profile plots pressure, temperature, velocity, enthalpy and accumulated wall heat loss. A step at a fitting shows a local pressure drop. The liquid plot uses the pump datum to report absolute head and pressure margin.

![Steam-line pressure changes at a throttling valve and two elbows](Gallery/109.png)

In this test, a partially closed gate causes 312.41 kPa of the line’s 391.49 kPa loss. Select **Largest local loss** to find it in the yard. In **Fittings**, open the valve to compare the output.

**Operating range** solves six heat inputs in three weather cases. Select a blocked cell to see the reason. Enable throttle governing to model first-stage pressure at partial load. The Control room can start a temporary shift at a feasible cell. Returning restores the design point.

![Operating range and a trial dispatch](Gallery/76.png)

**Annual comparison** compares the same plant with wet, hybrid, dry or river cooling. Pin the current plant, close the sheet, edit the heater arrangement or pipe layout and return. The pin retains the original design for this session. It uses the current duty and fuel tier so you can isolate the effect of the edit. Select a row to see the breakdown. Prices inside this study do not change career finances.

![Annual comparison with summer water restrictions](Gallery/107.png)

Blocked hours earn no revenue and burn no operating fuel. Capital recovery and fixed service continue. Applying air cooling removes the water circuit, and changing back creates a replacement. Undo the change to recover a custom bank and piping. Check the selected case for a new sink location and any clearance flags.

## Camera and editing

| Input | Action |
|---|---|
| Left drag / middle drag / wheel | Orbit around the pivot, pan, zoom toward the cursor |
| F / Home | Frame the selection or line / frame the site |
| 5 / compass center / Iso | Toggle projection / plan / isometric direction |
| Numpad 1, 3, 7 | South, east and plan. Shift reverses the side views |
| Tab / H / Shift + L | Fold rack / hide controls / change yard lighting |
| J / L / I / V | Layout / Pipes / Checks / cycle data overlays |
| M | Measure between two surfaces. Hold Shift for a port or Alt for a footprint center |
| Ctrl + A / Ctrl + D / Ctrl + Z | Select all / duplicate / undo |
| P / Esc | Process schematic / leave the current tool or view |

![The triple LP drive at night](Gallery/94.png)

This build runs locally through Unreal Engine 5.9 in game mode. The engineering model is for experimentation. [Model assumptions and independent checks](Engineering.md) explain how to interpret the numbers.
