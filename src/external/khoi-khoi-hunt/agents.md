# Khoi Khoi Hunt — Wildlife Asset Expansion Status

**Status date:** 2026-12-31  
**Branch:** `main`  
**Scope:** wildlife asset expansion and asset-delivery readiness

## Current implementation baseline

- The game currently declares seven herd species: impala, zebra, wildebeest, kudu, elephant, rhino, and giraffe.
- `makeHerdAnimal()` supplies procedural fallback meshes.
- Existing wildlife construction uses species population plans, model attachment through `attachWildlifeModel`, and the shared Three.js GLTF loading infrastructure.
- The source inspected on 2026-12-31 is `src/external/khoi-khoi-hunt/ImpalaHuntGame.tsx` at blob SHA `453e3061a27ba4830b066ee07ff948abd8022220`.
- New candidate assets have been located in the user's Dropbox and temporary download URLs were successfully generated. This confirms file metadata/link availability, not binary integrity, rig compatibility, animation behavior, or game integration.

## Newly supplied candidate models

| Candidate species | File | Dropbox-reported size | Status |
|---|---|---:|---|
| Grizzly bear | `grizzly-bear-rigged.glb` | 21,541,456 bytes (~21.5 MB) | Not yet downloaded into repository workspace or inspected for clips/rig |
| Golden hamster | `golden-hamster-rigged.glb` | 18,632,700 bytes (~18.6 MB) | Not yet downloaded into repository workspace or inspected for clips/rig |
| Dromedary camel | `dromedary-camel-rigged.glb` | 15,747,964 bytes (~15.7 MB) | Not yet downloaded into repository workspace or inspected for clips/rig |
| Ostrich (Animundo) | `animundo-ostrich.glb` | 68,232 bytes (~68 KB) | Candidate lightweight asset; animation/rig validation still pending |

Source links supplied by the owner:
- Grizzly bear: https://www.dropbox.com/scl/fi/rjk6wj4blwnpld2hb7tso/grizzly-bear-rigged.glb?rlkey=4hvqcpplp2wetsw0m8rexscvl&st=wiwobr82&dl=0
- Golden hamster: https://www.dropbox.com/scl/fi/ybpf2c3plu2rv3h2hmmgl/golden-hamster-rigged.glb?rlkey=hpyaghbmzaqbvdxjnfvljfrbe&st=lyvieuar&dl=0
- Dromedary camel: https://www.dropbox.com/scl/fi/jd8ume8g74kvzgczc405v/dromedary-camel-rigged.glb?rlkey=n19mjtl08cxkqf5h4wnsh276p&st=azysrhbp&dl=0
- Ostrich: https://www.dropbox.com/scl/fi/uz2djdxop2prvfrccnsp3/animundo-ostrich.glb?rlkey=5ttuhjpj5gpabowsiykshreee&st=8gybjjg1&dl=0

## Delivery blocker / honest boundary

The available Dropbox integration can generate temporary download links and report file sizes, but the present repository-editing path has not provided the binary bytes in a workspace that can validate and commit them. GitHub's connected file APIs support UTF-8 text updates and explicitly reject binary downloads; the local container download attempt previously failed due to unavailable network DNS.

**Therefore, none of these four models is currently committed, referenced by the game, or claimed as tested.** Do not add loader paths pointing at absent files and do not claim animation retargeting, build success, deployed QA, or mobile QA until those steps are actually performed.

## Next integration steps

1. Transfer the GLB binary files into the repository workspace; verify each file's GLB header and exact byte count against the supplied Dropbox metadata.
2. Inspect scene hierarchy, meshes/materials, skeleton/bone names, animation clip names/durations, and scale/orientation for each model using a GLTF inspection script/tool.
3. Establish whether clips can be played directly with Three.js AnimationMixer or need retargeting; use fallback procedural movement when a model has no usable locomotion clip.
4. Add assets and attribution/license records where applicable. Ostrich credit/license must be verified from its source asset metadata/provider before public distribution.
5. Integrate species in a controlled population budget. Reuse loaded templates and cloned skeletons; avoid creating an unbounded per-animal animation/mixer workload.
6. Add tests for species configuration, asset loading/fallback behavior, and population constraints. Run typecheck, tests, production build, and the repo's relevant checks.
7. Push implementation separately from this status-only documentation change; verify CI status and deployment availability. Phone QA remains owner/device validation.

## Work log

- 2026-12-31: Inspected current wildlife roster, procedural fallback, and GLTF integration entry point.
- 2026-12-31: Resolved temporary Dropbox download-link metadata for the four supplied GLBs; binary transfer and model inspection are still pending.
- 2026-12-31: Added this status handoff to accurately record the current state and avoid implying completed integration.


## Khoi Khoi Hunt — Living Fire Pits, Observable Lion Behaviour & Adult Lion Silhouette — January 1, 2027

### Owner-approved next gameplay direction

- Fire pits must respond to the world clock: gentle upward smoke during daylight; embers and animated flame as dusk falls; a clear, warm, flickering fire at night.
- Time determines whether a fire is lit. Player proximity increases presentation detail (flame/smoke movement, light flicker and optional sound) rather than abruptly switching the fire on. Effects reduce gracefully with distance.
- Lions should feel like independent wildlife, not stationary combat encounters. Observable states include sleeping/resting, territorial patrol, observing a nearby herd, stalking, hunting/pursuit, feeding after a successful kill, and returning to rest or patrol.
- Encounters should be discoverable in progress. A player may observe and move on, follow at a safe distance, or intervene. Intervention can disrupt a hunt and may cause the lion to redirect attention toward the player; do not force every encounter into combat.
- Use distance-tiered simulation: far territories remain deterministic and inexpensive; nearby lions expose readable state and animation; close encounters enable full interaction and richer presentation. Keep the established mobile wildlife cadence and mixer limits; do not create three always-on full-rate animated predators.
- Herd alarm/flight and actual prey-kill/carcass/feeding outcomes must be connected to real simulation events. Never display a successful hunt or feeding state based only on proximity or a guessed outcome.
- Preserve offline play, local predator persistence, the three den reservations, camp/village exclusion zones, spear collision and carcass lifecycle unless a separately scoped change demonstrates a necessary adjustment.

### Implemented in this checkpoint

- Increased the imported adult lion's target height from 1.28 to 1.58 world units and widened/deepened its visual silhouette modestly. The existing rig and animation clips remain in use.
- Increased the procedural offline fallback's overall frame so it remains closer in scale to the bundled lion.
- This is a visual-scale adjustment only. It does not yet implement the new fire-pit time-of-day effects or the expanded sleeping/observing/hunting/feeding behaviour cycle.

### QA boundary

- Compare the adult lion against the previous build at normal encounter distance and close range. Check that its feet remain grounded, proportions remain natural through idle/walk/run/attack clips, and it reads as a mature powerful lion rather than an oversized or distorted model.
- Verify the fallback path separately if the bundled GLB is unavailable.
- Capture the same mobile PERF diagnostics and compare frame pacing, draw calls, geometries, textures, mixers, scene objects and long tasks with the owner-supplied baseline (44.6 FPS average, 33.3 ms p95, 4.6 ms wildlife step).
- GitHub source/CI verification is not a substitute for installed Android QA. Do not claim device validation until the owner tests the deployed PWA.


## Hunter nameplate — translucent presentation — January 1, 2027

- Changed the floating player identity nameplate background from 88% to 54% opacity so the bushveld remains visible through the panel.
- Added a restrained 4px backdrop blur with the WebKit-prefixed property for browser compatibility; browsers without backdrop-filter retain the translucent background.
- Slightly softened the shadow. Text colour, border, layout, screen tracking, health/status content, and pointer behaviour are unchanged.
- This is a presentation-only CSS change. No gameplay, Three.js scene, movement, camera, or wildlife logic was changed.
- Build/deployment and installed-device visual QA are not claimed by this source commit.


## Hunter flight locomotion — restore visible leg movement — January 1, 2027

- Owner reported that the imported hunter appeared statue-still during flight despite the previous Mixamo leg-overlay implementation.
- Root cause identified in the animation path: flight-leg motion depended on a separately retargeted subset of Running.fbx tracks being recognised and bound to the Grab3D skeleton. If that subset did not bind, the hunter retained the static freehang pose with no leg movement.
- Replaced the fragile retargeted leg-only overlay with a small procedural flight gait applied directly to the detected left/right upper-leg, lower-leg and foot bones after the AnimationMixer update. The imported Dropbox freehang animation continues to provide the upper-body flight pose; the game now drives the leg joints independently.
- Leg motion is active during takeoff/ascending/hovering/descending flight and scales its cycle rate with horizontal speed. Ground locomotion, archer pose, spear throwing, camera, and flight lean/bank are not intentionally changed.
- This is a source-level correction only. Do not claim deployed or device QA until the owner confirms the hunter visibly moves in the installed PWA. Specifically QA takeoff, forward flight, hovering, steering, descent and landing; check both legs and feet remain attached and that grounded walking/running are unaffected.

## Hunter flight locomotion — Three.js namespace typing correction — January 1, 2027

- GitHub Actions and Vercel builds exposed a TypeScript error because this repository's installed Three.js namespace declarations do not expose `Quaternion` as a typed namespace member, even though the runtime constructor is used by the library.
- Kept the existing procedural flight-gait behavior and instantiated the runtime constructor through the same narrow namespace cast pattern already used elsewhere in this file (`new (THREE as any).Quaternion()`). The reusable offset is explicitly typed `any` to match the existing Three.js compatibility boundary.
- No gameplay logic or animation timing was changed. This is a compile-time compatibility correction; wait for CI/deployment and owner device QA before declaring the flight animation verified.

