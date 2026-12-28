# Khoi Khoi Hunt — Protagonist Audit and Milestone

**Date:** 2026-12-28  
**Repository:** `gatshaayanda/admin-hub-games`  
**Baseline:** `main` at `10dcd9d8d0ad9db4f2f55a6f7e4ed944487525ce`  
**Scope:** protagonist asset, ground locomotion, flight/landing, camera and mobile control presentation. Impala behaviour is explicitly deferred.

## Why this milestone exists

The hunter must become a convincing, readable human character that feels controlled rather than like a collection of primitive shapes. Ground movement and flight must feel like two coherent movement modes for the same protagonist. The phone layout must keep every required control visible and reachable.

The impala, spear collision, animal reactions and hunting loop are not part of this milestone. Do not mix those changes into the protagonist checkpoint.

## Verified current implementation

### Runtime and ownership

- The Admin Hub Games publisher shell uses Vite, React, TypeScript and Phaser.
- Khoi Khoi Hunt is an independent React/Three.js component at `src/external/khoi-khoi-hunt/ImpalaHuntGame.tsx`. It imports Three.js and `GLTFLoader` directly.
- The hunt component can therefore keep its existing Three.js renderer without replacing the publisher shell or changing Hall.

### Current protagonist

- `makeHunter()` constructs a procedural human from capsule, sphere and cylinder meshes. It has a head, face details, hair, torso, arms, legs, boots and a small field pouch.
- The procedural gait rotates whole limb groups from a sine wave. This is a fallback, not an authored anatomical rig.
- A remote model is requested from `https://models.vinish.dev/people/soldier.glb`.
- When that request succeeds, the fallback is removed and the downloaded scene is used. The loader searches animation names for `idle`, `walk` and `run`, and cross-fades between the clips it finds.
- The model is not bundled locally. A remote request can fail offline or when the publisher endpoint changes.
- The actual GLB, its skeleton, its mesh proportions, its material appearance and its animation names have **not** been independently inspected in this audit. Do not treat the URL or CC BY 4.0 attribution in the start screen as proof that the character meets the visual or technical requirements.

### Current movement and flight

- Ground movement uses a smoothed steering value, a heading/yaw, horizontal velocity and acceleration toward a target speed.
- Sprint increases the horizontal speed limit and drains a sprint-energy value.
- Flight is currently only vertical acceleration: `lift > 0` applies upward acceleration, `lift < 0` applies downward acceleration, and releasing the control applies gravity.
- Height is clamped between ground level and 24 world units. There is no explicit grounded/take-off/ascending/hovering/descending/landing state, no stable hover target, and no flight animation selection.
- The camera follows behind the heading and raises its look target with the hunter. The relationship is already present and should be refined, not replaced with an unrelated camera system.
- Keyboard input maps E/Q to vertical movement. Phone controls currently show a movement stick, sprint, spear and two vertical controls.

### Existing assets and character tooling

- The public GLB inventory contains 52 models under `public/assets/living-world/`: farm animals and environment props. No human GLB protagonist is apparent by filename or folder.
- The Wardrobe scene and `docs/wardrobe-character-pipeline.md` describe a Phaser 2D sprite-sheet workflow for Shooters Trigger. Those assets are not interchangeable with a rigged 3D character in this Three.js game.
- The repository has previous hunt branches, but they are not current extensions of main:
  - `feature/impala-hunt-flight-controls`: diverged; one commit ahead and four behind main.
  - `feature/impala-hunt-rigged-models`: diverged; two commits ahead and six behind main.
  - `feat/impala-arrow-collision`: two commits behind main.
- Treat those branches as historical references only. Do not merge or copy them wholesale.

## Asset-generation research

The connected fal catalogue currently exposes:
- Hunyuan 3D v3.6 text-to-3D, which returns a GLB-capable model output. Its schema does not establish that the generated model is rigged or animated.
- Meshy Rigging and Meshy Rigging Multi Animation. The multi-animation endpoint accepts a public GLB URL, rigs a humanoid with a selectable skeleton template, and can return up to ten animation clips generated against the same rig.
- Hyper3D Rigging, which can rig human models and return GLB animation outputs using stock animation presets or supplied compatible FBX clips.

These are viable production tools, not proof of a finished asset. A generated mesh must first be visually inspected for human anatomy, face, hands, feet, clothing, topology and orientation. Rigging must then be checked for deformation at shoulders, elbows, hips, knees and ankles. Animation availability and exact preset IDs must be verified before a generation request.

No generation has been submitted and no fal credits have been spent for this milestone.

## Proposed direction

Keep the existing Three.js hunt component and create/select a dedicated, locally bundled 3D human protagonist that fits the current stylised Botswana bushveld. Prefer a believable, grounded, stylised-realistic human over the current geometric fallback or a generic placeholder soldier.

Use a verified humanoid skeleton and animation clips for:
- idle;
- walk;
- run/sprint;
- take-off;
- airborne/hover;
- descent/landing.

If a suitable current model can be proven to meet the requirements, reuse it. Otherwise generate a new model and rig it. The external Vinish soldier may remain a temporary fallback only if its actual quality and licence are verified; the final game should not depend on fetching its protagonist from a third-party host at runtime.

