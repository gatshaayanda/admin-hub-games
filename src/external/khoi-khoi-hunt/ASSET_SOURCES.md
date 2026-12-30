# Khoi Khoi Hunt — Wildlife & Environment Asset Sources

Updated: 2026-12-30

All integrated external models below are licensed CC0 1.0. The original Grab3D basket's `LICENSE.txt` confirms the archive-wide CC0 dedication and distinguishes AI-assisted animal models from procedural environment models.

## Integrated wildlife

| In-game asset | Runtime source | Published size / mesh cost | Use |
|---|---|---:|---|
| Lion | [Grab3D Low Poly Lion](https://grab3d.com/models/animals/low-poly-lion/) | 301 KB · 2,998 triangles · static, no rig | Predator model; existing patrol/chase/attack state machine retained, with subtle root motion |
| Elephant | [Grab3D Low Poly Elephant](https://grab3d.com/models/animals/low-poly-elephant/) | 301 KB · 3,000 triangles · static, no rig | Replaces the procedural elephant silhouette |
| Rhino | [Grab3D Low Poly Rhino](https://grab3d.com/models/animals/low-poly-rhino/) | 301 KB · 2,998 triangles · static, no rig | New two-animal population; uses existing herd AI, species-sized collision and hit radius |
| Zebra | [Mint Low-Poly Zebra](https://mint.gg/free-3d-models/low-poly-zebra) | 116 KB · 1,354 triangles · static | Replaces procedural zebra silhouette |
| Giraffe | [Mint Low Poly Giraffe](https://mint.gg/free-3d-models/low-poly-giraffe) | 1.3 MB · 19,072 triangles · static | New three-animal population; scaled to a 4.2 m gameplay height |

The selected wildlife files are static meshes, not rigged animation assets. They share the existing animal state machine and collision roots; gentle root motion supplements their grazing/flee movement without pretending the models contain skeletal walk cycles. The impala retains its existing model source, while kudu and wildebeest retain their procedural fallback silhouettes.

## Integrated environment

| Asset | Runtime source | Published size / mesh cost | Use |
|---|---|---:|---|
| Beach segment | [Grab3D Beach Segment](https://grab3d.com/models/nature/beach-segment/) | 525 KB · 7,894 triangles · 4 × 4 m tile | 12 shared-geometry instances form the accessible southern shoreline |
| Ocean wave tile | [Grab3D Ocean Wave Tile](https://grab3d.com/models/nature/ocean-wave-tile/) | 388 KB · 6,254 triangles · 4 × 4 m tile | 24 shared-geometry instances sit beyond the world boundary; the tile mesh is static, with subtle group drift |
| Sand dune | [Grab3D Sand Dune](https://grab3d.com/models/nature/sand-dune/) | 681 KB · 11,572 triangles · approx. 6 × 5 m | Six instances dress the coastal scrub; player and projectile blockers match their visible footprints |

Repeated coast modules use `THREE.InstancedMesh` and share source geometry/materials rather than creating a separate mesh/material copy per tile. Grab3D texture anisotropy is capped at 2, and imported mesh shadows are disabled on touch devices. The service worker allows and runtime-caches successful Grab3D requests; installed/offline behavior still requires real device verification.

## Deliberately not loaded

The original basket's high-detail lion, elephant, rhino, giraffe and zebra are large static models (roughly 14–31 MB and hundreds of thousands of triangles each). They do not provide the rigged locomotion the game needs, so loading them into a phone-first scene would add download, texture and GPU cost without solving animation. The smaller variants above are used instead.

The basket's tall wooden palisade is medieval-looking and does not fit the open Botswana bushveld. The modular dry-stone wall is reserved for a future built camp/settlement if a suitable location is designed; natural rock boundaries remain the better fit for the current wilderness edge.

## License / origin notes

- Grab3D basket `LICENSE.txt`: CC0 1.0 for every included model.
- Grab3D animal models (lion, elephant, rhino) are marked AI-assisted in that license file. Keep the AI-assisted origin disclosure available for platforms that require it.
- Grab3D beach, ocean-wave and dune models are marked procedural in the same license file.
- Mint Low-Poly Zebra and Low Poly Giraffe pages publish CC0 1.0 terms.
- No attribution is required by CC0, but source links are retained here for provenance and future maintenance.
