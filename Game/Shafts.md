# Heatworks 0.10 | Turbines, pumps and generators

[Play offline](<../Play Heatworks.html>) · [Generator controls](<../Generator.png>) · [Connections](<../Pipe assembly.png>) · [Assembly guide](Assembly.md)

## Try the new hardware

1. Open the assembly name menu and choose **Coal steam**. Select **Test plant**. The three turbine casings share a generator. Click the generator in the results or the gold machine at the end of the line.
2. Reduce the electrical rating to 100 MWe and test again. The forecast shows the required output and startup is blocked. Undo, lower efficiency to 95% and compare net export and annual result.
3. Select the generator and press E. The disconnected centerlines produce a red dashed link. Click its fault in the test panel, then **Align Generator**. This moves the second machine if there is clearance. Undo works for alignment and disconnection.
4. Load **Twin turbines** to try independent generators. Each machine receives the combined power of its connected turbine sections. The steam circuit and shaft connections are separate.

## Build your own

Select a turbine and choose **Attach generator** to put a generator on a free end. Alternatively, pick **Generator** from the parts rack and click a highlighted shaft end with snapping enabled. You can also place the machine anywhere and use **Connect** to join gold sockets. Click the same pair again to disconnect. A new connection replaces the old one on that end.

To share a generator, use **Connect** between adjacent turbine ends, then attach the generator to the last free end. Each shaft requires a single generator. For two independent shafts, attach one to each. Casings must line up horizontally and face each other. The game accepts clear coupling gaps of 0.24–7 m in its stylized scale. Aligning one pair may move another coupling out of line. Check the whole train before running.

Existing 0.9 assemblies retain their equipment and pipe endpoints. They need shaft connections and generators before startup. Save a copy before experimenting. Loading an example replaces the active draft and can be undone.

## Nozzle layout and routing

- HP steam enters a chest on top and leaves through the casing side. The IP casing has top admission and a top crossover outlet. Bleeds use side connections. Axial ends are reserved for the rotor.
- The LP inlet sits on top. At floor level the exhaust exits a side hood. At 10 m elevation and above it opens below. Snap a new LP casing onto a condenser exhaust inlet to seat it above the condenser. A directly aligned exhaust takes the short vertical route.
- The feed pump has a radial side suction and upward discharge on the barrel. The drive motor is separate. The routing algorithm favors a low suction run and a straight final approach.
- Automatic routes compare orthogonal paths, detours and elevations, then round the bends. The game counts the resulting pipe length and excludes shafts. Busy layouts can still have clashes. The game does not solve pipe stress, fluid transients, pressure losses through individual fittings, suction head or structural support design.

These are representative arrangements. See [FM Data Sheet 13-3, Figure C-1](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B91B1D5DF-44B5-431F-9B9E-F29E03A20C60%7D#page=55) for the steam path and coupling layout, [Capture Power process flow diagrams, page 9](https://assets.publishing.service.gov.uk/media/5a758e31ed915d506ee7fbc3/K22_Process_Flow_Diagrams.pdf#page=9) for the condenser and generator arrangement, and [Flowserve WNC instructions, section 3.3.1](https://flowserve.co/uploads/20240124/b3615456dc73ecf6d8caf0dc5fb98ba9.pdf?t.download=true#page=13) for multistage pump nozzle options.

## Electrical model and limits

For each shaft the game sums the section work after extraction, weighted by train flow. Electrical output in MW equals shaft MW multiplied by the selected efficiency fraction. The difference is conversion loss. Any generator exceeding its own electrical rating blocks startup. Changing the rating alone adds no power. Gross electrical power includes the separate gas turbine in combined cycle. Net export subtracts house loads. The shared solver uses the power-weighted generator efficiency to update the operating point and cash flow.

The initial 98.5% efficiency and 250, 1,400, 300 and 75 MWe ratings for coal, nuclear, combined-cycle steam and geothermal are editable game defaults. The turbine package includes generator cost. Extra generators and rating changes do not currently have separate prices. This steady-state model omits speed matching, gearing, detailed electrical losses by load, reactive power, grid synchronization and rotor dynamics.

The editable mechanical layout is available in both Assembly Hall editions. **Copy design to site** transfers cycle settings. The simplified outdoor site uses integrated 98.5% generators and recalculates routes. Rebuilding from the site creates fresh couplings and default generators. The earlier River Bend prototype uses its own controls.