## Movement and presentation acceptance

### Ground movement
- Character has believable human proportions and a readable head/face/hair silhouette from the third-person camera.
- Facing direction matches movement direction without left/right inversion.
- Walk, run and sprint have distinct, correctly selected animation clips and sensible playback rates.
- Feet contact the ground; legs bend naturally; no skating, floating, knee collapse or rollerblade appearance.
- Acceleration, deceleration and turning feel controlled rather than vehicle-like.
- Idle does not bob excessively.

### Flight
- Explicit movement states: grounded, take-off, ascending, hovering, descending and landing.
- Vertical input produces predictable ascent/descent; neutral input supports controlled hover rather than immediate uncontrolled falling.
- Horizontal steering remains usable while airborne.
- Flight animation blends cleanly with the movement state; landing returns to grounded locomotion without a snap or residual vertical velocity.
- Height limits and landing behaviour remain stable.

### Camera and phone controls
- Third-person camera remains behind the character through turns and flight.
- Character stays visible at a useful scale; camera height and look target adapt to flight.
- Movement stick and action controls stay inside the visible viewport in portrait and landscape.
- No control is clipped behind the screen edge or hidden by another control.
- Touch pointer release, cancellation, app blur and orientation/resize do not leave controls stuck on.

## Implementation boundary

Expected implementation surface:
- `src/external/khoi-khoi-hunt/ImpalaHuntGame.tsx` for the Three.js scene integration, state transitions, camera and touch layout.
- A small pure movement/state helper and Vitest tests if extracting the flight/locomotion math reduces risk.
- A dedicated local asset folder under `public/assets/khoi-khoi-hunt/protagonist/` for the final model and its licence/attribution record.
- A follow-up implementation plan under `docs/superpowers/plans/` after this design is approved.

Do not modify:
- Hall or shared Phaser shell;
- Game Library routing;
- unrelated games;
- impala models, movement, fleeing, spear collision or hunted reactions;
- Firebase, PWA or service-worker behaviour unless a demonstrated asset-caching issue requires a separately approved change.

## Verification and checkpoint rules

- Add focused tests for pure movement/state transitions before implementing them; observe the tests fail for the intended reason, then make them pass.
- Run the full repository test command: `npm test`.
- Run the production build: `npm run build`.
- Review the exact diff and confirm only the scoped files changed.
- Verify the hunt browser flow and the controls at phone viewport sizes where tooling permits.
- A successful build is not proof of visual quality or real Android usability. The final acceptance still requires the product owner to test the character and flight on the phone.
- Do not claim the protagonist milestone complete until the model, animation, ground movement, flight, camera and mobile controls have been visually checked.

## Decisions still requiring approval

1. **Visual direction (proposed):** stylised-realistic human field protagonist, with believable anatomy and practical bushveld clothing, matching the current environment rather than a pixel-art character.
2. **Asset route (proposed):** inspect/validate the current remote model as a reference, then generate or source a dedicated local model if it does not pass; rig it with a verified humanoid skeleton and a multi-clip animation set.
3. **Paid generation:** the product owner approved the visual direction and the first model request was estimated at US$1.40; submission was rejected before job creation because the connected fal account had no available credits. No charge was made.


## Implementation addendum — 2026-12-28

### Delivered in the protagonist flight checkpoint

- Added `flight-state.ts` with explicit grounded, takeoff, ascending, hovering, descending and landing states.
- Neutral vertical input damps vertical velocity into a stable hover; downward input descends and transitions through landing to grounded.
- Height is clamped to 24 world units and ground contact cannot go below y = 0.
- Integrated the state helper into the existing Three.js hunt component without changing the Phaser publisher shell.
- Added flight state to the HUD and clearer ascend/descend control labels and start instructions.
- Added detection for optional flight, take-off and landing animation clips. Existing soldier asset only supplies clips when the publisher's GLB contains them; this checkpoint does not fabricate missing clips.
- Procedural fallback uses a distinct airborne pose rather than continuing the ground gait.
- No impala, spear, animal, Firebase, PWA, Hall or unrelated game behaviour was changed by this checkpoint.

### Verification evidence

- New flight-state tests were first run on the test-only commit and failed because the implementation module did not yet exist. The failure was the expected missing-module failure.
- After implementation, GitHub Actions ran `npm test` and `npm run build` successfully on the final implementation commit.
- Both workflows passed:
  - Verify Admin Hub Games — run 52268090315.
  - Build — run 52268090293.
- These are automated repository checks, not a visual browser or physical-phone QA. Product-owner QA remains required for character proportions, movement feel, camera framing and on-device control placement.

### Asset-generation blocker

- A complete estimate for one Hunyuan 3D v3.6 textured human model was US$1.40.
- The generation request was rejected before a job was created because the connected fal account has exhausted its credits. No generation was completed and no charge was made.
- Do not retry or use another account automatically. Resume asset creation only after the connected account is funded and its status is checked.
- The custom replacement human, rig, authored locomotion/flight clips and local bundled asset are therefore **not delivered** by this checkpoint. The current remotely loaded soldier and procedural fallback remain in place until that asset work can be completed.
