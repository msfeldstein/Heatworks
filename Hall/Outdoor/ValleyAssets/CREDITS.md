# Landscape asset credits

The following source maps and plant geometry are from [Poly Haven](https://polyhaven.com/license) under CC0. They are imported locally. The game does not request anything from Poly Haven while running.

- [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) by Rob Tuytel, Rico Cilliers
- [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) by Rob Tuytel, Rico Cilliers
- [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) by Rob Tuytel
- [Grass Ground](https://polyhaven.com/a/grass_ground) by Charlotte Baglioni
- [Rock Face 03](https://polyhaven.com/a/rock_face_03) by Dario Barresi, Rico Cilliers
- [Asphalt 02](https://polyhaven.com/a/asphalt_02) by Rob Tuytel
- [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy) by Greg Zaal

The sky uses the tone-mapped panorama. The vegetation uses the fir bark, twig and jacaranda leaf textures on custom geometry. Static terrain uses the grass colour and normal maps, aerial meadow colour and rock colour. The road uses asphalt colour.

## Expanded valley geometry

- [Grass Medium 01](https://polyhaven.com/a/grass_medium_01) by Rico Cilliers (modeling) and Rob Tuytel (photography).
- Fir Tree 01 (third tree) and Jacaranda Tree geometry from the same CC0 collections linked above.
- The game uses selected grass clumps, remeshed wood and clustered foliage positions. The derived low-detail trees and other landscape geometry are procedural. The public source files are only build inputs. Rebuild the local binary with `python Outdoor/Sandbox/trees.py`. This reads or caches the relevant parts of the original glTF models in Setup, verifies each byte range and writes `Content/Scenery/ValleyStand.bin`.
- The materials on the solar heliostats use the existing local sky panorama. No additional sky asset is needed.
