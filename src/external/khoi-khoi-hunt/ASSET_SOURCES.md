# Khoi Khoi Hunt — Wildlife & Environment Asset Sources

Updated: 2026-12-30

## Rigged wildlife (bundled locally)

The interactive species below use local GLB files under `public/assets/khoi-khoi-hunt/wildlife/`. Each file was inspected directly: every model contains one skin and five animation clips (`eat`, `idle`, `run`, `sleep`, `walk`). The six files total approximately 603 KB, are cloned with Three.js `SkeletonUtils.clone` so each animal has an independent skeleton, and are precached by the PWA service worker.

| Species | Local file | Size | Triangles | Source / license |
|---|---|---:|---:|---|
| Lion | `wildlife/lion.glb` | 83 KB | 1,000 | [Animundo Lion](https://animundo.app/animals/lion/) · CC BY 4.0 |
| Impala | `wildlife/impala.glb` | 90 KB | 1,100 | [Animundo Impala](https://animundo.app/animals/impala/) · CC BY 4.0 |
| Zebra | `wildlife/zebra.glb` | 112 KB | 1,500 | [Animundo Zebra](https://animundo.app/animals/zebra/) · CC BY 4.0 |
| Giraffe | `wildlife/giraffe.glb` | 107 KB | 1,500 | [Animundo Giraffe](https://animundo.app/animals/giraffe/) · CC BY 4.0 |
| Rhino | `wildlife/rhino.glb` | 92 KB | 1,500 | [Animundo Rhino](https://animundo.app/animals/rhino/) · CC BY 4.0 |
| Wildebeest | `wildlife/wildebeest.glb` | 107 KB | 1,500 | [Animundo Wildebeest](https://animundo.app/animals/wildebeest/) · CC BY 4.0 |

The existing herd state machine selects the rig's eat/idle/run/sleep/walk clips according to grazing, resting, walking and fleeing states. The impala, zebra, giraffe, rhino and wildebeest retain procedural silhouettes as fallbacks if a model or animation cannot load. The lion also has a procedural fallback so the predator encounter is not removed by an asset-loading failure. Elephant and kudu remain procedural because the supplied Grab3D elephant is a large static mesh without a walk rig; replacing the animated fallback with it would make the herd visibly slide.

### Required CC BY 4.0 attribution

- Lion by Animundo (animundo.app), CC BY 4.0.
- Impala by Animundo (animundo.app), CC BY 4.0.
- Zebra by Animundo (animundo.app), CC BY 4.0.
- Giraffe by Animundo (animundo.app), CC BY 4.0.
- Rhino by Animundo (animundo.app), CC BY 4.0.
- Wildebeest by Animundo (animundo.app), CC BY 4.0.

## Environment assets (Grab3D CC0)

The original Grab3D basket `LICENSE.txt` confirms CC0 1.0 for the archive. The selected environment files are loaded as modular GLBs:

| Asset | Runtime source | Size / mesh cost | Use |
|---|---|---:|---|
| Beach segment | [Grab3D Beach Segment](https://grab3d.com/models/nature/beach-segment/) | 525 KB · 7,894 triangles · 4 × 4 m tile | Twelve shared-geometry instances form the southern shoreline edge |
| Ocean wave tile | [Grab3D Ocean Wave Tile](https://grab3d.com/models/nature/ocean-wave-tile/) | 388 KB · 6,254 triangles · 4 × 4 m tile | Twenty-four shared-geometry instances sit beyond the playable boundary; subtle group drift supplements the static wave mesh |
| Sand dune | [Grab3D Sand Dune](https://grab3d.com/models/nature/sand-dune/) | 681 KB · 11,572 triangles · approx. 6 × 5 m | Six instances dress the coastal scrub; player and spear blockers match their visible footprints |

Repeated coast modules use `THREE.InstancedMesh` and share source geometry/materials rather than creating a separate mesh/material copy per tile. Grab3D texture anisotropy is capped at 2, and imported mesh shadows are disabled on touch devices. Successful Grab3D requests are runtime-cached by the service worker after the first online load.

## Deliberately not loaded

The basket's high-detail lion, elephant, rhino, giraffe and zebra are large static models (roughly 14–31 MB and hundreds of thousands of triangles each). They do not provide rigged locomotion, so loading them into a phone-first scene would add download, texture and GPU cost without solving animation. The smaller rigged Animundo animals above are used instead.

The basket's tall wooden palisade is medieval-looking and does not fit the open Botswana bushveld. The modular dry-stone wall is reserved for a future built camp/settlement if a suitable location is designed; natural rock boundaries remain the better fit for the current wilderness edge.

## License / maintenance notes

- Animundo wildlife models are CC BY 4.0; preserve the species-specific attributions above in any public credits screen or distribution notes.
- Grab3D basket `LICENSE.txt`: CC0 1.0 for every included model.
- Grab3D lion/elephant/rhino meshes are marked AI-assisted in the archive license. They are not used in the current interactive herd; keep their AI-assisted origin disclosure available if they are adopted later.
- Grab3D beach, ocean-wave and dune models are marked procedural in the same license file.
- The local rigged GLBs are bundled so the wildlife does not depend on cross-origin downloads and can be precached for offline play.
