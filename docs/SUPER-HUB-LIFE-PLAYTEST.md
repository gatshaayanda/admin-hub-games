# Super Hub LIFE — First Playable Slice

Branch: `feat/super-hub-life-first-playable`

## Try it
- Launch **SUPER HUB LIFE** from the Admin Hub Games library.
- Walk with WASD / arrow keys; Shift runs; press E or tap ACTION to interact.
- On mobile, use the on-screen joystick and ACTION buttons. Tap the ground to walk.
- Start at HOME and check the phone job lead, or walk to OFFICE.
- Accept the BWP 650 office shift. The eight-hour workday fast-forwards, then powers are added in the same town.
- FLIGHT toggles powered movement; EYE BEAMS fires a directional visual effect.
- Visit METSI GROCERY to buy food packs; tap EAT to restore nutrition.
- Visit COMMUNITY CENTRE to contribute to development or inspect POPULATION DEVELOPMENT & HISTORY.
- Nutrition gradually declines. Starvation warnings precede death; death currently offers recovery at home with reduced funds or a local-save reset.

## What is implemented in this slice
- New independent Phaser scene, catalog entry, local save key and first town map.
- Stylized chibi-like character drawn procedurally in Phaser (temporary prototype art, not final character asset/animation).
- Home, office, grocery and community hall interaction loop.
- Work shift fast-forward, earnings, power awakening, flight toggle, eye-beam effect.
- Food inventory, nutrition depletion, starvation death and recovery checkpoint.
- Town population aggregate growth plus integration of GGL Space's individual population model: people, life stages, household records, relationship ties, wellbeing/needs and skill progression. LIFE stores its population model under its own save key.
- Local chronicle entries for work, awakening, meals, community projects, population growth and death/recovery.

## Known limitations
- This is a first playable prototype, not the final art, controls, economy or full-life simulation.
- The eye-beam effect is visual only; it does not yet damage or alter the environment.
- The 60 individually simulated residents are a population sample alongside the town's aggregate resident count.
- Work has one implemented job type (office); retail, farming, shooter/racing work minigames are not wired into LIFE yet.
- No planes, spacecraft, planet exploration or terraforming in this slice.
- Touch HUD is Phaser-rendered; QA on different phone sizes is still required.
- Save data is local to the browser/device. It is not cloud-synced.
