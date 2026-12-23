# Shadow · room sources

The room plan and lighting come from the Soundings installation. The plan contains 354 static parts and 26 emitters. Blender Cycles computed direct and indirect illumination at 64 samples per texel with up to four diffuse bounces.

Each gzip file expands to a 1,024 × 1,024 RGBA8 atlas. The RGB channels store square-root encoded light. The indirect values decode at one sixteenth the direct scale. The alpha channels carry the floor corrections applied in the installation.

## Surfaces

These [Poly Haven materials](https://polyhaven.com/license) are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Each folder contains the original 1K colour, packed occlusion/roughness/metalness and OpenGL normal maps.

Beside each JPEG is the same map as an AVIF file (4:4:4) for browsers that can read it. Each has the lowest quality that keeps a signal-to-noise ratio of 42 dB for colour and 40 dB for the other two, over all channels that the museum reads. It never reads the metalness, so the AVIF files repeat the roughness there.

- [Dark Wooden Planks](https://polyhaven.com/a/dark_wooden_planks) by Amal Kumar
- [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) by Rob Tuytel
- [Sandstone Blocks 04](https://polyhaven.com/a/sandstone_blocks_04) by Rob Tuytel

## Exhibit labels

The quoted lines refer to the [Apollo 11 air-to-ground transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=317), printed pages 315 and 316. Their times in the printed transcript are 77 seconds apart. The projector label credits NASA Kennedy Space Center, historical B-roll DVC 1560. The geometry file contains only the labels, recording metadata and room layout.
