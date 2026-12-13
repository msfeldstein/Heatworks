# Plant Designer · development notes

[Roadmap](Roadmap.md) · [Sandbox controls](Guide.md)

## Layout

Select an LP turbine in Lakeshore. Shift-click another. In **Layout → Driving dimensions**, enter a signed offset from the first equipment base to the second. X is east, Z is south and Y is elevation. **Link** creates the rule. **Set** changes it. The zero button aligns the positions on that axis and links them. Move either end to drive the chain. The first point stays where it is when changing a dimension. Release a dimension with **×**. Each axis has its own set of relationships. Close a loop by removing a redundant link first. Position locks still apply.

In Layout, drag the brass arc through quarter turns about the first machine. A shaft remains horizontal. Use **Three views** for concurrent plan and orthographic elevations. These vector drawings show equipment envelopes, selected connections and route centrelines. The wheel zooms an individual drawing. Drag to pan it. Select machines directly in each view and use Shift to extend the selection. The heading of each drawing moves the 3D camera to that bearing. **Fit** fits all three views.

**Index → New layer** moves the selected equipment into a folder. Choose a parent to nest it. A parent selection includes the contents of sublayers. A layer can be hidden without removing anything from the cycle. Dissolving a folder retains equipment and moves its contents to the parent. **Place linked copy** in Layout creates a separate installation sharing equipment specifications. Changes propagate between copies in the active unit. Site placement, tags, electrical destinations and pipe routing stay local. **Detach** allows independent editing again. Use **Mirror X** or **Mirror Z** during placement to reflect the assembly layout. Components keep their manufactured handedness.

## Section & exploded view

Select a group in Layout. Open **Section & exploded view** to move a cut plane through equipment and lines. Set an axis or use the view direction. Change azimuth, slope and offset, then reverse the cut to see the other side. **X-ray** changes the transparency of equipment. **Spread** temporarily separates machines along an axis and draws leaders to their installed positions. Press Escape to restore the solid installation. These tools leave the thermodynamic model alone. The dedicated machine cutaways include additional details and motion.

## Evidence

- `Tests/driving.cjs` checks signed driving offsets, reverse moves, conflicting constraints, invalid endpoints, duplication, four rotations, independent arrays and save round trips.
- `Tests/organization.cjs` checks hierarchy membership, invalid parents, cycle rejection, layer and equipment ID remapping, linked updates and conflicts, and mirror transforms.
- Unreal runs **DesignerDriving** and **DesignerDrawing** exercised the Lakeshore LP chain, all drawing panes and a viewport rotation with undo at 1536 × 900. **DesignerOrganization** covered the nested tree, visibility, linked mirror placement, independent editing and existing plan tests at 1280 × 720.
- **DesignerSection4** exercised those tools together with section, transparency and assembly spread at 1280 × 720. Returning to the solid view preserved original positions and power. Earlier tests found an undo visibility regression and a generated script syntax error. The bundle compiler now validates the full assembled module with Node when available.

## Civil design and inspection

Use **Site → Earthworks**. Select a condenser, then choose **Fit base**. Change finished elevation, width, depth, slab thickness and the two unit rates before applying. **Seat** places the selection on the finished surface. **Draw pit** starts from a free rectangle. The renderer cuts the editable terrain and apron instead of hiding buried equipment. Retaining walls and the working floor follow the same footprint as the earthwork quantity estimate. Deck, pump and pipe elevations feed the existing plant model. Buried bases cannot leave the excavation. The tool screens simple rectangular retained cuts and raised slabs. Earthmoving and concrete rates are editable game assumptions. It does not simulate soils or groundwater.

**Site → Maintenance clearances** checks a casing lift or an axial withdrawal volume. Pick a machine and an end. Highlighted conflicts include nearby equipment, unrelated lines in the active unit, retaining walls and turbine halls. Extend a pit using the proposed change and check the result before accepting. Handling volumes are approximations. Individual steel members, personnel space, load capacity and rigging need separate review.

**Site → Enclose train → Build out interior** adds a configurable steel grid, floor, lift, laydown strip, removable roof bay, conduit, cable trays and ventilation. Under Layout, **Snap XZ** finds a nearby grid or foundation point. **Seat XYZ** includes level. Choose **Walk to lift** and press **G** near a landing to travel. The floor has openings at equipment and pipe intersections. Each additional ventilation bank adds an assumed 15 kW to online site services. Structural quantities and allowances are exploratory estimates.

## Routing

On a line, open **Pipes → Find path → Compare corridors**. Switch the objective among length, installed cost, pressure drop and service access. A proposal is solved on a copy. Filtered duplicates share the same path. Clear routes rank before routes with conflicts. Choose an option for a full preview, then apply or cancel. This ranks sampled corridors and makes no claim to a global optimum.

## Further verification

- **DesignerEarth2** tested a 7 m cut below Lakeshore’s condenser, checked the walk surface, restoration, pricing, pipe changes, history and the CAD suite in Unreal at 1440 × 900. Separate numerical tests cover soil volumes, paving, support, offsets and rotated copies. A 30 × 21 m slab at −6 m with 0.75 m slab thickness gives 4,252.5 m³ excavation and 683.76 m³ concrete. At the initial game rates the allowance is $402,746.40.
- **DesignerService** and **DesignerFrame** passed the obstruction, extension, hall, lift and original elevated-access tests across the two sessions. A 27 m lift traveled both ways. Seven ventilation banks reduced export by 105 kW. The automated load sweep tested 0 through 16 banks and the full model suite passed 17 checks before the route comparison tools were added.
- **DesignerRoutes** verified choice, pressure vs cost, installation and undo plus existing route and station conflict tests. On Lakeshore’s L02, the lower steelwork proposal was 55.91 m, $5.65M and 5.81 kPa loss. The direct search returned 58.26 m, $6.01M and 4.55 kPa loss. These are simulation results at the test design point.

## Spools, schedules and pipe grade

**Pipes → Fabrication & schedules** includes 24 NPS and schedule pairs. The [S.K. Fitting dimensional chart](https://www.skfitting.com/en/standard-hub/asme-b36-10-pipe-dimensions/) supplies the OD and wall inputs. The game computes the inside diameter from those two dimensions. These are dimensional presets only. They do not rate a line for pressure, material or service.

Use automatic welding or flanging to target a shipping length. The automatic pass tries to avoid fittings and elbow lands. Joints are individually editable as percentages of developed length, so moving the pipe also moves the joints. The model limits a run to 24 joints. Reducers change downstream flow area, wall heat transfer, straight-run cost and friction, and add a localized pressure step. Changes of section use a simplified loss coefficient. Liquid runs distribute remaining elbow and valve losses by length. Flanges, expansion joints, hangers, anchors and welds have separate budget allowances. Hangers are shown as connection points, with no strength calculation. One graphical envelope represents parallel barrels.

**Shape → Grade & burial** reports cumulative rise, level length and covered length. Grade a gravity run between nozzle leads using a minimum percentage. An uphill-facing terminal or insufficient elevation can make the request impossible. The proposal preserves the terminal geometry. Check actual hydraulic performance before accepting a design.

**DesignerFabrication2** ran a reducer on the Lakeshore crossover, traced its loss event and installed each type of joint. It covered an NPS 16 Schedule 40 selection, sloped routing, undo, route comparison and the pre-existing cross-unit clearance and batch routing checks. The automated suite now covers 18 test groups.