## Hunter nameplate — slightly increased transparency — January 1, 2027

- Owner requested a very small additional transparency increase, not a major visual change.
- Reduced the dark background opacity from 54% to 48% (a six-percentage-point adjustment). Border, blur, text, dimensions, placement and shadow remain unchanged.
- Presentation-only change; no gameplay or performance logic changed. Await deployment and owner visual QA.

## Hunter flight animation — rig binding and free flight asset investigation — January 1, 2027

### Root causes found and corrected

- The Grab3D target-rig mapping already identifies its leg bones as `upperLeg.L/R`, `lowerLeg.L/R`, and `foot.L/R`. The flight-bone discovery code stripped punctuation (for example, `upperLeg.L` became `upperlegl`) but its side matcher only accepted left/right words and arm/hand suffixes. As a result, the procedural flight gait silently skipped the target rig's leg and foot bones. The matcher now recognises left/right suffixes for thighs, upper/lower legs, calves, shins, feet and toes as well as arms/hands.
- The retargeted Mixamo FBX clips were being added to an AnimationMixer rooted at the outer GLTF scene group. Three.js `SkeletonUtils.retargetClip()` emits tracks addressed through the target `SkinnedMesh` skeleton (`.bones[BoneName]`); those tracks must be evaluated by a mixer rooted at that SkinnedMesh. Added a dedicated `hunterRetargetMixer` rooted at `targetSkin`, routed retargeted actions through it, and update it alongside the embedded-GLTF mixer. This also fixes the same binding path for the retargeted run, death, landing and throw clips, not only flight.
- These were source-level animation binding defects. Do not claim the hunter animation is verified until the owner confirms the deployed game shows the motion on device.

### Free authored flight animation research

