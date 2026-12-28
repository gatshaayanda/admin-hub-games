# Khoi Khoi Hunt — Free-first protagonist asset execution plan

**Date:** 2026-12-28  
**Repository:** `gatshaayanda/admin-hub-games`  
**Scope:** Replace the temporary hunt protagonist with a locally bundled, properly rigged human and free locomotion/flight clips. Impala behaviour remains deferred.

## Cost rule

This milestone must use **$0 resources only**. No paid generation, credits, subscriptions, name-your-price downloads with a nonzero purchase, or account funding. If a free tool hits a paid gate, stop at that gate and report it; do not submit a paid job or retry through another account.

## Chosen free-first pipeline

1. **Create candidate humanoid:** Cinevva HumanForge (https://app.cinevva.com/tools/avatar). Use its free rigged GLB export with no sign-in/credits, subject to confirming that export remains available free at the time of use.
2. **Inspect candidate before integration:** verify the exported GLB is a real human mesh with a usable humanoid skeleton; review face, head/hair, proportions, clothing, hands, feet, materials, orientation, scale, and mesh deformation. Do not accept it solely because the creator page advertises a rig.
3. **Acquire animation clips:** Cinevva Animation Library (https://app.cinevva.com/tools/animations) is the first candidate for free CC0 motions and retargeting to the HumanForge rig. Confirm each chosen clip's license and free export condition at the point of download. Required baseline: idle, walk, run, sprint, take-off, airborne/hover pose if available, descent/landing.
4. **Backup animation source:** KinemIQ free game animations (https://kinemiq.app/free-game-animations/). Prefer clips explicitly listed as CC0; preserve attribution for any non-CC0 clip only if it is still needed and attribution is compatible with the game. Validate skeleton compatibility and the exact clips before selecting.
5. **Sustained flight:** do not treat a jump animation as a hover. If no suitable free hover clip is available, blend a stable airborne pose procedurally in Three.js while the explicit flight state model controls vertical motion.
6. **Bundle locally:** put accepted GLB files under `public/assets/khoi-khoi-hunt/protagonist/`; record source, license, export date and any attribution in a neighboring `ASSET-LICENSES.md`. Runtime must not rely on a third-party model host.
7. **Integrate narrowly:** modify only the hunt component, dedicated protagonist assets/license record, focused movement/animation helpers and tests, and this plan/audit doc. Do not touch Hall, shared shell, other games, Firebase/PWA or impala/spear logic.
8. **Verify:** run focused tests, `npm test`, and `npm run build`; review exact diff. Visual quality, animation deformation, camera framing and mobile control placement still require real visual/phone QA and must not be claimed based on a build alone.

## Current blocker / execution status

The connected browser capability available to this execution can read open tabs but cannot navigate or interact with the HumanForge export UI. The connected GitHub capability can write repository text/code but cannot itself export a binary GLB from that web avatar tool. Container network access is unavailable, so downloading an asset package directly is not currently possible either.

Accordingly, this plan is committed as the executable no-cost route; **no character asset has yet been exported, downloaded, inspected or integrated**. Do not fabricate a character file or claim completion. Continue when a real GLB can be acquired through a supported browser/download path or supplied as an attachment. Once present, the repo-side integration and GitHub push can be handled from this end without requiring the product owner to clone the repository or perform a manual git push.

## Acceptance checklist

- [ ] Free, license-verified human GLB exists locally in the repository.
- [ ] Skeleton and skinning verified; no malformed anatomy or orientation.
- [ ] Idle / walk / run / sprint clips verified and correctly blended.
- [ ] Take-off / descent / landing clips verified; hover handled explicitly.
- [ ] Grounded feet, no skating or floating; camera keeps protagonist readable.
- [ ] Touch controls remain fully visible and responsive on phone viewport.
- [ ] Automated tests and production build pass.
- [ ] Product owner performs visual and on-device QA before impala work resumes.
