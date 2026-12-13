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
