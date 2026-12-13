# Connected Systems · development notes

In an idle sandbox, select **P&ID → Edit plant on diagram**. Select an item on the drawing, then choose a port, start a connection, click the destination symbol or select it from the list, and choose a compatible port. The direction follows the sockets. Occupied sockets cannot be silently reassigned. A connection may still fail commissioning. Select a line to disconnect it.

Use **Place in free space** to add equipment near the selected item. **Set 3D base** changes a machine's physical coordinates in metres. The separate Arrange tool only moves symbols on paper. Diagram and yard edits share undo, redo, autosave and the process calculation. These tools remain unavailable in the utility campaign.

The **ConnectedDrawing** native run on Lakeshore disconnected the HP turbine and showed a failed circuit, reconnected the reheater, recovered net power, repositioned the pump, added and removed equipment and restored the original serialized model. The same run covered extending a plant from its ports, pipe fabrication and route comparison. This verifies active-unit schematic editing. Cross-unit networks are a separate development step.
