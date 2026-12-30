# Khoi Khoi Hunt — 3D asset sources

The hunter uses an owner-approved, procedural thrown spear. The imported Grab3D hunter, wildlife and environment assets remain separate from the weapon projectile so their transforms and animations cannot detach the spear from gameplay.

The supplied Grab3D files that were small enough to inspect identify themselves in their GLB metadata as **CC0-1.0**. All files were provided by the project owner. The large rigged porcupine, camel, bear and hamster files exceed Dropbox's 5 MB text-inspection limit, so their embedded licence and animation metadata could not be independently verified here. The porcupine is loaded only as an owner-supplied asset; confirm its source licence before public redistribution. External assets are loaded with procedural fallbacks where available.

| Asset | Current use | Source / licence |
|---|---|---|
| baobab-tree.glb | Three baobab landmarks in the bushveld | Grab3D, CC0-1.0; owner-supplied |
| crater.glb | Shallow crater landmark; raised rim is solid, centre remains traversable | Grab3D, CC0-1.0; owner-supplied |
| duck-pond.glb | Not loaded: its raised bowl duplicated the custom shallow-water plane and read as an obstacle | Grab3D, CC0-1.0; owner-supplied |
| puddle.glb | Cosmetic puddles; intentionally non-solid and walkable | Grab3D, CC0-1.0; owner-supplied |
| clover-patch.glb | Small ground vegetation | Grab3D, CC0-1.0; owner-supplied |
| tumbleweed.glb | Wind-driven bushveld detail | Grab3D, CC0-1.0; owner-supplied |
| desert-rock-arch.glb | Sandstone landmark; only its two supports block movement | Grab3D, CC0-1.0; owner-supplied |
| crested-porcupine-rigged.glb | Defensive local wildlife; lazy-loaded near its habitat | Owner-supplied; source/embedded licence and clips not independently verified (>5 MB) |
| African Lion (animated GLB, static fallback) | Predator encounter | [Mint African Lion](https://mint.gg/free-3d-models/african-lion), CC0-1.0 |
| grab3d-cozy-character.glb | Third-person hunter character and animation rig | Grab3D, CC0-1.0; owner-supplied |
| impala-antelope.glb | Impala herd visual | Mint; see source metadata before redistribution |

## Deliberately not placed as Botswana wild species

- Dromedary camel: not native Botswana wildlife; reserve for a clearly contextualised domestic/trade scene if desired.
- Grizzly bear and golden hamster: not appropriate for the Botswana bushveld wildlife population.
- Bow, arrow and quiver props: not loaded. The active weapon is the procedural thrown spear.

## Coordinate and collision rules

GLB/glTF 2.0 uses a right-handed coordinate system with +Y up and +Z forward. Three.js GLTFLoader already handles that convention; do not apply a blanket Z-up rotation. Only introduce a source-specific transform after inspecting that individual model.

Trees, rocks, hills and the crater rim have explicit world collision volumes. Water, puddles, grass, clover and other ground cover are visual surfaces and must remain traversable. The shallow waterhole uses one flat water plane over the ground, not a raised bowl mesh. Projectile blockers are separate from player colliders and include height checks so invisible broad collision volumes do not swallow throws.

External GLBs are cached by the service worker after a successful online request; offline availability still requires real device verification.
