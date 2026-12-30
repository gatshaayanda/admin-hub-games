# Khoi Khoi Hunt — 3D asset sources

The supplied Grab3D models below that were small enough to inspect identify themselves in their GLB metadata as **CC0-1.0**. All files were provided by the project owner. The large rigged porcupine, camel, bear and hamster files exceed Dropbox's 5 MB text-inspection limit, so their embedded licence and animation metadata could not be independently verified here. The porcupine is loaded only as an owner-supplied asset; confirm its source licence before public redistribution. Assets load externally; the game keeps procedural fallbacks for the bow and arrow and retains its existing scene if an environment model fails to load.

| Asset | Use in game | Source / licence |
|---|---|---|
| baobab-tree.glb | Baobab landmark; cloned for a small grove | Grab3D, CC0-1.0; owner-supplied |
| crater.glb | Terrain landmark | Grab3D, CC0-1.0; owner-supplied |
| duck-pond.glb | Waterhole | Grab3D, CC0-1.0; owner-supplied |
| puddle.glb | Rain puddles | Grab3D, CC0-1.0; owner-supplied |
| clover-patch.glb | Ground vegetation | Grab3D, CC0-1.0; owner-supplied |
| tumbleweed.glb | Wind-driven bushveld detail | Grab3D, CC0-1.0; owner-supplied |
| desert-rock-arch.glb | Distant sandstone landmark | Grab3D, CC0-1.0; owner-supplied |
| bow.glb | Hunter's bow | Grab3D, CC0-1.0; owner-supplied |
| arrow.glb | Nocked and fired arrow | Grab3D, CC0-1.0; owner-supplied |
| quiver.glb | Hunter's back equipment | Grab3D, CC0-1.0; owner-supplied |
| crested-porcupine-rigged.glb | Defensive local wildlife; lazy-loaded near its habitat | Owner-supplied; source/embedded licence and clips not independently verified (>5 MB) |
| African Lion (animated GLB, static fallback) | Predator encounter | [Mint African Lion](https://mint.gg/free-3d-models/african-lion), CC0-1.0 |

## Deliberately not placed as Botswana wild species

- Dromedary camel: not native Botswana wildlife; reserve for a clearly contextualised domestic/trade scene if desired.
- Grizzly bear and golden hamster: not appropriate for the Botswana bushveld wildlife population.
- Spear and longbow: supplied alternatives, but the active player weapon is the owner's approved recurve bow and arrow.

The supplied models are GLB/glTF 2.0 assets. glTF 2.0 defines a right-handed, Y-up coordinate system, and Three.js GLTFLoader already loads that convention correctly. Do not apply a blanket Z-up rotation to these models; add a source-specific correction only after inspecting that individual asset's actual orientation. External GLBs are cached by the service worker after a successful online request; offline availability still requires real device verification.
