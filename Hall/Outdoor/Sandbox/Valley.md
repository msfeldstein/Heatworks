# Valley field guide

[Sandbox controls](Guide.md) · [Site engineering](Dispatch.md) · [Images](Gallery.md)

![Overlooking the mill district](Gallery/Milltown.png)

## Find your way

Press **N** in the yard. The elevation map covers about **4.05 × 3.26 km** for walking or flying. The outlined **1.80 × 1.20 km** construction zone sits between the highway and the river. Beyond the survey, the landscape continues to the mountain skyline. The high ridges are distant scenery.

Scroll to zoom the map and drag to pan. Click to drop a pin. **Profile** plots an elevation section between two points. Choose **Orbit**, **Walk** or **Drone** at the pin. **Back to plant** restores your previous plant view. The survey uses elevations from Unreal's own triangulated surface. Water, raised road decks and the local walkable galleries get separate height tests.

- **River crossing** frames the bridge, the river and the station. **Bridge walk** puts you on the pedestrian side of the deck.
- **Dispatch yard** shows freight movements. **Main street** and **Mill green** lead to the far bank.
- **West overlook** faces the old and new plant parcels. **Switchyard** takes you toward the regional grid tie.
- Move with **WASD**, hold **Shift** for speed and drag to look. **Q / E** lower or raise the camera. **Space** returns to walking height. While walking, the wheel changes the lens. **Esc** returns to the plant view.

The vehicle and freight movements are scenery. They carry no fuel inventory. Stay aware of the camera height when crossing the river or entering a building. The camera follows the terrain and selected walking surfaces. It can pass through other objects.

![Valley survey and plant locations](Gallery/Survey.png)

## Make a flythrough

1. Frame a perspective view and press **K**. Record a second shot from another angle. Walking and drone views work too.
2. Open **Units → Flythrough** or press **Shift + K**. The list is shared with the active unit’s saved views. A unit can have 24. **Auto flight** appends a suggested route based on the equipment footprint, up to the remaining capacity.
3. Choose a numbered marker or a shot. Rename it, move it earlier or later, or replace it with the current camera. Adjust the initial hold, travel time, lighting and vertical field of view. Older orthographic bookmarks play in perspective. Changing the visual light or plume drift leaves the thermodynamic weather alone.
4. **Preview** runs a copy of the station. **Space** pauses, the arrows jump between shots, the time bar scrubs and **H** removes the overlay. Click the speed button for 2×, 4×, ¼×, ½× or normal speed. **Esc** returns to the editor.
5. **Save sequence** commits the list as one edit. Closing the editor without saving discards changes inside the editor. Views recorded with **K** outside the editor have already been committed. Use **Units → Run station → Flythrough** to watch an operating trial with your current dispatch mix.

| Move | Camera behavior |
|---|---|
| Arc | Interpolates the aim point and takes the short turn around the subject. Distance changes smoothly on a logarithmic scale. |
| Dolly | Travels on a straight line between eye positions while blending the viewing direction. |
| Fly over | Adds an arch to the straight move. Increase altitude or add a waypoint to clear a tower. |
| Orbit | Circles the subject once and cuts to the next shot. |
| Cut | Holds the pose for its full duration and then changes shots immediately. |

The last shot leads back to the first. The map shows the horizontal track. Arc, Dolly and Fly over have eased starts and stops. A light change happens at a shot boundary. Low routes can clip through steel or foliage, so use the preview. Playback is real time in Unreal. It does not write a video file. To render a sequence to MP4 or WebM, use the [Linux flythrough recorder](../../../README.md#record-a-flythrough-on-linux).

![Editable camera route](Gallery/Flythrough.png)

## Artwork and rendering

The original valley combines layered ground and exposed-rock materials, wind-driven canopy and grasses, near and distant tree meshes, a shaded river, gravel bars, moving vehicles, a freight consist, steel bridges and a riverside mill district. The through truss uses three 102 m spans. Public [Parker truss dimensions](https://historicbridges.org/truss/parker/nbisheet.pdf#page=1) informed the sense of scale. The scenery and roads are fictional.

The game uses instanced geometry and progressively simpler trees at distance. [Asset credits and source links](../ValleyAssets/CREDITS.md) describe the CC0 foliage, surface textures and panorama. Plant interiors use custom profile meshes. The solar mirrors, support grating, water, moving steam and plumes use dedicated materials. The renderer favors legible equipment and an interactive camera. Remaining visual shortcuts include distant foliage cards, repeated industrial details and procedural traffic.
