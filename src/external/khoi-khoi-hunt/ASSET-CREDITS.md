# Khoi Khoi Hunt — 3D asset sources

The following supplied Grab3D assets identify themselves in their GLB metadata as **CC0-1.0** and were provided by the project owner. They are loaded as external GLB assets; the game keeps procedural fallbacks for the bow and arrow and retains its existing scene if an environment model fails to load.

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
| crested-porcupine-rigged.glb | Defensive local wildlife; lazy-loaded near its habitat | Grab3D, CC0-1.0; owner-supplied |
| African Lion (animated GLB, static fallback) | Predator encounter | [Mint African Lion](https://mint.gg/free-3d-models/african-lion), CC0-1.0 |

## Deliberately not placed as Botswana wild species

- Dromedary camel: not native Botswana wildlife; reserve for a clearly contextualised domestic/trade scene if desired.
- Grizzly bear and golden hamster: not appropriate for the Botswana bushveld wildlife population.
- Spear and longbow: supplied alternatives, but the active player weapon is the owner's approved recurve bow and arrow.

The Grab3D models are converted from their source Z-up orientation at load time. External GLBs are cached by the service worker after a successful online request; offline availability still requires real device verification.
