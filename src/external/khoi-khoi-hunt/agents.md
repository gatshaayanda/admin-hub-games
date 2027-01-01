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
