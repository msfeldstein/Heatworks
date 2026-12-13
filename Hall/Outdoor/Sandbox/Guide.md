# Heatworks Outdoor Works
## Build a station in the valley

[Plant Designer tools](PlantDesigner.md) · [Launch on this PC](<../../../Play Outdoor.cmd>) · [Plant gallery](Gallery.md) · [Engineering and cost model](Dispatch.md) · [Test record](Verification.md)

![Northbank from the river crossing](Gallery/Northbank.png)

Start with **Plans → Station gallery → Northbank → Run station**. Press **D** to open dispatch, enter **975 MW** and choose **Match target**. Set **Makeup cap** to **4,600 m³/h**, then match again. The second case needs a different mix of generators. Compare the water and cost columns. Trip the largest unit to see how much power the other three can deliver.

**Esc** leaves a trial. From an open dialog, close it first. For an editable version use **Build copy**. **Save as** keeps a named copy of the working plant before you build over it. Edits automatically update the draft. **Ctrl + Z** can reverse a replacement during the session. Tours, previews and dispatch trials run on copies.

The **?** button opens an illustrated guide with links to the tools. The original controls reference remains under **All controls**. The [earlier Studio guide](../Studio/PlayerGuide.md) covers the original turbine, pipe and control-room tools.

## Build, Plans and Units

| Workspace | Try it |
|---|---|
| **Build** | Drag from Parts, or select a part and click to place. Orbit with the left button. Hold the middle button to pan. Scroll to zoom toward the pointer. Use **1** to move equipment, **O** to orbit and **F** to frame a selection. |
| **Layout** | Shift-click several pieces or use **B** to box-select. Pick a shaft train, align exact points, fit shaft gaps, space parts along an axis and pin dimensions. Select a measurement to revisit it. |
| **Plans** | Select parts and save a blueprint, or use **Ctrl + C** and **Ctrl + V** for a quick copy. The plan keeps the machines and connections inside the selection. The six starter assemblies include a triple LP island and a feed-heating string. |
| **Placement** | **R** turns and **Shift + R** reverses. **Q** and **E** change elevation. Move the preview, enter coordinates, or choose a free port to mate. **Enter** places and **Esc** cancels. Arrays use anchor spacing in X and Z. Up to 48 copies share a single undo step. |
| **Units** | **Add unit** starts a preview on the current site. **Copy active unit** takes the entire unit, including its site layout. Each unit has local part IDs. Switch the unit being edited or frame the entire station. |
| **Index** | **U** opens the equipment list. Search, tag, lock, isolate, hide or mute a service. **H** hides selected parts and **Shift + H** restores them in the build view. Hiding something leaves it in the engineering calculation. |
| **Pipes** | Select a connection, draw a route or ask **Find path** for a proposal. Compare the proposed geometry and operating result before applying. Route sets can address multiple lines together. |
| **Checks** | Review the P&ID, T–s diagram, operating range, cooling water, hydraulic profiles, energy, plant costs and annual comparison. The diagrams and headline meters track the active unit. |
| **Units → Run station** | Operate the full station, frame a unit, open a cutaway and test trips. Press **D** to edit the dispatch board, **C** for a cutaway, **L** for lighting, **W** for visual plume drift or **H** to hide instruments. |

The reusable plan shelf stores up to 120 entries, subject to the size of the local files. **Save blueprint** captures selected machinery. **Plans → Save active unit** includes the current unit’s site work, measurements, camera sequence and operating assumptions. **Place unit** starts a separate block, and **Open copy** replaces the working yard in one undoable step. Use a named assembly for a whole station with service roads, views and multiple units. For an independent new source, add another unit. For another steam train sharing a source, edit the active unit.

![Placing a complete unit with a rotated layout](Gallery/Capture.png)

Named copies appear in the assembly library under the plant name at the upper left. The library verifies the disk write before confirming the save. Each name must be unique. If the named library is unreadable, it stays protected while the main draft and separate blueprint shelf remain available. The blueprint shelf alternates two files with a checksum and uses the newest valid version.

## Try a shared steam header

1. Tour **Lakeshore** and choose the power train. The high-pressure turbine feeds a common reheater and three low-pressure casings. The terminal expansion paths share inlet conditions and the condenser. Each has its own crossover and exhaust losses.
2. Build a copy, select an LP casing and change its flow share, efficiency or blade rows. Watch how the power split and exhaust moisture change. Use **Fit shaft** to realign couplings.
3. Start a connection from a compatible outlet. Add a machine from the connection panel, or choose an existing port. A valid drawing can still fail its startup checks. Use the highlighted machine or line to find the cause.
4. Try **Twin flow** for two trains with different pressure schedules and generator paths. **Summit** has a supercritical steam supply, an open mixer, a closed heater and a cascaded drain.

![High Line service gallery](Gallery/HighLine.png)

## Route a congested plant

Select a pipe and try **Draw path**. Click on the work plane to set bends. Use **Q / E** to move that plane, **R** to change bend order, **Shift** to constrain direction and **Alt** for fine placement. **Backspace** removes the last point. **Enter** applies the preview.

Use **Units → Clearances** after placing a neighboring power block. Inspect a listed crossing to jump to the run and its 3D marker. The path search accounts for equipment and neighboring pipes. The station excludes units with penetrating pipe runs or overlapping machinery until repaired. **Test plant** can still diagnose the active unit in isolation. A route search can fail to find a path that a human can draw.

## Expand the site

The buildable parcel is **1,800 × 1,200 m**, nine times its previous area. X runs east from −1,500 to +300 m. Z runs south from −600 to +600 m. Y is height. Existing equipment keeps its old coordinates. One unit supports up to 160 machines, 500 links and 240 site elements. The station limit is eight units, 200 machines, 620 links and 380 site elements in total.

- **Site → Valley grounds** switches between clear, tree belts and woodland. Trees on unused land retire as you develop the site. Hand-placed landscaping remains where you put it.
- **Connect road** proposes a service road to the perimeter or another unit. Select an existing road first to control the start. Review the distance and price. The individual runs remain editable.
- Fit a turbine building to the train or draw a hall manually. Set dimensions, crane, opening and cover. **Mill Creek** shows a rail siding, hopper cars, buildings and a crew yard.
- Use **High Line** to climb to a 12.2 m service deck. Drag walks and stairs to a landing edge. Deck connections create openings. Select the pipe rack, choose a line and a tier and preview it before accepting. The checks cover selected geometric conflicts and reachability. These structures have no certified strength or egress analysis.

[Explore the valley and record a flythrough →](Valley.md)