- Best candidate located: [Mesh2Motion](https://mesh2motion.org/), an open-source browser animation library. Its project states that its art assets and animations are CC0, permits personal and commercial use, supports pre-rigged GLB/GLTF imports, and exports bundled animated GLB/FBX files. The application source is MIT; the art assets are CC0.
- Two actual human flight clips were inspected from the project's public asset repository: [Flying Forward](https://github.com/Mesh2Motion/mesh2motion-app/blob/main/static/assets/human/animations/flying-forward.glb) (~57.9 KB) and [Flying Forward Super](https://github.com/Mesh2Motion/mesh2motion-app/blob/main/static/assets/human/animations/flying-forward-super.glb) (~58.5 KB). Both contain a 66-joint human skeleton and 198 animation channels. The source rig uses names such as `pelvis`, `spine_01`, `upperarm_l`, `thigh_l`, `calf_l`, and `foot_l`.
- Recommended next animation upgrade: retarget these CC0 clips to the existing Grab3D rig using the corrected SkinnedMesh-rooted retarget mixer and an explicit target-to-source bone map (for example, `upperLeg.L -> thigh_l`, `lowerLeg.L -> calf_l`, `foot.L -> foot_l`). Use the standard clip for sustained forward flight and evaluate the Super clip as a faster/powered variant. Keep the game controller authoritative for world position and vertical motion; discard/neutralise source root translation so animation cannot fight flight physics.
- No dedicated human hover, takeoff and landing clips were confirmed in the inspected Mesh2Motion human flight assets. Keep takeoff and hard-landing as distinct one-shots; create a controlled hover blend/pose and a descent blend rather than mislabelling a forward-flight loop as all four phases. Do not bundle these external GLBs into the game until retargeted preview confirms bone alignment, orientation, loop seam, and acceptable mobile cost.
- Mixamo remains a useful free source with an Adobe ID and royalty-free personal/commercial project use, but its indexed catalogue did not establish a dedicated continuous flying loop. The existing `Stand-To-Freehang` clip is a transition/freehang pose, not a convincing sustained flight cycle by itself.

### Owner QA for this correction

- Verify the hunter's upper body and both legs visibly animate during takeoff, ascending, forward flight, hover, descent and landing.
- Check steering/banking while moving, and ensure the hunter returns cleanly to the grounded run/walk and spear-throw actions.
- If any part remains static, capture the diagnostics panel and a short screen recording; next investigation should log the detected target leg-bone names/count and the active action/mixer so the exact remaining rig mismatch is observable.


## Bundled CC0 full-body flight animation integration — January 1, 2027

- Downloaded and committed the two inspected Mesh2Motion human animation GLBs locally under `public/assets/khoi-khoi-hunt/animations/`: `flying-forward.glb` (57,936 bytes) and `flying-forward-super.glb` (58,476 bytes). Their source repository identifies the animations/art assets as CC0 1.0; the Mesh2Motion application source is MIT. Source: https://github.com/Mesh2Motion/mesh2motion-app and https://github.com/Mesh2Motion/mesh2motion-app/blob/main/LICENSE-CC0.MD.
- Added an explicit Grab3D-target-to-Mesh2Motion humanoid bone map and retargeted the local GLB clips through the dedicated AnimationMixer rooted at the target SkinnedMesh. Pelvis position tracks are removed so the game flight controller remains authoritative for world position and altitude.
- Sustained forward flight uses `Flying Forward`; the faster `Flying Forward Super` clip is selected when horizontal flight speed exceeds 7.5 game units/second. Both loop continuously. The old remote freehang clip remains only as a fallback if the bundled standard flight asset fails to load; the super clip has no remote dependency.
- Disabled the procedural leg overlay while either authored full-body flight clip is available, so it cannot overwrite the new animated leg joints. Procedural leg motion remains a fallback when neither authored flight action is available.
- Both GLBs are local public assets, so they can be served and cached by the installed PWA without depending on an online animation download. Updated the root service worker to v54 and added `.glb` to its same-origin runtime-cache extensions. Each flight GLB is cached after its first successful online fetch, then served from Cache Storage offline. This is runtime caching, not install-time precaching; first-load offline before either asset has been fetched is not guaranteed. Verify both assets are fetched once online and replay offline during device QA.
- Source-level integration only until CI/build and installed-device testing confirm retarget alignment, loop seam, body orientation, ascending/hovering/descending feel, and mobile frame cost.

## Spear / javelin throw animation research — January 1, 2027

- Found a dedicated right-handed `Spear Throw` motion in Mint's free Roblox animation library. The page states its motion comes from Mesh2Motion under CC0; the offered download is Roblox KeyframeSequence (.rbxmx), not a ready-to-use GLB/FBX. It needs a conversion/export step and rig validation before Three.js integration: https://mint.gg/roblox-animation-editor.
- Found dedicated javelin actions from PlayerMotion, including `Javelin plant and throw Right` (1.53 s / 46 frames) and `Implements demo: javelin throw` (2.8 s / 84 frames), offered as FBX/GLB with a 65-bone humanoid rig. PlayerMotion allows free preview but charges for downloads; these are not free assets: https://playermotion.games/animations/track-and-field/javelin-plant-and-throw-right and https://playermotion.games/animations/football/implements-demo-javelin-throw.
- The current game still uses its existing generic Mixamo `Throwing.fbx` action plus the procedural archer pose. Do not describe that as a dedicated spear/javelin throw. Next best free path is to obtain/convert Mint's CC0 spear-throw KeyframeSequence into a local GLB/FBX, inspect the rig and weapon release timing, then retarget and align the spear projectile release frame to `SPEAR_THROW_RELEASE_AT`. If conversion is not clean, use a properly licensed dedicated PlayerMotion javelin clip only after owner approval for its paid licence/download.


## South African West Coast Expansion — approved direction and asset research — January 1, 2027

### Owner-approved expansion

- Expand the existing southern coastline into a recognisable South African West Coast / Namaqualand-inspired region. The intended progression is Botswana savanna/Kalahari -> southern rocky scrub -> a legible South African territory/border transition -> semi-arid Namaqualand coastal scrub -> dunes, rocky Atlantic headlands, sandy beach and open ocean.
- Botswana is landlocked. The playable geography may be compressed for fun, but the transition should communicate crossing into South Africa and travelling through a distinct semi-arid region before reaching the sea. Do not imply that Botswana itself has a coastline.
- Preserve the existing beach/dune/wave assets and scene placement. Current source already contains beach-segment, ocean-wave-tile and sand-dune GLB references, and the v92 service worker includes these three paths in CORE_ASSETS. The current water is still principally a flat coloured plane with subtle wave-group motion; upgrade this existing foundation rather than replace the coastline.
- The first implementation milestone is a convincing lightweight ocean and shore: animated water surface, gentle waves, a moving shoreline foam band, wet-sand transition, depth colour, distant sea/horizon and optional surf/wind/seabird ambience.
- Keep the current mobile WebGL profile first. Avoid expensive real-time planar reflections, high-resolution FFT ocean simulation, excessive transparent layers, or dense high-poly shoreline meshes. Prefer a small number of materials, reused geometry, instancing, modest texture sizes and distance-tiered effects.
- The regional identity should be semi-arid Atlantic West Coast/Namaqualand, not a tropical palm beach. Use weathered coastal rocks, dunes, sparse scrub/succulents, seasonal wildflowers in suitable areas, wind-shaped vegetation and seabirds. A future KwaZulu-Natal/Indian Ocean biome would be a separate, more tropical region, not a substitute for this first coast.
- Future coastal wildlife candidates include seabirds (first), dolphins offshore, African penguins and Cape fur seals in suitable South African habitats, then tide-pool crabs/fish. Keep species habitat-specific; do not scatter marine animals indiscriminately or place offshore animals on land.
- Add optional observation/discovery activities (tracks, animal records, tide-pool discoveries, tide awareness and environmental clues) so the player can observe and explore without every encounter becoming combat or a mandatory mission.
- Environmental psychology design principles to consider: fascination/soft attention, coherent sense of place, freedom of choice, learning/competence and connection to the living world. These are design inspirations, not claims that the game provides clinical or therapeutic outcomes.

### Existing integration facts

- Main game source inspected on 2027-01-01: `src/external/khoi-khoi-hunt/ImpalaHuntGame.tsx`.
- Existing local coastal assets referenced by source and included in v92 CORE_ASSETS:
  - `/assets/khoi-khoi-hunt/environment/beach-segment/beach-segment.glb`
  - `/assets/khoi-khoi-hunt/environment/ocean-wave-tile/ocean-wave-tile.glb`
  - `/assets/khoi-khoi-hunt/environment/sand-dune/sand-dune.glb`
- Existing touch-device GLTF loading concurrency is deliberately bounded at two. Preserve this limit unless measured evidence justifies a change.
- Do not change the current terrain layout, coastline dimensions, world bounds, spawn/den locations, wildlife populations or travel routes as part of a water shader task. Keep the first water upgrade scoped to materials/animation/shore presentation and verify the shoreline remains aligned with the existing beach assets.
- The current v92 service-worker CORE_ASSETS already includes the three existing coastal GLBs. Any new bundled local assets must be added to CORE_ASSETS with a cache-version bump; document whether they are install-time core assets or runtime-cached optional assets. Never depend on a remote model URL at gameplay time. Verify first-load offline behavior explicitly.
- Performance acceptance: compare with the owner-supplied mobile baseline (44.6 FPS average, 33.3 ms p95, 64 draw calls, 55,229 submitted triangles, 4.6 ms wildlife step, 476 geometries, 101 textures). Capture the same diagnostics after each scoped milestone. No new long tasks, no unbounded geometry/texture growth, and no unexplained material/shader proliferation. Do not promise identical FPS, but investigate material regressions before adding wildlife.

### Free asset sources identified for evaluation

The following are candidate sources, not yet integrated into the game. Verify the licence on each exact asset/download page and retain attribution/asset provenance in the repository before bundling.

1. **Poly Haven Namaqualand collection** — South African desert scans, useful for regional vegetation, rocks, branches and ground details: https://blog.polyhaven.com/namaqualand . Poly Haven assets are offered under CC0: https://polyhaven.com/license . Prefer selected low/medium-detail models; scanned source meshes may need decimation, texture resizing and LODs.
2. **Poly Haven Coastal Rocks collection** — coastal rock formations for headlands and rocky shore: https://polyhaven.com/models/nature/rocks-stone/coastal-rocks . CC0 source: https://polyhaven.com/license . Inspect individual model polygon/texture budgets before selecting.
3. **Quaternius Stylized Nature MegaKit** — the pack page describes 116 models across trees, plants/flowers, rocks, grass and bushes, but explicitly says only a portion is completely free; the full kit is a paid tier. The page identifies the pack as CC0 and supports glTF, but download only the free portion unless the owner separately approves a paid purchase. Candidate for stylised filler props only if the art direction matches: https://quaternius.com/packs/stylizednaturemegakit.html . The page's free/paid tier distinction must be retained in asset notes.
4. **Ocean Wildlife pack** — candidate GLBs: Great white shark (~1.3 MB), spinner dolphin (~684 KB), rigged flying seagull (~1.7 MB); pack page: https://voyager.so/vault/packs/examples/ocean-wildlife . The listing identifies the pack as CC0. Confirm individual download URLs, actual GLB integrity, animation clips/rigs, triangle counts, textures and licence metadata before committing. Seagull is the preferred first candidate; dolphin is offshore-only. Shark is deferred until an intentional marine encounter design exists.
5. **Three.js Ocean Scene reference** — https://github.com/Nugget8/Three.js-Ocean-Scene . Use as a technical reference for procedural/mobile-conscious water and sky effects, not as an automatic code dependency. Inspect its source and licence before copying any code or assets.

### Geography and habitat references

- Botswana location/geography reference: https://botswanatourism.co.bw/location . Keep the landlocked geography clear in the fictional route.
- South African West Coast regional character: https://weskustourism.org.za/your-perfect-west-coast-getaway and https://namakwa-dm.gov.za/tourism .
- South African coastal wildlife reference: SANParks Addo marine conservation overview https://sanparks.org/parks/addo/conservation/ff/marine.php and BirdLife South Africa African Penguin profile https://birdlife.org.za/red-list/african-penguin . Use these to guide species/habitat placement, not to imply every listed species occurs at every West Coast beach.

### Research-informed experience principles

- Attention Restoration Theory / nature-walking research (2018): https://pmc.ncbi.nlm.nih.gov/articles/PMC6218585/ . Design implications to explore: effortless fascination, coherent extent, a sense of being away and compatibility with player intent.
- Nature and basic psychological needs research (Journal of Environmental Psychology, 2022): https://doi.org/10.1016/j.jenvp.2022.101872 . Design implications: player autonomy (observe/intervene/leave), competence (learn tracks, species, tides and environmental clues) and relatedness (a connected village, wildlife and landscape). These are inspiration for game design only, not medical/therapeutic claims.

### Recommended delivery sequence

1. **Coast water/shore polish:** inspect current water, wave and beach material code; implement one bounded water/foam treatment with a daylight/night lighting check. No new animal models in this first code change.
2. **Namaqualand visual transition:** select a very small set of low-cost regional assets, validate exact CC0 terms, optimise mesh/texture sizes, then integrate with instancing and offline caching. Preserve existing world geometry and performance budgets.
3. **First coastal wildlife:** inspect and integrate a rigged seagull only if the downloaded GLB has a usable compatible rig/clip and passes mobile budget. Add dolphin offshore as a separate follow-up after validating swim animation and water depth.
4. **Discovery loop:** only after environment/wildlife foundations are stable, add optional observation/track/tide-pool interactions.
5. **Later biome systems:** tides, coastal weather, wind and further marine life after the first coast milestone has been tested.

### Required verification before calling any asset integrated

- Download exact asset bytes; verify GLB magic/header, file size and parseability.
- Inspect meshes, material count, texture dimensions, triangle count, transforms, skeleton and animation clips. A preview page or listing is not proof that a model is rigged or animated.
- Verify exact asset licence and preserve source URL/licence in a repository asset manifest or this document.
- Confirm no external runtime dependency; add offline cache entries and bump service-worker version for new local assets.
- Run repository checks, typecheck/tests/build and GitHub CI; inspect deployment state. Then owner tests installed Android PWA and supplies comparable PERF diagnostics.
- Never claim a candidate asset has been downloaded, integrated, cached, animated or QA-tested until that exact step is complete.

### Work log

- 2027-01-01: Inspected current game source, existing coast asset references and service-worker v92 precache. Confirmed the coastline has a beach/dune/wave foundation but water remains visually simple.
- 2027-01-01: Researched free candidate asset sources and regional/habitat references. This is an approved expansion plan and candidate shortlist only; no new coastal asset has yet been committed or integrated.


### Exact first wildlife downloads — ready for owner download / binary handoff

- **Recommended first test: rigged flying seagull (CC0, GLB, ~1.7 MB)**. Asset page with preview, details and licence: https://voyager.so/vault/assets/examples/flying-seagull . Direct archive URL advertised by the provider: https://corevault.dev/assets/examples/flying-seagull.zip . The pack listing says the gull has two wing bones and a flying animation; verify the actual downloaded GLB clips, skeleton and triangle count before game integration. This is the preferred first coastal animal because it can be presented overhead and does not require underwater movement logic.
- **Alternative realistic seagull (CC0 1.0, GLB, 1,355,600 bytes, 18,824 triangles)**. Model page: https://mint.gg/free-3d-models/seagull . Direct GLB URL: https://mint.gg/free-3d-models/download/seagull.glb . This is a static model listing; do not assume it contains a flight rig/animation. It is suitable for a perched/resting gull or a static scene test unless inspection proves otherwise.
- **Tiny static seagull option (CC0, 144 triangles, ~10 KB)**. Model facts and download: https://getcarve.app/assets/critters-seagull . This is explicitly static, vertex-coloured and not rigged. It is a very low-cost option for distant static birds, not a substitute for the flying gull.
- **Dolphin candidate**: included in the CC0 Ocean Wildlife pack listing at https://voyager.so/vault/packs/examples/ocean-wildlife (spinner dolphin GLB listed at ~683.7 KB). Treat it as a later offshore-only candidate; no swim clip or exact standalone direct download has yet been verified.
- **Poly Haven regional scan starting point**: https://blog.polyhaven.com/namaqualand . Use the source page to select individual Namaqualand assets and download only the smallest useful subset; this is a collection/article page, not a single direct GLB download URL.
- **Poly Haven coastal rock starting point**: https://polyhaven.com/models/nature/rocks-stone/coastal-rocks . Select individual low-cost models and verify the exact download format/texture resolution before adding them.

Binary handoff boundary: the connected GitHub repository file API available for this workflow supports UTF-8 text and does not transfer arbitrary binary GLB/ZIP bytes into the repository. The owner can download one of the exact provider files above and attach/upload it in this conversation or provide it through a connected file store; then inspect and integrate the actual bytes. Do not claim these assets are already in the repository. No coastal asset binaries were downloaded or committed during this documentation update.

### Meshopt decoder registration for bundled hunter flight clips — 2027-01-01

- Device diagnostics confirmed both local flight GLBs failed with `THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files`. The asset URLs were reached; the shared GLTFLoader had no Meshopt decoder registered.
- Imported `MeshoptDecoder` from `three/addons/libs/meshopt_decoder.module.js` (same Three.js 0.180.0 package as GLTFLoader) and configured the single shared loader with `.setMeshoptDecoder(MeshoptDecoder)` before any game assets load. This supports Meshopt-compressed GLBs across the existing loader, not only the two flight clips.
- Official API reference: https://threejs.org/docs/pages/GLTFLoader.html and https://threejs.org/docs/pages/module-MeshoptDecoder.html .
- No asset binaries or flight retarget mappings were changed in this fix. The fix addresses the exact decoder error in the supplied device report; actual skeleton alignment and animation playback still require device QA after Build and Verify pass.
- Offline note: decoder code is imported from the locally installed Three.js dependency and bundled by Vite; the two animation GLBs remain same-origin assets handled by the service worker's `.glb` runtime cache. Each GLB still needs one successful fetch before offline replay is guaranteed.

- CI follow-up: the repository's installed `@types/three` declaration for GLTFLoader does not expose the runtime `setMeshoptDecoder` method even though Three.js GLTFLoader implements it. Kept the GLTFLoader variable strongly typed for its `load()` callback inference and isolated a narrow structural cast only at decoder registration. This avoids weakening the shared loader's callback types.


## Owner-supplied wildlife GLBs — inspection and free-asset rules — January 1, 2027

### Files received and verified in Dropbox

The three owner-provided links resolve to public, view-only, downloadable Dropbox file links. Dropbox metadata identifies each target as a GLB file. Reported binary sizes:

| Candidate | Dropbox file | Size | Initial habitat decision |
|---|---|---:|---|
| Moose | `moose.glb` | 28,210,760 bytes (~28.2 MB) | **Do not add to the Botswana/South African wildlife roster.** Moose are not African wildlife. Retain only if a separate non-African biome is ever designed. |
| Warthog | `warthog.glb` | 2,458,736 bytes (~2.46 MB) | Strong habitat fit for the existing Botswana savanna. Prioritise for actual model/rig inspection. |
| Seagull | `seagull.glb` | 1,355,600 bytes (~1.36 MB) | Strong fit for the planned South African West Coast. Prioritise for actual model/rig inspection and coastal placement. |

Owner-supplied Dropbox links:
- Moose: https://www.dropbox.com/scl/fi/wjutxisz9074by74fcgvy/moose.glb?rlkey=5hvc0ofe98phbmfinbbt7ydvo&st=ufp207y8&dl=0
- Warthog: https://www.dropbox.com/scl/fi/jog97xneco1fm25mhnv75/warthog.glb?rlkey=zyeirwlgcr31uc2xvbqknq15q&st=jm8jmhek&dl=0
- Seagull: https://www.dropbox.com/scl/fi/sg6nsjfi83ga0g3p7vn95/seagull.glb?rlkey=1kequ6jnf1wlylpawji73nra4&st=zfx591vv&dl=0

### What has and has not been inspected

- Confirmed Dropbox shared-link metadata for all three files: correct filenames, GLB file type, public view access, downloads allowed, and reported file sizes above.
- Generated temporary download URLs successfully, confirming Dropbox can provide file downloads.
- **The actual GLB binary payloads have not yet been transferred into the repository workspace.** Therefore no claim is made about GLB header integrity, parseability, scene hierarchy, meshes, materials, textures, polygon count, skeleton, animation clips, scale, orientation, or runtime compatibility.
- Dropbox preview returned only generic GLB preview entries; it did not expose the model geometry or animation data.
- The three owner-supplied Dropbox links do not establish the original asset author or licence. Public download access is not proof of permission for commercial use or redistribution. Before committing any of these files, record the original source and verify a licence that permits the intended use. If the owner created or licensed them, record that confirmation and any required attribution.

### Free-only sourcing rule — owner clarification

- Do not recommend paid packs, paid download tiers, or assets whose free status is ambiguous as though they are free. In particular, **do not use the paid portion of Quaternius Stylized Nature MegaKit**. It is excluded from the free shortlist unless the owner explicitly approves a purchase.
- Prefer assets with a clearly stated CC0/public-domain licence or another explicit free commercial-use licence. Keep the exact asset page, licence URL, attribution requirement and redistribution rights in the asset record.
- Existing free candidates retained for evaluation:
  - CC0 flying seagull candidate page and direct ZIP: https://voyager.so/vault/assets/examples/flying-seagull and https://corevault.dev/assets/examples/flying-seagull.zip . Actual animation and GLB contents still require inspection.
  - CC0 static seagull, direct GLB: https://mint.gg/free-3d-models/download/seagull.glb . Model page/licence details: https://mint.gg/free-3d-models/seagull . Listing states 18,824 triangles; static unless inspection proves otherwise.
  - CC0 tiny static seagull: https://getcarve.app/assets/critters-seagull . Listing states 144 triangles; not rigged.
  - Poly Haven CC0 assets: https://polyhaven.com/license . Select individual free assets from https://blog.polyhaven.com/namaqualand and https://polyhaven.com/models/nature/rocks-stone/coastal-rocks ; these are collection pages, not direct model downloads.
- Do not present the paid PlayerMotion animation downloads as free. A free preview is not a free downloadable asset.

### Next actions — exact scope

1. Obtain the actual three GLB binaries in a workspace that supports binary inspection. The connected Dropbox metadata/preview and GitHub text API alone are insufficient.
2. Inspect warthog and seagull first; inspect moose only to document why it is excluded from this African biome. Record GLB validity, dimensions, triangle/mesh/material/texture counts, skeleton and clips.
3. Verify source/licence for warthog and seagull before any repository commit. If their licences cannot be established, do not bundle them; use a verified CC0 alternative instead.
4. Integrate only the warthog first as a separate, scoped wildlife change, then the seagull as a separate coastal change. Do not combine either with ocean shader or other gameplay work.
5. For every bundled model, reuse loaded templates, enforce the mobile wildlife/mixer budget, add local offline cache coverage and bump the service-worker cache version. Never load a model from Dropbox or another remote URL at gameplay runtime.
6. Run relevant checks/build/CI and inspect deployment state. Owner performs installed Android PWA QA with comparable diagnostics. No asset is considered integrated until its binary is committed, locally loaded, offline-tested and device-QA'd.

### Work log

- 2027-01-01: Inspected Dropbox shared-link metadata and file previews for owner-supplied `moose.glb`, `warthog.glb`, and `seagull.glb`. Confirmed file types, public download availability and reported sizes. Binary/rig/animation/licence inspection remains pending; no model has been added to the game.
- 2027-01-01: Owner clarified that recommendations must be genuinely free. Paid packs and paid download tiers are excluded; asset licences must be explicit before commercial bundling.


## Correction — working free asset downloads and owner instruction — January 1, 2027

The previous free-asset shortlist included collection pages and links that did not reliably take the owner to a downloadable model. Replace that shortlist with the following exact model pages and direct file URLs. The download links below were extracted from the live asset pages; the pages explicitly describe the downloads as free.

### Warthog

1. **Rigged and animated, very small, best first gameplay test**
   - Asset page: https://animundo.app/animals/warthog
   - Direct GLB: https://animundo.app/animals/warthog/warthog.glb
   - Listed size: 70 KB; 800 triangles; five clips: eat, idle, run, sleep, walk.
   - Licence: CC BY 4.0; credit line supplied by creator: `Warthog by Animundo (animundo.app), CC BY 4.0`.
   - This is the best low-cost candidate for a real warthog behaviour test. It is an explicitly free download, not a paid preview.

2. **Realistic static model, CC0**
   - Asset page: https://mint.gg/free-3d-models/download/warthog
   - Direct GLB: https://mint.gg/free-3d-models/download/warthog.glb
   - Listed size: 2,458,736 bytes; 19,604 triangles; static; embedded textures.
   - CC0 1.0; page says free commercial use, modification and redistribution, no account and no attribution.
   - Use this only if the more detailed static silhouette is preferred over the animated Animundo model.

### Seagull

1. **Realistic static model, CC0**
   - Asset page: https://mint.gg/free-3d-models/download/seagull
   - Direct GLB: https://mint.gg/free-3d-models/download/seagull.glb
   - Listed size: 1,355,600 bytes; 18,824 triangles; three embedded textures.
   - CC0 1.0; page says free commercial use, modification and redistribution, no account and no attribution.
2. **Animated seagull GLB, free**
   - Direct GLB endpoint: https://mint.gg/api/moving-packs/free/seagull
   - The live endpoint returned a binary glTF payload whose asset copyright field identifies CC0 1.0. Its scene includes a skinned mesh and a bird skeleton. Confirm actual animation clip names/count and inspect the downloaded file in the project's GLTF tooling before integration.
3. **Very lightweight static option**
   - Asset page: https://getcarve.app/assets/critters-seagull
   - Listed size: approximately 10 KB; 144 triangles; static vertex-colour mesh; CC0.
   - Use for distant flock silhouettes only, not a close-up hero bird.

### Important correction to the sourcing approach

- Do not send the owner to a collection landing page when a direct model download exists.
- Do not recommend a paid pack, paid tier, credit-gated custom generation, or a free preview whose model download is paid.
- Mint's individual Warthog and Seagull downloads above are free CC0 models. The Mint custom-generation feature may involve paid credits, but it is not required to download these existing models.
- Animundo's warthog download is free and animated under CC BY 4.0; retain the one-line credit above if bundled.
- The owner's supplied Dropbox models are owner-approved project inputs. Do not add a separate licence-verification gate for those files.

### Updated next actions

1. Inspect the actual owner-supplied warthog GLB and seagull GLB binaries; compare them with the direct free candidates above.
2. Prioritise the lightweight Animundo warthog for a rig/clip compatibility test. If its five clips bind cleanly, it is a strong mobile-friendly candidate.
3. Inspect the Mint animated seagull binary for usable clips. If it is rigged but has no suitable flight clip, use the tiny Carve CC0 gull only for distant static silhouettes and keep the realistic Mint seagull for perched/resting placements.
4. Integrate one model at a time. Bundle locally, update offline cache coverage and cache version, run checks/build/CI, then request owner Android PWA QA.
5. No model is marked integrated until its bytes are in the repo and the runtime/offline path is verified.

### Work log

- 2027-01-01: Corrected the free asset shortlist after checking the live download pages. Replaced non-actionable collection references with exact direct GLB URLs for a free animated warthog and free static/animated seagull options. Removed the extra licence-verification gate for owner-supplied Dropbox assets as requested.


## Full flight-stage animation integration — January 1, 2027

- Owner's immediate priority is complete, expressive hunter flight across take-off, ascent, sustained cruise, fast cruise, banking turns, hover, descent/dive and landing. Do not divert to spear work until the owner has device-QA'd this flight pass.
- Inspected both bundled Mesh2Motion GLBs directly from the repository. Each is a valid GLB with `EXT_meshopt_compression`, a glTF skin containing 67 ordered joints, and one full-body animation clip (198 samplers/channels): `Flying Forward` and `Flying Forward Super`. They are animation-only files: the skeleton/joint hierarchy and skin definition exist, but there is no visible skinned mesh. This is why the old loader's `scene.traverse(isSkinnedMesh)` check incorrectly rejected them.
- Loader now reconstructs a `THREE.Skeleton` from the glTF skin's joint indices in the declared order, using the animation scene's Bone objects, when no SkinnedMesh exists. It validates usable retargeted tracks, strips source root/pelvis translation so flight physics retains world movement, and reports source-bone/source-track/target-track counts.
- Added a one-shot `takeoff` action from the existing Stand-To-Freehang FBX while retaining it as the normal-flight fallback. Sustained normal and super-flight remain the two authored Mesh2Motion GLB actions. Landing continues to use the existing Hard-Landing FBX.
- Flight body pitch now distinguishes launch, ascent, hover, cruise and descent. Wind slipstream is active across the airborne arc, including vertical climb/dive and stationary hover at reduced intensity. Existing banking remains driven by steering; fast-flight action selection begins at 7.1 world units/sec.
- Existing controls, flight physics, camera, hunter model, wind-particle pool and offline GLB runtime-cache approach remain in place. No new framework or gameplay controls were introduced.
- Required QA: take-off animation, climb, level cruise, fast cruise, left/right banking, neutral hover, controlled descent/dive, landing. Confirm both GLBs report `FLIGHT ANIMATION READY` with non-zero target tracks; confirm wind is visible through climb/descent and softer during hover. Repeat after one online asset load in offline mode.
- These are code/CI integration claims only. Device appearance, frame rate and offline replay are not considered verified until owner QA.



## Khoi Khoi Hunt — Player-Driven Superhero Flight Polish — January 1, 2027

- Keep the hunter gameplay root upright in the air. The root owns world translation and heading; the authored flight upper-body pose supplies the superhero silhouette.
- Split the retargeted Running clip into leg tracks and layer that loop beneath the Mesh2Motion flight upper-body clip. Drive overlay weight and cadence from actual horizontal speed; neutral hover returns to relaxed legs rather than freezing mid-stride.
- Keep lift responsive on the first input frame. Take-off gets a small powered leg drive while the existing one-shot transition plays; do not add a long input-blocking wind-up.
- Remove fixed per-bone flight offsets that fought the authored flight clip and produced a permanently tilted/posed hover. Preserve animation-only GLB retargeting, root translation stripping, flight physics, steering bank, camera and wind effects.
- The procedural offline fallback uses the same movement-linked leg drive. No new mesh, geometry, texture, particle system, timer or external asset is introduced.
- Research basis: anticipation should communicate preparation without delaying player response; follow-through makes landings feel weighted; player-character animation should visibly respond to player intent. References: Jonathan Cooper, Game Anim: Video Game Animation Explained; GameDeveloper, The 12 principles of animation in video games; Kleinsmith & Gillies (2013), Customizing by doing for responsive video game characters, International Journal of Human-Computer Studies.
- QA required on the installed Android PWA: immediate lift, slow/fast forward flight, neutral hover, acceleration/deceleration, left/right banking, descent, landing recovery, then online and offline replay. Source/CI verification is not visual device QA.


## Khoi Khoi Hunt — Flight Transition Playback Reliability — January 1, 2027

- Queue take-off and landing animation requests independently of the short-lived physics state. A transition requested before its FBX clip finishes loading remains pending and plays when the clip becomes available; the one-shot then remains active for at least its physics transition window and the full authored clip duration.
- Load the two transition FBX assets immediately rather than serializing them behind unrelated animation downloads.
- Add a separate slow-playback hover action from the existing retargeted flight pose. It is selected only while hovering at near-zero horizontal speed; forward flight and super-flight retain their existing speed-driven selection and running-leg overlay.
- No flight physics, movement speed, steering, camera, controls, wildlife, world, save data, model geometry, textures, particles or recurring scene work is changed.
- Automated source checks and owner Android QA are separate. Verify take-off, ascent, stationary hover, acceleration into forward flight, descent, landing recovery, and rapid repeated transitions on the installed mobile PWA. Do not call visual QA complete from CI alone.

- Advanced the installed-PWA cache identifier to `admin-hub-games-v95` so the animation controller update is eligible for an installed-app refresh.


## Khoi Khoi Hunt — Upright Flight Transitions — January 1, 2027

- Owner QA confirms horizontal forward flight is correct; preserve its retargeted flight clips, speed selection, running-leg overlay, facing and physics.
- Stationary airborne phases (ascending, hovering and descending below 0.55 horizontal speed) use the character's upright idle/breathing animation, not a slowed copy of the horizontal flight clip. A subtle visual-only bob is applied to the loaded model; the gameplay root and flight physics remain unchanged.
- Prioritise the take-off one-shot and suppress the running-leg overlay during take-off so the authored launch/freehang pose is visible. Keep the landing one-shot and its recovery window.
- Owner QA must specifically inspect take-off, upright stationary hover, descent and landing, as well as confirm horizontal flight is unchanged. CI does not constitute visual QA.

- Advanced the installed-PWA cache identifier to `admin-hub-games-v96` for the upright-hover and flight-transition correction.


## Khoi Khoi Hunt — Existing Coast Reachability — January 1, 2027

- Extended only the hunter's horizontal movement boundary south from Z = -590 to Z = -598 so the player can walk onto the existing beach and shoreline wave strip (beach placement Z = -592; wave placements Z = -594 and -598).
- Kept the established shared `worldBounds` unchanged for terrestrial wildlife occupancy and projectile lifetime. This avoids allowing the existing Botswana wildlife population to wander into the coastal water area as a side effect.
- No terrain, coastline dimensions, beach/dune/wave assets, wildlife population or AI, proximity/rendering tiers, camera, controls, save data or interaction rules were changed.
- Bumped the service-worker cache from `admin-hub-games-v96` to `admin-hub-games-v97` so installed PWAs can receive the source update.
- **QA status: awaiting owner Android PWA QA.** The GitHub source change does not prove that the deployed build is available or that the hunter can reach the sand on-device.
- Owner QA route: travel south from the current field world through the southern scrub and dunes; confirm the hunter can stand on the beach/shoreline without being blocked at the former Z = -590 boundary, and cannot walk beyond the shoreline into the ocean. Recheck normal ground movement and flight near the coast. Confirm the installed app receives v97 after the deployment is available.

## OWNER PRIORITY — STEP 1: COMPLETE CONTINENT ENVIRONMENT DEVELOPMENT — January 2, 2027

### Priority and scope

**The first major development stage is the complete environment of the playable continent, from edge to edge and across every traversable region.** This supersedes the narrower earlier suggestion to begin with a terrain-material-only pass. Do not treat Step 1 as a single ground-texture replacement.

The owner wants the whole continent to become a coherent, detailed, believable environment before moving on to other development categories. Environment development remains the active priority until the owner has inspected and accepted the result. Do not start a parallel character, wildlife-roster, animation, audio, combat, survival, UI or unrelated gameplay upgrade during this stage.

### What “the whole continent” means

Inspect and improve the existing world as one connected geographic environment, not as a collection of isolated showcase locations. Cover the full playable landmass and all regions currently represented in the world, including (where present in the current map) the Botswana savanna/Kalahari interior, southern transition and rocky scrub, South African/Namaqualand-inspired semi-arid region, escarpments and hills, riverbeds/waterholes, village and camp surroundings, dunes, rocky Atlantic headlands, beach and coast.

Do not assume these examples are the complete map or limit work to them. First map the actual world coordinates, terrain extents, elevation, existing biome/prop placements and traversal routes from the current source. Identify environmental gaps and inconsistencies across the entire continent. Botswana is landlocked; the existing compressed playable journey to the South African West Coast must retain a geographically legible transition rather than implying Botswana has a coastline.

The environment quality target includes all of the following:

- **Landform and terrain:** believable elevation, ridgelines, escarpments, valleys, plains, slopes, drainage lines, dry riverbeds, depressions, rock shelves and transitions. Terrain should read as a continuous landscape at both ground level and from flight.
- **Ground surfaces:** regionally appropriate soil, sand, gravel, exposed stone, dry grass, scrub, compacted tracks, riverbed sediment, dune sand, beach sand and wet shoreline. Use layered/blended materials where they improve the result; do not apply one generic texture over the continent.
- **Vegetation:** coherent regional plant distribution, density, scale, silhouette and spacing. Avoid repetitive grids, obvious cloning, floating plants, vegetation embedded in rocks, and abrupt biome changes. Use suitable local vegetation rather than generic temperate forests or plants that do not belong in the region.
- **Geological detail:** rocks, boulders, outcrops, cliffs, scree, erosion, formations and coastal headlands should be placed as part of the terrain rather than scattered decoration.
- **Water and coast:** believable waterholes, riverbeds and coastal water; shoreline gradients, beach/dune transitions, wet sand, wave/foam presentation and depth variation. Preserve existing coastal assets and make the coast read as a natural continuation of the land.
- **Human/environment traces:** existing village, camp, paths and tracks should sit naturally within the terrain. This stage may improve their environmental integration and surrounding ground, but must not redesign unrelated UI or gameplay systems.
- **Atmosphere and sky:** regional distance visibility, horizon, haze, cloud presentation and lighting should support the existing day/night and weather systems. Improve the environment's appearance without replacing those systems.
- **Continuity and scale:** eliminate visible world seams, abrupt material boundaries, terrain intersections, floating or buried assets, implausible scale changes and empty/unintentionally unfinished areas. The continent must look intentional from close range, normal exploration distance and flight altitude.

### Required first action: full-world environment audit

Before making visual changes, inspect the actual terrain and environment implementation in `ImpalaHuntGame.tsx`, supporting local modules/assets, root and game-specific agent instructions, and current service-worker asset coverage.

Create a world coverage map/inventory from the real source. Record:
1. World coordinate extents and playable boundaries.
2. Existing terrain generation, height/elevation and material approach.
3. Regions/biomes and where their transitions occur.
4. Existing environment asset types, source paths, placement methods and approximate counts where discoverable.
5. Current ground/water/coast coverage and any visibly or structurally unfinished regions.
6. Existing rendering/proximity/visibility behaviour and its actual coverage; do not assume that a system exists merely because a plan describes it.
7. Mobile rendering constraints and the latest owner-supplied performance baseline.

Use that audit to establish a continent-wide implementation plan and measurable coverage checklist. Do not make speculative changes before understanding how the current world is constructed.

### Environment production and asset rules

- Use genuinely free tools and assets only. No paid subscriptions, paid APIs, paid credits, paid asset packs, paid download tiers or assets whose free download status is ambiguous.
- Prefer Blender and locally processed assets; use verified free/CC0 sources such as Poly Haven and ambientCG where suitable. Check each chosen asset's actual page and direct download before relying on it. Do not send the owner to irrelevant collection pages when an exact usable asset link exists.
- Build a consistent visual language across terrain, vegetation, rocks, structures and coast. Avoid mixing unrelated asset styles.
- Prefer a reusable material/placement pipeline over individually hand-authoring thousands of unrelated scene objects. Keep texture resolution, geometry density, draw calls and memory appropriate for the supported Android device.
- Use baked or precomputed detail where it provides a good visual return. Do not introduce expensive real-time volumetrics, reflections, high-poly blanket coverage or other effects without measured justification.
- Keep all required assets local to the repository at runtime. Preserve offline play and update service-worker coverage/cache version whenever asset or source changes require it.
- Do not bundle placeholder paths or claim an asset is integrated until its binary is present, validated, loaded by the actual game and included in the offline strategy.

### Non-negotiable preservation constraints

Environment work must preserve existing gameplay architecture unless the owner separately approves a specifically justified change:

- World coordinates, traversable routes and player movement, including the newly reachable existing coast.
- Collision behaviour and collision-relevant terrain/obstacle assumptions.
- Wildlife occupancy/navigation boundaries, simulation cadence, proximity tiers and population rules.
- Hunting/projectile behaviour, survival systems, village/camp interactions and save/persistence.
- Flight physics, animation/controller behaviour, camera and controls.
- Existing day/night and weather mechanics.
- Installed-PWA offline functionality and the established mobile performance safeguards.

If terrain geometry or materials need a structural change that could affect collision, movement, wildlife navigation or world coordinates, isolate the visual representation from gameplay collision where possible. Do not silently change gameplay semantics to make the environment look better.

### Performance and quality acceptance

The environment must improve visual quality across the full continent without making the Android experience materially worse. Use the owner's actual device diagnostics as the comparison point, not invented benchmark numbers. A previously supplied 384 × 750 touch-device baseline recorded approximately 44.6 FPS average and 33.3 ms p95; other captures differ, so record the exact run and conditions when comparing.

Measure and report relevant values before/after, including FPS/frame-time distribution, draw calls, triangles, geometries, textures, scene objects, memory indicators where available, and long tasks. Prioritise stable frame pacing and sensible asset budgets over an unmeasured claim of 60 FPS.

Acceptance requires:
- No large region of the playable continent left with an obviously unfinished or placeholder environment.
- Coherent, legible transitions between every existing biome/region.
- Terrain and environmental assets sit correctly on the ground and do not float, intersect badly or block established routes unexpectedly.
- The world reads convincingly from ground level and from the existing flight camera.
- No regression to movement, collision, wildlife, coast access, flight, weather, day/night or offline operation.
- Automated checks/build/CI pass and the owner can inspect the deployed result on the Android PWA. CI is not visual QA; do not claim completion before owner review.

### Iteration discipline for this stage

1. **Audit:** map the full existing continent and establish a source-backed baseline.
2. **Plan:** define regional coverage and the exact visual/technical change boundary for the next increment.
3. **Implement:** make a controlled environment-only change. Avoid combining unrelated environment subsystems in one risky edit.
4. **Inspect:** compare the same locations and viewpoints at ground level and from flight; check transitions and asset placement across the affected region.
5. **Measure:** run relevant checks and compare mobile performance with the recorded baseline.
6. **Checkpoint:** update this document with exactly what changed, what remains, commit/CI/deployment evidence and explicit owner-QA status.
7. **Expand coverage:** continue region by region until the entire continent meets the agreed quality bar.

The owner remains the final visual reviewer. Do not move to Step 2 (sky/lighting as a separate development stage), or to characters, wildlife, animation, audio or other roadmap stages, merely because one area or one environment subsystem looks finished. Those stages wait until the owner accepts the complete continent environment.

### Work log

- 2027-01-02: Owner explicitly reset the first development priority to the **entire continent environment, every region and every inch of the playable world**. The earlier terrain-material-only first-task proposal is superseded. This section is the active scope and acceptance contract for Step 1.


## OWNER-APPROVED DIRECTION — CONTINENT TERRAIN, OCEAN-TO-MOUNTAIN WORLD & PROXIMITY ENVIRONMENT — January 2, 2027

### Owner's intended experience

The environment must support a continuous, believable exploration journey: travel from the existing Botswana-inspired interior through the southern rocky and Namaqualand-inspired regions, reach the Atlantic coast, enter and swim across the ocean, dive into genuinely deep water, return to land, climb substantial mountains, and enjoy distinct views, horizons, weather and sunsets from different elevations.

This is an environment/world-building priority within Step 1, not permission to begin unrelated character, wildlife, combat, UI, audio or gameplay feature work. The world must feel realistic, responsive and geographically coherent while retaining the established game architecture and mobile constraints.

### Source-audit findings to guide implementation

The January 2, 2027 source inspection of `ImpalaHuntGame.tsx` found:

- The main land surface is currently a single `PlaneGeometry(460, 1000, 1, 400)` with regional vertex-colour variation. It is not yet a continuous, meaningful elevation/heightfield terrain system.
- Existing escarpment/hill forms are largely separate decorative formations; they do not constitute a connected climbable mountain and valley system.
- The current ocean is a flat plane (approximately 460 × 280 world units, positioned around Z = -740 and Y = -0.035) with a group of 54 placed wave-tile instances/objects. This is not a deep-water simulation.
- The coastal movement path supports shoreline/wading behaviour, but the inspected implementation does not provide a complete surface-swimming, diving, underwater locomotion, underwater visibility or seabed exploration system.
- Existing day/night and weather cycles provide a useful integration point, but the sky/atmosphere is not yet a complete cloud, horizon and physically coherent sunset presentation.
- Existing environment instancing/chunking and wildlife distance tiers are useful foundations. They must not be described as complete proximity-streamed terrain: static batches can remain in the scene and the terrain is still one large mesh.
- The repository already contains local environment GLBs and a service-worker precache list. Reuse and validate suitable local assets before asking the owner to source replacements.

These findings describe the inspected source, not a claim of deployed visual QA. Re-check current main before implementation because source may have changed.

### Required architecture direction

Build a connected environment data model that is authoritative for terrain elevation, regional identity, water depth and spatial chunk coverage. Visual rendering, player ground contact and environment queries must agree about the same world.

1. **Continuous terrain foundation**
   - Replace the single effectively flat terrain surface with a chunked terrain representation covering the full existing playable continent and its required distant horizon.
   - Define a deterministic, shared elevation source (heightfield or equivalent sampled terrain function/data) with region-aware shaping and stable world-coordinate sampling.
   - Form connected plains, rolling savanna, ridgelines, escarpments, mountain masses, climbable slopes, cliffs, saddles, valleys, depressions, dry river courses and drainage channels. Avoid decorative isolated mounds being mistaken for mountains.
   - Preserve the current world coordinate frame and established playable routes unless a separately justified migration is documented and approved.
   - Use overlap/skirt or equivalent seam treatment so neighbouring chunks never expose cracks, height discontinuities or gaps during LOD changes.
   - Make terrain sampling available to player ground contact, collision, navigation/environment placement and water/shoreline calculations. Do not let rendered terrain and physical terrain disagree.
   - Keep collision representation appropriately simplified; do not use dense visual meshes as expensive per-frame collision geometry.

2. **Regional material and biome system**
   - Use blended, regionally appropriate ground materials for Kalahari/Botswana-inspired sandy soils and dry grasses, rocky southern scrub, Namaqualand gravel/scrub, exposed mountain geology, dry riverbeds, dunes, beach sand and wet shoreline.
   - Drive material blending from stable world-space biome masks, elevation, slope and suitable environmental factors rather than hard rectangular colour bands.
   - Distribute vegetation and rocks according to biome, slope, elevation, moisture/drainage and local density rules. Vary scale, rotation and clustering while avoiding obvious repetition, floating objects and ecological mismatches.
   - Integrate village/camp clearings, paths and tracks with the same terrain sampling and material system.
   - Preserve the geographic truth that Botswana is landlocked; retain a legible compressed transition into the South African West Coast/Namaqualand-inspired coastal region.

3. **Real mountains and viewpoints**
   - Create multiple mountain ranges/landmarks with distinct silhouettes, heights, slopes, rock strata and surrounding foothills, rather than scaling up the existing decorative spheres.
   - Provide physically traversable routes where slopes are intended to be climbed; cliffs must read as cliffs and block traversal consistently.
   - Ensure mountain tops, ridges and coastal headlands provide meaningful views across the landscape and toward the horizon.
   - Adapt vegetation, exposed rock, soil and atmospheric visibility to elevation and slope.
   - Verify views from ground level, mountain summit and existing flight camera. The far landscape must retain recognisable silhouettes without rendering every distant prop at full detail.

4. **Complete ocean and underwater environment**
   - Establish an explicit water surface and a continuous bathymetry/depth field connected to the beach, coastal shelf and deep ocean.
   - Create a gradual shoreline transition, shallow seabed, deeper shelf and genuinely deep-water region. The visible surface, underwater volume, seabed, depth queries and swimming movement must share the same water/depth definition.
   - Implement surface swimming, dive/submerge, depth-aware underwater movement and ascent/return to shore as a distinct locomotion state. Do not reuse or corrupt the existing flight controller; define and test explicit transitions between grounded, swimming/submerged and flight states.
   - Underwater presentation should include distance/depth-dependent light attenuation and colour absorption, underwater fog, restrained surface distortion, optional economical caustic patterns, a readable view of the surface when looking upward, and a seabed with regionally coherent sand, rock and selected marine detail.
   - Make the waterline crossing visually continuous: no abrupt camera flash, black view, sky/underwater mismatch, or exposed underside of a flat plane.
   - Ocean waves, foam and shoreline motion should respond to a coherent low-cost wave model; avoid 54 isolated decorative tiles being the only indication of an ocean.
   - Do not introduce expensive multi-pass HDR/refraction/volumetric rendering by default. Prototype the least expensive convincing WebGL-compatible approach first and profile on the supported Android device. Advanced effects require measured justification.

5. **Sky, weather, lighting and time-of-day integration**
   - Extend the existing day/night and weather systems rather than replacing their clocks or state.
   - Deliver recognisable sunrise, warm golden hour, sunset, dusk, night and dawn, with a coherent sun direction, horizon gradient, distance haze and region-appropriate light response.
   - Add layered, moving cloud presentation and sky detail using a mobile-conscious approach; weather should affect cloud cover, ambient light, fog and surface conditions consistently.
   - Make elevated viewpoints and coastlines especially compelling at sunset while retaining visibility and contrast at normal exploration distance.
   - Avoid high-cost full volumetric clouds or atmospheric ray marching unless measured profiling demonstrates the device can sustain them.

### Proximity rendering: required extension, not replacement

Preserve the current Three.js scene, instancing, spatial grids, wildlife distance tiers and existing proximity logic. Extend the environment architecture into a consistent multi-scale system:

- **Near field:** full terrain detail, nearby vegetation/rocks, local surface effects and interactions.
- **Exploration field:** medium terrain LOD and grouped vegetation/rock detail, with reduced update frequency for non-interactive environment effects.
- **Regional field:** simplified terrain and material detail, recognisable biome patterns, ridges and mountain forms.
- **Horizon field:** inexpensive distant landforms, mountain silhouettes and atmospheric depth.

Implementation requirements:
- Chunk activation/deactivation and LOD must be based on player/camera proximity plus view visibility where appropriate; frustum culling alone is not proximity streaming.
- Use stable chunk IDs and deterministic placement so travelling away and returning does not reshuffle the world or create duplicate objects.
- Use instancing for repeated static props, spatially bounded batches, sensible geometry/material reuse and explicit resource disposal for streamed chunks.
- Use terrain LOD with crack prevention and controlled transitions. Do not make one huge terrain mesh the permanent solution.
- Retain collision, navigation and important world-state data independently of visual LOD, so hiding distant visuals never removes required physical or gameplay information.
- Keep wildlife simulation and occupancy boundaries independent of environment visual streaming.
- Prevent visible popping, holes, seams, sudden vegetation walls and loading stalls. Use preloading margins and transition/fade strategies where affordable.
- Do not introduce a new rendering framework or migrate to WebGPU-only dependencies. The current project uses Three.js 0.180.0 and must retain its supported WebGL/mobile path unless the owner approves a separate platform change.

### Asset acquisition and owner-download policy

First complete everything possible with the existing repository, procedural generation and free tools/assets accessible to the development workflow. Do not ask the owner to download or upload assets merely because a potentially useful asset exists online.

- Inspect and reuse suitable bundled GLBs, textures and existing procedural systems first.
- Prototype terrain geometry, heightfield generation, biome masks, chunk streaming, LOD, water depth, swimming/underwater rendering and sky/lighting with procedural or existing local resources wherever practical.
- Use free tools such as Blender and verified free/CC0 asset sources such as Poly Haven and ambientCG when an actual asset gap remains. Verify each asset's direct download, format, licence, size and suitability before recommending it.
- Prefer assets that can be fetched and validated directly in the repository workspace. If binary transfer or validation is unavailable through the connected tools, state the exact limitation and provide the owner with the precise direct download link, required filename/format and Dropbox destination. Do not imply that a Dropbox link alone places the binary in the repository.
- Ask the owner to download/upload only the specific assets that cannot be obtained and validated on the development side. Avoid broad asset shopping lists and avoid asking for duplicate assets.
- No paid subscriptions, paid credits, paid asset packs or ambiguous free tiers.

### Mobile, memory and offline budgets

- Profile on the owner's established Android touch-device class and compare against a recorded same-device baseline; do not promise a fixed FPS without measurement.
- Track average and percentile frame time, draw calls, triangles, geometries, textures, scene objects, memory indicators, asset load/decode time, long tasks and chunk transition hitches.
- Keep texture sizes, terrain mesh density, vegetation instance counts, shadowing and water/sky effects within measured mobile budgets.
- Prioritise stable frame pacing over maximum detail. Provide appropriate quality scaling for touch/mobile devices without making the world visually incoherent.
- Keep required runtime assets local and preserve offline play. Update service-worker cache version and precache/runtime-cache policy for newly added local assets; verify first-load and repeat-load offline expectations honestly.
- Avoid unbounded chunk, geometry, material, texture, render-target, animation or particle accumulation. Dispose resources when safe and reuse shared resources.

### Controlled implementation sequence

The complete environment remains one owner-approved Step 1. Work in small, independently verifiable increments:

1. **Baseline and coordinate inventory:** re-inspect current main; record actual world bounds, player boundaries, terrain and water extents, region placements, routes, collision assumptions, existing proximity radii, assets and mobile diagnostics.
2. **Terrain data and chunk prototype:** implement a small representative chunk system with deterministic height sampling, adjacent chunk seam tests, LOD transitions and terrain queries. Validate movement/collision compatibility before continent-wide rollout.
3. **Continent landform coverage:** extend the terrain data across every existing region, adding real elevation, mountains, valleys, drainage, climbable routes and distant silhouettes.
4. **Biome/material and environment placement:** add blended ground materials and terrain-aware vegetation/geology distribution across the full continent.
5. **Coast, bathymetry and underwater system:** connect beach, shallow shelf and deep ocean; implement and test surface swimming, diving, underwater visibility and return to land without regressing flight.
6. **Atmosphere and environmental time-of-day:** integrate clouds, horizon, haze, sunlight and sunsets with existing day/night and weather cycles.
7. **Proximity/LOD and mobile optimisation:** complete multi-scale terrain/prop streaming, disposal, offline coverage and profiling across all regions.
8. **Owner acceptance tour:** provide a clear route to inspect every region, mountain summit views, sunset, coastline, surface swimming, deep-water dive and underwater return. Owner Android PWA QA is mandatory before acceptance.

Each increment must state exactly which files changed, what remains untouched, automated tests/build/CI results, performance measurements and the specific owner QA still required. Do not claim visual or device QA from source inspection or CI.

### Acceptance standard

The world is not complete until the owner can:
- Traverse the complete existing continent without encountering obvious unfinished terrain, missing chunks or abrupt biome seams.
- Walk across natural slopes and climb intended mountain routes with grounded movement and consistent collision.
- Reach meaningful high viewpoints and see coherent distant terrain, coastline and horizon.
- Experience sunrise/sunset and changing weather integrated with the existing world clock.
- Enter the ocean, swim away from shore, dive into genuinely deep water, see a convincing underwater environment, ascend and return to land.
- Move between ground, water and flight states without controller conflicts or broken camera behaviour.
- Explore at ground level, from elevated viewpoints and in flight without obvious LOD popping, floating assets, terrain gaps or implausible scale.
- Maintain responsive Android performance and reliable offline behaviour under measured conditions.

The owner is the final visual reviewer. No Step 2 or unrelated roadmap work begins until the entire environment meets this acceptance standard and the owner explicitly accepts it.

### Work log

- 2027-01-02: Added the owner-confirmed ocean-to-mountain exploration experience and the recommended terrain, bathymetry, swimming, underwater, atmosphere, proximity-LOD, mobile and offline architecture as the active Step 1 acceptance contract.
- 2027-01-02: **Terrain milestone 1 implementation started on `feat/khoi-continent-terrain-foundation`.** Added a deterministic shared elevation sampler and a denser two-axis terrain geometry; the first southern escarpment pass forms western/eastern massifs with slope/elevation-driven exposed-rock colouring and instanced irregular geological outcrops. Ground sampling is connected to player movement/camera, wildlife placement and movement, predator movement, instanced environment placement, sprint dust and spear-ground impact. Existing village, waterhole and central coast/dune corridor are deliberately protected at their established elevations.
- 2027-01-02: Added terrain sampling tests. This checkpoint is an initial landform/ground-contact increment, **not** completion of continent-wide terrain, terrain chunk streaming/LOD, full biome materials, ocean bathymetry, swimming/diving, underwater rendering or atmospheric overhaul. GitHub Actions PR #50 Build and Verify passed at commit `cf295543e071ea3e5a70e309b07ab4b8d8bf1151`; the Build job reports 12 test files / 75 tests passing and `npm run build` succeeding. This is automated source/build verification only: deployed visual QA and owner Android/device QA are still pending. Do not describe the milestone as visually accepted or production-verified.


## Terrain milestone 2 — rolling interior and connected southern landforms — January 2, 2027

- Extended the deterministic shared height sampler with broad lowland hills, multi-scale seeded value noise and a rougher southern scrub transition, while retaining the two existing southern massifs and their central saddle.
- Protected the established camp, village, waterhole, central coast approach and coastal/dune corridor at their prior elevations. Existing player, wildlife, predator, environment placement and collision integrations continue to consume the same shared sampler.
- Increased the static terrain surface grid from 96 × 192 to 184 × 400 subdivisions. Surface normals are computed from the generated mesh and reused for slope-driven rock colouring, avoiding four additional terrain-sampler calls per vertex during startup.
- Added terrain tests for protected clearings, interior hill formation, massif determinism, central saddle, coastal corridor and invalid coordinates.
- Initial CI exposed a TypeScript namespace mismatch for `BufferAttribute`; corrected it using the repository's established `(THREE as any)` compatibility pattern. Latest PR head `04d3fa949ddb10ed5ee6252711623f25c623a9ac`: GitHub Actions Build and Verify both passed; all 77 tests passed and `npm run build` succeeded.
- This is source/build verification only. No browser visual inspection, deployed preview, Android performance measurement or owner QA has been completed. Vercel's connected-project inventory currently reports no project linked to `gatshaayanda/admin-hub-games`; a preview URL must be established before requesting visual QA.
- Remaining environment scope: true terrain chunk streaming/LOD, full regional biome material layers and ecological scatter, further mountain ranges and viewpoints, bathymetry/swimming/diving/underwater visuals, sky/weather/atmosphere, and measured mobile/offline validation.


## Terrain milestone 3 — proximity terrain chunks and distance LOD — January 2, 2027

- Replaced the single 460 × 1000 terrain surface in the game scene with a stable 4 × 8 grid of deterministic 115 × 125 world-space chunks.
- Added three geometry detail tiers (32, 16 and 8 subdivisions per chunk), selected from player-to-chunk distance and refreshed at a throttled 250 ms cadence. Chunks beyond the 680-unit active radius are hidden; established far-hill silhouettes remain separate scene landmarks.
- Chunk geometry samples the same `sampleKhoiTerrainHeight` source used by player ground contact, wildlife, placement and collision, so visual LOD does not change physical terrain elevation.
- Chunk geometries are regenerated only when a chunk changes LOD; replaced geometries are disposed, and chunk resources are explicitly disposed during scene teardown.
- Added deterministic chunk-layout and LOD selection tests.
- Limitations: this is the first proximity/LOD terrain increment, not yet crack-free edge stitching, asynchronous background generation, disk-backed region streaming, or the full continent-wide mountain/valley/drainage pass. Chunk data remains resident in memory. Visual seam inspection and Android performance profiling remain required.
- Ocean bathymetry, surface swimming, diving, underwater rendering, clouds, horizon atmosphere and expanded sunset lighting remain outstanding.



## Terrain milestone 4 — regional escarpment continuity and LOD seam control — January 2, 2027

- Extended the southern rocky transition with west/east outer spurs and benches, plus two shallow drainage washes. These are deterministic additions to the existing shared heightfield; the camp, village, waterhole and central coast corridor protections remain in place.
- Replaced per-chunk mesh-normal calculation with fixed-step world-space central-difference normals. Adjacent chunks now derive matching normals at shared world coordinates even when their mesh resolutions differ.
- Added a 34-unit downward skirt on all four chunk edges to cover residual T-junction gaps between different LOD resolutions. Skirts are part of each chunk geometry and share its material.
- Added a neighbour-balancing pass so active edge-adjacent chunks cannot differ by more than one LOD tier.
- Added automated coverage for chunk-neighbour LOD balance, skirt geometry, cross-LOD shared-edge height/normal equality, and the added regional landforms.
- This remains bounded to the existing 460 × 1000 terrain footprint. It does not yet provide disk-backed region streaming, asynchronous worker generation, full biome ecology, large new mountain systems, or complete erosion/drainage simulation.
- Ocean depth/swimming/diving, underwater rendering, cloud/horizon atmosphere and expanded sunset lighting remain outstanding. Visual seam inspection and Android performance QA are still required.


## Terrain milestone 5 — connected regional mountain systems and surface blending — January 2, 2027

- Expanded the existing shared heightfield with three curved, overlapping ridge spines across the southern interior, plus northwestern/northeastern shoulders. These form connected regional landforms rather than adding standalone decorative peaks.
- Cut two broad sinuous drainage valleys through the new ridge groups and added filtered ridge-scale noise for natural variation. The established southern massifs, central saddle, camp/village/waterhole clearings and central coastal approach remain protected by the existing sampler logic.
- Added a shared terrain surface-weight function driven by region, elevation and slope. Full terrain geometry and all proximity LOD chunks now blend the same exposed-rock, scrub-soil, gravel and dry-grass palette, avoiding material shifts when chunk resolution changes.
- Added automated checks for new ridge elevations, valley/ridge separation, and regional surface-weight behavior.
- The existing chunk grid, 32/16/8 LOD tiers, neighbour balancing, shared-edge normals, skirts and 680-unit activation radius are unchanged. No player movement, camera, map indicator, wildlife, combat, water/swimming or atmospheric systems were modified.
- This remains procedural heightfield terrain inside the current 460 × 1000 world footprint. It does not yet add new terrain bounds, asynchronous world streaming, terrain-aware vegetation ecology, ocean depth/swimming/diving, underwater scenery or atmospheric overhaul. Visual/browser and Android QA remain required.


## Ocean milestone 1 — shared bathymetry, continuous ocean and swimming/diving — January 2, 2027

- Replaced the finite flat 460 × 280 ocean plane and decorative repeated wave tiles with a continuous 520 × 1000 ocean surface extending from the established shoreline (Z -600) to Z -1600. Two intersecting low-amplitude swell fields are shader-driven so the surface does not require per-frame CPU geometry updates.
- Added `ocean-world.ts` as the shared deterministic water model: world ocean bounds, continental shelf/slope/deep basin bathymetry, surface swell, depth-band classification and a bounded swim-depth controller. The visible seabed samples the same bathymetry and blends shelf sediment, slope rock and deep basin colours.
- Added a continuous seabed mesh plus 84 deterministic instanced submerged rock outcrops. This is a first procedural underwater environment; it is not yet a full ecology/reef/kelp/particle ecosystem.
- Extended player-only movement bounds into the ocean while retaining the original land/wildlife bounds. On foot, crossing the shoreline enters surface swimming; horizontal movement remains freely steerable. Holding the existing down control dives progressively (up to the bathymetry limit), and holding up returns to the surface. At the shoreline, surfacing permits walking back onto the beach and restores the existing flight controller. Flight is not updated while the swim controller owns vertical movement.
- Underwater fog is depth-sensitive and switches between surface and underwater visibility ranges. Ocean status is surfaced through the existing HUD status field.
- Added automated tests for shoreline/ocean bounds, deterministic shelf-to-basin depth, wave bounds, depth bands and dive/surface transitions.
- Existing wildlife, combat, spear, land collision, map indicator and flight-state implementation are otherwise unchanged. No new external assets or paid dependencies were added.
- Outstanding: inspect and tune the ocean visually in a deployed browser and on the owner's Android device; verify flight-to-water and water-to-flight transitions, long-distance surface travel, deep dive and return; add more varied underwater rock/reef/kelp formations, marine life, caustics and surface foam; tune wave response and underwater lighting; extend/validate offline behavior and mobile performance. Do not describe this increment as visually accepted until owner QA.
