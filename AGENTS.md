# AGENTS.md — Admin Hub Games

## Identity
**Project:** Admin Hub Games  
**Repository:** `gatshaayanda/admin-hub-games`  
**Owner:** Ayanda Gatsha / Admin Hub  
**Role:** canonical game portal and reusable foundation for Admin Hub Games.

This repository contains the Admin Hub Games publisher shell and the games that actually exist here. Do not add placeholder games or describe planned/unimplemented titles as built.

## Source of Truth & Workflow
- GitHub is the source of truth.
- Local development: VS Code + Git Bash.
- Workflow: **START → BUILD → VERIFY → CHECKPOINT → CONTINUE / RECOVER**.
- Golden rule: **unexpected result = STOP → inspect reality → then act.**
- Inspect the actual repo, Git state and this contract before changing code.
- Make one controlled change at a time; review the diff; run locally; verify the affected flow; build; commit; push.
- A meaningful task ends with one coherent checkpoint on `main`.
- VS Code is the local workspace, terminal, file-inspection, Git-review and human-control layer.
- Do not assume a route, file, service worker, deployment or feature exists. Inspect it.

## Main-Branch Checkpoint & New-Chat Protocol

**Main is the shared source-of-truth checkpoint.** A dedicated development branch is an implementation workspace, not the final product checkpoint.

Every new chat/session working on this repository MUST:
1. Read `AGENTS.md` first.
2. Inspect the actual remote state, including `main`, the active development branch, and the files relevant to the task.
3. Continue from the current remote state. Do not reconstruct work from memory or assume an old branch is current.
4. Follow **START → BUILD → VERIFY → CHECKPOINT → CONTINUE / RECOVER** and stop on unexpected results to inspect reality.
5. When the user asks to **push, complete, checkpoint, or push the latest**, the default destination is **`main`** unless the user explicitly names another branch.
6. If implementation is done on a feature branch, finish the requested checkpoint by bringing the intended changes into `main` and report the resulting `main` commit SHA.
7. Do not leave completed requested work stranded on a feature branch merely because that branch was used for implementation.
8. Do not confuse a feature-branch push, PR, CI run, Vercel preview, or deployment with the requested `main` checkpoint.

### Execution discipline

When the user explicitly asks for a commit/push/checkpoint, execute that requested operation without adding unrelated work. Do not automatically start a Vercel investigation, deployment investigation, merge investigation, or repeated explanation unless needed to safely complete the requested main checkpoint.

When a feature branch conflicts with current `main`, **STOP and inspect both sides before changing anything**. Do not force-reset, overwrite newer `main` work, or blindly copy a stale feature branch over `main`. Reconcile only the intended changes against the current `main` state.

A meaningful completed task ends with one coherent checkpoint on `main`. The next chat starts from that `main` checkpoint.

## Technology Baseline
- Vite + TypeScript
- Phaser
- Vitest
- Firebase
- Node.js
- Git / GitHub
- Vercel
- Browser-first, PWA/mobile-capable

Keep the foundation lightweight. Build games, not infrastructure for infrastructure's sake.

## Canonical Player Flow

The Admin Hub Games shell owns the opening and library:

```
Admin Hub Games
      ↓
Publisher Intro
      ↓
Game Library
      ↓
selected game
      ↓
that game's Intro
      ↓
that game's Setup / Name Entry
      ↓
that game's Gameplay
```

**Ownership rule:** Publisher Intro and Game Library are shared Admin Hub Games infrastructure. Everything after selecting a game belongs to that game.

### Critical handoff rule
A game-specific Intro hands off to that game's Setup. A game-specific Setup hands off directly to that game's Gameplay.

**A Setup scene must not decide whether to replay its own Intro.** Once the Intro has handed control to Setup, Setup must never route back to the Intro unless the product explicitly defines a user-selected replay action.

Hall's currently proven flow is:

```
Publisher Intro → Game Library → Hall Intro → Name Entry → GameShell
```

Do not change this working Hall flow merely to accommodate another game.

Do not add a direct `/hall` bypass around Publisher Intro → Game Library.

## Adding the Next Real Game

A new game should be added to the existing Game Library and then own its own:
- intro
- setup/name entry where needed
- rules and state
- gameplay scenes
- assets
- game-specific UI
- local save/state

The target is simple:

```
Game Library
     ↓ click new game
New Game Intro
     ↓
New Game Setup
     ↓
New Game
```

Do not rewrite Hall to make the new game fit.

Shared systems may be changed only when the new game genuinely requires them. If a new game proves a reusable improvement, bring that improvement back to this canonical base deliberately after verification.

## Shared Backend
Use the existing shared Firebase project for Admin Hub Games when shared persistence is genuinely required. Do not create a separate Firebase project merely because another game exists.

Do not add Firebase reads/writes merely because a game exists. Static game content should remain local/static unless there is a real reason for server persistence.

Client Firebase configuration is not a secret. Server credentials and production secrets must never be committed.

## Offline / PWA Contract

The installed application is intended to be a real local-first/offline-capable game, not merely an installable manifest.

Required foundation:
- `public/sw.js` must exist.
- The service worker precaches the application shell.
- Same-origin scripts, styles, images, fonts, audio, JSON and manifest resources are runtime-cacheable.
- Offline navigation falls back to the cached `/` shell.
- Cache versions change at every production app release/update boundary. For this repository, bump the `CACHE_NAME` version in `public/sw.js` when shipping a new app version so installed PWAs get a fresh service worker and the existing update notice can offer the user a reload.
- The service worker accepts `SKIP_WAITING` from the existing update notice.
- `registerPwa()` must never block Phaser startup or scene routing.
- PWA installation/update UI must not become a game-flow gate.
- LocalStorage/IndexedDB-backed gameplay must continue without Firebase.
- Firebase-dependent features must degrade gracefully offline and sync through the existing local/outbox logic when connectivity returns.
- When a new game ships, its static assets must pass through the service worker's normal caching strategy before offline play is claimed.

### PWA acceptance gate

Do **not** claim full offline verification from a successful GitHub/Vercel build alone.

The real release sequence is:

```
install while online
      ↓
launch online
      ↓
Publisher Intro
      ↓
Game Library
      ↓
Hall Intro
      ↓
Name Entry
      ↓
Hall gameplay
      ↓
local/private data
      ↓
close
      ↓
airplane mode
      ↓
reopen installed PWA
      ↓
continue playing
      ↓
restore network
      ↓
verify queued shared changes sync
```

A real Android/device test is the acceptance proof.

## Hall Protection

Hall is the current known-good game and the reference for the shell-to-game handoff.

Protect:
- Publisher Intro
- Game Library overlay
- Hall Intro cinematic
- Name Entry → GameShell handoff
- Hall gameplay
- mobile controls
- existing local Gamebook/World Notes behavior

Do not refactor these while adding another game unless an actual demonstrated bug requires it.

## Mobile Contract

Admin Hub Games is phone-first capable, not merely desktop-scaled.

Required:
- Phaser responsive `RESIZE` canvas
- edge-to-edge viewport
- touch-friendly controls
- native mobile name input where needed
- no keyboard requirement for mobile gameplay
- modal actions with large touch targets
- reliable modal escape
- orientation/resize handling
- real Android verification for release candidates

A successful production build is not proof of mobile usability.

## Private Gamebook vs Shared World Notes

```
MY GAMEBOOK
  ↓
private player data
  ↓
IndexedDB / local storage compatibility
  ↓
never silently public

WORLD NOTES
  ↓
explicit shared notes
  ↓
local-first + Firebase synchronization
  ↓
visible to other players
```

Never silently turn a private Gamebook note into a public World Note.

Reset Local Game Data clears the local name/private Gamebook only. It must not delete shared World Notes.

Existing World Note ownership/moderation rules remain authoritative. Do not weaken Firestore security rules to solve a UI problem.

## Verification

For a meaningful checkpoint:
1. inspect actual source and contract;
2. implement the smallest necessary change;
3. review the resulting diff;
4. run tests where available;
5. run the production build;
6. exercise the affected browser flow;
7. exercise mobile/PWA when the change affects those layers;
8. push to GitHub;
9. verify the deployed result where tooling permits;
10. record the checkpoint.

Never confuse “build passed” with “player flow verified.”

### Production promotion gate

A game is not considered promoted merely because a branch, PR, or Vercel preview was promoted. Before telling the product owner that a new game is live on the normal Admin Hub Games URL:
- verify the game is actually present in `main`;
- verify the shared Game Library source on `main` contains the new game's real playable entry;
- verify `main` also contains every scene/registration file required to launch that entry;
- verify the production deployment is built from the expected `main` commit (or explicitly verify the promoted deployment contains that commit);
- open the normal production URL and confirm the Game Library visibly shows the new game;
- click the new card and verify the game's Intro → Setup → Gameplay handoff;
- only then call the game live.

**Do not assume promotion, merge, or deployment means the production menu updated.** A source-of-truth check and one real production smoke test are mandatory after every new-game promotion.

If the production menu is missing a newly promoted game, STOP. Inspect `main`, the deployed commit, and the catalog before changing Firebase, routing, caching, or unrelated game code.

## Architecture Principle

```
Admin Hub Games shell
        ↓
Game Library
        ↓
independent game
        ↓
game-specific state/rules/rendering
```

The shell should make adding the next real game easier without making every game share one giant scene or one giant conditional flow.

**Smallest foundation that makes the next real game easier.**

## Safety Checkpoint

**Known rollback / safety anchor:** commit `7bb573eeb115b3d77561db13239f8a0d3c39e146` — `fix: use the Hall intro completion key consistently`.

This commit is an explicit recovery reference. Do not force-reset or rewrite `main` casually. The commits after this anchor add the current foundation improvements (the final Hall setup handoff fix, the project contract, the PWA service worker and generic PWA update wording). If a future change unexpectedly damages the platform, stop and compare against this anchor before attempting further fixes.

**Current development rule:** new games are developed from the current known-good `main` foundation, preferably on a dedicated branch first. Hall remains protected. Do not roll back the foundation merely to add a game.

## President's Shoes — First New Game

President's Shoes is the next actual game to integrate. It is a fictional, branching narrative game set in Botswana. It is not presidential training, political advocacy, a news simulator, or a representation of real politicians' actions.

Target flow:

```
Publisher Intro
      ↓
Game Library
      ↓
President's Shoes Intro
      ↓
President's Shoes Setup
      ↓
President's Shoes Gameplay
```

### President's Shoes Intro

Own the game's identity and premise. Establish the Botswana setting, the fictional nature of the story, the responsibility of making decisions, and the game's tone. It must hand directly to President's Shoes Setup.

### President's Shoes Setup

Initial V1 setup is deliberately small:

```
Choose fictional presidential name
      ↓
Confirm
      ↓
Start story
```

The setup stores the fictional player identity locally and starts gameplay directly. It must not route back through the intro automatically.

### President's Shoes Gameplay

Use a data-driven story model rather than embedding the whole story inside one giant Phaser scene. The first playable story should be small but complete: a compact but replayable story pack with multiple decision points, visible consequences after each choice, multiple endings/outcomes, completion state, replay and local history/save state.

Use fictional names and fictional scenarios. Real-world news or public discussion may inspire a story, but fictional actions and reactions must not be presented as facts about real people, parties, governments or citizens. Gameplay should remain playable offline and should not require live news retrieval.

The story engine should support:
- scene/node progression;
- choices;
- state/consequences;
- branching and useful reconvergence;
- multiple endings;
- replay;
- local save/resume;
- local completion history.

Keep story content separate from rendering and platform infrastructure. A lightweight static data structure under `src/games/presidents-shoes/` is sufficient for V1; do not create Firebase persistence just for this game.

### President's Shoes Integration Rules

- Add one real, playable library card. No placeholder or Coming Soon card.
- Do not modify Hall's scene logic to launch President's Shoes.
- Shared shell changes should be limited to the library selection and Phaser scene registration needed to launch the new game.
- President's Shoes owns its Intro, Setup, Gameplay, story state and game UI after selection.
- Do not create a separate Firebase project.
- Do not add live-news APIs or server dependencies to the first playable story.
- Keep the game compatible with the existing PWA/service-worker caching strategy.
- Before claiming offline play, ensure the game's requested static resources have been cached by a prior online launch.

### New Game Acceptance Gate

Before calling President's Shoes integrated, verify the complete path:

```
Publisher Intro
 ↓
Game Library
 ↓
President's Shoes card
 ↓
President's Shoes Intro
 ↓
Setup
 ↓
Story
 ↓
choice
 ↓
consequence
 ↓
next scene
 ↓
ending
 ↓
replay / return
```

Also verify Hall still follows its existing proven path unchanged.


## President's Shoes — Development Boundary & Revision Contract

President's Shoes is now an integrated, playable game in the shared library. From this point forward, treat it as an **independent game product inside the Admin Hub Games platform**, not as a reason to refactor the platform or Hall.

### What President's Shoes currently is

- Library id: `presidents-shoes`
- Genre: fictional branching decision/narrative game
- Setting: fictional Botswana first week in office
- Current story: **The Water Week**
- Current story model: data-driven JSON story pack in `src/games/presidents-shoes/botswana-water-week.json`, typed/loaded by `src/games/presidents-shoes/story.ts`
- Current state variables: `trust`, `service`, `budget`, `decisions`, plus a pending consequence handoff so choices do not instantly skip to the next scene
- Current flow: Intro → Setup → Story → choices/consequences → outcome → replay/history
- Current persistence: local player identity and local save/history; no Firebase requirement
- Current story is deliberately fictional. It must not attribute invented actions, statements or events to real politicians, parties, governments, institutions or citizens.
- Country identity is data-driven through `src/games/presidents-shoes/countries.json`. The current available pack is Botswana. New countries should arrive as their own verified story/content packs, not by relabelling the Botswana story.
- Country branding uses country metadata (name and palette) rather than hard-coding one country's identity into the game engine. Official national emblems/flags should not be copied into the game without checking the applicable use requirements.

The current story uses a fictional water-service crisis as the first scenario. It is a small decision tree with several choices that reconverge before the final outcome. The ending is calculated from accumulated state rather than from a single fixed “correct” choice.

### President's Shoes change boundary

For revisions and updates, default to changing **only** files under:

```
src/games/presidents-shoes/**
src/scenes/PresidentsShoesIntroScene.ts
src/scenes/PresidentsShoesSetupScene.ts
src/scenes/PresidentsShoesGameScene.ts
```

A change outside that boundary requires an explicit reason because it may affect the shared platform or another game.

Shared files that may be touched only when genuinely required:

- `src/catalog.ts` — only for the President's Shoes library entry/routing.
- `src/main.ts` — only for President's Shoes scene registration/bootstrapping.
- `src/style.css` — only for a demonstrated shared styling problem or a clearly scoped President's Shoes UI need that cannot stay game-local.
- `public/sw.js` / PWA files — only when a release actually introduces assets or caching requirements that need a platform-level update.
- Firebase/security/config — only when a demonstrated product requirement needs server persistence or shared multiplayer/social functionality.

**Never modify Hall to improve President's Shoes.** If President's Shoes needs something Hall does not, implement it inside the President's Shoes boundary first. If it later proves reusable, extract the smallest shared improvement as a separate, reviewed foundation change.

### President's Shoes branch rule

Future President's Shoes work should normally begin from the latest known-good `main` on a dedicated branch named with the game, for example:

```
presidents-shoes/<short-task-name>
```

Do not develop President's Shoes directly on `main` for multi-file gameplay/story changes.

A President's Shoes checkpoint should contain only:
- the intended President's Shoes changes;
- any explicitly justified shared integration change;
- verification that Hall still follows its existing path;
- a production build;
- the relevant President's Shoes flow test.

### Revision order

When revising President's Shoes, use this order:

1. **Story first** — inspect `story.ts` and decide what narrative/state actually needs changing.
2. **Game engine second** — change `PresidentsShoesGameScene.ts` only if the story model cannot express the revision.
3. **Game-specific presentation third** — change Intro/Setup/game UI only where the player experience requires it.
4. **Shared shell last** — touch catalog/main/style/PWA only if the game genuinely requires a platform change.
5. **Verify isolation** — confirm Hall and the Game Library still work before checkpointing.

Do not solve a story problem by changing shared routing. Do not solve a game-specific visual problem by rewriting the global shell.

### President's Shoes content rules

The game may explore civic decisions, trade-offs, public administration and consequences. It must remain clearly fictional.

Online research can be used as **background/reference material** for understanding institutions, terminology, civic systems, historical context or game mechanics. Research must not be used to make real people appear to have taken fictional actions.

For any current political claim, real office-holder, party, election, legislation or live event, use current reliable sources and keep the presentation factual and attributed. Do not turn research into political persuasion, candidate ranking, endorsement, election prediction or a claim that the fictional game outcome represents real-world political truth.

### President's Shoes acceptance gate for every meaningful revision

Before merging a President's Shoes change:

```
President's Shoes branch
        ↓
story / game-specific change
        ↓
typecheck + production build
        ↓
play Intro
        ↓
Setup
        ↓
make a choice
        ↓
verify consequence/state change
        ↓
reach outcome
        ↓
verify replay/save behavior
        ↓
verify Hall path remains intact
        ↓
checkpoint
```

If a revision unexpectedly changes Hall, the shared library, routing, Firebase behavior or PWA behavior, **STOP** and inspect the diff before continuing.

### Current President's Shoes reference point

As of this contract update, the authoritative baseline is the version of President's Shoes already present on `main`. Future changes should be compared against that baseline rather than against old feature branches or screenshots.

The current live library description is:

> A fictional Botswana decision story. Choose, respond to consequences and see where your first week leads.


## Current Foundation Status — September 2026

Hall is currently the working production game and President's Shoes is the second real playable game in the library.

The platform remains shared, but each game is independently owned after library selection. President's Shoes revisions should stay inside its development boundary unless a demonstrated shared-platform requirement exists.

Full offline readiness remains a device-verification gate, not an assumption.


### President's Shoes — Content Pack Contract

President's Shoes is intentionally being prepared as a content-driven game rather than a hard-coded one-off story.

country selector → country metadata → story pack JSON → shared President's Shoes engine

A future pack should provide its own country identity and story data while the engine continues to handle choices, state, consequence feedback, endings, save/resume and history.

For V1:
- `countries.json` is the country registry.
- `botswana-water-week.json` is the first real story pack.
- The engine must never silently show the Botswana story under another country's branding.
- Adding another country requires a real story pack or a clearly compatible content pack; do not create a fake country option just to populate the selector.
- Country branding should prefer verified colours/typography/content over copying official government marks.
- Story JSON is static/local and must remain offline-capable.


### President's Shoes — September 20, 2026 Revision Checkpoint

The current direction is intentionally player-facing and content-driven:

- **Country choice is real data, not decoration.** The selected country controls the country identity and selects a matching story pack. Never show the Botswana story under another country's identity.
- **Story content is JSON.** New countries/stories should be added as local static packs that the same engine can load offline. Do not create fake country options just to populate the selector.
- **Every choice must have a visible consequence beat.** Choice → consequence screen → Continue → next situation. Do not collapse this back into instant scene-to-scene progression.
- **Consequences must be concrete.** Show the written consequence plus the actual state deltas (Trust / Service / Reserve) so the player can understand what their decision changed.
- **The ending must feel like an ending.** It should clearly state the player's fictional presidential status/mandate and explain how the accumulated record produced that outcome. Do not leave the player to infer whether the run succeeded.
- **Pacing is player-controlled.** No automatic rapid slide progression after a decision. The player explicitly advances from the consequence screen.
- **Readability beats density.** Use strong text/background contrast, clear hierarchy, generous spacing and large touch targets. These choices follow established game-accessibility guidance on readable text, contrast, player-controlled text progression and touch targets.
- **Fiction boundary remains firm.** President's Shoes is a fictional civic decision game. Do not use current real politicians, parties, elections or live events as fictional characters/events.
- **Do not solve this game's UX by changing Hall.** Keep the revision boundary inside President's Shoes unless a demonstrated shared-platform requirement exists.

#### Revision acceptance path

```
Country selection
  ↓
fictional name
  ↓
story scene
  ↓
choice
  ↓
visible consequence + state delta
  ↓
player-controlled Continue
  ↓
next situation
  ↓
explicit presidential outcome
  ↓
replay / library
```

The September 20 revision is a product-quality checkpoint, not permission to add infrastructure for its own sake. Future story expansion should add meaningful situations and consequences through JSON before changing the engine.


## Game Catalog Direction — September 20, 2026

This section defines the current design briefs for the next three planned Admin Hub Games titles. These are product-development briefs layered onto the existing Admin Hub Games platform. Hall and the existing President's Shoes work are evidence of reusable foundations; inspect and reuse those foundations rather than treating these games as greenfield projects.

The three concepts share the same studio principle:

**PREP → PRESSURE → PERFORMANCE → CONSEQUENCE → RETURN**

A game should make the player's preparation meaningful, put them under pressure, reward practiced skill, produce understandable consequences, and give them a reason to play again.

### President's Shoes

**Core fantasy**  
Run a fictional presidency in a Botswana-inspired setting and experience the consequences of difficult decisions without controlling or representing real politicians.

**Why someone wants to play**  
To see whether they can manage competing priorities, limited resources, incomplete information and unexpected situations while building their own fictional presidential story.

**Core mechanic**  
Choose among competing responses to situations; choices alter tracked state such as trust, service and budget/reserve, leading to branching or reconverging situations and different outcomes.

**What they actually do**  
Read a situation, inspect the available options, choose a response, review the concrete consequence and state change, then decide what to do next.

**Skill — what gets better with practice**  
Decision-making under trade-offs: understanding consequences, protecting scarce resources, recognising patterns and planning several decisions ahead.

**Pressure — what makes it exciting**  
Limited resources, competing priorities, escalating situations, uncertain consequences and the possibility that an apparently helpful decision creates a later problem.

**Training — what prepares the player**  
Short onboarding decisions, readable explanations of state variables, low-stakes opening situations and replay/history that lets the player learn from previous runs.

**Progression — why they return**  
New story packs, new situations, different starting conditions, alternate outcomes, personal history and increasingly complex decision chains.

**Multiplayer — whether/how people compete**  
V1 should remain single-player. A later competitive layer could compare runs using transparent scenario scores or asynchronous challenges without requiring players to control the same fictional government simultaneously.

**Story engine — how new situations are generated**  
Data-driven local story packs: nodes, choices, state deltas, consequence text, conditions, reconvergence and endings. New scenarios should be content additions before engine rewrites.

**Educational angle — whether it can teach**  
Yes. It can teach trade-offs, budgeting, civic systems, resource allocation, consequences and structured decision-making when presented as fictional simulation rather than factual political instruction.

**B2B angle — whether a company could buy/customise it**  
Potentially. The same decision engine could support fictional leadership simulations, organisational decision scenarios, classroom exercises or branded scenario packs. Any real-world adaptation would require carefully verified content and clear separation between simulation and factual claims.

**Content engine — whether it produces shareable moments**  
Strong. Unexpected outcomes, dramatic final records, difficult choices and alternate endings can become screenshots, short clips, challenge scenarios and “what would you do?” content.

**Technical difficulty — what it actually requires**  
Medium. The hard part is a clean reusable story/state engine, save/resume, consequence presentation and content authoring structure rather than rendering complexity.

**Build target — next increment from the existing platform**  
Inspect the current President's Shoes implementation first. Preserve the existing PWA shell, localStorage/save model, JSON content/state patterns, Phaser/game architecture and shared Firebase/online-space architecture where already present. Extend the actual game from its current state toward a deeper complete decision loop; do not throw away working foundations to make a separate prototype.

**Expansion — what comes after**  
More story packs, additional systems, scenario modifiers, challenge runs, richer characters, optional asynchronous competition, analytics and carefully scoped educational/B2B packs.

**Monetisation — potential business model**  
Free browser entry with optional premium story packs; paid standalone editions; sponsored/commissioned scenario packs; educational licensing; B2B custom simulation work.

### Shooters Trigger

**Core fantasy**  
Experience a tense, competitive paintball match where movement, aim, tactics, pressure and teamwork determine whether the player completes the objective.

**Why someone wants to play**  
For the adrenaline of being under fire, the satisfaction of accurate shooting and movement, tactical decision-making, and the desire to beat another player or team.

**Core mechanic**  
Move, aim, shoot, take cover, manage equipment and pursue an objective such as capture-the-flag while hit detection and match rules determine the result.

**What they actually do**  
Control a character in a landscape arena, move deliberately, aim and fire, react to incoming shots, use terrain, collect or recover equipment where appropriate, and complete the objective.

**Skill — what gets better with practice**  
Aim control, movement, positioning, reaction time, target tracking, tactical awareness and controlling panic under pressure.

**Pressure — what makes it exciting**  
Incoming fire, limited visibility, objective timers, exposed movement, uncertain enemy positions and the fear of losing a life or objective.

**Training — what prepares the player**  
A safe shooting range, movement drills, aim targets, cover practice, reload/equipment practice and short AI scenarios before competitive matches.

**Progression — why they return**  
Improved player skill, character specialisations, tactical roles, new arenas, match records, tournament progression, seasonal challenges and personal statistics.

**Multiplayer — whether/how people compete**  
Core long-term opportunity. Start with local/single-device or simple online 1v1/AI-assisted testing as technically appropriate, then expand toward team matches, capture-the-flag, tournaments and shared standings.

**Story engine — how new situations are generated**  
Match scenarios, team compositions, arena conditions, objectives, character roles and tournament brackets. A future event system can introduce rotating challenges without requiring a new game build for every match.

**Educational angle — whether it can teach**  
Potentially. It can teach spatial reasoning, teamwork, communication, reaction control and tactical planning. Training should emphasise game skills rather than real-world weapon use.

**B2B angle — whether a company could buy/customise it**  
Very strong potential. A neutral base product could be branded for paintball operators with their logo, arena layouts, match modes, customer tournaments, event specials and promotional experiences.

**Content engine — whether it produces shareable moments**  
Very strong. Clutch captures, last-second flags, improbable shots, eliminations, comebacks, tournament brackets and player highlights naturally generate clips and competitive stories.

**Technical difficulty — what it actually requires**  
High. Responsive aiming and movement, hit detection, camera/landscape presentation, AI, animation, multiplayer networking, latency handling, match state, anti-cheat considerations and robust mobile controls are all significant.

**Build target — first playable from the existing platform**  
Use the existing PWA shell, localStorage/save model, JSON systems, Phaser architecture and shared Firebase/online-space architecture already established by Admin Hub Games. Build the smallest complete Shooters Trigger match loop inside that system, then expand controls, animation, AI and online play in controlled increments.

**Expansion — what comes after**  
Better animation, multiple character roles, capture-the-flag, 1v1, team modes, tournaments, online matchmaking, spectator/highlight systems, branded arenas and configurable operator experiences.

**Monetisation — potential business model**  
Free browser prototype; paid/custom branded operator versions; tournament/event packages; B2B licensing or revenue-share arrangements; optional premium competitive content.

### F1 Pedals

**Core fantasy**  
Become the driver and decision-maker inside a fictional elite open-wheel racing championship where driver skill, preparation, car development, money and race strategy all matter.

**Why someone wants to play**  
For the feeling of driving fast, improving lap times, beating rivals, building a competitive car/team and watching a season-long story develop around their performance.

**Core mechanic**  
Real-time driving control is combined with pre-race preparation: driver training, car setup/development, budget allocation, qualifying and race execution.

**What they actually do**  
Train the driver, spend limited money, configure/develop the car, qualify, drive races, react to conditions and rivals, manage the season and review the consequences.

**Skill — what gets better with practice**  
Driving lines, braking, throttle control, cornering, racecraft, consistency, situational awareness and eventually strategy.

**Pressure — what makes it exciting**  
Limited budgets, qualifying position, rival behaviour, mechanical trade-offs, race conditions, championship points and the possibility of wasting a season through poor preparation.

**Training — what prepares the player**  
Driving school, braking/corner drills, cornering practice, reaction exercises, setup tutorials and controlled test sessions before championship races.

**Progression — why they return**  
Driver development, car development, team finances, championship standings, qualifying progression, rival relationships, tournaments/seasons and unlockable scenarios.

**Multiplayer — whether/how people compete**  
Major long-term feature. Players can compete through time trials, asynchronous ghost racing, direct races, leagues, tournaments and eventually full online championship formats.

**Story engine — how new situations are generated**  
A fictional motorsport news/event system can turn changing team fortunes, weather, upgrades, rivalries, budget events and race-weekend developments into scenarios. Real motorsport can inspire generic themes, but the game should use fictional teams, drivers and events unless licensed.

**Educational angle — whether it can teach**  
Yes. It can introduce basic vehicle dynamics, physics concepts, budgeting, engineering trade-offs, probability, strategy and data interpretation.

**B2B angle — whether a company could buy/customise it**  
Potentially. Motorsport schools, karting operators, racing events, sponsors and educational programmes could use customised training/challenge versions. Commercial licensing would be required for third-party protected brands/assets.

**Content engine — whether it produces shareable moments**  
Extremely strong. Lap records, last-corner passes, crashes, qualifying surprises, budget gambles, championship comebacks and rival stories can become clips and season narratives.

**Technical difficulty — what it actually requires**  
Very high compared with the other concepts. The critical risk is driving feel: responsive controls, believable vehicle physics, camera behaviour, collision handling, track design, AI/rival behaviour, performance on mobile and eventually networked racing.

**Build target — first playable from the existing platform**  
Use the existing PWA shell, localStorage/save model, JSON systems, Phaser architecture and shared Firebase/online-space architecture already established by Admin Hub Games. Build driving feel as the first F1 Pedals gameplay slice, then layer training, car setup, budgets, qualifying, season progression and online competition.

**Expansion — what comes after**  
Driver training, car setup, upgrades, AI rivals, qualifying, race weekends, budgets, championship standings, fictional media/events, save checkpoints, tournaments, online time trials and eventually live multiplayer.

**Monetisation — potential business model**  
Free browser time trial; premium career/championship edition; cosmetic/content expansion; tournaments; branded motorsport/event experiences; educational or commercial licensing.

### Shared Studio Rule for These Three Games

Do not build all three simultaneously.

Each game must first prove its **core fun** before adding the surrounding systems.

PREP / CORE CONTROL OR DECISION
→ FEEDBACK
→ SMALL COMPLETE LOOP
→ SAVE / RETURN
→ PROGRESSION
→ MULTIPLAYER / SOCIAL
→ CONTENT ENGINE
→ B2B / MONETISATION
→ VISUAL EXPANSION

The shared Admin Hub Games platform should provide the shell, library, PWA foundation, shared identity/persistence capabilities where genuinely needed, and reusable infrastructure. Each game should own its gameplay, rules, content and presentation.

Do not create a separate Firebase project for any of these concepts merely because it is a separate game.

Do not add a game to the production library until its first playable prototype exists and passes the same Intro → Setup → Gameplay acceptance discipline used by existing games.

The immediate product question after these briefs are committed is **which existing game foundation to extend first**. This is not a greenfield prototype exercise. The product owner chooses the next game; agents must inspect the current implementation before changing architecture, and reuse the existing PWA, local persistence, JSON content systems, Phaser patterns and Firebase/shared-space patterns where they fit.
\n## Shooters Trigger — Phase A–E Mobile Combat Checkpoint — September 20, 2026

Shooters Trigger is an **IN DEVELOPMENT** game inside the shared Admin Hub Games platform.

### Product correction
The player enters their own name and joins the fixed fictional Green team:
- Player
- Operator 12
- The Heavy

The first real slice is a fictional paintball team-training scrimmage inspired by outdoor field movement, cover, teammates, opponents, getting tagged and returning to the starting point after a hit. It is arcade gameplay, not real-world weapons training.

### Authoritative mobile controls
Shooters Trigger uses **the same analog movement interaction model as Hall**.

Phone:
- fixed left analog joystick;
- generous touch region;
- centered knob with Hall-style drag feedback;
- dead zone and normalized X/Y vector;
- pointer capture;
- clean reset on release/cancel;
- fixed right FIRE action button;
- obvious FIRE pressed state;
- movement and FIRE can be held simultaneously with independent touch pointers;
- tap the playable field to establish or change aim;
- aim persists until the next aim tap;
- no second virtual aim stick;
- controls remain screen-fixed while the world/camera moves underneath;
- no keyboard is required.

Do not replace Hall-style analog movement with a D-pad or 4/8-direction button cluster.

### Mobile game loop
**Analog move → tap field to aim → hold FIRE → use cover → re-aim → reposition → react → get tagged → respawn → try a different route.**

The player should understand the interaction by playing, not by reading a manual.

### Visual composition
The phone is the primary design target. The opening view must read as a deliberate top-down pixel/arcade scene:
- two green field tones;
- thin white field boundaries;
- dark top banner;
- `GREEN BASE`;
- `TEAM TRAINING · MOVE WITH YOUR TEAM`;
- small radar upper-right;
- tree near/above the opening team;
- grey platform/cover to the team's right;
- small white field markers;
- three readable Green-team characters;
- Orange opponents deeper in the arena;
- players, cover and projectiles visually outrank decoration.

Do not fill the phone with competing status boxes or giant tactical labels.

### Character presentation
The current intermediate sprite system is procedural pixel-style arcade art with separate parts for:
- helmet and paintball mask/visor;
- vest/body silhouette;
- backpack/equipment where appropriate;
- arms;
- paintball marker;
- legs/boots;
- team accent;
- role silhouette;
- nameplate separate from the rotating body.

Animation communicates state rather than simple whole-body bobbing:
- idle breathing;
- alternating walk movement;
- role-specific rhythm;
- aim/facing rotation;
- fire recoil;
- muzzle flash;
- hit flash/stagger;
- paint contact burst;
- respawn return.

Operator/Runner are lighter/faster; Heavy/Anchor are broader/slower. Do not build character customisation or inventory before mobile combat feel is accepted.

### Character refinement checkpoint — September 20, 2026

The previous procedural pass was visually too mechanical and was rejected as the final character read.

The authoritative character rule is now:
- **Paintball soldier first:** normal human-proportioned top-down figure, not a robot, aircraft, swimming pose or rotating emblem.
- **Marker is carried normally:** held in front of the torso with both hands/forearms reading around the marker. It must never originate from or visually attach to the helmet/head.
- **Feet are the ground anchor:** the torso stays planted while walking; legs and boots alternate their placement underneath the body.
- **Walking is restrained:** no whole-body rocking, exaggerated pitch, airplane-like banking or swimming motion.
- **Aim changes the facing direction**, while the weapon remains correctly mounted to the chest/arms.
- **Idle is subtle:** breathing/equipment movement only.
- **Fire feedback is separate:** recoil and muzzle flash may move the marker briefly, but must not break the carry pose.
- **Hall remains the movement-input reference**, not a character-animation reference.
- **Arena ground follows Hall's visual language:** broad, quiet colour fields with simple readable decoration; Shooter Trigger owns its own trees, bunkers, concrete blocks and paintball-field details.

Phaser's current animation model supports frame-based directional character animation and sprite/atlas workflows; this project can move from the procedural template to authored directional sprite sheets without changing the gameplay-facing Actor role contract. See the official Phaser animation guidance: https://docs.phaser.io/phaser/concepts/animations

### Character template checkpoint — September 20, 2026

The Shooter Trigger character pass is now its own explicit contract.

Hall remains the reference for **analog movement input**, but Shooter Trigger characters must look and move as action-game characters rather than reusing Hall's two-pose flip.

Current character template:
- procedural pixel-style hard-edged silhouette;
- helmet + paintball mask/visor;
- torso/vest + belt/pouches;
- role-sized backpack/equipment;
- independently animated arms, shoulders, legs and boots;
- paintball marker + grip + muzzle flash;
- team accent;
- ground shadow;
- separate nameplate.

Role templates must remain visibly distinct:
- Player/Ayanda — balanced baseline;
- Operator 12 — compact/light tactical teammate;
- The Heavy — broad/heavy equipment and slower gait;
- Runner — lean/light opponent and faster gait;
- Anchor — broad defensive opponent and steadier gait.

Animation must communicate:
- idle breathing;
- alternating walk stride;
- arm counter-swing;
- role-specific gait;
- aim/facing direction;
- fire recoil/muzzle feedback;
- hit reaction/paint feedback;
- existing respawn return.

Do not replace this with a simple whole-body scale bob or a two-frame visibility flip.

Detailed character contract: `docs/shooters-trigger-character-template.md`.

The character system is intentionally procedural for this phase. Authored pixel sprite sheets are a later visual phase and must preserve the same gameplay-facing role contract.

### Arena / Phase E game feel
The arena must make positioning matter.

Required:
- field boundaries;
- tree/natural cover;
- grey concrete-like platform;
- secondary wooden/concrete bunkers;
- cylindrical obstacles;
- Green starting area;
- Orange opponent area;
- visible paintball travel;
- cover collision;
- teammate support;
- enemy pressure;
- hit → Green Base respawn;
- short five-point training result.

Tune in this order:
**movement → aim → fire → hit feedback → cover readability → enemy pressure → respawn timing → match duration.**

### Phase A — foundation cleanup
- removed the stale Shooter D-pad implementation;
- moved Shooter-specific mobile controls into a dedicated game module;
- left Hall's shared controls untouched;
- replaced the stale resize/UI path with a real responsive layout path;
- retained Intro → Setup → Training.

### Phase B — arena composition
The phone opening is now a readable training vignette: team cluster, tree and grey platform are placed together in the first camera composition. Additional cover, markers and the Orange side appear deeper in the arena. The field remains larger than the viewport so movement still discovers new routes.

### Phase C — character presentation
The character is assembled from independent body parts so legs, arms and marker animate separately. This is the lightweight intermediate art solution; authored sprite sheets remain a later visual phase.

### Phase D — mobile controls
The game-specific DOM layer provides:
- Hall-style analog movement on the left;
- fixed FIRE on the right;
- simultaneous multitouch;
- safe-area spacing;
- visible pressed feedback;
- tap-to-aim;
- responsive portrait/landscape sizing.

### Phase E — game feel
The local training slice now includes:
- analog player movement;
- aim-facing;
- visible paintball projectiles;
- cover collision;
- marker recoil/muzzle feedback;
- hit flashes and paint bursts;
- teammate support fire;
- Runner pressure;
- Anchor lane pressure;
- fast Green Base respawn;
- five-point training result.

### Boundaries
Do not add realtime multiplayer, matchmaking, complex inventory, large character rosters, server-authoritative networking or tournament infrastructure until this phone loop is accepted.

### Offline / PWA
This Phase A–E bundle changes the game code and its game-specific mobile-control module, so bump the service-worker cache at the release boundary.

True offline acceptance remains:
online launch → cached/installed app → disable network → reopen → enter Shooter Trigger → play training → restore network.

A GitHub checkpoint or build pass is not proof of device offline acceptance.

### Verification
Before production promotion:
1. inspect the branch and changed files;
2. production build passes;
3. Intro → Setup → Training works;
4. desktop WASD + pointer/Space works;
5. Samsung Android portrait works;
6. Samsung Android landscape works;
7. two-finger analog-move + FIRE works;
8. aim tap → movement → FIRE works;
9. cover blocks movement and paintballs;
10. hit → Green Base respawn works;
11. five-point result works;
12. offline PWA path works after a prior online launch;
13. Hall and President's Shoes remain unchanged in behaviour.

### Branch rule
Develop this pass on `shooters-trigger-hall-feel`. Do not merge or modify `main` unless the product owner explicitly asks for promotion.

### Research references
- Phaser Input: https://docs.phaser.io/phaser/concepts/input
- Phaser Pointer API: https://docs.phaser.io/api-documentation/class/input-pointer
- Rockstar Red Dead Redemption mobile touch layout: https://support.rockstargames.com/articles/CwtYAazPxaxyxtxy868jO/changing-touch-controls-layout-for-red-dead-redemption-on-android-and-ios
- Twin-stick / touch shooter usability: https://www.gamedeveloper.com/design/a-guide-to-ios-twin-stick-shooter-usability
- Mobile touch controls case study: https://www.gamedeveloper.com/design/the-challenges-of-developing-for-pc-and-mobile-part-1-controls


## Shooters Trigger — Hall-Feel Reset — September 21, 2026

The product owner deliberately reset the first Shooters Trigger gameplay slice to the smallest useful foundation.

### Current direction

Shooters Trigger is now a **single-player field-feel prototype**:
- the player is the named player themself;
- there is one player character only;
- no teammate roster;
- no enemy character roster;
- no role system;
- no AI combat layer;
- no score race or match result layer yet;
- paintball targets are static field objects, not characters.

The purpose of this slice is to make movement and presence feel right before rebuilding combat around it.

### Hall is the movement reference

For player movement, camera and walking feel, treat `GameShellScene` as the authoritative reference.

The Shooters Trigger player should preserve Hall's:
- world-scale feel;
- movement speed of 170;
- diagonal normalization;
- keyboard movement;
- mobile analog joystick behaviour;
- smooth camera follow;
- camera deadzone proportions;
- full-viewport responsive camera;
- grounded two-pose walking animation;
- alternating legs/boots rather than whole-body swimming, pitching or floating;
- player name floating above the character.

Do not redesign the movement feel while adding Shooters Trigger gameplay. If movement feels different from Hall, inspect Hall first.

### Shooters Trigger presentation boundary

The field is deliberately **not Hall copied visually**.

Keep Hall's quiet broad-field readability and grounded scale, but make the decoration paintball-specific:
- grass field;
- mown lanes;
- paintball bunkers;
- tire stacks;
- field flags;
- shooting-range targets;
- perimeter markers;
- natural trees used as cover.

The environment should evolve from this base rather than becoming a second fantasy village or a crowded tactical diagram.

### Historical control slice — superseded by Combat Presentation Refinement

The earlier Hall-Feel reset used click-to-walk and tap-to-aim. That experiment is retained as history only.

The current authoritative control slice is:
Desktop:
- WASD / arrow movement;
- mouse position = independent aim;
- left click = fire;
- Space = fire in the current aim direction;
- no click-to-walk.

Phone:
- Hall-style analog movement joystick;
- right-side drag = independent aim;
- dedicated FIRE control;
- no keyboard required;
- movement and aim can be simultaneous on separate touch pointers.

### Current gameplay slice

The player can:
1. enter the field;
2. walk around it;
3. move around/behind field cover;
4. aim;
5. fire paintballs;
6. hit static targets;
7. continue exploring.

Do not add multiplayer, team AI, character rosters, inventories, matchmaking, tournaments or server-authoritative networking until this single-player movement/presentation slice is explicitly accepted.

### Revision rule

When the next Shooters Trigger change is requested:

**Inspect Hall → preserve Hall movement feel → change only the Shooters Trigger layer → verify the field and player feel → checkpoint.**

Unexpected movement/camera behaviour = **STOP → inspect Hall and the Shooters Trigger diff → then act.**



## Shooters Trigger — Lobby + Phone Guidance Contract — September 21, 2026

The Home Field is an open-order physical lobby. The player may visit any destination at any time; the game does not hard-lock locations. The world should teach where places are, while the phone provides contextual guidance about what to do next.

### Physical lobby destinations

The lobby has four physical destinations:
1. **Shooting Range** — build shooting evidence.
2. **Evasion Yard** — build evasion, cover and survival evidence.
3. **Armory & Outfitter** — spend earned in-game budget on preparation.
4. **Arena** — open physical match field; preparation affects the match, not access.

There is **no physical Media Bureau** in the lobby. Media/coverage is a player-memory function delivered through the phone and result/coverage scenes. Do not add a media building, desk, camera station or fifth destination merely to justify narrative coverage.

### Phone guidance

The phone is the lobby's lightweight guidance and memory layer. It should behave like a personal message/notes device, not a tutorial wall.

For a new player:
- first message: welcome and recommend Shooting Range;
- after a shooting record: recommend Evasion Yard;
- after both training records: explain that Arena is open, with optional retraining/Armory preparation;
- after an Arena result: acknowledge the result and recommend retraining/preparation before another attempt.

The phone must explain **why** the next activity matters using the actual recorded state. It must not invent performance claims or expose hidden formulas.

The phone guidance is advisory. The player can close it and walk directly to any physical destination.

### Starting economy

A new player should begin with **no earned budget**. Arena outcomes create the first meaningful opportunity to earn budget. Existing saved budget must be preserved; do not silently reset returning players.

### Design loop

**ARRIVE → TRAIN → RECORD → PREPARE → ARENA → EARN → RETRAIN / UPGRADE → ARENA AGAIN**

The player's shooting/evasion evidence remains the source of progression. Do not replace the Good / Really Good / exceptional hit-quality model in the game contract with generic XP grinding.

## Shooters Trigger — Combat Presentation Refinement — September 21, 2026

This is the authoritative refinement layer for the current single-player Shooters Trigger slice. The objective is not merely to make the existing controls prettier; the objective is to make the player read as a believable paintball participant and make movement, aim, weapon handling and firing agree frame-by-frame.

### Character clothing / equipment contract

The player must visibly read as a **paintball player**, not a generic green blob or a head with a gun attached.

The procedural character should communicate:
- full-face paintball mask with visible visor/lens;
- helmet/mask shell;
- protective jersey/body layer;
- chest/shoulder protection;
- pod harness / equipment belt;
- gloves/hands;
- pants separated from torso;
- boots as the ground anchor;
- marker with stock, grip, hopper/loader, barrel, sight and air/tank detail;
- small team accent without turning the player into a mascot.

The body is layered. The torso, legs and feet remain the stable ground-facing mass; combat layers (arms, marker, recoil and muzzle flash) are allowed to respond to aim/fire independently.

### Aim truth

There are two valid aim states:

1. **Movement default:** before the player has supplied an explicit aim input, the current movement vector becomes the aim vector. Therefore diagonal movement produces diagonal facing and diagonal projectile travel instead of a permanently horizontal first shot.
2. **Explicit combat aim:** after mouse movement or the mobile right-side drag establishes aim, movement and aim become independent. The player can strafe, retreat, circle and fire in another direction.

The projectile, marker barrel, hands/forearms and reticle must all agree with the same normalized aim vector.

Never hard-code a left/right firing axis. Phaser's coordinate system uses radians with 0° pointing right, 90° down, 180° left and -90° up; use atan2(aim.y, aim.x) and the same vector for weapon rotation and projectile velocity.

### Weapon handling / firing animation

Firing is a short animation state, not just a new projectile:
- marker moves backward along its local barrel axis for a brief recoil pulse;
- braced forearms remain connected to the marker;
- muzzle flash appears at the actual muzzle;
- projectile spawns from that muzzle position;
- muzzle flash and recoil decay quickly so repeated fire remains readable;
- the character body does not spin or pitch with the weapon.

The current implementation uses procedural frame-like layers rather than a large authored sprite sheet. This is intentional: it gives us a cheap animation rig now while preserving a stable path to authored directional sprite sheets later. Phaser supports frame-based sprite-sheet/atlas animation when that art phase is justified.

### Animation quality bar

A believable top-down shooter character needs more than whole-body bobbing. Prioritize:
- grounded feet and alternating stride;
- stable upper body while aiming;
- arms/forearms braced around the marker;
- explicit fire/recoil state;
- visible muzzle feedback;
- restrained idle movement;
- future hit/stagger/reload states as separate additions.

Do not add a giant animation system or skeletal dependency prematurely. Layered procedural parts are the current production solution; authored 4/8-direction sprite sheets are the next visual phase only after this core is accepted.

### Verification scenarios for this refinement

The acceptance test must include all of these, not just “the player can shoot”:
- stand still and fire right;
- stand still and fire left;
- stand still and fire up;
- stand still and fire down;
- walk up-right and fire up-right before touching aim;
- walk down-left and fire down-left before touching aim;
- move diagonally while holding an explicit opposite aim;
- strafe while maintaining a fixed aim;
- fire repeatedly and visually confirm recoil/muzzle flash on every shot;
- confirm the paintball starts at the barrel muzzle rather than the character centre;
- confirm cover stops the projectile;
- phone: left joystick + right drag aim + FIRE simultaneously;
- phone: diagonal movement without explicit aim still produces diagonal default fire;
- phone: explicit aim overrides movement direction.

### Research basis

Current top-down/twin-stick references reinforce independent movement and aim as the core combat interaction, with left-side movement and right-side aiming on touch devices. Current character-animation guidance also emphasizes stable upper-body aiming, connected weapon/hand placement, layered body parts, and small readable firing reactions rather than a giant full-body animation. Phaser's documented transform model supports keeping the player container stable while rotating child combat layers and using frame-based sprite animation later.

Reference sources:
- Phaser Containers: https://docs.phaser.io/phaser/concepts/gameobjects/container
- Phaser rotation / transform: https://docs.phaser.io/phaser/concepts/actions
- Phaser frame animations: https://docs.phaser.io/phaser/concepts/animations
- KIDA twin-stick fundamentals: https://www.kidastudios.com/apps/captain-star/guides/twin-stick-space-shooter-tips.html
- GameDeveloper mobile twin-stick usability: https://www.gamedeveloper.com/design/a-guide-to-ios-twin-stick-shooter-usability
- Charios top-down shooter animation: https://charios.com/blog/top-down-shooter-character-animation-guide
- Paintball equipment reference: https://sportsfoundation.org/paintball-equipment-list/

### Revision rule

When a player-facing combat problem is reported, inspect the actual rendered relationship between feet → torso → arms → marker → muzzle → projectile → reticle before adding another control or visual effect. Fix the shared source of truth rather than patching one direction or one device.

Unexpected direction, animation or weapon alignment = **STOP → inspect vector, transform parent, muzzle origin and rendered layer order → simplify/fix → build → verify all four cardinal directions + diagonals → checkpoint.**


## Shooters Trigger — Combat Feel Refinement — September 21, 2026

The next refinement preserves the accepted Hall movement foundation but makes Shooter controls and weapon presentation follow established top-down shooter conventions.

### Input contract

**Desktop**
- WASD / arrows = movement.
- Mouse = independent aim.
- Left click = fire.
- Space = fire using the current aim.
- Do not use click-to-walk in the shooter. Hall's movement *feel* is the reference; shooter combat requires movement and aim to remain independent.

**Phone**
- Left virtual joystick = movement.
- Right-side drag zone = independent aim.
- FIRE button = firing.
- Do not use a world tap as an additional aim control.
- The right aim gesture should begin under the player's thumb (floating-origin behaviour), then preserve its direction while dragged.
- Avoid requiring players to look down at a collection of tiny controls.

This follows the established twin-stick principle: movement and aim are independent, allowing retreating, strafing and circling while maintaining fire. Current control research describes left-stick movement + right-stick aim as the standard mobile pattern, while mouse-aim + keyboard movement is a common desktop pattern. See references in the implementation research log if this changes again.

### Character / weapon contract

The player body and weapon are separate render layers.

The body:
- remains grounded and readable;
- keeps Hall's two-pose walk rhythm;
- has visible helmet, face/visor, vest, arms, separate legs and boots;
- must not rotate the whole character to follow the weapon.

The weapon:
- rotates continuously toward the independent aim vector;
- has a stock, grip, marker body, barrel, sight and two hand connection points;
- muzzle position is the source of the projectile spawn;
- must visually agree with the projectile direction.

This prevents the old failure where the character appeared to hold a weapon in the walking direction while the projectile travelled somewhere else.

### Aiming presentation

The aim reticle is deliberately restrained:
- thin crosshair;
- no permanent centre dot;
- no oversized target circle;
- it should help confirm aim without becoming a second gameplay object.

The weapon itself is the primary directional feedback. If the muzzle and projectile disagree, treat that as a bug.

### Projectile contract

Paintballs/projectiles must originate from the weapon muzzle, not from an arbitrary point in front of the player's body.

A fire action must:
1. use the current aim vector;
2. position the projectile at the muzzle;
3. travel on that same vector;
4. use a visible but restrained projectile;
5. respect cooldown;
6. stop at field cover.

### Refinement rule

When improving Shooter Trigger visuals, prefer **small readable sprite layers and animation states** over making the entire character more complicated.

Useful future states:
- idle;
- walk A/B;
- aim;
- fire recoil;
- hit;
- reload;
- crouch/cover if gameplay eventually needs it.

Do not add all states at once. Add one, verify it, then checkpoint.

### Control-quality rule

If a control can be removed without reducing expressive gameplay, remove it.

Unexpected ambiguity = **STOP → inspect the input path and rendered direction → simplify → verify → checkpoint.**


## Shooters Trigger — Person + Aim-First Control Refinement — September 21, 2026

The current refinement makes two product-owner decisions authoritative:

### The player is a person wearing paintball gear

The character must read as a simple human first, paintball player second:
- visible head/face/skin silhouette;
- helmet and full-face paintball mask worn around the head;
- visible neck and shoulders;
- recognizable torso and hips;
- separate legs and boots;
- protective jersey/chest gear and pod harness layered over the body;
- marker held by visible arms/hands rather than floating beside or above the body.

Do not solve “paintball player” by adding more equipment to an ambiguous silhouette. If the character reads like invisible equipment, simplify the gear and strengthen the human anatomy.

### Aim drives fire

The current shooter uses an aim-first combat contract:
- movement joystick / WASD controls movement only;
- mouse position / phone right-side drag controls aim;
- the current normalized aim vector is the firing direction;
- firing never silently changes direction because the player is walking;
- movement and aim remain independent so the player can strafe, retreat or circle while continuing to shoot in the chosen direction;
- before the first explicit aim input, keep the stable initial aim rather than deriving aim from movement.

This is the intended top-down/twin-stick relationship: independent movement and aim are the core interaction, and the firing system consumes the aim vector.

### Mobile firing control

The mobile firing control is now icon-led rather than text-led:
- no persistent word “FIRE” inside the button;
- use a compact target/shoot icon;
- keep the button large, obvious and thumb-friendly;
- accessibility label may still describe the action as “Shoot”;
- hint copy is “MOVE · AIM · SHOOT”.

### Acceptance test for this refinement

- stand still, aim right, shoot right;
- stand still, aim left/up/down, shoot in the selected direction;
- walk diagonally while holding a different aim direction; shots must continue along the aim direction;
- walk/strafe without changing aim; shots must not snap toward movement;
- phone: left joystick + right aim drag + shoot button simultaneously;
- verify the player reads as a human in paintball equipment at normal phone scale;
- verify the marker is held by the person and not attached to the head;
- verify recoil/muzzle flash remain aligned to the marker and projectile;
- verify Hall and President's Shoes remain unchanged.

### Revision rule

If the player looks like gear without a person, stop adding equipment. Inspect the head → neck → shoulders → torso → hips → legs → boots silhouette first, then re-layer the paintball equipment around that human base.


## Shooters Trigger — Fire-Button Aim Contract — September 21, 2026

The mobile controls are intentionally simple:
- **Left MOVE stick:** movement only. It must never change aim.
- **Right FIRE control:** aim + shoot. The player presses/drags from the fire control; drag direction sets the aim vector and holding the control fires along that vector.
- The separate large right-side AIM zone is no longer the authoritative aiming input.
- The marker, muzzle flash and projectile must all consume the same aim vector produced by the fire control.
- Releasing the fire control stops firing; movement continues independently.
- The fire control should remain icon-led, with no persistent “FIRE” word.

Acceptance test:
- left stick only = player moves, marker direction does not change;
- press/drag fire control right = marker aims right and fires right;
- press/drag fire control up-left = marker aims up-left and fires up-left;
- hold fire while moving diagonally = player moves diagonally while continuing to aim/fire from the fire control direction;
- releasing fire stops shooting without stopping movement.


## Shooters Trigger — Training Targets + Paint Persistence — September 21, 2026

The training field now uses **shootable static targets** rather than enemies or character opponents.

### Target contract
- The range contains a mix of upright dummy targets and paintball bottles.
- Targets are shootable field objects and do not become AI characters.
- A successful hit leaves a visible paint splatter **on the target**; the splatter remains after the projectile disappears so the player can see accumulated shooting evidence.
- Targets do not need to disappear for a hit to count. This is a training range, so persistent paint marks are the intended feedback.
- The player remains the only character in this slice.

### Character readability contract
The player must read as a visible human wearing paintball gear, not as an equipment silhouette:
- human head/face area is visually separated from helmet and mask;
- jersey/torso, pants and boots use distinct visual layers and values;
- gloves/arms connect the person to the marker;
- marker remains held in the hands and aligned with the aim vector;
- equipment should support the human silhouette, not hide it.

### Acceptance test
- enter the shooting range;
- fire at a dummy: it visibly receives paint and keeps the splatter;
- fire at a bottle: it visibly receives paint and keeps the splatter;
- hit multiple targets and confirm previous splatters remain;
- confirm no target becomes a character/enemy;
- confirm the player remains clearly readable as a person at normal phone scale;
- confirm left MOVE never changes aim;
- confirm the right FIRE control both aims and shoots;
- confirm releasing FIRE stops firing while movement continues.

## Shooters Trigger — Full Game Direction Lock — September 21, 2026

The product owner has now completed a real phone playtest of the current live/main Shooter slice. The current field shooting foundation is accepted as a good basis: movement, independent aiming/fire, paintball projectiles, targets and persistent paint feedback are enjoyable enough to build the actual game around. The next pass is therefore **not a controls rewrite** and not a generic mobile-shooter feature dump. It is the completion of a small, replayable, narrative paintball training-to-arena game.

### Product promise

Shooters Trigger is a **phone-first paintball field story about becoming good enough to win through training, positioning, evasion, cover, shooting discipline and decisions**.

The player should feel:
- “I am the player being trained.”
- “The field taught me something.”
- “My training changed my strengths and weaknesses.”
- “The media coverage remembers what I did.”
- “The arena match tests what I learned.”
- “My result is explained by my actions, not a random score.”

Do not turn the game into Call of Duty, a loot shooter, a generic military game, or an online-first multiplayer project.

### Four-location / four-scene game structure

The intended complete single-player journey is:

```
GAME INTRO
   ↓
ENTER / SETUP
   ↓
LOBBY / HOME FIELD
   ↓
SHOOTING LOCATION
   ↓
EVASION CAMP
   ↓
MEDIA COVERAGE CENTER
   ↓
ARENA
   ↓
MEDIA COVERAGE / RESULT
   ↓
REPLAY / RETRAIN / RESET
```

The four game locations are:
1. **Shooting Location** — learn and establish shooting skill.
2. **Evasion Camp** — learn movement, cover, survival and field positioning.
3. **Media Coverage Center** — narrative/statistical interpretation, budgets, preparation and pre-match statements.
4. **Arena Location** — 3v3 culmination where the player's training and choices are tested.

The existing Admin Hub publisher intro and Game Library remain shared infrastructure. Do not duplicate or bypass them.

### Scene ownership and progression

The current Shooter Intro → Setup → Training path is only the first slice. The final game must preserve the product flow principle:

```
Publisher Intro → Game Library → Shooters Trigger Intro
→ Shooter Setup
→ Lobby
→ Shooting Training
→ Lobby / latest stats
→ Evasion Training
→ Lobby / latest stats
→ Media Coverage
→ Arena
→ Media Coverage / Results
```

Training must produce durable player state. Returning to the lobby must visibly acknowledge the latest training result and make the next location available.

### Player progression is skill-based, not level-grinding

The core player model should be a small set of understandable attributes derived from what the player actually did.

At minimum:
- **Shooting:** hit quality, body/center-mass accuracy, weapon-hand hits and misses/scrapes.
- **Evasion:** survival, movement under pressure, cover usage, escapes and damage avoided.
- **Cover / positioning:** how often the player used cover effectively and how often shots struck cover instead of the player.
- **Combat discipline:** shots fired, meaningful hits, ineffective shots and wasted exposure.
- **Arena record:** match actions and result, kept separate from raw training skill.

Avoid a single opaque “power” number. The player should be able to understand why each stat moved.

### Shooting model

The shooting training should evolve the current dummy/bottle range rather than discard it.

The game should distinguish hit locations/effects as a readable skill ladder:
- **scrape / peripheral contact:** common and acceptable at lower skill;
- **gun/marker-hand hit:** meaningful intermediate success;
- **center-mass body hit:** strong hit;
- **two center-mass body hits:** elimination threshold in the intended arena model;
- **headshot:** exceptional precision and immediate elimination in the intended arena model.

These are gameplay abstractions, not claims about real-world paintball rules. Keep them readable and consistent.

A training session should record enough evidence to calculate:
- shots fired;
- shots that miss completely;
- shots that hit cover;
- peripheral/body scrapes;
- marker-hand hits;
- center-mass hits;
- exceptional/head hits;
- hit rate / accuracy;
- time under pressure where relevant.

The important design principle is **quality of hits**, not simply number of projectiles fired.

### Weapon-hand / body hit presentation

The player's body is the source of readable combat feedback.

When a shot lands:
- peripheral/body scrape should look and sound different from a strong hit;
- a marker-hand hit should visibly communicate that the player lost control/was compromised;
- a strong body hit should create a clear combat consequence;
- exceptional hits should be rare, highly readable and satisfying.

Do not use gore. Paint, equipment reaction, stagger, marker drop/disable, paint splat and short hit feedback are enough.

### Cover is directional gameplay

Tyre stacks, bunkers/barracks and similar field structures are not just decoration.

They should provide **directional protection**:
- standing in front of cover does not automatically protect the player;
- the player must move behind the useful face of the object;
- incoming shots should be blocked by the physical cover;
- the result should teach the player to read angles and reposition.

This creates the central tactical loop:

```
SEE THREAT → MOVE → GET BEHIND COVER → PEEK / AIM → SHOOT → REPOSITION
```

Do not replace this with a universal shield bubble.

### Evasion training

The second training location is a survival/positioning test.

The intended first challenge is **1 player vs 3 opposing characters** for approximately one minute.

The player succeeds by:
- surviving the full duration; or
- learning from the number/quality of incoming shots and how effectively they were avoided.

The result should account for:
- bullets/paintballs fired at the player;
- shots that miss completely;
- peripheral scrapes;
- stronger hits;
- cover hits/blocked shots;
- time survived;
- effective cover use;
- escape/reposition behaviour.

The user's proposed bonus for shots hitting cover is retained as a design direction: repeated cover interception is evidence that the player understood positioning. Balance it so players cannot farm score by deliberately standing behind one object forever.

### Training-to-arena character model

The eventual 3v3 arena should not be a random enemy generator.

The first three opposing characters should be connected to the player's training history. Re-training should alter their readiness:
- one opponent trains well;
- one trains moderately;
- one trains less effectively.

The player's own two teammates should be **neutral/supportive**, not hidden stat advantages. They should be useful enough to make a 3v3 match readable, but the player's own skill must remain the decisive agency.

This means the player is never simply handed a guaranteed team advantage.

### Media Coverage is the connective tissue

Media Coverage is not a cosmetic news screen.

It is the game's **memory and explanation layer**.

It should cover:
- training performances;
- strengths and weaknesses;
- opponent readiness;
- map/field familiarity;
- budget;
- equipment preparation;
- pre-match thoughts/feelings;
- arena actions;
- final result;
- which preparation choices mattered.

Before entering the Evasion and Arena scenes, each relevant player should be able to state a short thought/feeling/preparation line. These statements become part of the match narrative and result coverage.

After each training session, the coverage should say what changed without exposing hidden formulas.

After the arena, the coverage should reconstruct what happened from the recorded match data.

Do not fabricate “journalism” detached from gameplay state.

### Odds / predictions

Media coverage may present **contextual odds or expectations** derived from documented in-game training evidence.

The presentation must be:
- clearly fictional/in-game;
- based on the current player/opponent state;
- explainable;
- not a hidden random winner selector.

Use phrases such as “field expectation”, “readiness”, “projected edge” or similar game-native language rather than presenting fake real-world certainty.

The player should be able to see why an expectation changed after retraining.

### Budget and equipment

Training performance generates an in-game budget/reward.

Budget is part of the story:
- better training outcomes can lead to more resources;
- resources can be spent before the arena;
- purchases must have understandable effects;
- equipment can improve a shooting or evasion attribute or provide a limited special move;
- special moves should be limited per match rather than becoming permanent button spam.

Examples:
- shooting gear → modest shooting improvement;
- movement/evasion gear → modest evasion improvement;
- one special offensive action;
- one special defensive/counter action.

The important loop is:

```
TRAIN → EARN → CHOOSE HOW TO SPEND → MATCH → DISCOVER WHETHER IT HELPED
```

The player's exact special-use outcome should be revealed in the match/results coverage rather than advertised as a guaranteed win.

Do not introduce currencies, shops, monetisation or grind systems unless explicitly requested. This is an in-game budget/story mechanic.

### Retraining and replayability

Retraining is a first-class loop.

The player can:
- repeat shooting training;
- repeat evasion training;
- improve or worsen recorded performance;
- change media coverage;
- change opponent readiness;
- change budget;
- change arena preparation;
- replay the arena with a different preparation state.

This creates replayability through **mastery and experimentation**, not artificial energy limits or daily timers.

### Psychology / engagement principles

The game should use a tight feedback loop:

```
ACTION → IMMEDIATE FEEDBACK → UNDERSTANDING → ADJUSTMENT → RETRY
```

Research on flow and game-system learning emphasizes concrete goals, appropriately challenging tasks, timely feedback and reduced distraction. Feedback close to the action helps players connect their action to its result.

Apply that directly:
- shooting hit feedback appears immediately;
- evasion feedback is immediate enough to understand why a shot was avoided or landed;
- training summaries explain the change;
- media coverage gives the longer-term interpretation;
- the next challenge increases complexity gradually.

Use **mastery** rather than grind:
- “Can I hit center mass more consistently?”
- “Can I survive longer?”
- “Can I use the bunker correctly?”
- “Can I beat the same opponent after they improve?”
- “Can I win with less equipment spending?”

Avoid clutter. Mobile action research repeatedly emphasizes independent movement/aim and keeping controls expressive without forcing the player to stare at the interface.

### Mobile-first combat presentation

Preserve the accepted phone control model:
- left MOVE joystick;
- right FIRE control that establishes aim and fires;
- simultaneous movement + aim/fire;
- no keyboard dependency;
- no giant HUD;
- no collection of tiny action buttons.

The player should watch the field, not the controls.

The current accepted shooting feel should be protected while the game loop is built around it.

### Character animation / directional depth

The player requested more depth when firing inward, outward and at diagonal angles.

This is a presentation priority, not permission to rotate the whole body.

The intended model:
- stable grounded human body;
- upper-body/arms/marker combat layer follows aim;
- weapon orientation changes continuously;
- marker/arms can use directional offsets;
- inward/outward/diagonal aim can alter the apparent side, overlap and depth of the marker/arms;
- recoil/muzzle flash originate from the actual barrel;
- future 4/8-direction authored sprite sheets remain an option if procedural layers hit their quality ceiling.

The test is visual truth: **feet → body → arms → marker → muzzle → projectile** must agree.

### Four scene design language

Use the lessons already present in the other Admin Hub Games:

**Hall**
- establishes the value of a place/lobby;
- movement and exploration can make a location feel like a world;
- keep its proven movement/camera feel as reference, not as Shooter art.

**President's Shoes**
- demonstrates structured setup;
- stateful progression;
- consequences;
- readable stats;
- narrative result screens;
- replay and saved local state.

**Shooters Trigger**
- combines those lessons with action:
  place → train → record → interpret → prepare → compete → report → replay.

Do not copy Hall's fantasy-world presentation or President's Shoes' decision-story mechanics literally. Reuse the structural lessons.

### Persistence / offline-first contract

Shooter state must be local-first.

Persist enough to survive:
- app close/reopen;
- retraining;
- returning to the lobby;
- offline play.

Firebase should be used when shared/cloud persistence genuinely adds value:
- training records;
- media coverage/history;
- arena results;
- syncable player progress where appropriate.

When offline:
- gameplay must continue;
- results must save locally;
- pending shared writes go to the existing outbox/sync mechanism;
- when connectivity returns, queued records sync;
- duplicate sync must not create duplicate match/training records.

Do not create a new Firebase project.

### Data model direction

Keep a compact explicit state model. Prefer versioned records over scattered localStorage keys.

A future Shooter save should conceptually contain:
- player identity;
- training attempts;
- current shooting skill breakdown;
- current evasion/cover skill breakdown;
- budget;
- equipment choices;
- opponent readiness;
- teammate neutral state;
- pre-match statements;
- arena match record;
- media coverage entries;
- schema/version metadata.

Training attempts should remain auditable enough to explain later coverage.

### Completion boundary for the first real game

The first complete Shooters Trigger release does **not** require:
- online multiplayer;
- matchmaking;
- accounts;
- server-authoritative combat;
- large weapon inventories;
- cosmetics store;
- currencies for monetisation;
- dozens of maps;
- giant AI armies.

It **does** require:
1. four locations/scenes;
2. working shooting training;
3. working evasion/cover training;
4. persistent player stats;
5. meaningful training results;
6. media coverage before/after the arena;
7. budget/equipment preparation;
8. a readable 3v3 arena simulation/gameplay layer;
9. final match results grounded in recorded actions;
10. local-first persistence and eventual Firebase sync;
11. replay/retraining;
12. real phone verification.

### Build order after this direction lock

Do not jump straight to the 3v3 arena.

Use this controlled sequence:

```
1. LOCK current shooting feel
2. Build shooting-training state + results
3. Build lobby return + persistent latest stats
4. Build evasion/cover training
5. Build media coverage state + pre-scene statements
6. Build budget + limited equipment choices
7. Build arena 3v3 from recorded training state
8. Build post-match media/results
9. Add retraining/replay loop
10. Full phone + offline + regression verification
```

At every stage:
**Inspect → one controlled change → review → run → verify → checkpoint.**

### What is explicitly out of scope until the above works

Do not add:
- online multiplayer;
- matchmaking;
- team management systems;
- large weapon/loadout trees;
- cosmetic economy;
- social accounts;
- live PvP infrastructure;
- procedural content generators;
- excessive HUD controls.

### Research basis for this direction

The mobile control foundation is consistent with established twin-stick design: independent movement and shooting, left-side movement/right-side aiming, forgiving touch interaction and minimizing the need to look at the controls.

Game-design research also supports the intended engagement loop: clear goals, challenge matched to skill, immediate feedback, low distraction, learning through repeated system feedback, and meaningful player agency.

Paintball itself provides a useful conceptual foundation for body/equipment hits, cover and close-range positional play, but Shooter Trigger's hit thresholds are fictional game rules and should remain internally consistent rather than pretending to simulate tournament regulations.

### Direction-lock rule

This section is the current product direction for completing Shooters Trigger.

If a proposed feature does not strengthen:
**shoot → move → cover → train → learn → prepare → compete → understand → retrain**, 
it should not enter the first complete release without explicit product-owner approval.

## Shooters Trigger — Lobby / Location Architecture Lock — September 21, 2026

The Shooters Trigger foundation is now explicitly built around the **Hall-style place/lobby model**, not a menu pretending to be a world.

### Lobby rule
After Shooters Trigger Setup, the player enters **SHOOTERS TRIGGER · HOME FIELD** and can physically walk around the field. The lobby is the player's unarmed home base.

**Critical presentation rule:** the player is **unarmed in the lobby**. The paintball marker/weapon exists only inside action gameplay scenes. Do not put a weapon in the lobby player sprite merely because the action player has one.

The lobby contains the five real locations:
1. **Shooting Location** — AIM · HIT QUALITY · REWARD
2. **Evasion Camp** — MOVE · COVER · SURVIVE
3. **Media Coverage Center** — STATS · THOUGHTS · EQUIPMENT
4. **Arena Location** — 3v3 · FIRST TO 3 KILLS
5. **Equipment Store** — BUY UPGRADES · SPEND BUDGET

The four locations are part of the actual game world, not four buttons on a static home menu.

### Structural model

    Shooter Intro
       ↓
    Shooter Setup / player name
       ↓
    Shooter Home Field / Lobby
       ↓
    walk to a physical location
       ↓
    location-specific scene
       ↓
    action OR information / decision interaction
       ↓
    record result/state
       ↓
    return to Home Field
       ↓
    latest state is visible in Media Coverage / preparation

**Hall lesson:** the lobby should be enjoyable to walk around and should make the locations feel like places.

**President's Shoes lesson:** non-action locations should use readable scene transitions, information panels, inputs and explicit choices rather than forcing everything into gameplay.

### Scene classification

**Action scenes** use the accepted Shooter combat controls and field presentation:
- Shooting Location;
- Evasion Camp;
- Arena.
- Equipment Store: a non-action purchasing scene/interaction.

**Information / preparation scenes:**
- Media Coverage Center.

Buying equipment, choosing preparation, reading stats, entering a thought/feeling, and reviewing coverage are **not action gameplay**. Equipment purchases happen in the physical Equipment Store and spend the player's persistent budget. They should use the President's Shoes-style scene/panel structure: clear information, input where needed, explicit confirmation, then return to the field.

### Training result contract

Shooting and evasion sessions must end with an explicit completion/result action. Do not silently throw the player back into another scene.

A completed action session must:
1. calculate the session evidence;
2. save it locally;
3. update the player's persistent skill breakdown/budget where applicable;
4. show a readable result/coverage summary;
5. provide a clear **CLOSE / RETURN TO HOME FIELD** action;
6. make the new state available to Media Coverage and later Arena preparation.

The next implementation pass must connect the current shooting range's real hit evidence into this contract rather than replacing the accepted shooting feel.

### Current implementation checkpoint

The current main branch now contains the structural Shooter flow:

    Intro → Setup → Home Field Lobby
                         ↓
            ┌────────────┼─────────────┐
            ↓            ↓             ↓
       Shooting      Evasion        Media
            ↓            ↓             ↓
            └────────────┼─────────────┘
                         ↓
                       Arena

The current action scenes are still an evolving V1 slice. Do not treat placeholder result math, opponent behaviour or arena logic as final. The next controlled work is to connect the existing accepted shooting mechanics and real session evidence to persistent state/results, make Evasion use the same action foundation as Shooting with movement + cover + incoming bots, then deepen the Equipment Store, media preparation and arena combat without destroying the lobby.

### Improvement-over-destruction rule

When continuing Shooters Trigger:
- preserve the current working shooting feel;
- preserve the Hall game unchanged;
- preserve the existing Intro → Setup handoff;
- improve one scene/contract at a time;
- never replace the lobby with a static menu just because scene navigation is easier;
- never arm the lobby player;
- never add a weapon/fire control to non-action scenes;
- never throw away working controls to implement a new feature;
- if an unexpected result appears, STOP → inspect reality → then act.

The intended player experience is:

**walk → discover → enter → act or decide → understand → close → return → see what changed → prepare → act again.**


### External design check — September 21, 2026

The lobby → focused activity → immediate result → return/review loop is consistent with established game-UX guidance: clear goals, timely feedback, progressive introduction of mechanics, and visible long-term progress help players connect actions to outcomes and learn systems. The Shooter implementation should therefore keep the world/lobby exploratory while keeping each training/combat scene focused on one teachable task, then use Media Coverage as the longer-term interpretation layer.

Research reference: GameDeveloper discussions on cognitive flow and feedback, tutorial progression, player agency/context, and gameplay flow were reviewed while locking this architecture. These are design references, not hard rules; actual player testing remains the acceptance authority.


## Shooters Trigger — Persistent Performance, Budget & Equipment Contract — September 21, 2026

The Shooter player's persistent state is **performance-driven**, not decorative.

### Performance changes the player
Shooting and Evasion results must feed back into the player's persistent state:
- shooting accuracy/hit-quality evidence influences shooting skill;
- movement, survival, cover and incoming-shot evidence influences evasion/cover skill;
- meaningful performance can change the player's earned budget/reward;
- retraining can improve or worsen the recorded state depending on actual results;
- Media Coverage must explain what changed in player-readable language.

Do not treat training results as numbers that disappear after the result screen. The point of training is to change the player's preparation for the next activity.

### Training → Arena connection

The Arena must use recorded preparation state to make the match meaningfully different.

A player's accumulated:
- shooting skill;
- evasion/cover skill;
- equipment;
- preparation;
- training history

must influence the player's effectiveness in the 3v3 Arena.

This should create an understandable engagement loop:

```
TRAIN
  ↓
PERFORM
  ↓
EARN / IMPROVE
  ↓
SPEND / EQUIP
  ↓
ENTER ARENA
  ↓
FEEL THE DIFFERENCE
  ↓
RESULT
  ↓
RETRAIN
```

The player should become **better prepared through demonstrated performance**, not through an arbitrary level-up button.

### Evasion evidence

Evasion training must record useful evidence including:
- survival time;
- incoming shots;
- complete misses;
- peripheral scrapes;
- stronger hits;
- shots intercepted by cover;
- effective cover usage;
- reposition/escape behaviour.

That evidence must feed the player's evasion/cover preparation and later Arena effectiveness.

### Equipment / weapon effects

Equipment is part of the persistent preparation state.

Weapons and other equipment must have understandable gameplay effects on relevant attributes. This applies to:
- the player;
- Arena opponents/bots;
- opponent preparation/budget where the game model gives them equipment.

Equipment should therefore affect actual match behaviour/stats rather than being cosmetic labels.

The player's Equipment Store purchase must:
1. show the cost and understandable effect;
2. require explicit confirmation;
3. deduct persistent budget;
4. persist the selected equipment;
5. affect the appropriate player attribute/behaviour in later action;
6. be visible to Media Coverage where useful.

Bots/opponents should use the same broad preparation logic where appropriate: their training/readiness, budget and equipment contribute to their effective match state. Do not create arbitrary hidden advantages just to force an outcome.

### Engagement principle

The purpose of this system is not to make the game grindy. It is to make preparation **matter**.

The player should be able to notice:

> “I trained better, earned more, bought better equipment, and now I can actually feel the difference in the Arena.”

The difference must remain understandable and skill-driven. Training/equipment can improve readiness, but they must not turn the Arena into an automatic win.

This is now a locked product contract for the first complete Shooters Trigger release.

## Shooters Trigger — Location Entry Control Checkpoint — September 21, 2026

The Home Field lobby must expose an obvious contextual interaction control when the player reaches a physical location.

Required behavior:
- walk/joystick the unarmed player toward a location;
- show a large touch-friendly contextual action button near the bottom of the phone viewport;
- keep keyboard **E** as the desktop/keyboard equivalent;
- hide the action when the player is not close enough;
- label the action with the actual location, e.g. **ENTER ARENA LOCATION**;
- Equipment Store must open an explicit purchase confirmation rather than spending budget merely because the player arrived;
- action scenes must expose their mobile movement controls through the shared Shooter mobile-control layer;
- Evasion is movement/cover only and must not show a fire button;
- Arena and Shooting expose movement plus aim/fire controls;
- action sessions must have an explicit close/save or exit path so a playthrough cannot dead-end.

This is part of the acceptance loop:
**walk → see location → enter/confirm → play/decide → save/exit → return to Home Field**.


## Shooters Trigger — Git Checkpoint — September 21, 2026

The current Shooter Trigger implementation checkpoint is committed on `main`. The latest source checkpoint includes the mobile location-entry controls, shared action-scene controls, explicit session close/save paths, Arena exit/movement controls, Evasion touch movement/close control, and explicit Equipment Store purchase confirmation. The build-fix for the malformed training source is also part of this history.

Current source-of-truth HEAD: `42202e8cf508e2cd0e39432f1af2136db47063e8`.

When continuing from here, treat this as the recovery point and continue with controlled gameplay improvements rather than recreating these changes.

## Shooters Trigger — Open Home Field / Guest-Style Player Agency Lock — September 21, 2026

The Home Field is an **open preparation space**, not a mandatory checklist.

After Shooter Intro → Setup → Home Field, the player should feel like a guest arriving at a real training facility: they can walk around, discover places, choose what interests them, and decide how much preparation they want before entering the Arena.

### Freedom of order

The underlying product progression remains intentional:

```
discover → train / review / prepare → compete → understand → retrain
```

But the player-facing order should remain flexible.

From Home Field, the player may choose to:
- go straight to Shooting;
- go straight to Evasion;
- visit Media Coverage first;
- visit the Equipment Store;
- enter the Arena with little or no preparation;
- train repeatedly before competing;
- spend budget aggressively;
- conserve budget;
- return to previous activities after seeing Arena results.

Do **not** turn these into hard sequential gates unless a specific gameplay rule genuinely requires one.

### Consequences instead of arbitrary gates

The game should normally **show consequences rather than block choices**.

For example, if the player enters Arena with little training, the game can communicate:
- limited training history;
- lower demonstrated readiness;
- basic equipment;
- weaker preparation context;
- relevant opponent readiness.

It should still let the player enter when the product rules allow it.

Likewise, good preparation should be visible through stronger demonstrated readiness and later match effects. The player learns the system by experiencing the difference.

Use readable state such as:

```
ARENA READINESS
Training history: 0
Shooting: Basic
Evasion: Basic
Equipment: Basic
Preparation: Low
ENTER ARENA
```

Do not expose hidden formulas merely to justify the result. Media Coverage and result screens should explain the meaningful causes in player-readable language.

### Guest feeling

The intended emotional structure is:

```
ARRIVE
  ↓
LOOK AROUND
  ↓
WHAT DO I WANT TO DO?
  ↓
CHOOSE A PLACE
  ↓
ACT / LEARN / PREPARE
  ↓
SEE WHAT CHANGED
  ↓
DECIDE WHAT TO DO NEXT
```

The player should not feel that the game is saying:

> “You must complete Training A, then Training B, then buy Item C, then you may play.”

Instead, it should feel like:

> “This place is open. I decide how I prepare. The game remembers what I did.”

### Design constraint

Freedom does **not** mean removing structure.

The underlying state model, performance-driven progression, budget/equipment effects, opponent preparation and Arena consequences remain locked. What changes is the **presentation of progression**: the world remains open while the player's preparation history determines what happens.

When implementing a new Home Field activity:
- make it discoverable from the physical world;
- do not add a menu-only shortcut as the primary interaction;
- do not require unrelated activities first;
- preserve explicit save/close/return behavior;
- make the resulting state visible through Media Coverage and later activities;
- let the player choose when to return and what to do next.

The core principle is:

**The world is open; preparation determines what happens inside it.**

### Acceptance test

A phone playtest should allow a player to:
1. enter Home Field;
2. wander without being forced into a tutorial checklist;
3. choose any available physical location;
4. enter Arena before full preparation if the current product rules permit it;
5. return to training afterward;
6. retrain and change preparation;
7. notice meaningful differences in later activity;
8. understand those differences through results/Media Coverage.

If a new feature requires a hard sequence, document the actual gameplay reason in the code change rather than adding a gate for convenience.

## Shooters Trigger — Current Source Checkpoint — September 21, 2026

The latest documented Shooter Trigger checkpoints include:

- `9864f52` — `fix: make shooters lobby location entry physical`
- `4d3b1eeeca1be981d01527fd8259960195fdaf22` — `docs: lock shooter performance progression contract`
- `1826bdbb20e70ed7acd27d517bac2277e5ddadd1` — deployment-rate-limit retry documentation
- `39f3806` — `fix: move shooters lobby text alpha to game object`

The physical location-entry checkpoint is authoritative for the current Home Field interaction model: contextual entry appears when the player reaches a real location zone, rather than treating the lobby as a list of menu buttons.

The performance/progression checkpoint is authoritative for the relationship between training evidence, skill, budget, equipment, Media Coverage and Arena effectiveness.

Do not overwrite these contracts with a linear mission/checklist flow. Future implementation should deepen the existing open Home Field model while preserving the player's freedom to choose the order of activities.



## Shooters Trigger — Current Product Contract (September 21, 2026)

Shooters Trigger is a **mobile-first, top-down paintball game built around a physical field hub**. The player arrives as a guest, can walk anywhere, trains to build an evidence-based performance profile, prepares, competes in the Arena, earns budget and returns to improve.

### Step 3 — Home Field is open-order preparation

The authoritative route is:

```
Shooters Trigger Setup
      ↓
Home Field / Field HQ
      ↓
Shooting Range · Evasion Yard · Armory & Outfitter · Arena
      ↓
training / preparation / competition in the order the player chooses
```

The phone provides a recommended next step, but it never becomes a mission checklist or access gate.

### Location ownership

- **Shooting Range** — build shooting evidence: scrapes, marker-hand hits, center-mass hits, exceptional/head hits, misses and accuracy.
- **Evasion Yard** — build movement, cover, survival, escapes and damage-avoidance evidence.
- **Armory & Outfitter** — inspect/spend earned in-game budget on preparation.
- **Arena** — open physical match field. Preparation affects the match, not access.
- **Phone** — personal guidance, training reminders, performance interpretation and narrative/coverage messages. It is UI, not a fifth physical location.

There is no physical Media Bureau in the Home Field. Media/coverage should remember and interpret actual gameplay through the phone and dedicated result/coverage scenes.

### Flow rules

1. The player may visit any physical destination in any order.
2. Training saves durable evidence and returns the player to Home Field.
3. The Armory never silently spends budget or teleports the player.
4. The Arena is never gated by Media review or a loadout requirement.
5. The contextual action appears only near the corresponding physical destination and uses one normal rectangular button above the mobile controls.
6. The phone is available as a small fixed UI affordance and gives the most useful next recommendation from actual saved state.
7. There is no persistent floating Arena shortcut and no menu replacement for the physical world.

### Recommended learning route

The phone should naturally recommend:

**WELCOME → SHOOTING → EVASION → OPTIONAL ARMORY → ARENA → RETRAIN / PREPARE → ARENA AGAIN**

This is guidance, not a lock. A player who walks directly to Arena is allowed to try it.

### Starting economy

A new player begins with **0 earned budget**. Arena outcomes create the first meaningful opportunity to earn. Existing saved budget is preserved; do not silently reset returning players.

### Current checkpoint

The Home Field must feel like a small physical paintball facility: central Field HQ, clear sightlines, four real destinations, grounded objects and a readable walking route. The phone supplies context without turning the lobby into a list of buttons.

Unexpected result = STOP → inspect the actual phone playtest and changed source → then act.


## Shooters Trigger — Home Field Wayfinding Correction — September 21, 2026

The previous Step 3 town description was too literal about chronological progression and led to hard location locks and an incorrect Armory spawn. That implementation direction is superseded. The authoritative Home Field model is now **open-world preparation with strong spatial wayfinding**.

### Player arrival and town geometry

After Shooter Setup, the player arrives at a neutral **Field Town arrival square**. Never spawn the player at the Armory or another service location merely because it is geographically central.

The first useful destination, Shooting Range, should be visible from the arrival area. The main street should make the rest of the town legible without requiring a tutorial checklist:

```text
                 ARENA
                     ↑
              MEDIA    ARMORY
                →        ←
                     ↑
               EVASION YARD
                     ↑
              SHOOTING RANGE
                     ↑
               ARRIVAL SQUARE
                    YOU
```

This is a **recommended learning route, not a locked quest chain**. The town should feel like a small place the player can walk around, not a horizontal row of level-select buttons.

### Open-order rule

The player is a guest in the field town. From Home Field, the player may choose what to do and in what order when the game rules allow it.

Do not hard-lock:
- Evasion behind a Shooting result;
- Armory behind Evasion;
- Media behind an upgrade;
- Arena behind Media review.

The persistent performance system still matters. Training history, shooting/evasion skill, budget, equipment and readiness should determine consequences **inside** activities and the Arena. The world answers **where can I go?**; persistent state answers **what happens because of what I have done?**

### Wayfinding principles

Keep the town compact and readable:
- one dominant main street;
- one central arrival square;
- five purposeful locations;
- strong sightlines;
- in-world numbered signs;
- restrained scenery for atmosphere;
- no arbitrary western attractions;
- no giant navigation HUD;
- no minimap unless real phone playtesting proves the world needs one.

The Westworld reference means the ease of understanding the place, not a literal Westworld recreation.

### Contextual entry

Use the Hall convention for interactions:
- no entry button when the player is far from a destination;
- when close to a destination, show one normal rectangular contextual button;
- label it with the actual destination;
- keep it above the mobile movement dock;
- never cover MOVE/AIM/FIRE controls;
- keep keyboard `E` as the desktop equivalent.

All five locations use the same interaction language. Armory arrival opens the purchase/inspection interaction; it does not silently spend budget or teleport the player. Arena is a physical destination and must not be exposed as a persistent shortcut from Media.

### Acceptance playtest

Before another town redesign, test the live phone build and answer:
1. Do I know where I am immediately?
2. Can I see the first useful destination?
3. Can I walk there naturally?
4. Can I understand the other destinations without a tutorial checklist?
5. Can I choose another destination instead?
6. Does the contextual button feel like a normal Hall-style interaction?
7. Does any UI obstruct movement?
8. Does Arena feel like a destination rather than a menu shortcut?
9. After returning from an activity, does the town make the next choice feel natural?

Playtesting is the acceptance authority. Do not add decoration or systems just because the town can support them.

**Correction principle:** the recommended sequence is visible in the world; player agency remains open.


## Shooters Trigger — Home Field visual contract (September 21, 2026)

The previous house-style Field Town and five-location Media layout are retired. The authoritative lobby is a **single shared paintball field headquarters** with four physical destinations plus a phone UI.

### Non-negotiables
- Lobby and Shooting Training share the same grounded field vocabulary and world scale.
- Do not build western-town houses, decorative landmarks, floating entrances or a physical Media Bureau.
- Do not use generic circles, squares or dots as the default representation of destinations.
- The player arrives at the Field HQ staging area around the established start position.
- The lobby player remains a grounded human with a visible walking step and no weapon.
- Physical destinations must be recognizable through shelters, equipment, lanes, cover, signs and actual field geometry.
- The contextual ENTER button remains a normal rectangular UI element above the mobile controls and appears only near the corresponding destination.
- The player remains free to visit Shooting, Evasion, Armory and Arena in any order.

### Destination intent

01 SHOOTING RANGE = target stands and a distinct firing lane.

02 EVASION YARD = irregular cover, tires and a movement-course layout.

03 ARMORY & OUTFITTER = equipment shelter, rack and crates; no house facade.

04 ARENA = open physical arena field; no gate, doorway or artificial threshold.

### Phone instead of Media

Media/coverage is delivered through the phone and result/coverage scenes. The phone should feel like the player's private field device: short messages, current status and a clear recommended next step based on saved training records. It should never require the player to visit a physical Media location.

The world answers **where?**; the phone answers **what next?**; actual gameplay evidence answers **how good am I?**


## Shooters Trigger — Home Field Physicality & Lobby Layout Lock — September 21, 2026

The Home Field is now a **physical field headquarters**, not a copy of the Shooting Training arrangement.

### Permanent physical-world rule

Unless the product owner explicitly says otherwise, Shooters Trigger world objects must be represented as grounded physical things:

- the player must visibly stand and walk on the ground; preserve the current walking-step treatment rather than reverting to a sliding/floating character;
- locations must occupy believable physical space;
- tents, shelters, racks, benches, gates, fences, targets, cameras, crates, signs and field equipment should be actual environmental objects;
- do not use generic circles, squares, dots or floating markers as the default representation of a physical destination;
- geometric shapes are acceptable only when they are genuinely part of the physical object or field marking;
- contextual entry remains UI and may be rectangular, but it must correspond to the real nearby object/location.

### Lobby layout contract

The lobby uses the same grounded visual vocabulary and player treatment as Shooting Training, but has its own arrangement and purpose:

- **Central staging / Field HQ** — arrival, benches, crates and a physical field information board.
- **01 Shooting Range** — target stands, firing lane and field boundary; this is the shooting-specific area.
- **02 Evasion Yard** — irregular cover, tires and movement-course fencing; this is the evasion-specific area.
- **03 Armory & Outfitter** — equipment shelter, rack and crates; no house/building facade.
- **04 Media Bureau** — media shelter, results desk and physical camera/reporting setup.
- **05 ARENA** — physical gate and visible arena field beyond it.

These areas should be connected by readable ground space and sightlines so the player can understand the facility by walking through it. The lobby must not simply reproduce the Shooting Training target/bunker arrangement.

### Direction principle

The environment should answer **“where is this?”** through physical landmarks and spatial layout. HUD should answer **“what can I do here?”** only when the player is actually close enough to interact.

The intended relationship is:

**player → ground → physical destination → contextual action**

not:

**player → floating marker → menu button**.

This is the default visual/interaction rule for future Shooters Trigger world-building unless the product owner explicitly overrides it.


## Shooters Trigger — Open Arena / No Gate Correction — September 21, 2026

The Arena is an **open physical play field**, not a gated building or locked destination.

Permanent rules:
- Do not draw a gate, doorway, fence opening, or artificial threshold for the Arena; the open field itself is the destination.
- The Arena itself is the destination: a recognizable open field with real playing-space objects.
- The contextual action appears only when the player is physically near the Arena field.
- The Arena may be visited in any order permitted by the open Home Field contract; preparation affects the match, not access.
- Do not call the location **ARENA** anywhere in the lobby. Use **ARENA**.
- Do not create world objects solely to support a UI button. The physical place must exist first; UI only describes what can be done there.

### Corrected Home Field composition

The player's first view should read as a central field headquarters with:
- Arena ahead;
- Shooting and Evasion as distinct left/right training wings;
- Armory and Media as support areas around the rear/sides of Field HQ;
- clear walking space connecting all five areas.

The layout must be judged from the **phone camera's initial viewport**, not from the full-map diagram alone. The first screen should establish the hub and its major directions without presenting an accidental cluster of destinations.

The permanent visual rule remains:

**physical place first → contextual action second.**


## Shooters Trigger — Phone-First Home Field Composition Lock — September 21, 2026

The previous coordinate patch was insufficient because a 2400×1400 world map is not the same thing as a good first phone viewport. This is now the authoritative composition rule.

### Initial phone view
- Player starts at approximately **(1180,1040)** inside the central **FIELD HQ** staging area.
- The initial camera should primarily show **Field HQ + open space immediately around it**.
- Do not place a destination directly on top of the player's first camera view merely to make it visible.
- **ARENA is ahead/upfield**, reached by walking north from HQ; it becomes legible as the player moves toward it.
- **SHOOTING RANGE** and **EVASION YARD** are distinct left/right training wings around the upper half of the field.
- **ARMORY** and **MEDIA** are rear-side support stations around HQ.
- The first screen should read as a headquarters/staging area first, not five destinations at once.

### Authoritative spatial layout
```
                         OPEN ARENA
                            ↑
                  SHOOTING       EVASION
                     ↗             ↖
                         FIELD HQ
                       PLAYER START
                    ↙               ↘
                ARMORY             MEDIA
```

This is a spatial relationship, not a locked sequence. Every location remains freely visitable.

### Arena rule
**ARENA is an open field.** There is no gate, doorway, locked threshold, or artificial entrance object. Never add one just to justify an interaction button.

### Camera acceptance rule
For every lobby layout change, inspect the actual camera follow/deadzone and judge the composition from a representative phone viewport. Do not validate the layout only from world coordinates or a full-map diagram.

The permanent visual rule remains:

**physical place first → contextual action second.**


## Shooters Trigger — Authoritative Source Correction — September 22, 2026

The older Shooter Trigger sections above contain historical town layouts and economy experiments. They are **not** the current implementation contract.

The authoritative implementation is now:
- Home Field has exactly four physical destinations: Shooting Range, Evasion Yard, Armory & Outfitter, Arena.
- There is no physical Media Bureau in the lobby.
- Arena is an open physical field with no gate or threshold.
- Player starts with 0 budget. Shooting and Evasion create performance evidence only; they do not award cash.
- Arena wins award 25 budget; Arena losses award 0.
- Phone replaces the physical Media location and is a right-side fixed utility control positioned above the mobile movement/combat dock.
- Phone guidance is state-driven and recommends WELCOME → SHOOTING → EVASION → ARENA → ARMORY/UPGRADE → RETRAIN/RETURN, while preserving open-order access.
- Phone shows readiness, Shooting/Evasion skill labels, budget, Arena result and available training evidence.
- Shooting records distinguish available target evidence (center-mass/dummy hits and exceptional/bottle hits), misses and cover hits; do not invent body-part categories that the current simulation does not actually detect.
- Returning players' existing budget is preserved. No training activity silently creates money.
- Any future change must inspect the actual source and live phone playtest before claiming implementation.

This correction supersedes conflicting historical Shooter Trigger descriptions earlier in this file.


## Shooter Trigger — Mandatory Future-Chat / Implementation Discipline — September 22, 2026

This section exists because previous Shooter Trigger work repeatedly created avoidable implementation and workflow mistakes. It is authoritative for **how future work must be handled**, not just what the game should look like.

### 1. Inspect reality before proposing or changing anything

For every Shooter Trigger task, the first step is to inspect the current repository state:

1. Read this `AGENTS.md`.
2. Inspect the actual current `main` commit and Git state.
3. Inspect the actual Shooter Trigger source files involved.
4. Inspect the current registration/routing and PWA/deployment path when relevant.
5. If the user reports a visual or gameplay problem, inspect the actual current implementation before designing a fix.
6. If the user says they are testing live, treat the live result as evidence that may contradict assumptions. **STOP → inspect reality → then act.**

Never design from an old screenshot, old commit, remembered implementation, or historical section of this document when current source can be inspected.

### 2. Historical contract sections are not permission to resurrect old designs

This document contains historical Shooter Trigger sections because they record how the product evolved. They are not automatically current requirements.

The latest **Authoritative Source Correction** and later corrections override older Shooter Trigger layout, economy, Media, gate, town and destination descriptions.

Before changing Shooter Trigger, identify the newest authoritative section and reconcile older text against it. If two sections conflict, use the newest correction and the actual source. Do not copy an older section into implementation merely because it appears earlier or is more detailed.

### 3. Do not turn product work into unnecessary workflow ceremony

The required workflow is deliberately small:

**INSPECT → PLAN → ONE CONTROLLED CHANGE → VERIFY → CHECKPOINT**

That means:

- Do not invent a giant DevOps process.
- Do not create unnecessary branches, PRs, tickets, deployment gymnastics, or documentation work when the task does not require them.
- Do not make multiple speculative changes before the user can test the first meaningful change.
- Do not push documentation-only commits as if they were implementation.
- Do not substitute an `AGENTS.md` description for the actual code change.
- Do not tell the user to tolerate a workflow because “the process requires it.” The product owner's requested outcome is the priority.
- If the user asks for a direct fix and the current tooling permits it, make the smallest real fix and push it.
- If a task genuinely requires multiple changes, group them into one coherent implementation checkpoint rather than manufacturing ceremony.

The workflow is a control system, not a performance ritual.

### 4. Source change ≠ GitHub push ≠ Vercel deployment ≠ live verification

These are four different states and must never be conflated:

**SOURCE IMPLEMENTED** — the actual relevant code changed.

**PUSHED** — the changed commit exists on the intended GitHub branch.

**DEPLOYED** — Vercel built/deployed the intended commit successfully.

**LIVE VERIFIED** — the actual production URL was opened and the affected user flow was exercised successfully.

Only claim the state that has actually been established.

A successful build does **not** prove the UI is correct. A GitHub push does **not** prove Vercel deployed it. A Vercel deployment does **not** prove the production URL contains the expected game state. A successful page load does **not** prove the affected gameplay flow works.

When live visual access is unavailable, say so plainly and do not manufacture a live-verification claim.

### 5. “Implemented” means implemented in the actual source

Never say a feature is implemented merely because:

- it is described in `AGENTS.md`;
- a plan says it should exist;
- a screenshot shows it;
- a coordinate/layout proposal exists;
- a commit message claims it;
- a deployment succeeded.

For every requested feature, identify the actual source file/function/state path that implements it. If the implementation is missing, change the implementation. If the source already contains it, verify that it is actually wired into the current route/scene and reachable during play.

### 6. Visual/gameplay claims require the appropriate evidence

For Shooter Trigger, acceptance is player experience first.

When the task changes:
- **layout/camera/UI:** inspect a real phone-sized viewport or live handset result when available;
- **controls:** actually exercise touch controls;
- **gameplay:** play the affected interaction;
- **state/economy:** perform the relevant sequence and inspect saved state/result;
- **PWA:** test the relevant installed/offline behavior;
- **deployment:** verify the expected commit/deployment relationship before calling it deployed.

Do not infer a successful phone experience from TypeScript/build success.

### 7. Preserve the user's locked decisions

Do not reopen decisions the product owner has already settled unless current evidence shows the implementation contradicts them.

Current locked Shooter Trigger principles include:
- mobile-first;
- grounded walking player;
- physical destinations first, UI second;
- no generic floating destination markers;
- open-order Home Field;
- phone guidance instead of a physical Media Bureau;
- no Arena gate;
- 0 starting budget;
- training creates evidence, not cash;
- Arena wins create the cash source;
- performance evidence affects consequences without replacing player agency.

If current source conflicts with a locked decision, fix the source rather than asking the user to re-decide a settled product choice.

### 8. Do not overstate what the current simulation measures

The current Shooting simulation does **not** automatically detect every real-world body-part hit category. Current available evidence must be read from the actual implementation.

Do not claim headshots, marker-hand hits, limb hits, or other detailed outcomes unless the current source actually detects and stores them.

If a richer hit-quality model is requested, implement the measurement first, then expose it in the phone/results. Do not fabricate evidence labels from generic target hits.

### 9. Before a future Shooter Trigger checkpoint, answer these internally

- What is the current source of truth?
- What exact files implement the requested behavior?
- What is actually changing?
- What existing behavior must remain untouched?
- What is the smallest controlled change?
- How will the affected player flow be verified?
- What can honestly be claimed after the push?

If those questions cannot be answered from current evidence, inspect more before editing.

### 10. Recovery rule

If the user says **“that did not change,” “it is still the same,” “you did not implement it,”** or gives a live result that contradicts the claimed change:

**STOP. Do not argue from the previous plan or commit message.**

Immediately:
1. inspect the current branch/source;
2. identify whether the requested change is actually present;
3. identify whether the deployed build contains that commit;
4. identify whether caching/routing/registration could explain the result;
5. make the smallest correction;
6. verify again;
7. report exactly what was established.

The live player result outranks assumptions.

### 11. User communication rule

For Shooter Trigger work, report in plain language:

- **Changed:** what actually changed in source.
- **Pushed:** commit/branch.
- **Deployed:** only if confirmed.
- **Verified:** exactly what was actually tested.
- **Not verified:** anything that could not be tested.

Do not bury a simple implementation task under workflow narration. Do not claim certainty where the evidence only supports a partial state.

**Core rule: reality first, smallest real change, honest verification.**


## Shooters Trigger — Arena Relational Rival Contract — September 22, 2026

The Arena is now the combat continuation of the Shooting Range, not a separate simplified mini-game.

### Arena field

- Arena uses the Shooting Training field's world scale, ground treatment, lanes, perimeter, trees, bunkers and tire stacks.
- The player uses the same grounded human presentation, walking-step animation, weapon presentation, aim/fire controls and mobile control relationship as Shooting Training.
- Arena removes the target stands and bottles/dummies. The only combat opponent is one rival operator.
- Decoration may be minimally different so the field reads as competition space, but do not redesign it into a different game.

### Rival selection

Each Arena entry randomly selects exactly one of three relational rival profiles:

| Operator | Profile | Relative behaviour |
|---|---|---|
| OPERATOR 12 | MARKSMAN | Better shooting than the player's current shooting evidence; lower movement pressure. |
| OPERATOR 07 | RUNNER | Better movement/evasion than the player's current evidence; less accurate shooting. |
| OPERATOR 21 | ALL-ROUNDER | Balanced improvement over the player's combined shooting and movement evidence. |

These are NOT Easy / Medium / Hard settings.

The rival is generated from the player's actual saved Shooting and Evasion evidence. The better the player trains, the stronger the relational opponent becomes. The three profiles differ by where they are stronger, not by an arbitrary difficulty selector.

### Rival skill inputs

Current Arena derives player evidence from:
- Shooting accuracy;
- Evasion survival time;
- Evasion cover blocks;
- Evasion scrapes.

The selected rival receives relational values for:
- shooting;
- movement;
- pressure;
- cover use.

The rival's behaviour must express the selected profile rather than simply changing HP or projectile speed.

### Arena hit rules

The Arena now measures actual combat hit zones rather than inventing target evidence:

- Head hit: immediate round point.
- Body hit: removes one of two body-hit points.
- Two body hits: round point.
- Misses are recorded separately.
- Player and rival headshots/body hits/misses are stored in shooters-trigger:last-arena.
- Match remains first to 3 rounds.
- Arena win earns 25 budget.
- Arena loss earns 0 budget.
- Training continues to create evidence, not cash.

Headshot skill is therefore an actual gameplay mechanic: the player's training evidence influences the opponent's shooting ability, while the player's own headshots are determined by where the player actually aims and hits the rival.

### Arena result record

A completed match records:
- result;
- score;
- selected operator;
- selected profile;
- rival shooting/movement/pressure/cover-use values;
- player's shooting/movement evidence;
- player/rival headshots;
- player/rival body hits;
- player/rival misses;
- match duration;
- budget earned.

The phone can use this evidence for subsequent state guidance and future Arena balancing.

### Acceptance intent

The intended player experience is:

TRAIN → BUILD EVIDENCE → ENTER OPEN ARENA → RANDOM RIVAL → FIGHT A RELATIONAL OPPONENT → EARN CASH ON WIN → UPGRADE → TRAIN/FIGHT AGAIN

The player should never need to choose a difficulty level. The opponent is the difficulty.



## Shooters Trigger — Arena Reliability & Battlefield Polish Contract — September 22, 2026

The September 22 Arena playtest confirmed that the existing first-to-3 combat loop is fun and must be preserved. Future Arena work should improve reliability, readability and tactical depth without replacing the current controls, field scale, rival model or core combat.

### Reliability is now part of the Arena contract

- A final hit must resolve exactly once. Guard against duplicate round/match resolution while a hit is being processed.
- On a final round point, combat stops immediately: firing, movement and active projectiles are cleared before the result state is shown.
- A completed match must enter a stable **MATCH WON / MATCH LOST** result state instead of leaving the combat scene running underneath a result overlay.
- The result state must offer both **FIGHT AGAIN** and **RETURN TO HOME FIELD**.
- Scene shutdown must remove Arena DOM controls and result/pause panels so stale UI cannot survive a scene change.
- Do not rely on a successful build as proof that the match-end flow works; final-hit and scene-transition playtesting are required.

### Pause contract

- Arena has a small upper-right pause control that does not occupy the movement or aim/fire control zones.
- Pause freezes the Phaser Arena scene, clears held fire/movement input, and presents a mobile-safe overlay over the current field.
- Pause offers **RESUME MATCH**, **RESTART MATCH**, and **LEAVE ARENA**.
- Resume clears stale held input before gameplay continues.
- Pause cannot interrupt an active round-resolution transition or an already completed match.

### Round-flow contract

- The existing first-to-3 structure remains unchanged.
- A non-final round now has a short, explicit transition: round winner/score feedback, then reset positions and continue.
- At 2–2, the HUD/status should identify the next round as the **FINAL ROUND**.
- No round transition should allow movement, firing or AI combat during the reset window.

### Battlefield polish contract

The Arena battlefield remains the Shooting Range clone already approved by the product owner. Do not redesign it into a different game.

Permitted improvements are small, physical and gameplay-readable:
- clearer field/lane markings;
- subtle staging or boundary details;
- existing bunkers, tires and trees remaining meaningful as cover;
- restrained physical dressing that makes the Arena read as a competition field;
- no floating destination markers or decorative UI objects masquerading as world objects;
- no unnecessary new weapons, abilities, enemy swarms or progression systems until the current combat loop has been validated further.

### Combat-feel direction

Keep and deepen the existing rules:
- head hit = immediate round point;
- body hit = one of two body-hit points;
- two body hits = round point;
- first to 3 rounds;
- Arena win = 25 budget;
- Arena loss = 0 budget;
- player evidence continues to shape the relational rival rather than creating a difficulty selector.

Future polish should make hits, round transitions, cover use and rival identity more legible without changing these rules unless the product owner explicitly requests a rules change.

### Current implementation checkpoint

The Arena source now contains:
- guarded round/match resolution;
- explicit projectile cleanup;
- a real pause/resume/restart/leave flow;
- stable match result actions including rematch;
- scene-shutdown cleanup for Arena DOM UI;
- short round transitions and final-round feedback;
- restrained physical field/lane detail layered onto the existing battlefield.

The next acceptance test is a real phone match, with special attention to: taking the second body hit, reaching the third round-ending hit, pausing/resuming mid-fight, restarting from pause, rematching after the result screen, and returning to the Home Field without stale controls.

## Shooters Trigger — Arena Top-Down Readability & Rematch Reliability Contract — September 22, 2026

The Arena has now been inspected as a top-down mobile combat game itself, rather than as part of the wider application. Current top-down shooter patterns commonly use a tactical minimap/radar for macro enemy position and an edge-direction marker for an off-screen threat. citeturn2search0turn2search1

### Required Arena locator

The Arena now provides two complementary layers:
- a compact top-right tactical locator showing the full field, player position/facing, rival position and meaningful cover;
- an off-screen RIVAL edge indicator that points toward the rival and includes field distance;
- when the rival is already on-screen, the edge indicator disappears so it does not compete with the actual opponent;
- the locator is informational only and does not aim, fire or move the player automatically;
- the locator remains outside the movement and aim/fire touch zones.

This is intentional: the player should be able to find the opponent quickly without turning the battlefield into a wall of floating markers.

### Mobile combat readability

The Arena remains a twin-stick-style mobile experience: left movement, right aim/fire, with pause kept away from those controls. Current mobile shooter references similarly emphasize dedicated touch movement/aim/fire and readable combat spaces. citeturn2search4turn0search7

Do not replace the existing combat controls with a different control scheme unless explicitly requested.

### Rematch reliability

FIGHT AGAIN must fully leave the completed Arena scene before starting a fresh Arena scene.

The rematch path must:
1. clear result/pause/locator DOM;
2. stop the completed Arena scene;
3. start a fresh Arena scene on the next task turn;
4. recreate mobile controls, HUD, locator and fighter state from scratch.

A rematch must never reuse a completed scene's matchOver, roundTransition, resolvingRound, held-input or DOM state.

### Acceptance

The next phone acceptance test must specifically verify:
1. finish a match;
2. tap FIGHT AGAIN;
3. fresh Arena loads and the player can move/fire immediately;
4. rival is visible on the tactical locator even before it enters the camera view;
5. when rival moves off-screen, the edge indicator points toward it;
6. when rival comes back on-screen, the edge indicator disappears;
7. pause/resume still works;
8. returning home leaves no stale locator or controls.

The current combat rules, first-to-3 structure, relational rival profiles, grounded player, field scale and economy are unchanged.


## Shooters Trigger — Arena Paint Evidence, Hit Highlights & Field Reporting Contract — September 22, 2026

The Arena combat loop is intentionally gaining **evidence**, not new combat complexity. Current shooter-design references emphasize immediate hit/headshot/kill feedback and persistent combat consequences because players need to understand what their shots actually accomplished. Paintball itself also makes visible marks a natural part of the fiction.

### Paint and impact feedback

- Confirmed body/head hits create restrained paint splatter in the physical Arena.
- Near-miss shots that pass close to a fighter count as **SCRAPE** evidence and leave a smaller ground mark.
- Headshots, paint hits and scrapes receive short world-space combat highlights.
- Player and rival feedback is directional in wording: the player can tell whether the event was caused by their shot or happened to them.
- Effects are deliberately brief and local; they must not become full-screen VFX noise or obscure the mobile controls.

### Respawn / round cleanup

A completed round cleans the Arena's accumulated paint before both fighters are reset. This creates a visible before/after combat story without permanently dirtying the field or changing the existing first-to-3 structure.

Final match results still preserve the evidence in local state for the Field Phone.

### Field Phone / coverage

The Arena result now records:
- player/rival headshots;
- player/rival body hits;
- player/rival scrapes;
- player/rival paint-hit counts;
- misses;
- score and reward.

The Field Phone is the persistent **field report**: after an Arena result changes, the phone alert points the player back to the report. The phone can show the combat evidence rather than only WIN/LOSS, so the player can understand what happened and use it to decide whether to retrain, upgrade or fight again.

### Creative design principle

The Arena should feel like a place that remembers a fight briefly, while the player's phone remembers the evidence longer. Do not add persistent progression, new weapons, extra enemies or new match rules merely to create spectacle. First make the existing one-on-one fight increasingly readable, tactile and consequential.


## Shooters Trigger — Arena Damage-State & Atomic Elimination Contract — September 22, 2026

The Arena keeps its current two body-hit rule for now, but the combat loop must communicate damage as visible fighter states rather than as an invisible HP counter.

### Body-hit state model

- Fresh fighter = READY.
- First confirmed body hit = WOUNDED: one body-hit point remains, persistent paint remains visibly on the fighter, a short hit reaction plays, and the fighter continues fighting.
- Wounded fighters have a subtle 8% movement reduction. This is a tactical consequence, not a hard stun or accuracy penalty.
- Second confirmed body hit = DOWNED / ELIMINATED: the fighter receives a stronger final reaction, becomes visually disabled/tilted, weapon effects stop, and the round resolves immediately.
- Headshot remains an immediate elimination and does not require a prior wounded state.
- Do not add a conventional HP bar unless explicitly requested. Paint, fighter state and combat reactions are the primary immediate health evidence.

### Combat feedback

- First body hit must read as damage, not merely as another splatter particle.
- Persistent paint/damage state remains on the fighter until the round reset.
- Final body hit must read differently from an ordinary hit: ELIMINATED and ROUND POINT are distinct from PAINT HIT.
- A downed fighter cannot continue moving, firing or accepting additional hits.
- Existing field-report evidence is preserved exactly: headshots, body hits, scrapes, paint-hit counts, misses, score and reward remain recorded.

### Atomic round resolution

- The first confirmed final hit owns the round.
- Once a fighter becomes downed or roundPoint() begins, remaining projectiles cannot award another point in that round.
- Active shots are cleared before the next round or match result.
- Existing 700ms clean-field respawn transition remains.
- Respawn must reset both fighters to READY, restore weapons/labels, clear persistent fighter paint and preserve match score/evidence.
- Do not change two-hit body combat to three hits merely because the number is larger. First validate whether the new WOUNDED → DOWNED experience creates the intended tension on a real phone. A later hit-count change requires a separate gameplay decision.

### Scope lock

This checkpoint changes Arena combat readability and reliability only. Do not add new weapons, enemies, progression systems, health bars, new match rules or unrelated Home Field/Phone changes as part of this contract.

### Acceptance test

On a real phone, verify:
1. clean fighter takes body hit → visible persistent paint + WOUNDED feedback;
2. wounded fighter remains controllable but moves slightly slower;
3. second body hit → fighter visibly becomes DOWNED, weapons stop, ELIMINATED/ROUND POINT appears;
4. simultaneous/in-flight shots cannot reverse or double-award the round;
5. 700ms transition cleans the field and both fighters return READY at their normal spawns;
6. headshot still immediately ends the round;
7. final Field Phone report remains unchanged and still receives the match evidence.


## Shooters Trigger — Arena Neutral Baseline, Distance Combat & Marker Recovery Contract — September 22, 2026

This is the current authoritative Arena test baseline. It intentionally supersedes the earlier relational-rival behaviour for the current validation phase.

### Neutral baseline
- Arena currently runs in NEUTRAL mode.
- Previous Shooting/Evasion records, upgrade level and other preparation evidence do not modify Arena fighter combat values while this baseline is active.
- Player and rival use the same base movement speed, firing cadence and 50-point baseline skill.
- Rival identity remains randomized among OPERATOR 12 / 07 / 21 for presentation, but their combat values are equal in this baseline.
- Training/Evasion/Armory integration is deliberately deferred until the neutral fight is validated on a real phone.
- The purpose is to establish whether the underlying fight is fun, readable, reliable and tactically coherent before progression modifies it.

### Distance and shooting
- Shot accuracy is distance-sensitive for both player and rival.
- Close range is easier to connect than medium range; long range introduces more angular spread.
- Player and rival use the same distance-spread model at neutral skill.
- This is the foundation for a later Shooting skill system: training should improve measurable shot behaviour rather than simply granting arbitrary damage or HP bonuses.
- Distance changes the difficulty of placing the projectile, not its damage.

### Combat reliability
- Projectile iteration stops immediately after a hit begins round resolution.
- roundPoint() is atomic: the first confirmed final hit owns the round, clears active projectiles and prevents another projectile from awarding a point.
- Downed fighters cannot move, fire or receive additional hits.
- Round reset remains 700ms, clears field splatter, resets fighter state and returns both players to their normal spawns.
- Headshot remains instant elimination.
- Body hits remain two-stage: first hit = WOUNDED, second = DOWNED/ELIMINATED.
- Persistent paint/damage state remains until round reset; no conventional HP bar.

### Marker / gun recovery
- Each fighter has a physical dropped marker state.
- A precise hit on the opponent's marker/grip area knocks the marker out without consuming a body-hit point.
- The knocked-out marker is placed physically on the field and the fighter's weapon presentation disappears.
- An unarmed player must walk over the dropped marker to recover it before firing again.
- An unarmed rival moves toward its dropped marker and must recover it before firing again.
- A player can therefore be temporarily exposed while recovering the marker and can be shot/eliminated before recovering it.
- Marker knockout/recovery counts are stored in the Arena result for the Field Phone.
- Dropped markers are cleared on round reset and scene shutdown.

### Field Phone
- Phone content before a completed Arena match is player-centric: the player's training/evasion/arena state, records, readiness and next guidance.
- Rival intelligence is post-match only.
- After a completed match, the phone may show the selected rival operator/profile, combat values and comparison evidence, including marker knockouts.
- Do not expose live rival stats as phone news before a match result exists.
- The Field Phone remains the persistent memory of the player's own field evidence and post-match rival report.

### Current acceptance sequence
1. Enter Arena after previous training/evasion data exists and confirm the match still behaves as a neutral baseline.
2. Fight at close, medium and long distances and compare how reliably shots connect.
3. Land a marker/grip hit and verify the gun visibly drops.
4. Try firing while unarmed; it must not fire.
5. Walk over the marker and verify recovery.
6. While a marker is down, allow the armed opponent to pressure the recovery.
7. Verify first body hit produces WOUNDED state and persistent paint.
8. Verify second body hit produces DOWNED/ELIMINATED and one round point.
9. Verify simultaneous/in-flight shots cannot double-award the round or crash.
10. Verify 700ms reset clears paint and dropped markers and restores both fighters.
11. Complete a match and verify the phone shows player news plus rival intelligence only after the match.
12. Verify FIGHT AGAIN creates a clean neutral Arena.

## Shooters Trigger — Arena Ammo Discipline & Mobile Gun Feel Contract — September 22, 2026

The neutral Arena validation now includes limited ammunition and a physical refill decision. This is a tactical extension of the existing fight, not a new weapon/progression system.

### Ammo rules
- Each fighter starts each round with **8 shots**.
- Every fired shot consumes one round.
- When the player reaches 0 ammo, the gun cannot fire until ammunition is restored.
- The player must physically move to the marked **AMMO** station and remain inside it for **2.2 seconds** to refill.
- Leaving the station before the timer completes cancels the refill progress.
- The player remains vulnerable while standing at the refill station.
- The rival follows the same ammo economy and retreats to the same physical station when empty, so the rule applies to both sides.
- Ammo resets to a full 8 at the start of every round.
- The Arena result records shots fired for both sides alongside the existing hit/miss/weapon-knockout evidence.
- Do not add magazines, inventory screens, ammo pickups, multiple ammo types or new weapons until this simple ammo/refill loop has been phone-tested.

### Gun / marker reliability
- Player-facing language uses **GUN**, not MARKER.
- A gun knockout is detected across the projectile's travelled segment rather than only at its final frame position.
- The dropped gun is physically visible on the field, noticeably larger on phone, briefly moves away from the fighter, and must still be physically reached before firing resumes.
- An unarmed fighter remains vulnerable during recovery.
- The existing first-to-3, cover, headshot, two-body-hit and round-reset rules remain unchanged.

### Mobile gun feel
- The right-side aim/fire control remains the authoritative mobile control.
- Small aim drags are accepted at a lower threshold so the player's gun responds without requiring an exaggerated thumb movement.
- Fire cadence is shortened from the previous 520ms neutral cadence to 360ms while keeping ammo scarcity as the counterweight.
- The player starts each round able to fire immediately; there is no artificial initial half-second wait.

### Acceptance test
On a real phone, verify:
1. aim responds to small right-control drags and the gun visibly follows;
2. repeated firing consumes 8 rounds and stops at 0;
3. moving into the AMMO station starts a visible refill timer;
4. leaving early cancels the refill;
5. remaining exposed for the full 2.2 seconds is tactically vulnerable;
6. completing the refill restores 8 rounds and firing resumes;
7. an opponent can hit the player while refilling;
8. a gun hit visibly knocks the gun down and the player must walk over it before firing;
9. a round reset restores both fighters' ammo and guns;
10. completed Arena evidence includes shots fired without breaking existing phone reporting.


## Shooters Trigger — Arena Ammo & Gun-Drop Reliability Contract — September 22, 2026

- Neutral Arena magazines contain 12 shots per round; empty ammunition disables firing until the ammo station is reached.
- Refilling requires holding position for 2.5 seconds. The player is vulnerable during refill.
- The rival must travel to refill when empty and must not permanently stall against cover; blocked paths may slide around cover.
- Ammo resets on round reset. No reserve inventory or extra reload system is part of this baseline.
- A confirmed gun/grip hit uses the projectile segment and a phone-readable hit zone.
- On gun hit, the held gun/arms/muzzle disappear immediately. The dropped gun becomes a separate world object, lands beside the fighter, and stays fixed there until physical pickup.
- The gun never follows the fighter after it lands, and the fighter cannot fire while unarmed.
- The armed opponent can continue firing during recovery.
- Player-facing terminology is **GUN**, not **MARKER**.

### Acceptance
1. Empty the magazine and confirm firing stops.
2. Reach the station and hold for 2.5 seconds while vulnerable.
3. Confirm the rival can reach and refill without getting stuck.
4. Land a gun/grip hit and confirm the gun visibly leaves the fighter.
5. Confirm it stays at its landing spot.
6. Walk over it to recover it while the opponent can still fire.
7. Confirm round reset restores full ammo and the held gun.


## Shooters Trigger — Arena Combat Reliability & Refill Contract — September 22, 2026

The current neutral Arena baseline has been tightened around readable phone combat:

- **Ammo capacity:** 16 shots per gun. This is intentionally higher than the previous 12-shot baseline so a player has room to maneuver and fight before being forced to refill.
- **Recharge stations:** exactly **one** ammo station in the Arena. It remains a deliberate exposed tactical objective rather than a distributed convenience system.
- **Refill:** 2.5 seconds. The player cannot fire or move while the refill is active; leaving the station cancels the refill. The rival also remains committed to the station while refilling.
- **Vulnerability:** refill is a genuine commitment. The opponent can continue shooting, so reaching the station is not a safe reset.
- **Hit registration:** player/rival paint hits use swept projectile-line checks against readable head/body hit circles rather than relying only on the projectile's final frame position. Body hits are intentionally easier to register than the previous scrape-heavy threshold. Headshots remain instant eliminations.
- **Scrapes:** near misses remain recorded as scrapes, but a projectile crossing the body hit zone must resolve as a confirmed body hit.
- **Arena HUD:** one ammo readout only. The top row is reserved for title, score and ammo; the second row carries rival profile/status. Do not stack duplicate ammo/status text in the same top-right area.
- **Round reset:** confirmed elimination still awards the round, and the next round resets fighters after 700ms. 700ms means **0.7 seconds**.
- **Do not add more ammo stations or reserve ammo by default.** The current test target is whether the 16-shot magazine plus one dangerous refill station produces meaningful bullet discipline and positioning.


## Shooters Trigger — Arena Movement, Ammo & HUD Pass — September 22, 2026

This is the current Arena tuning checkpoint after phone playtesting:
- **Ammo capacity:** 24 shots per gun. The neutral baseline now gives enough firing room for movement, misses, cover fights and gun-drop recovery before a refill becomes necessary.
- **Ammo station:** exactly one station remains at the existing central/lower-central field position. It is a tactical destination, not a safe reset. Refill remains 2.5 seconds; the player cannot move or fire while committed.
- **Rival movement:** normal movement, refill travel and dropped-gun recovery now share obstacle-avoidance steering. The rival tests multiple steering angles plus cardinal escape directions when a preferred vector is blocked, so it must not remain welded to a bunker/barrier.
- **HUD:** persistent Arena HUD is reduced to match title, score and gun/ammo. Rival profile stats and control instructions are no longer permanent top-row text; contextual combat messages remain temporary/world-space.
- **Design intent:** preserve fire → move → cover → decide when to refill → survive the exposed refill → re-enter the fight, while reducing forced downtime and AI deadlocks.
- **Phone acceptance:** confirm the rival keeps moving around barriers, 24 shots feels like enough fighting without removing ammo discipline, the single station still creates a meaningful risky decision, and the top HUD stays readable during combat.


## Shooters Trigger — Arena 1v1 Combat, Reload Routes & Stealth Contract — September 22, 2026

The Arena is a 1v1-first combat experience. It must create positional fights and opportunities rather than a continuous circle around one resource point.

- Use **two mirrored side/rear ammo stations**, not a central reload station. Each station is a tactical route: reachable, exposed on approach, and never a safe zone.
- Keep **24 rounds** and **2.5s refill** for this checkpoint. Refilling locks the player in place and remains vulnerable to incoming paint.
- Cover must create real fights: peek/snap, retreat, change angle, push a vulnerable opponent, and relocate. Do not let the rival solve combat by endlessly orbiting the player.
- Rival movement must be purpose-driven: engage, reposition, use cover, pressure vulnerable states, recover a dropped gun, or route to the nearest refill. Obstacle avoidance prevents wedging but is not itself the combat AI.
- **Stealth/concealment:** trees provide temporary concealment. A player who is inside concealment, has not fired recently, and is not recovering a dropped weapon is hidden from direct rival targeting. Firing/recovering/revealing breaks stealth; the rival searches from the last known position instead of magically tracking the player.
- **Gun-drop contract:** a weapon hit must visibly knock the gun down, leave it at a fixed nearby ground position, remove the fighter's active weapon, and require physically walking over it to recover it. A fighter without a gun cannot fire.
- **Shot reliability:** projectile collision must use the swept projectile segment against weapon/head/body hit circles so a fast projectile cannot skip a target between frames. Weapon hit is resolved before body/head hit; body/head hits resolve damage and round points normally. Phaser's documented line/circle intersection APIs are the intended basis for this collision contract.
- A 1v1 round should feel like: **find position → snap/engage → move/change angle → exploit vulnerability → recover/reload → re-engage**, with a 60-second-style urgency rather than a stationary duel.
- Acceptance on phone: the rival does not permanently circle the player or ammo; reload routes pull combat sideways; cover creates opportunities to break line of sight; a hidden player can reposition before reappearing; deliberate shots produce visible hit feedback, gun drops, wounds, and eliminations.


## Shooters Trigger — Arena Single-Hit Elimination & Dead-Fighter Respawn Contract — September 22, 2026

This is the authoritative Arena combat contract for the current phone playtest. It supersedes the earlier two-body-hit/WOUNDED→DOWNED contract and the mistaken later interpretation that both fighters respawn together.

### Real match feel
- The Arena is a paintball 1v1 fight scored by eliminations.
- One confirmed body paint hit eliminates the target for that life. A confirmed headshot also eliminates immediately.
- Elimination visibly stops only the hit fighter, awards exactly one point to the shooter, clears active shots, and starts a short 700ms respawn transition.
- **Only the eliminated/dead fighter respawns.** The surviving shooter does not reset, teleport, lose their position, lose their gun, or refill their ammo.
- The eliminated fighter respawns back at that fighter's own side/spawn with full ammo, a held gun, clean paint and READY state.
- After the respawn, the fight continues. It is not a simultaneous round reset and not a return of both fighters to their starting sides.
- A fighter cannot continue exchanging paint after being eliminated; there must be no post-death splattering.

### Gun-drop distinction
- A gun/grip hit is a separate non-elimination event. It removes the held gun and forces physical recovery.
- The gun hit zone is deliberately smaller than the fighter body zone so ordinary body shots do not automatically count as gun shots.
- The dropped gun is a separate, high-visibility world object, lands beside the fighter, remains fixed there, and cannot follow the fighter.
- The fighter cannot fire while unarmed and must physically walk over the dropped gun to recover it.
- The armed opponent remains able to fire while the other fighter is recovering.

### Acceptance test
1. Shoot the opponent's body once: visible PAINT HIT → ELIMINATED → one point → only the eliminated fighter respawns at their side after 0.7s.
2. Confirm the surviving shooter remains where they were, with their current gun/ammo/state intact.
3. Confirm no second/in-flight projectile can award another point during the respawn transition.
4. Hit the opponent's gun deliberately: held gun visibly disappears and the dropped gun is clearly visible on the ground.
5. Confirm the opponent cannot fire until physically recovering the gun.
6. Confirm an ordinary body shot does not automatically become a gun knockout.
7. Confirm the respawned fighter returns with full ammo/gun while the survivor does not get reset.
8. Repeat from the opponent's side: the bot can be eliminated and respawned correctly when the player's hit lands.

## Shooters Trigger — Neutral Arena Combat Baseline & Tactical Opening — September 22, 2026

The Arena must be enjoyable as a paintball fight **before** training, equipment, or progression advantages are applied.

### Neutral baseline
- Both fighters start with the same base movement speed, firing cooldown, ammo capacity and neutral skill values.
- Arena combat must not silently apply Shooting Training or Evasion Camp performance bonuses while the neutral baseline is active.
- A confirmed body paint hit eliminates the target for that life; a headshot also eliminates immediately. The prior two-body-hit/wounded trading behavior is not an Arena rule.
- Only the eliminated fighter respawns on their own side. The surviving fighter keeps their position, gun, ammo and current state.
- A gun hit is a separate recovery event: the weapon drops visibly and the unarmed fighter must physically reach it before firing again.

### Tactical opening
- Do not spawn the player and rival in the same firing lane or at the same central coordinate.
- The player and rival begin on opposite sides of the field with substantial separation so the player has time to move, read the field and choose cover.
- The rival has a short opening-fire delay after the match starts and after its own respawn; this is an opening window, not a player power-up or invulnerability mechanic.
- The rival may fire only when it has a valid line of sight to the player and is inside the Arena engagement range. Solid bunkers/cover must therefore break the firing solution.
- The opening should create an actual positional fight: movement, cover, line-of-sight breaks, flanking/repositioning and deliberate shots should matter before the first elimination.
- Do not solve poor combat feel by increasing player damage, accuracy, armour or hidden progression. Fix spawn geometry, AI pressure, sight lines and cover interaction first.

### Arena acceptance test
1. Enter a fresh neutral Arena and confirm neither fighter is immediately in the other's direct firing lane.
2. Confirm the rival does not fire during the short opening window.
3. Move to cover and confirm solid cover blocks the rival's firing solution.
4. Leave cover/reposition and confirm the rival can reacquire and pressure the player.
5. Confirm one body hit eliminates immediately and no post-death paint exchange occurs.
6. Confirm only the eliminated fighter respawns on their own side while the survivor remains in place with their current gun/ammo.
7. Confirm gun-hit recovery remains separate from body elimination.
8. Repeat multiple rounds and verify the field remains a tactical fight rather than a spawn-to-spawn firing lane or endless paint exchange.


## Shooters Trigger — Arena Damage Levels, Scrapes & Stealth Finish Contract — September 22, 2026

This is the latest Arena combat tuning contract. It supersedes the earlier **single body hit = elimination** wording for the neutral Arena while preserving the rule that there must never be endless post-hit paint trading.

### Hit levels
- **SCRAPE:** a near-miss/grazing projectile around the fighter that does not enter the core body hit zone. It records as a scrape, gives light visual feedback, and does not consume a life or create a wounded state.
- **SOLID BODY HIT:** a confirmed core body hit removes one body-hit level. The first solid body hit wounds the fighter and visibly marks them; a second solid body hit eliminates them.
- **CLOSE IMPACT:** a core body hit at close engagement range is decisive and eliminates immediately. This makes a successful close/stealth attack materially more dangerous without creating automatic multi-shot splatter.
- **HEADSHOT:** the head hit zone is deliberately smaller than the body zone and is always an immediate elimination. Higher shooting skill affects spread/precision, so skilled players are more likely to land the difficult head or gun zones rather than receiving hidden damage bonuses.
- **GUN HIT:** a deliberate gun/grip hit is a separate disarm event. The gun drops visibly and the fighter must recover it physically. A follow-up body hit while unarmed is decisive; a follow-up headshot is the explicit **GUN DOWN + HEADSHOT** finish.
- A fighter who is wounded is slower and visibly marked, but is still dangerous. There is no automatic paint-trading loop: every projectile produces at most one scrape, disarm, wound, or elimination event and then disappears.

### Close-range and stealth intent
- Close distance is not a reason to spray paint repeatedly. It is a tactical risk/reward change: a clean core hit at close range is decisive, so a successful flank or ambush can end a life quickly.
- Trees now provide both **concealment and a small solid trunk cover zone**. Concealment hides the player from direct rival targeting while the player remains quiet; firing or the recent reveal window breaks stealth.
- A concealed player may move through the concealment zone and reposition. The rival searches from the player's last known position rather than tracking the hidden player directly.
- The Arena must contain practical stealth routes: side trees/natural concealment, hard cover transitions, and alternate approaches around the main firing lanes. Stealth should create an opportunity to change angle and set up a close decisive shot, not become permanent invisibility.
- The enemy locator may show the rival, but it must not reveal a concealed player's position to the rival AI.

### Combat acceptance
1. Near miss around the fighter records **SCRAPE** without damaging the life state.
2. First solid core body hit produces **WOUNDED** and leaves the fighter alive.
3. Second solid body hit eliminates; there is no third/fourth/fifth-shot paint exchange.
4. A clean close-range core hit can eliminate immediately.
5. A headshot can eliminate immediately from any legal range.
6. A gun hit drops the weapon; walking over it recovers it; gun-down plus a follow-up body/head hit can finish decisively.
7. Entering tree concealment after breaking sight prevents the rival from directly targeting the player; leaving concealment or firing reveals the player again.
8. Repositioning through concealment can produce a flank/ambush rather than forcing a head-on duel.
9. Only the eliminated fighter respawns; the survivor keeps their position, gun, ammo and state.
10. Repeat the fight at neutral baseline before testing any progression or equipment advantages.


## Shooters Trigger — Arena Stealth Readability & HUD Clean-up Contract — September 22, 2026

The Arena must communicate stealth without covering the fight in interface clutter.

### Stealth readability
- Natural concealment spots are marked in the world with a restrained **HIDE** cue when the player approaches them.
- Entering an active concealment zone changes that cue to **HIDDEN**, making the player's tactical state obvious without exposing the player to the rival AI.
- The cue is proximity-based rather than a permanent map overlay, so the field remains readable.
- Stealth routes should use natural trees/concealment plus hard-cover transitions and alternate approaches. Online paintball strategy references reviewed September 22, 2026 distinguish concealment from hard cover and describe concealment as useful for flanking/ambushes, with firing breaking concealment.

### HUD discipline
- Arena HUD stays compact: **score**, **ammo**, **pause**, plus a small tactical **map** for mobile spatial orientation.
- The tactical map is a single compact corner widget, not a full-screen overlay and not a second gameplay view.
- The map shows only mission-relevant field structure: major cover, concealment zones, player position/facing and rival position. It must not carry decorative labels or permanent callout panels.
- The pause control stays isolated in the opposite corner and must never overlap the tactical map.
- The rival direction arrow is part of the tactical navigation system: it appears at the viewport edge when the rival is outside the phone camera, with approximate distance. It is not a second permanent HUD card.
- Do not maintain a separate always-visible EXIT button; leaving is available through the pause panel.
- Combat callouts remain transient world feedback, not permanent HUD panels.
- Any future Arena HUD addition must justify itself against the core rule: the player should be looking at the paintball fight, with the map answering spatial orientation rather than covering the fight.

### Acceptance
1. On a phone, the pause button is isolated and does not sit on top of the tactical map.
2. Score/ammo remain readable without crowding the top edge.
3. The tactical map is present but compact and limited to useful field geometry and live player/rival positions.
4. The rival edge arrow appears when the rival is outside the phone viewport and includes approximate distance.
5. Approaching a tree/concealment route visibly communicates **HIDE**.
6. While concealed, the nearby cue communicates **HIDDEN**.
7. The player can still see and use the actual field, cover, flanking routes and opponent without HUD obstruction.
8. Playtest specifically checks that a scrape/hit/respawn is not caused by accidental interaction with an overlapping HUD control.


## Shooters Trigger — Arena Combat Change Guard — September 22, 2026

This is a hard guard for future Arena changes after the September 22 phone playtest.

- **Inspect before editing:** read the actual current player-fire path, rival-fire path, projectile movement, cover interception, head/body/weapon collision, hit resolution, splatter, movement and respawn code together. Never tune only the side the player complained about.
- **No invented delays:** do not add or retain a rival opening/movement delay unless the product owner explicitly requests one. The neutral Arena currently uses `ARENA_RIVAL_OPENING_DELAY_MS = 0`.
- **Player engagement must remain practical:** do not make the player depend on hidden advantages, sluggish projectiles, or unnecessarily tiny hit zones. If engagement feels one-sided, inspect aim input, projectile travel, spread, collision geometry, cover interception, cooldown and rival pressure before changing damage.
- **Paint means paint:** preserve the established organic splatter. No fire trails, tracer streaks, laser lines, glowing projectile tails or flame-like impact effects. A projectile is a paintball; the impact is an irregular paint splat.
- **Symmetry check:** after combat changes, verify player → rival and rival → player with the same neutral movement/cadence assumptions. Check a clean body hit, a scrape, a gun hit, a cover block and an elimination/respawn.
- **Do not redesign while debugging:** preserve the existing field, controls, HUD/map, pause, cover, stealth and weapon-recovery loop unless the user explicitly requests a change.
- If an observed play result conflicts with source assumptions, **STOP → inspect actual source/deployment/runtime reality → isolate the cause → then make the smallest fix.**

## Shooters Trigger — Arena Protection Contract

Shooters Trigger Arena is a gameplay system that must be preserved deliberately between chats.

### Visual protection
- Paint impacts must look like **paint**, not fire, lasers, tracer trails or flame effects.
- Preserve the established organic paint-splatter treatment unless the product owner explicitly asks for a new VFX direction.
- Do not replace paint splats with persistent trails, glowing streaks, flame-like muzzle effects, or unrelated projectile effects.
- A projectile should read as a paintball; impact feedback should read as a paint splat.

### Engagement / hit-registration protection
Before changing Arena combat, inspect the actual current player and rival shot path together. Do not change one side in isolation.

Required combat invariants:
- Player and rival use the same neutral baseline movement and firing cadence while neutral baseline mode is enabled.
- The rival must not have an arbitrary opening movement or engagement delay. Any deliberate delay must be explicitly requested.
- A shot must produce **one** combat event only: miss, scrape, gun hit, body hit, or headshot. A scrape must not later become another hit from the same projectile.
- Cover must block a projectile before that projectile can register a hit on a fighter behind the cover.
- Weapon hits must visibly drop the weapon and require physical recovery by walking over it.
- Body hits, headshots, gun hits, respawns and round scoring must remain mutually consistent for both player and rival.
- If the player reports that shooting feels wrong, inspect projectile travel, collision geometry, cover interception, weapon-hit detection, damage resolution, cooldown, rival movement and rival firing before changing tuning values.

### Change discipline for Arena
- **Do not redesign Arena while fixing Arena.** Preserve the existing field, HUD, tactical map, pause control, controls, cover/stealth concept, weapon-drop loop and paint presentation unless the user explicitly asks for those changes.
- Do not add new VFX, HUD elements, buttons, delays or gameplay rules because they seem useful. The user's requested change is the scope boundary.
- If an unexpected Arena result appears during verification: **STOP → inspect the actual source and runtime behavior → isolate the cause → then make the smallest fix.**
- After an Arena combat change, verify both directions: player shooting rival and rival shooting player, including at least one cover interaction and one round-resolution path.


## Shooters Trigger — Arena Playtest Protection Addendum — September 22, 2026

The current phone playtest exposed two regressions that must not be recreated.

- **Paint VFX is protected:** Arena impacts use the established organic paint-splat treatment: irregular paint blobs with small droplets. Do not replace this with directional streaks, fire-like trails, tracer effects, flame effects, glowing tails, or other projectile VFX unless the product owner explicitly requests a new visual direction.
- **Player engagement is protected:** a mobile fire tap/hold must immediately produce a usable firing direction toward the current rival when the player has not supplied a manual drag aim. Manual drag aim must override that default immediately. Do not leave the player firing on a stale/default world direction that makes normal phone engagement impractical.
- **Player and rival must be inspected together:** when a playtest says the rival can reliably kill the player while the player can barely engage, inspect both shot paths, aim input, cooldown, projectile speed/travel, spread, collision geometry, cover interception, firing range, movement pressure and hit resolution before changing damage or adding advantages.
- **Opening movement:** the rival must not wait for an arbitrary movement delay before engaging. ARENA_RIVAL_OPENING_DELAY_MS is a firing-opening control only and is currently 0; do not reintroduce a movement wait.
- **Scope guard:** a combat fix must not alter Publisher Intro, Game Library, Hall, Arena HUD/map, pause, field layout, stealth, weapon-drop rules or other unrelated systems unless the user explicitly asks for that change.
- **Historical recovery:** if an established visual/game-feel behavior has been replaced accidentally, inspect Git history and restore the known-good behavior rather than inventing a new substitute.



## Shooters Trigger — Strict Change Boundary — September 22, 2026

This rule exists because Arena behavior was changed in prior chats without the product owner asking for those changes.

- **Do not change established behavior unless requested.** A bug report about shooting, engagement, AI, or paint does not authorize redesigning splatter, projectile visuals, HUD, map, controls, damage rules, cover, stealth, respawn, weapon drops, movement, ammo, or the field.
- **Preserve approved visuals exactly when possible.** If a visual effect is reported as wrong, use Git history to recover the last approved implementation instead of inventing a replacement.
- **Arena debugging is side-by-side.** Before changing combat, inspect player input → aim → fire → projectile → collision → hit resolution and rival movement → aim → fire → projectile → collision → hit resolution together. Do not tune only the side that complained.
- **No invented waiting.** Do not add a rival/player opening delay or movement delay unless the product owner explicitly asks for one. Neutral Arena starts with no rival opening delay.
- **No unrelated cleanup.** Do not touch Publisher Intro, Game Library, PWA/install behavior, Hall, President's Shoes, or unrelated Arena HUD/layout while fixing a scoped Arena gameplay issue.
- **Playtest report beats assumption.** If the owner reports that the bot can hit them while their shots do not engage, inspect the actual runtime path and historical changes first; do not dismiss the report because source code appears symmetrical.
- **Before checkpointing:** review the exact diff and confirm the patch contains only the requested fix plus this contract update. If an unexpected file or behavior changed, STOP and remove it before push.


## Arena — Requested-Change-Only Patch Rule — September 23, 2026

- **Do not change, remove, replace, or “improve” anything the product owner did not request.** A gameplay complaint is not permission to alter established VFX, HUD, map, controls, field layout, ammo, damage rules, stealth, weapon drops, respawn, or other approved behavior.
- **Paint is protected.** Keep the approved organic paint-splatter presentation. Never substitute directional trails, fire-like effects, tracer effects, or other new impact styling unless explicitly requested.
- **Inspect before changing.** For a reported combat problem, inspect the player path and rival path side-by-side, plus the relevant Git history. Recover a known-good implementation when the complaint is about previously approved behavior; do not invent a replacement.
- **No silent removals.** Do not remove a feature because it appears unnecessary, cleaner, or easier to implement. Removal requires an explicit product-owner request.
- **Patch boundary:** the final diff must contain only the requested gameplay fix and the contract/documentation needed to prevent recurrence. Unexpected files or unrelated behavior = STOP, inspect, and revert the unrelated part before checkpointing.


## Shooters Trigger — Rival Engagement / Symmetric Stealth Contract — September 23, 2026

- The Arena rival must continuously make tactical movement after spawn and after respawn; it must not remain a static target.
- The previous rival spawn at `2040,330` overlapped the top-right tree-trunk collision zone. The current spawn is `2040,430` so the rival starts outside solid cover and can move.
- Rival behavior uses lightweight tactical modes: **PRESSURE**, **FLANK**, **HIDE**, and **SEARCH**. Pressure closes/strafe-engages, flank changes the firing angle, hide uses natural concealment, and search moves toward the player's last known position after the player disappears.
- `ARENA_RIVAL_OPENING_DELAY_MS` remains `0`. Do not add an arbitrary movement wait.
- After rival respawn, tactical decision-making resumes immediately; the rival must not become a stationary respawn target.
- Player fire tap/hold auto-aim remains active only while the rival is visible. Manual drag aim remains the override.
- Concealment is symmetric: a hidden player is not directly targeted by the rival, and a hidden rival is not shown on the player's tactical map or edge locator. Firing breaks concealment for the existing short reveal window.
- A hidden rival may still be faintly represented in the world while concealed, but the tactical map must not disclose its position. The rival cannot fire while concealed.
- Preserve existing paint VFX, field, HUD/map layout, pause, controls, damage, weapon drops, respawn rules, Hall, and shared shell. This is an AI/engagement fix only.
- For future AI complaints, inspect movement, cover collision, tactical state, LOS, firing, stealth and player engagement together. Online paintball references reviewed September 23, 2026 reinforce dynamic cover rotation, flanking, and concealment as ways to avoid static firing lanes; the implementation remains deliberately lightweight for this game.
- Acceptance: fresh round -> rival moves; player respawn -> rival moves/changes angle; rival can flank; rival can hide; hidden rival disappears from tactical map/locator; firing reveals rival; player fire tap/hold still auto-aims at a visible rival; manual drag aim overrides auto-aim.


## Shooters Trigger — Skill Scaling Inspection Contract — September 23, 2026

When increasing Arena/player/rival skills, do not treat a skill number as cosmetic. Inspect the complete gameplay effect of the skill before changing its value.

For each skill change, review side-by-side:
- **Shooting / accuracy:** distance spread, hit reliability, cooldown/fire rate, and whether higher skill creates meaningful but fair improvement.
- **Movement / evasion:** movement speed, strafe/flank behavior, wounded movement penalty, and whether the fighter can actually reposition around cover.
- **Pressure:** decision frequency, pressure distance, flank frequency, search behavior, and whether the rival creates engagements instead of merely becoming faster/more accurate.
- **Cover use:** whether the skill actually changes cover selection/positioning/line-of-sight behavior, not just a stored stat.
- **Player progression:** training results from Shooting/Evasion must produce observable Arena consequences without silently changing the neutral baseline.
- **Ammo/refill:** ensure skill changes do not accidentally make ammunition, refill timing, or sustained engagement trivial.
- **Combat feedback:** preserve the approved paint, hit, scrape, knockdown, weapon-drop and respawn feedback while tuning skill effects.
- **Fairness:** inspect the player and rival paths together. A skill increase on one side must not create an untested asymmetry in aim, projectile behavior, hit resolution, or concealment.

Acceptance for future skill tuning: name the skill, identify every code path it affects, playtest the resulting behavior at low/mid/high values, and verify the improvement is felt through gameplay rather than only through a numeric HUD/stat.


## Shooters Trigger — Arena Aim / Firing Readability Contract — September 23, 2026

- Player fire tap/hold auto-aim acquires the rival only when the rival is not concealed, is inside the current player aim range, and has line of sight. Auto-aim must not silently target through hard cover.
- Neutral baseline aim acquisition is 720px. Outside neutral baseline, player shooting skill may scale aim range; inspect that range together with spread, cooldown, projectile speed and hit reliability whenever shooting skill changes.
- Neutral baseline rival firing range is 720px. Outside neutral baseline, rival shooting skill may scale that range; inspect both player and rival ranges together.
- The projectile is a visible paintball, not a tracer. Keep it readable enough to verify firing during a phone playtest, but do not add projectile trails or fire-like effects.
- Actual shots should produce a brief muzzle firing response so a player can tell that a tap/hold resulted in a shot. This is firing feedback only and must not become a projectile trail.
- Arena paint impacts must remain visible as the established organic paint splatter. Fighter-hit splats render above the fighter so confirmed paint impacts are actually visible; ground scrapes remain field splats.
- If a playtest reports that either gun feels jammed, inspect input -> aim acquisition -> LOS/cover -> cooldown -> projectile creation/travel -> collision -> hit/scrape/disarm resolution for both player and rival before changing damage or adding advantages.


## Shooters Trigger — Explicit Arena Visual Baseline — September 23, 2026

The product owner has explicitly approved the following Arena firing presentation in the current checkpoint. Treat these as established behavior, not optional polish:
- Keep the visible paintball projectile treatment: solid, readable 4px paintballs with the preserved speed/TTL behavior (520px/s neutral baseline, 1100ms TTL). Do not replace this with invisible shots, tracer streaks, fire trails, glowing tails, or another projectile style unless explicitly requested.
- Keep the brief muzzle firing response on both player and rival shots. It is a short firing cue, not a projectile trail.
- Keep existing firing recoil. Do not remove or redesign recoil while fixing projectile, aim, AI, or hit-resolution issues unless explicitly requested.
- If a future chat/session finds an older Arena implementation that differs from this approved baseline, do not automatically restore the old version. Inspect the current main checkpoint and the owner's latest explicit instruction first.

## Shooters Trigger — No Surprise Regression Rule — September 23, 2026

- A historical implementation is not automatically the desired implementation. Git history is for recovery and comparison; the current main checkpoint plus the product owner's explicit latest decisions are authoritative.
- Once the owner explicitly says a behavior is fine/approved, mark it as protected and do not change it merely because another implementation looks cleaner, newer, simpler, or more technically elegant.
- When changing Arena combat, compare the requested change against the protected baseline: projectile presentation, muzzle flash, recoil, paint splatter, aim/LOS, firing cadence, movement, cover, stealth, weapon drops, respawn, ammo, damage and controls.
- If the requested task does not mention one of those behaviors, leave it alone. Do not bundle “while I'm here” edits.
- Before pushing, inspect the final diff for accidental regressions or unrequested behavior changes. If found, remove them before checkpointing.


## Arena Combat Fix — Sep 23, 2026: Visible Paintballs + Hidden-Player Patrol

- Keep the established Arena projectile physical baseline unchanged: **4px visible paintball, 520px/s neutral baseline, 1100ms lifetime**.
- A fired paintball must render for at least one frame before an immediate close-range collision is resolved, so shooting directly at a nearby rival does not make the projectile visually disappear in the same update tick.
- Paintballs must remain solid/readable paintballs. No tracer, flame, glowing trail, fire streak, or projectile redesign.
- Projectile render depth may keep the small paintball visible over fighter artwork; this is a visibility fix, not a change to projectile physics.
- When the player is concealed, the rival must **not bombard the concealment** or repeatedly walk directly into the tree/cover as though the exact player position is known.
- Hidden-player behavior is: remember last-known area → search it briefly → patrol around that area using changing distances/angles → continue changing patrol points while the player remains hidden → immediately switch back to active engagement when the player becomes visible.
- While the player remains concealed, rival firing remains disabled. Once the player exits concealment and has line of sight, normal firing/engagement resumes.
- Patrol must use different nearby routes/patterns so the player cannot rely on one predictable exit timing or direction.
- Do not change paint splatter, recoil, muzzle flash, damage rules, weapon drops, ammo, movement baseline, or other Arena behavior while fixing this issue.
- This is a requested gameplay fix only. Inspect player and rival firing/visibility/AI together before any further Arena change.


## Arena Correction — Sep 23, 2026

- Arena paintballs are locked to the proven Shooting Range presentation: **solid 4px visible paintball, 520px/s, 1100ms lifetime**.
- Do not substitute the range projectile with tracers, trails, glowing/fire effects, skill-scaled projectile speed, or other projectile treatment.
- If Arena shots are not visually readable against a fighter, inspect projectile origin, depth, travel, collision timing and target geometry before changing the projectile design.
- Hidden-player AI must behave like a **real patrol**, not a puppy circling the concealment and not a waiting/hiding state.
- Do not randomly send the rival into concealment as the default response to a hidden player.
- After searching the last-known area, the rival patrols around that area using changing angles and distances, stays outside the concealment rather than hiding inside it, and walks continuously at a deliberately slower patrol speed than active engagement.
- Patrol must keep moving through multiple nearby routes while the player remains hidden. On reacquisition/LOS, return to active engagement.
- No surprise changes to paint splatter, recoil, muzzle flash, damage, weapon drops, ammo, controls, or other Arena systems while fixing projectile visibility or patrol behavior.


## Shooters Trigger — Explicit Projectile Scope Correction — September 23, 2026

The product owner has explicitly clarified that the Arena paintball should behave like a real paintball projectile and should not inherit generic video-game projectile effects.

Protected interpretation:
- **No tracer:** the paintball itself is visible in flight, but it must not leave a persistent line, streak, tracer beam, or trail behind it.
- **No fire trail:** do not add flames, smoke, burning streaks, comet tails, or any other fire-like effect to a paintball.
- **No glowing projectile:** do not render paintballs as glowing energy orbs, lasers, sci-fi projectiles, or other luminous projectile effects. This is a paintball game, not a space/energy-weapon game.
- **No skill-scaled projectile speed:** the current neutral Arena projectile speed is 520px/s. Skill must not silently make the physical paintball travel faster. Any future skill effect must be explicitly inspected and approved rather than inferred.
- These effects were **not requested improvements**. Do not infer them from generic game-development patterns, online examples, or words such as “improve,” “readable,” “feedback,” or “projectile.”
- The intended visual chain is: **gun → visible paintball → physical travel → paint impact/splatter**.
- Paintball visibility does **not** mean adding a trail. The ball itself should be readable during flight and then produce the established organic paint splatter on impact.
- Do not add, restore, or experiment with these effects during unrelated combat fixes. If a future visual change is wanted, get an explicit product-owner request for that visual direction first.
- The product owner's latest explicit projectile decisions override any earlier chat interpretation that introduced these effects.


## Shooters Trigger — Current Arena Combat Authority — September 23, 2026
The following current-state rules are authoritative and supersede older historical notes in this document when they conflict with the live source on main.

### Hit resolution order
1. **Cover:** if the projectile crosses cover before the fighter, it is blocked — no damage and it counts as a miss.
2. **Gun:** a weapon hit drops the target's gun. The fighter survives and is unarmed until the gun is physically recovered.
3. **Head:** a clean head hit is an immediate elimination.
4. **Body:** a clean body hit removes **1 of 2 body-hit points**. The first clean body hit wounds the fighter; the second clean body hit eliminates them.
5. **Scrape / near miss:** paint splatter only — no damage and no HP reduction.
6. **Everything else:** true miss — no damage.

There is no random chance table that decides whether a shot is a headshot or body hit. Projectile trajectory and collision geometry decide where the paintball lands.

### Protected projectile and VFX rules
- Arena uses a solid 4px paintball at 520px/s neutral speed with a 1100ms lifetime.
- No tracer, streak, fire/smoke trail, glowing/laser effect, or skill-scaled projectile speed.
- Preserve organic circular paint splatter with surrounding droplets. Do not replace it with fire-like, directional, streaking or energy VFX.
- Projectile visibility must not alter projectile physics.

### Protected body geometry
- Body hit authority is the 34px body circle centered at fighter body Y + 1.
- Head hit radius is 20px.
- Weapon hit radius is 16px.
- Scrape is reserved for shots outside the actual head/body hit geometry but within the 44px near-miss band.
- A paintball that intersects the body hit circle is a body hit. Do not add a smaller inner body-core gate.
- Do not restore one-hit body elimination unless the product owner explicitly changes the rule.
- Do not introduce a 100→50→0 health-bar presentation. The two body-hit points are an internal round-resolution mechanic.


## Shooters Trigger — Arena Paint Engagement Restoration — September 23, 2026
The Arena engagement reference remains the proven paintball interaction from commit 9f8ae905b5065724c454b359b2cd7fb696faa26d, with the current approved combat layers retained.

- Preserve the two-body-hit damage model: first clean body hit wounds; second clean body hit eliminates.
- Headshot remains immediate elimination.
- Gun hit disarms the fighter and drops a recoverable gun.
- Scrape is paint only and never damages.
- Cover can fully block a projectile before it reaches the fighter.
- A true miss does nothing.
- Preserve the organic paint splatter and visible discrete paintball behavior.
- Preserve the current rival movement/pressure/search behavior unless independently identified as broken.
- HUD/presentation is not the priority while gameplay is being stabilized.
- When combat regresses, inspect the complete shot → projectile travel → cover interception → weapon/head/body geometry → hit resolution → elimination/respawn pipeline before tuning visuals, HUD, AI movement or ammo behavior.


## Shooters Trigger — Arena Playable Baseline — September 23, 2026
This baseline is now **two body hits**, not one.

- Clean body hit #1 → target remains alive but becomes wounded.
- Clean body hit #2 → target is eliminated.
- Clean head hit → immediate elimination.
- Gun hit → gun drops; target survives and must recover it.
- Scrape → paint only; target health is unchanged.
- Shot into cover → blocked; target takes no damage.
- True miss → no damage.

### Cover is the tactical bridge
Shooting, Evasion and Armory progression must ultimately have gameplay effects through **cover, positioning and exposure**, rather than bypassing the two-hit/headshot rules with arbitrary damage multipliers.

- **Shooting** should improve how effectively the player exploits exposure and sightlines around cover, without making projectiles magically faster or turning body hits into one-hit kills.
- **Evasion** should improve survival through movement, concealment, cover use and exposure management, not silently add HP.
- **Armory** upgrades should create equipment, recovery, protection, handling or tactical advantages that work with cover and positioning without rewriting core hit resolution.
- Cover remains real geometry: it blocks shots, creates fights, creates stealth opportunities and forces repositioning.
- Any future modifier that changes hit resolution must be explicitly approved and documented before implementation.

When describing or testing Arena, do not call this a chance-based “headshot rate” or a one-hit body-kill system. The important distinction is where the paintball actually lands.




## Shooters Trigger — Arena Shooting-Range Engagement Contract — September 23, 2026

- The Arena projectile/engagement implementation uses the proven Shooting Training mechanics as its physical reference: visible 4px paintball, 42px muzzle spawn offset, 520px/s travel, 1100ms lifetime, direct aim direction, and 240ms neutral fire cooldown.
- Arena keeps its newer combat rules on top: cover blocks; gun hit drops the weapon; head hit eliminates immediately; clean body hit removes 1 of 2 body-hit points; scrape is paint only; true miss does nothing.
- Do not reintroduce Arena-specific distance spread, swept-line hit resolution, close-impact heuristics, or other projectile behavior that makes close engagement behave differently from Shooting Training unless explicitly requested.
- The paintball moves directly each update like Shooting Training. Fighter collision is resolved from the paintball's actual current point against the protected weapon/head/body geometry.
- Keep the existing organic Arena splatter, muzzle response, recoil, movement, cover, stealth, weapon drops and respawn behavior unless a separate request explicitly changes them.
- If close engagement regresses, compare Arena shot creation and per-frame projectile movement directly against ShootersTriggerTrainingScene.ts before changing damage, AI, or visuals.

## Push Probe — September 23, 2026

This checkpoint exists solely to probe whether the current Vercel deployment rate limit has cleared. No gameplay or product behavior is changed by this note.


## Shooters Trigger — Golden Pre-V1 Core — September 23, 2026

The current Arena checkpoint is the protected **Golden Pre-V1 Core**. The product owner has explicitly approved the current engagement feel as the foundation to build from.

Protect this behavior unless the product owner explicitly changes it:
- visible discrete paintballs flying through the field;
- direct, readable engagement at close and normal range;
- rival movement that is actionable and continuously creates engagements;
- weapon knockdown where a fighter's gun can fall to the ground;
- the dropped weapon remains recoverable in the world and the fighter must physically walk over it to pick it back up;
- cover, concealment, movement, firing, paint impacts and the current two-body-hit/headshot resolution;
- no replacement projectile system, arbitrary damage multipliers, or combat redesign merely to add progression.

Git history may be used to recover or compare behavior, but the current main checkpoint and the owner's latest explicit approval are authoritative. Future Shooting, Evasion, Armory, Phone and progression work must layer around this core rather than destabilize it.

## Shooters Trigger — Local Reset / Phone / Profile Direction — September 23, 2026

### Reset Local is the current reset boundary

- **Reset Local Field** clears this device's Shooters Trigger local profile and gameplay records.
- It clears the Shooters Trigger player name, shooting record, evasion record, Arena record, budget, loadout/upgrades, phone-read state and other keys using the `shooters-trigger:` prefix.
- It also clears the current local Shooters Trigger player identity key `admin-hub-games:shooters-trigger-player`.
- It must **not** delete Firebase/shared data. Firebase reset/re-download is a later multiplayer/profile-persistence feature.
- A reset returns the player to a genuinely new local field state: no old stats, no old money and no old loadout.
- If a reset flow is changed, verify the next setup shows a clean player identity and the phone reports a new-player state.

### Phone is the field's persistent information layer

The Field Phone is not just a post-match scoreboard. It is the player's persistent field notebook/news/guide and should eventually contain:

- saved player name;
- current bot/operator identity, beginning with **ADMIN OPERATOR 0** for the neutral baseline and later using higher operator numbers;
- map/field guide information;
- the three core locations: **ARENA**, **TRAINING CAMP / SHOOTING RANGE**, and **ARMORY / EQUIPMENT**;
- Media Coverage and Guide information;
- player records, money and progression;
- actionable field news explaining what the player can do next.

A genuinely new/reset player starts with **zero money** and should be told through the phone that they can:
1. walk to the Arena for a 1v1 to make money;
2. walk to Training Camp to improve their odds before fighting;
3. use Arena earnings at Armory/Equipment to buy future special bonuses.

The player remains free to explore the field; the phone explains the route rather than becoming a mandatory gate.

### Future Firebase profile model

When multiplayer/shared persistence is introduced:
- local profiles may support multiple player names/results on the device;
- profiles can be tied to saved Firebase records and downloaded again;
- Firebase becomes the shared persistence layer for those profiles;
- **Reset Local** remains a device-local reset and must not silently delete Firebase profiles;
- a separate explicit Firebase reset/delete operation will be designed and documented later.

Do not implement Firebase profile/reset behavior as part of the current local-reset checkpoint.

## Shooters Trigger — Training / Evasion / Progression Direction — September 23, 2026

Implement these modes **one at a time**, always starting from the Golden Pre-V1 Core.

### Shooting Range

The Shooting Range keeps the established environment and target practice mechanics, but its next evolution is a one-minute evasion test:
- targets/environment remain available as the established training field;
- an unarmed bot/operator is present;
- the bot's objective is to evade the player for up to 60 seconds;
- the player uses the established paintball engagement system to track and hit the bot;
- the result records actual shooting/evasion performance;
- the stronger result gives the player the corresponding progression edge going into Arena;
- a tie is resolved using the player's established Golden Pre-V1 baseline skill record rather than an arbitrary random result.

### Evasion Camp

Use the same field/cover principles as Shooting Range, reversed:
- the player is unarmed;
- the opponent is armed;
- the player must dodge, evade, reposition and use cover/concealment for up to 60 seconds;
- actual projectile travel, cover, paint impacts and movement remain authoritative;
- the result records survival/evasion performance;
- the stronger result gives the corresponding progression edge going into Arena.

### Progression loop

The intended current loop is:

```
NEW / RESET PLAYER · BUDGET 0
        ↓
PHONE EXPLAINS THE FIELD
        ↓
ARENA 1v1 → EARN MONEY
        ↘
 TRAINING / EVASION → IMPROVE PERFORMANCE EDGE
        ↓
ARMORY / EQUIPMENT → SPEND MONEY ON SPECIAL BONUSES
        ↓
ARENA → APPLY TRAINING + EQUIPMENT ADVANTAGES
```

Progression must improve positioning, exposure, recovery, handling, tactical information and other meaningful field advantages without silently replacing the protected two-hit/headshot combat rules.

Do not implement all of these modes together. Complete, verify and checkpoint one mode before starting the next.

## Admin Hub Games — PWA Install Prompt Contract — September 23, 2026

- The homepage manifest is `/manifest.webmanifest`, the service worker is `/sw.js`, and `src/pwa.ts` listens for `beforeinstallprompt`.
- When the browser exposes `beforeinstallprompt`, Admin Hub Games may prevent the browser's default UI and show its own **KEEP ADMIN HUB GAMES ON YOUR PHONE / INSTALL** surface.
- The install surface must not wait for a game scene, game interaction, or another game-specific readiness gate. It is a platform-level homepage capability.
- PWA installation is never a game-flow gate.
- Android/Chrome and other Chromium browsers may decide independently when `beforeinstallprompt` is available; iOS Safari uses its own Add to Home Screen flow.
- A GitHub/Vercel build alone does not prove installability. A release candidate must be tested in a real supported browser/device, including the homepage install surface and installed launch.


## Shooters Trigger — Session Transactions and Field Phone Alerts — September 23, 2026

- A Shooting Range, Evasion Camp or Arena session is treated as a local transaction.
- On session start, the current local player profile/results/budget/loadout state is snapshotted in `sessionStorage`.
- A completed session commits its result and clears the active-session snapshot.
- Quitting a session without completing it restores the pre-session local state and clears the active-session snapshot.
- If the browser/page is interrupted during an active session, the next Shooters Trigger Field HQ visit recovers the snapshot, discards the incomplete session, and reports that results were not saved.
- Incomplete sessions must never overwrite `last-shooting`, `last-evasion` or `last-arena`, and must not award money or upgrades.
- Completed Arena/Training/Evasion sessions create a single unread Field Phone alert.
- The Field Phone alert is read when the phone is opened; the unread badge/notification is then removed. Do not repeatedly re-alert for the same unread event every polling tick.
- Completion alerts identify that results were saved. Quit/interruption alerts explicitly say results were not saved and the previous field state was restored.
- The current local reset must also clear any active local session snapshot and unread Field Phone alert.
- Firebase is not involved in this transaction layer. Shared profile persistence/reset remains a later multiplayer feature.


## Shooters Trigger — Opening / Reset Flow Contract — September 23, 2026

The opening flow is fixed and must remain clean:

```
Shooters Trigger Intro
      ↓
ENTER
      ↓
Setup / Name Entry
      ↓
ENTER FIELD
      ↓
Field HQ
```

- The Shooters Trigger Intro must show a real, explicit **ENTER** button. Do not use the entire screen as an implicit enter action.
- After Intro → Setup, Setup owns name entry and the **ENTER FIELD** action.
- **RESET LOCAL FIELD** belongs on the Shooters Trigger Setup screen, immediately after the Intro. It is not a Field HQ/phone-only control.
- Reset clears the local Shooters Trigger player name, records, budget, loadout, unread field alert and active local session snapshot, then leaves the player on a clean Setup screen ready to enter a new name.
- A reset/new player starts with no saved local Shooter Trigger state. The player must be able to type a new name and press **ENTER FIELD**.
- Do not allow reset/cleanup changes to strand the player between Intro and Setup or leave an unclickable Enter control.
- The normal post-reset acceptance path is: reset → type name → ENTER FIELD → Field HQ.


## Shooters Trigger — External Tester Feedback / Visual Asset Lab — September 23, 2026

A late-night external playtest highlighted two presentation issues:
- in the Shooting scene, the tester could lose sight of the field's extent while actively shooting;
- the 2D field read as too visually plain and needed stronger grounded structures/landmarks;
- the unarmed character in the earlier field/lobby presentation could read as disconnected head/body pieces.

The September 23 checkpoint addresses these narrowly:
- Shooting uses a modest camera zoom-out to expose more of the lane and nearby field context;
- Shooting gains restrained, grounded field stations/perimeter details without changing its accepted combat mechanics or target layout;
- the Home Field player sprite gets a clearer neck/shoulder/arm connection.

### Wardrobe character lab

**Wardrobe is an IN DEVELOPMENT character/sprite/animation laboratory.** It is deliberately separate from Shooters Trigger runtime logic. Wardrobe may experiment freely; nothing is copied back into Shooters Trigger until Ayanda explicitly reviews and approves it.

The current Wardrobe baseline is an intentional copy of the Shooters Trigger Home Field procedural character:
- Phaser `Container` + procedural `Graphics`;
- head/hair, face, hat, neck, torso, arms, hands, belt, legs and shoes;
- no external art package is required for the baseline;
- the reference remains visually comparable to the live Home Field character.

The Wardrobe action lab provides discrete, inspectable character states:
- `IDLE`
- `WALK`
- `WALK LEFT`
- `WALK RIGHT`
- `AIM LEFT`
- `AIM RIGHT`
- `FIRE`
- `BODY HIT`
- `HEADSHOT`
- `DEATH`
- `RESPAWN`

The **NEXT ACTION** control advances one state at a time and labels the exact action being inspected. **FLOW THROUGH ALL** plays the full sequence so movement, combat, hit reactions and death/recovery can be judged as one character performance.
- Wardrobe is phone-first like the other games: on narrow/portrait screens the preview stays prominent, action controls collapse into a compact multi-column touch strip, and HUD/action labels must remain readable without desktop-width overflow.

Wardrobe is the experimentation surface. Future improvements may add:
- additional frames between existing states rather than only changing endpoints;
- separate body-part transforms for arms, legs, head, torso and marker;
- directional variants and side/back views;
- weapon/equipment layers;
- stronger recoil, impact, stumble and fall timing;
- paint/splatter layers;
- sprite-sheet or texture-atlas exports;
- eventually, real pixel/sprite artwork replacing the procedural reference.

Keep this work **Wardrobe-only** until an approved character change is intentionally transferred to Shooters Trigger. Do not refactor or alter Shooters Trigger gameplay simply to support Wardrobe experiments.

The dependency-light rule still applies: do not add an art package, editor plugin, animation library or paid asset service merely to continue the lab. Phaser already supports Containers, transforms/tweening, and frame-based Sprite/SpriteSheet/Texture Atlas animation; use those native capabilities first. Inspect free/open art tools before selecting one for production artwork.


## Shooters Trigger — Tactical Radar Contract

The Shooters Trigger Arena locator is intentionally a **player-centred tactical map**, not a compressed copy of the whole battlefield.

The radar must preserve three kinds of physical information:
- **Rival:** red contact; direction and simple range are the primary threat information.
- **Ammo:** visible station markers so the player can understand nearby resupply options.
- **Concealment:** visible hide-zone markers; concealed rivals may show **SIGNAL LOST** rather than revealing their position.

Use a simple **RANGE 1–4** scale instead of metres on the player-facing radar. The exact world distance remains an internal gameplay value; the UI should communicate relative proximity quickly on a phone.

Keep cover objects visible but visually secondary. Do not turn the radar into a dense mini-map or add unnecessary floating labels. Any future radar change must preserve the distinction between **where the rival is**, **where I can resupply**, and **where I can hide**.

For Shooters Trigger work, protect this radar contract unless a real phone playtest demonstrates a usability problem.

## Shooters Trigger — Product Understanding / Context Handoff Contract — September 24, 2026

This section exists so a future chat/agent can recover the **why**, not just the list of features.

### What Shooters Trigger is becoming

Shooters Trigger is not being treated as a collection of disconnected Phaser mini-games. It is a small competitive field system built around a persistent player loop:

```
LEARN → TRAIN → PREPARE → COMPETE → REVIEW → ADAPT → RETRAIN
```

The intended player experience is:

```
HOME FIELD
  ↓
TRAINING / EVASION
  ↓
SHOOTING
  ↓
FIELD PHONE / TRAINING PASSPORT
  ↓
ARENA
  ↓
RESULT / MEDIA
  ↓
MONEY / EQUIPMENT
  ↓
ARMORY TRIAL
  ↓
ARENA AGAIN
  ↓
BOT ADAPTS TO PLAYER
```

The core design idea is **"the game remembers how you play."** Training and match behaviour should eventually influence the player's field profile, the rival's behaviour, progression and tactical choices. This is the trajectory; do not turn it into a generic stat-inflation game.

### Current product maturity

As of September 24, 2026, the Arena combat foundation is the protected Golden Pre-V1 Core. The project is moving from **playable combat prototype** toward **systems/gameplay prototype**.

The next meaningful work is not automatically more visual content or more power-ups. It is to prove the competitive loop:
1. observe how the player beats the current rival;
2. identify the rival's predictable response;
3. implement a readable counter/variation;
4. make training produce useful evidence;
5. carry that evidence into Arena;
6. make Arena results affect the phone/progression;
7. introduce special equipment one piece at a time.

When the owner says they have "figured out how to beat the bot," treat that as valuable gameplay evidence, not as a request to simply increase bot speed/accuracy/damage.

### Bot design direction

The bot should become **adaptive, not merely harder**.

Document changes as:
```
PLAYER TENDENCY → CURRENT BOT RESPONSE → EXPLOIT → DESIRED COUNTER
```

Use readable rival styles such as:
- **MARKSMAN** — holds useful distance, seeks clear shots and punishes exposure;
- **RUNNER** — closes distance, changes position and pressures;
- **ALL-ROUNDER** — mixes approaches.

Styles should vary their response based on observed player tendencies without becoming arbitrary or impossible to read. The goal is tactical uncertainty, not random behaviour.

Do not add many personalities before the current exploit is understood and countered.

### Training trajectory

The planned Training Camp evolution is:
```
EVASION → SHOOTING → TRAINING REPORT / PASSPORT
```

Training should feel like preparation for Arena, not two unrelated mini-games. A completed training record should communicate useful human-readable strengths/weaknesses and eventually determine part of the player's Arena edge.

The Field Phone should evolve into the player's persistent operating layer:
- field route/guide;
- training record;
- Arena results;
- money;
- equipment;
- actionable news/results;
- future Training Passport / field-readiness state.

The phone can explain what is possible without becoming a pointless gate.

### Progression / economy direction

The intended long-term loop is:
```
WIN → EARN → CHOOSE → BUY/TRY → NEW TACTICAL OPTION → BOT RESPONSE → ARENA → RETRAIN
```

The first special equipment candidate is a **grenade**, with an Armory **TRY EQUIPMENT** trial before purchase. Later candidates discussed are tactical teleport, sniper and landmine, but these are explicitly future work, not current requirements.

Power-ups must create decisions rather than remove them:
- grenade should deny/force movement rather than guarantee a kill;
- teleport should create positional advantage rather than automatically kill;
- sniper should trade power for constraints/positioning;
- landmine should create tactical area control and be avoidable/backfire-capable.

Do not build the whole power-up/economy stack before the bot + training loop is proven.

### Tactical map / radar intent

The Arena tactical locator is deliberately a **hybrid player-centred tactical map**.

It must communicate at a glance:
- **YOU** — fixed centre;
- **RIVAL** — red contact/direction;
- **AMMO** — resupply locations;
- **COVER** — useful field structures;
- **CONCEALMENT** — places where hiding is possible;
- **RANGE 1–4** — simple relative proximity.

The player-facing radar must not make a phone player read metres while under pressure. Exact world distance can remain an internal gameplay value; the UI communicates relative range.

The radar is not supposed to become a dense full-field mini-map. Objects are contextual aids; rival direction/visibility remains the primary combat signal. A concealed rival may show SIGNAL LOST rather than cheating by revealing them.

### Protected combat feel

The owner has repeatedly preferred the proven discrete paintball engagement over flashy projectile effects.

Protect unless explicitly changed:
- visible discrete 4px paintballs;
- direct readable trajectory;
- organic circular paint splatter with droplets;
- no fire/laser/tracer/streak projectile treatment;
- cover genuinely blocks shots;
- gun hits disarm and create a recoverable dropped weapon;
- headshot = immediate elimination;
- clean body hit = 1 of 2 body hits;
- second clean body hit = elimination;
- scrape = paint only;
- true miss = no effect;
- respawn clears combat paint evidence as intended.

When combat feels wrong, inspect the complete shot → projectile → cover → geometry → hit resolution → weapon/drop → elimination/respawn pipeline before casually tuning HUD, AI or visuals.

### Change discipline for this game

The owner is particularly concerned that Shooters Trigger work must not accidentally disturb the shared Admin Hub Games platform or other games.

Therefore:
- inspect current `main` before every meaningful change;
- protect Hall and other games;
- keep Shooters Trigger changes inside its relevant scene/data/UI boundary whenever possible;
- make the smallest controlled change;
- review the exact diff;
- build/test the affected path;
- checkpoint to `main` when requested;
- explicitly state what changed and what was not touched.

For gameplay work, the owner prefers a real phone playthrough as the next decision gate. **Do not add features just because the roadmap contains them.** An observed play result outranks an imagined improvement.

### Current immediate working order

Unless the owner explicitly changes direction, the intended sequence is:
1. real phone playthrough and exact bot exploit report;
2. inspect current Arena AI/engagement code;
3. implement the smallest readable adaptive counter;
4. rebuild/reshape Training Camp around Evasion → Shooting → Report;
5. make the Training Passport meaningful;
6. feed training evidence into Arena;
7. connect Arena result to Field Phone/media and money;
8. add one Armory trial power-up (grenade);
9. only then evaluate further economy/power-up layers.

The owner may change this order after playtesting. Do not treat this list as permission to implement all items in one pass.

### Communication / handoff rule

Future chats should explain Shooters Trigger in plain language first:
> **"You train, the game learns how you play, you fight, you earn, you buy an advantage, and the rival learns to fight back."**

Technical implementation details come after the gameplay reason. If a future agent only sees a feature request, it should recover this product context from AGENTS.md before changing the code.


## Shooters Trigger — Ammo Economy / Adaptive Rival Contract — September 24, 2026

The Arena playthrough exposed a concrete exploit that future work must preserve as a known design problem, not accidentally reintroduce:

**Observed exploit**
- Rival sees the player in the open.
- Rival sprays continuously because it treats “player visible” as “keep firing.”
- Rival empties its magazine.
- Rival automatically goes to the nearest ammo station.
- Player simply disengages, follows the rival to that vulnerable reload, and gets an easy elimination.
- This makes the rival predictable and turns its own reload rule into the player's win button.

**Required counter-design**
- Ammo is a tactical resource.
- The rival must not equate visibility with unlimited firing.
- When the rival is low on ammo it should evaluate both ammo stations and prefer the safer route, considering distance to the station, player proximity and whether the player has a clear line of sight.
- The rival should conserve shots, sometimes hold fire, and avoid feeding a player who is actively wasting paint.
- The rival should be capable of baiting the player's ammunition economy instead: if the player is spending heavily or nearly empty, the rival can hold fire and reposition so the player has to make the vulnerable reload decision.
- Reloading should be a positional decision, not simply “nearest station.”
- The player and rival both refill from an ammo station while holding position whenever ammo is below maximum, including when ammo is already zero. A station does not require the magazine to be completely empty before the refill can begin.
- Keep both ammo stations. They are deliberately part of the tactical choice: left route vs right route.
- Do not solve this by simply making the rival faster, more accurate, or giving it more ammunition. The intended improvement is decision quality.
- The future “special speed” power-up may become a separate progression/equipment system. It is not part of this neutral Arena counter patch.

**Design principle**
The rival should read the battlefield as a small decision problem: fire now, hold, flank, retreat, or reload safely. Game-AI references commonly describe ammo + enemy position as inputs to tactical decisions and specifically recommend finding a suitable place to reload rather than treating reload as a blind nearest-point action. A utility-style decision model is the longer-term direction; this patch is deliberately a small deterministic step toward that behavior.

**Playtest acceptance**
1. Stand near an ammo station with non-zero ammo and verify refill begins without first emptying the magazine.
2. Reach zero ammo at a station and verify refill still works.
3. Confirm there are two meaningful ammo routes.
4. Try the old exploit: expose yourself, make the rival shoot, then wait for its reload decision.
5. The rival should no longer blindly empty its clip and walk to the nearest station.
6. If the player is threatening one station, the rival should have a reason to choose the other.
7. Watch for the opposite failure: the rival must not become passive and refuse to shoot entirely.

The current goal is not “perfect AI.” The goal is to remove the discovered deterministic exploit while preserving readable paintball combat and creating a reason for the player to adapt again.


## Shooters Trigger — Training Camp / Edge Contract — September 24, 2026

Current field-area structure is deliberately small:
- **Training Camp** — one mandatory training session: Evasion first, then Shooting after a short break.
- **Armory & Outfitter** — equipment / money layer.
- **Arena** — first-to-3 combat using the protected Arena core.

Training Camp rules:
- Evasion always starts first.
- Evasion = player is unarmed; training bot is armed and actively chases/shoots.
- Evasion has no hiding mechanic. Cover blocks shots; it is not concealment.
- Evasion uses unlimited bot ammo; no ammo stations/refills.
- Evasion lasts 30 seconds for the current playtest build.
- Break occurs between Evasion and Shooting so the player understands the role switch.
- Shooting = player is armed; bot is unarmed and evasive.
- Shooting uses the Arena-like field geometry and combat readability.
- Shooting has unlimited player ammo and no ammo stations/refills.
- Shooting lasts 30 seconds for the current playtest build.
- The training report records both sides' evidence and produces an Evasion Edge, Shooting Edge, and Overall Edge: PLAYER / BOT / TIE.
- Edge is an odds modifier, not a guaranteed result. Skill and play can still beat the odds.
- TIE preserves the golden neutral baseline.
- Arena consumes the training report. The rival knows the resulting edge and adjusts its tactical tendency within bounded rules rather than becoming an automatically stronger opponent.
- Shooting-edge also affects the probability of a clean Arena gun knockout; it must never become a guaranteed disarm.
- Training is required before entering Arena from the field.
- Phone/field report should explain the edge plainly as ODDS ONLY and show both training legs before the player enters Arena.

Do not reintroduce separate Shooting Range and Evasion Yard field destinations unless the product owner explicitly asks for them. They are now one Training Camp experience.

Current implementation checkpoint is on main after the Training Camp rebuild and Arena edge integration. Vercel may still reject builds during an account-level build-rate-limit window; a GitHub checkpoint is not proof of production deployment.


## Shooters Trigger — Training mobile framing contract — September 25, 2026

Training is an evaluation drill, so its camera must serve judgment rather than copy Arena framing.
- Do not reuse Arena's asymmetric player/rival spawn framing for Training.
- Training starts both combatants in a readable shared engagement area.
- The mobile camera centers between the player and training bot, with a small upward bias so the bottom-corner joystick/fire controls do not hide trajectory or impacts.
- Camera zoom dynamically responds to the distance between the two combatants: closer engagement gets more readable detail; wider evasion gets enough field of view to keep both actors visible.
- Use smooth camera movement; do not snap every frame.
- Preserve direct projectile visibility, cover blocking, paint splatter and hit feedback. The camera should make those easier to evaluate, not decorate them.
- Training is specifically testing **survival/evasion** and **shot quality**, so a frame that loses the opponent or projectile path is a gameplay defect, not merely a visual preference.

The camera approach is based on established combat-framing practice: center the focal position on combatants and zoom out as needed to keep the encounter inside the view. Phaser supports camera follow, deadzones, bounds and zoom for this pattern. citeturn1search24turn0search1

## Shooters Trigger — LOCKED Golden Hit System & Training Character Contract

**Do not modify the Golden Hit System without Ayanda explicitly requesting a combat-hit redesign.** It is the validated baseline and is locked across Arena and Training:
- Discrete visible paintballs and swept projectile collision remain authoritative.
- Cover blocks a projectile before fighter hit resolution.
- Head clean-hit volume = 20px and causes instant elimination.
- Body clean-hit volume = 34px; two clean body hits eliminate.
- Scrape-only outer radius = 44px; scrapes paint but do not damage/eliminate.
- A true miss has no effect. No proximity/CQE auto-hit, bonus damage, or hitbox inflation.
- Training uses the same clean-hit rules as Arena. The currently validated collision geometry, collision ordering, paint impact presentation, and elimination/respawn recovery are GOLDEN. Do not tune these while adjusting bot movement.

**Training character behaviours are separate from hit resolution:**
- Evasion drill: player UNARMED, bot ARMED. When LOS is clear, the bot continuously pressures toward point-blank, stopping only at the hard physical 72px anti-overlap separation. It must not idle/orbit at RANGE 1 while a clean direct firing line is available. If cover blocks LOS, route around it to regain LOS.
- Shooting drill: player ARMED, bot UNARMED. The bot must actively retreat from the player while varying laterally, creating real distance and forcing the player to pursue/aim. It must not merely circle inside easy firing range. No hiding/concealment.
- Preserve unlimited Training ammo, 30-second stage clocks, same-clock respawns, and the break between drills.
- Field readout displays four skill grades as 1/4, 2/4, 3/4, 4/4. The formatter must return the numerator only when the UI appends /4; never produce malformed 1/4/4 or similar.
- Like-for-like fields stay: YOUR EVASION vs BOT EVASION; YOUR SHOOTING vs BOT SHOOTING.
## Shooters Trigger — Golden Baseline v2 Contract

The current main checkpoint is the protected **Golden Baseline v2** for Shooters Trigger. Training Camp is the evaluation layer immediately before Arena. Do not change its combat feel, scoring semantics, camera framing or role rules casually; tune only from observed playtest evidence.

### Training CQE baseline now implemented
- Training Evasion now aggressively closes into the current 72px minimum-separation CQE band, fires whenever line-of-sight is available, and routes around blocking cover instead of repeatedly shooting an obstacle.
- Close engagement is a pressure/response window, not an automatic hit, damage cheat, or enlarged hitbox.
- Player deaths remain part of evasion scoring: survival time is primary, bot accuracy is compared against player evasion, and repeated eliminations reduce the player's evasion score.
- A death resets that combat life while the same 30-second stage continues; the stage timer does not restart.

### Training Camp completion gate

Before adding new progression systems, finish and playtest the Training Camp as a complete loop:
- Evasion first: player unarmed, bot armed, unlimited ammo, cover blocks, no concealment/hiding.
- Break / role switch.
- Shooting second: player armed, bot unarmed/evasive, unlimited ammo, same readable paintball combat.
- Two clean body hits eliminate; headshot is instant; scrape is paint-only; true miss has no effect.
- Training report compares **player evasion vs bot shooting** and **player shooting vs bot evasion**.
- The overall training edge is the combined result of the two categories.
- Phone readout must remain field intelligence: simple, visual, understandable, and explicitly odds-only.

### Golden baseline v2 engagement calibration

The training edge is the primary adaptive metric. For the baseline, tune the Arena so the player who takes the overall training edge wins the engagement approximately **2 times out of 3** in ordinary engagements (~67%), not every fight.

Add and tune a distinct **Close Quarter Engagement (CQE)** state immediately after Training Camp is proven. When player and rival are very close and actively firing at each other, the edge should have a stronger but still non-guaranteed effect: the edge-holder should win approximately **2.5 times out of 3** (~83%) in controlled CQE tests.

CQE must not be a simple damage cheat. It should be a bounded combination of engagement distance, hit/response window, movement pressure and the existing training edge. The baseline should remain readable and fair: close range shortens the engagement, increases consequence, and rewards the trained edge without making the outcome deterministic.

Use engagement distance + time-to-kill as the tuning model: shooter-game design guidance treats the distribution of engagement distances and the resulting TTK as coupled balance variables, so do not tune CQE independently of weapon cadence, projectile speed, movement and map space. citeturn1search0turn1search1

For adaptive tuning, prefer bounded performance-based adjustments rather than abrupt difficulty jumps. The training report supplies the player-ability signal; Arena should use it to shift odds, not guarantee results. citeturn1search6turn1search9

### CQE implementation rule

After Training Camp is declared playtest-complete, the **next gameplay task is Arena Close Quarter Engagement**. Do not start unrelated game features before this baseline is implemented and tested. Preserve the current Arena bot movement/evasion/ammo behaviour while adding CQE as a narrow engagement layer.


### Shooters Trigger — Arena Golden Playthrough Baseline completed in source

- Arena now uses the same swept projectile model as Training: each paintball sweeps its full frame segment; cover is resolved before fighter hits; head 20px, body 34px, scrape 44px remain unchanged.
- Arena now consumes the four like-for-like training values directly: player evasion, bot evasion, player shooting and bot shooting. Overall edge remains a combined read and does not replace the specific dimensions.
- Arena CQE is now a distinct close-range state (220px) only when both sides have fired recently and LOS is clear. CQE changes bounded response/cadence behaviour; it does not enlarge hitboxes, add damage, auto-hit on proximity or redirect player aim.
- CQE weighting is deliberately split across shooting execution, evasion response and a smaller overall-edge component. It is intended to create a stronger but non-guaranteed close-range edge; empirical 2/3 ordinary and 2.5/3 CQE calibration still requires controlled playtest runs.
- The player-facing Field Report is intentionally compact: two 1–4 skill rows, one Arena-odds read, one gameplay-style temperament, and an expandable field log. Internal numerical evidence remains stored for Arena.
- Armory remains untouched in this checkpoint.

### Shooters Trigger — Training readout and reversed-drill contract

- Training Evasion and Shooting are one paired evaluation. Evasion: player unarmed, bot armed and aggressive. Shooting: player armed, bot unarmed and evasive.
- A downed fighter must never leave the Training scene frozen. Both directions use the same short reset lifecycle: record the current life, clear combat paint/projectiles, respawn the eliminated side, restore its correct role, and continue the same 30-second stage clock.
- Shooting begins as a clean second experiment. Its shot/hit/miss counters are reset after the Evasion report is captured so the two reads cannot contaminate each other.
- The Shooting bot must route around blocking cover rather than repeatedly walking into an obstacle. It remains evasive, does not hide, and does not gain magical immunity.
- The player-facing Training/Phone read is intentionally not an analytics dashboard. Internally the system keeps detailed evidence, but the human-facing language uses a simple **1–4 Field Signal**:
  - **1/4** = learning
  - **2/4** = developing
  - **3/4** = field-ready
  - **4/4** = sharp
- Evasion and Shooting each explain *what the player actually did* in plain language, then give a non-clinical **Field Temperament** such as FIELD READER, PRESSURE SEEKER, TRIGGER-HAPPY, CONTROLLED OPERATOR or ADAPTIVE PLAYER. This is gameplay-style feedback, not a psychological diagnosis.
- The phone is styled as a compact futuristic field device: readable first, atmospheric second. It may use animated rings/signal accents and emojis, but must not become a hologram-heavy sci-fi dashboard.
- The world feed uses clearly fictional in-game Botswana-flavoured media/social voices. Never present invented reactions as real reporting or impersonate a real Botswana outlet. The purpose is to make the player feel watched by the game's world while keeping the source obviously fictional.
- The Arena receives the underlying numerical training evidence/edge; the phone translates that evidence for the player. Do not replace the internal data with the 1–4 presentation.


### Training elimination recovery hardening

- Training elimination recovery must not depend on the Phaser update loop alone. Use a short browser-timer recovery path plus the update-loop safety fallback.
- A player/bot elimination must always return the drill to active combat unless the user explicitly paused or left training.
- Do not reintroduce the old delayed-callback-only lifecycle that allowed a downed fighter to appear frozen.

- Latest playtest finding (September 25): the browser-timer recovery removed the original frozen-downed state, but a second freeze-like failure remained when the surviving fighter had chased close to the eliminated fighter's fixed spawn. Respawning only the downed side could restart combat at point-blank range.
- Training respawn recovery must therefore also enforce separation: when the survivor is within 420px of the respawned fighter, return the survivor to its own training spawn before combat resumes.

### Training contact-overlap hardening — September 25

- The 420px respawn separation fixed one lifecycle case, but the bot could still physically close the gap during normal CQE and touch/overlap the player.
- Training must maintain the current 72px minimum separation. The aggressive Evasion bot may pressure into CQE, but it must stop advancing at contact range; a safety pass separates the fighters before the next combat frame.
- This is a collision/lifecycle safety invariant, not a damage or difficulty boost.

### Training playtest fixes — September 25

Latest observed phone playtest found three presentation/combat issues and they are now addressed on main:
- Break panel must fit inside a mobile viewport: use border-box sizing plus a viewport-constrained scrollable card so the START SHOOTING control cannot fall below the screen.
- Shooting camera must keep the player and evasive target readable rather than starting too zoomed out. Training camera uses a tighter 0.62–0.88 zoom band and remains centered on the combat midpoint with upward bias.
- Shooting drill bot is unarmed and must retreat from the player. Direction vectors from bot to player must be negated for radial retreat. Lateral movement may supplement retreat but may not reverse it; movement candidates must have a positive component away from the player. At blocked cover/map edges, stop or select a retreating route—never use a generic fallback that can charge the player. No concealment or hit/damage changes.
- Preserve the existing Evasion role contract, respawn recovery, 110px contact separation and discrete paintball/hit rules.



## Permanent Mobile Screen & Combat-Feedback Contract

For **Shooters Trigger**, mobile screen usability and readable combat feedback are permanent product requirements, not temporary playtest fixes.

### Screen / modal discipline
- Every training/field overlay must fit inside the phone viewport, including safe-area padding, without pushing buttons off-screen.
- Fixed panels/cards must use viewport-constrained sizing and `box-sizing: border-box`; long content must scroll inside the card rather than overflow the screen.
- Shooting/engagement camera framing must keep both fighters readable on phone screens; do not return to the old tiny-fighter framing merely because the world is large.
- Responsive resize/orientation changes must preserve the active combat flow and touch controls.
- Any future screen-framing regression is a **product bug** and must be fixed at the source, not worked around with player instructions.

### Close-range impact
- A clean hit at close engagement distance must **look and feel more consequential** while preserving the core paintball rules: headshot = instant elimination, two clean body hits = elimination, scrape = paint only, miss = no effect.
- Close-range clean hits may be recorded separately as evidence, but proximity must not enlarge the clean-hit geometry or award an automatic hit/damage modifier.
- Combat feedback must remain discrete/readable: visible paintball trajectory, impact/splatter, and a clear hit state rather than laser/tracer treatment.
- Any change to close-range impact, hit feedback, or scoring must preserve the Training → Report → Arena relationship and be based on observed playtest evidence.

## Shooters Trigger — Training break / Shooting lifecycle fix — September 25, 2026

Latest phone playtest exposed three concrete Training Camp defects:
- The Evasion → Shooting break card could still exceed a small phone viewport because its width/padding used content-box sizing. The break overlay is now safe-area padded, border-boxed, viewport-constrained, and internally scrollable.
- Shooting could appear to die at the 0.0s boundary while the stage was transitioning to the report. Stage completion is now guarded so the 30-second handoff runs once and the combat update exits immediately after the transition.
- Player paintballs were visually different from the rival's and player firing could retain a stale aim vector against the moving target. Training paintballs now use the same visible paintball treatment for both sides, and player auto-fire resolves the live rival direction at the exact shot moment unless the player explicitly drags aim.
- The Shooting report/result overlay follows the same mobile viewport contract as the break screen.

These are source-level gameplay fixes, not instructions for the player. Preserve them when tuning Training. The protected combat contract remains: discrete visible paintballs, real trajectory, cover blocking, two body hits/headshot rules, scrape-only near misses, and readable impact/splatter.



## Shooters Trigger — projectile impact lifecycle hardening — September 26, 2026

- Training uses a discrete 400 world-unit/second paintball projectile so close engagements remain visually readable. Arena remains its own combat reference; do not solve CQE by making projectiles excessively fast.
- A paintball that reaches a hit/scrape gets a short visual impact hold and must stop participating in collision checks during that hold. It must then be destroyed and removed from the shot list.
- Reprocessing a stationary impact-hold projectile every frame is a critical bug: it can repeatedly count one scrape and continuously allocate splatter/highlight objects, producing intermittent mobile freezes especially during close-range fire.
- Training close-range fire cadence is bounded at 240ms. This is separate from projectile travel speed. Do not turn CQE into machine-gun fire.
- Preserve the exact hit rules: headshot instant, two clean body hits, scrape paint-only, true miss no effect.

### Training Camp scoring contract — like-for-like field profile
- Training reports four independent skill measures: **YOUR EVASION**, **BOT EVASION**, **YOUR SHOOTING**, **BOT SHOOTING**.
- Evasion drill measures player evasion and bot shooting separately; Shooting drill measures player shooting and bot evasion separately.
- The final phone/report must compare like with like: **Evasion = player evasion vs bot evasion**; **Shooting = player shooting vs bot shooting**. Never present player evasion directly against bot shooting as the field profile.
- The 1–4 read is a compressed performance band derived from observable play: accuracy/hits, survival, deaths/resets, cover use, headshots/body hits and misses. It is not a difficulty label and not simply a win/loss result.
- Survival used for skill scoring must preserve the longest uninterrupted life; summing every life across respawns would falsely approach the full 30-second drill and hide repeated deaths.
- Overall Arena signal is derived from the four like-for-like skills, not from cross-category comparisons.
- Training projectile collision must use swept/continuous segment checks so fast paintballs cannot tunnel through a fighter between frames. Phaser documents line-to-circle/line geometry specifically for continuous segment intersection; preserve discrete visible paintball presentation while making hit registration reliable.
- Training fire cadence and projectile speed must remain readable. Do not reintroduce machine-gun cadence or overly fast projectile presentation while tuning CQE.
### Training CQE hit contract
- Training CQE uses the same hit semantics as Arena: headshot = instant elimination; clean center-mass body hit = 1 of 2; second clean body hit = elimination; scrape = paint only; miss = no effect.
- Training uses the same core hit semantics as Arena, with a bounded close-range body-core expansion (never damage multiplication) so a moving target becomes more likely to receive a clean hit rather than a scrape as distance collapses. Continuous swept projectile collision remains required.
- Evasion bot intent is to close tactically into CQE, reaching the minimum non-overlap separation when possible and firing down the direct engagement line. CQE also gives the bot a short bounded lead against player movement so close shots do not repeatedly trail the target. CQE changes engagement pressure/shot placement, not damage rules.
- Do not add a special Training-only damage multiplier or make close-range hits deterministic.


### Field score integrity correction — September 26, 2026

- Player Shooting and Bot Shooting grades must use the same normalized clean-hit-rate scale and comparable confirmed-hit quality weighting. Do not compare scores built from different formulas.
- Never add unbounded per-hit/raw-count bonuses to a 0–100 field score. Long sprays and tiny samples must not automatically inflate grades; all skill bands derive from rates and actual drill evidence.
- Preserve separate measures: YOUR EVASION (player survival/avoidance during armed-bot drill), BOT SHOOTING (bot clean hit rate in that drill), YOUR SHOOTING (player clean hit rate during armed-target drill), BOT EVASION (target survival/avoidance during that drill). The overall field profile must compare like-for-like.
- Evasive target retreat vector points away from player. Validate movement direction geometrically; a sign error can make the target charge while code/comments claim retreat.


### Training camera orientation

- During Shooting, camera framing is player-anchored with only a capped lead toward the fleeing target. Never center the midpoint between player and target when that can pull the player off-frame or disorient movement/aim on mobile.
- Keep zoom within a readable mobile range; use the enemy locator when the bot is outside the viewport. Evasion may use shared two-combatant framing.


### Shooters Trigger — Training Phone → Arena field-profile handoff hardening — September 26, 2026

- Training Camp now writes a versioned canonical preparation profile through `src/shooters-trigger-field-profile.ts`.
- The canonical profile contains exactly four like-for-like measured dimensions: **YOUR EVASION, BOT EVASION, YOUR SHOOTING, BOT SHOOTING**, plus derived category/overall edges and completion time.
- The Field Phone and Arena must consume this same normalized profile. They must not independently reconstruct scores from raw drill fields when the canonical profile is valid.
- An incomplete/malformed profile is invalid; do not silently turn missing preparation evidence into a neutral 50. Arena falls back to an explicit neutral baseline only when no valid Training Camp profile exists.
- Arena preparation now maps player shooting/evasion directly from the measured player scores and rival shooting/movement directly from the measured bot scores. Rival archetype specialization may add a bounded identity bias, but must never replace the measured bot baseline with the player's scores.
- CQE preparation uses bounded score gaps from the canonical four dimensions. It may affect cadence/AI response windows only; it must not alter Golden Hit geometry, damage, projectile collision, player aim or proximity hit resolution.
- The phone is presentation, not a second gameplay model. Changes to phone wording/layout must not change the stored field profile or Arena combat rules.
- Phaser's Game Registry is appropriate for in-session Scene-to-Scene communication, but the Training profile is intentionally persisted in localStorage because the field result must survive Scene changes and browser/PWA reloads. Phaser documents the Registry as game-wide Scene communication; it is not the persistence boundary.
- Before changing this handoff, verify: Training completion → canonical profile exists → Phone shows the same four values → Arena consumes the same values → leaving/restarting Arena does not rewrite Training evidence.


## Shooters Trigger — Arena mobile playtest hardening — September 26, 2026

- Arena reload is a hard fire gate: a player cannot emit a projectile while `refilling` is true, including the frame that the 2.5-second refill completes. A held FIRE input may resume on the following frame only.
- Arena muzzle feedback must fade fully to hidden after each shot; a stale translucent muzzle must not make reload periods look like firing.
- Arena fighter respawn must explicitly reset Container scale to `1`. `flash()` temporarily scales the fighter for impact feedback; that transient scale must never survive a round.
- Rival tactical movement must persist a decision long enough to read. Do not randomize strafe direction every frame or overwrite PRESSURE/FLANK with multiple competing random decisions in the same decision tick. Tactical choice interval is 1.8–2.6 seconds; pressure strafe direction persists between decisions.
- Arena paintball presentation is intentionally distinct from the original Training/Shooting baseline: player projectiles/splatter use a teal family; rival projectiles/splatter use an orange family. This is visual feedback only and does not alter Golden Hit geometry, damage, scoring or CQE.
- Arena ammo stations are reload triggers only, never combat-safe zones. Incoming projectile resolution runs before refill/tactical updates each frame, so `refilling` cannot gate, reorder, or suppress valid hits; a player remains fully vulnerable while the fixed 2.5-second refill runs and can be eliminated by the normal Golden Hit rules.
- Rival engagement contract: player ammo level must never suppress the rival's firing decisions. Rival only pauses firing when its own magazine is empty/refilling, it is concealed, the player is concealed, line of sight/range fails, or a valid tactical state prevents engagement. While moving to a selected safer ammo station, the rival may continue returning fire until its own magazine is empty. Ammo-based chance reductions on the rival are modest and apply only to its own remaining rounds.
- Arena weapon-hit geometry must not place the weapon marker directly on the incoming shooter-to-torso centerline. That caused most center-mass shots to be intercepted as weapon hits/scrapes before body damage, making ordinary eliminations seem to require point-blank or oblique shots. Keep weapon hit as a separate exposed target while preserving head/body radii (20/34), scrape radius (44), weapon-before-body ordering, cover blocking, and the 2-body-hit/headshot elimination rules.
- Phaser references used for this hardening: Game Object scale is an explicit transform and must be reset after temporary effects; Tweens support `onComplete` for deterministic cleanup; pointer-up events can report releases outside a Game Object; Geometry line intersections remain authoritative for swept paintball collision.

## Shooters Trigger — Arena Engagement Model (2026-09-26)

Arena combat uses the fixed Golden Hit geometry plus bounded trajectory skill. The
projectile remains authoritative: Phaser line/segment intersection checks the
actual paintball path against cover, weapon, head, body and scrape geometry.
Training does **not** enlarge hitboxes, add damage, or create proximity auto-hits.

### Engagement dynamics

- Training shooting/evasion scores are real preparation inputs to Arena.
- Shooting skill affects fire cadence and now tightens the angular trajectory
  spread of each paintball.
- Target evasion adds bounded angular pressure to the incoming trajectory.
- Distance scales the effect: close-range shots are naturally more dangerous
  because the same angular error spans less world-space; long-range shots are
  less certain.
- A trajectory that misses the clean head/body radius can still enter the fixed
  scrape radius, so good movement can produce scrapes rather than guaranteed
  clean hits. This is probabilistic, not a guaranteed evasion result.
- CQE remains bounded to its existing range/window and response/cooldown effects.
  It does not enlarge hitboxes, redirect player aim, or add damage.
- Weapon hits remain a separate exposed target. A successful weapon knockout
  drops the weapon into the field; the affected fighter is unarmed until the
  dropped weapon is recovered. A failed weapon-knockout roll records a scrape
  and does not become body damage.
- Player ammo is never used to make the rival artificially passive. Only the
  firing side's own ammo, tactical concealment/LOS/range, cooldown and training
  profile constrain its fire decision.

This model deliberately keeps **training edge → trajectory/cadence → engagement**
separate from **collision geometry → hit result**. Do not solve difficulty by
inflating hitboxes or inventing damage bonuses.


- Rival information boundary: the Arena rival must never inspect or infer the player's exact ammo count. It may react only to observable state such as recent player fire/reveal, visible presence at or movement toward an ammo station, concealment/LOS, distance, and its own ammo/tactical state. Being low on paint is not itself an observable fact to the rival.
- Rival strike timing: PRESSURE may fire more readily; FLANK should wait for observable openings; visible player firing or an exposed refill creates a legitimate tactical opening. Training shooting/evasion edge modulates this bounded firing decision, while projectile trajectory and Golden Hit geometry determine the actual result.

---

## Shooters Trigger — Golden Playthrough / Reusable Shooter Spine (AUTHORITATIVE, 2026-09-26)

**Ayanda has playtested and accepted the complete Training → Arena experience as the Golden Playthrough. Treat this as a protected core function and reusable foundation for future shooter games, modes, settings and storylines.** This section supersedes older conflicting plans about what to build next. Historical sections remain context; current source plus this contract control implementation.

### Protected Golden Playthrough

Admin Hub Games shell → Shooters Trigger Intro / Setup → Home Field → Training Camp (Evasion → Break → Shooting) → Phone / field readout → Arena (training-informed rival; first to 3) → Result / return to field.

The exact transition and recovery behavior in the current accepted source is authoritative. Do not casually rename, reorder, skip, duplicate, or rebuild these stages. Training death/respawn must not restart the 30-second drill; Evasion and Shooting reverse the armed role; interruption/recovery must not freeze, duplicate a lifecycle, or strand the player. Preserve the phone-to-Arena preparation-profile handoff and validated result/return path.

### Golden Combat Rules — Do Not Regress

- Head intersection = instant elimination.
- Clean body hit = one of two required body hits; the second clean body hit eliminates.
- Scrape paints/records a scrape only; it is not a clean hit.
- Miss has no hit effect.
- Cover blocks a projectile when its path intersects it.
- The projectile's swept path and collision resolution are authoritative. Proximity/CQE must never manufacture a hit, enlarge a clean-hit target, grant automatic damage, or bypass cover.
- Close engagement may influence bounded cadence, aim/response windows, AI pressure or movement only where approved; it must not change hit geometry, projectile collision, damage thresholds, or player aim.
- Training Evasion is unarmed for the player. Do not introduce player-weapon collision assumptions into that drill.
- Keep weapon-hit geometry and ordering specific to the current Arena contract; do not copy Arena weapon interception into unarmed Evasion.
- Preserve current recovery/contact-separation hardening. Close contact, elimination, respawn, or simultaneous projectile events must not cause repeated lifecycle calls, scene freezes, or stuck controls.

### Reusable Shooter Core vs Game-Specific Layers

Future work must first classify changes into these boundaries:

1. **Admin Hub platform (shared, protected):** publisher intro, game library, game registration/handoff, PWA/service worker, shared persistence conventions, shared mobile-control integration. Change only for a demonstrated platform need; regression-test Hall and the library when touched.
2. **Shooter Core (candidate reusable foundation):** movement/aim inputs; projectile creation and travel; swept collision; cover/line-of-sight; head/body/scrape classification; damage/elimination; respawn/recovery; combat event timestamps; combat session lifecycle. Extract into small shared modules only when source inspection proves a stable boundary and tests preserve identical behavior. No speculative wholesale rewrite or parallel combat implementation.
3. **Shooter mode rules (configurable, not duplicated engine):** role assignment, drill duration, respawn policy, win condition, ammo/reload rules, rival behavior, scoring. Training and Arena may configure these differently while sharing validated mechanics where behavior genuinely matches.
4. **Shooters Trigger game-specific layer:** Home Field locations, phone presentation, operator fiction, field reports, budget/economy, equipment, progression, story and branded content.
5. **Future shooter-game layer:** each future game owns setting, story, modes, characters, weapon/power-up definitions and progression. Reuse verified Shooter Core and mode contracts where suitable; do not couple future titles to Shooters Trigger scene names, player identity, budget keys, or fiction.

Do not move code merely to make architecture look clean. Refactor only for a concrete reuse requirement, with a small reviewed diff and regression coverage against the Golden Playthrough.

### Mandatory Golden Playthrough Regression Gate

Before and after changes touching platform handoff, Shooter Core, Training, Arena, phone/profile handoff, session recovery or shared mobile controls:

- [ ] Publisher Intro → Game Library → Shooters Trigger launch remains intact; Hall remains unaffected.
- [ ] Home Field can enter Training and return to the field.
- [ ] Evasion: player unarmed, rival armed, cover blocks, rival pursues/routes, timer remains one continuous 30 seconds across player deaths, no touch-lock/freeze.
- [ ] Break completes once and hands off to Shooting.
- [ ] Shooting: player armed, rival evasive/unarmed, same Golden Hit rules and continuous drill timer.
- [ ] Phone shows the canonical training readout/profile; Arena consumes that same valid profile without silently inventing a score.
- [ ] Arena remains first-to-3 with accepted rival/weapon/ammo behavior and Golden Hit rules.
- [ ] Result and return/replay path works; no stuck controls, duplicate results, or lost local progress.
- [ ] Build and automated tests pass; perform real phone playtest for changes affecting touch, camera, combat feel, recovery or PWA.
- [ ] Report separately what was source-inspected, automated-tested, device-playtested and production-verified. Never claim a device or production test that was not performed.

A source/build pass is not a substitute for playing the full flow on a phone. Unexpected freeze, collision result, lifecycle transition or regression means STOP → inspect actual state/diff/logs → isolate the smallest cause → fix and rerun the affected golden path.

### Replay, Field Reports & Peak Highlights — Product Direction

The owner's existing portrait recording is one complete Training-to-Arena playthrough ending in defeat. It is **not** a tutorial, permanent intro, or requirement to record again. Treat it as a potential first authored Field Report, with its result represented honestly, once the actual media file is available and reviewed.

Peak Highlights remains planned, but do not implement a full video recorder or expensive media pipeline first. Preferred staged architecture:

1. **Combat event instrumentation:** emit typed, timestamped match events from authoritative gameplay resolution (shot, clean hit, headshot, scrape, cover block, elimination, respawn, CQE engagement, round/match result). Generate events from resolved game state, not visuals or duplicated UI logic.
2. **Highlight candidates:** a deterministic, bounded selector marks meaningful sequences (headshot/elimination, cover save, close exchange, comeback, longest evasion, match-ending event). Avoid rewarding meaningless event spam. Keep selection independent of presentation.
3. **Replay data:** only after event instrumentation is reliable, determine whether deterministic state/input recording can reproduce a moment. Record only what is needed (state, seed, inputs, version); prove determinism in Phaser before promising replay. Otherwise use a clearly labelled event timeline or authored video clip.
4. **Capture/export:** investigate browser/device support, memory/storage limits, consent, offline behavior and performance before live video capture. Do not assume MediaRecorder, canvas/audio capture or device encoding works uniformly on mobile.
5. **Phone / Media Coverage Center:** ultimately presents Field Reports, saved match outcomes, event timelines, selected highlights and replay/watch actions. It is a presentation/history layer, not a second combat source of truth.

The existing portrait recording can be reviewed as FIELD REPORT 001 after upload. Do not embed a large video in the app bundle or Git without inspecting duration, dimensions, codec, file size and storage/deployment impact. Do not upload it to a third-party host or publish it without the owner's explicit choice. Peak Highlights and the four-skill profile are subordinate to protecting and instrumenting the Golden Playthrough.

### Current Work Order

1. Preserve this contract and inspect live main source before each task.
2. Finish top-down source mapping of platform and Shooters Trigger, including scene registration, shared modules, session/profile persistence, tests, assets, service worker and CI.
3. Record a concise source map and identify existing seams before proposing extraction or new shared modules.
4. Add focused automated regression tests around pure/shared logic and lifecycle invariants where testable without Phaser rendering. Do not use brittle source-string tests as a substitute for behavior tests.
5. Instrument gameplay events as a narrow, isolated layer only after mapping authoritative event points.
6. Review the owner's existing portrait recording when uploaded; treat it as a field report, not an intro.
7. Return to expanded four-skill/profile presentation and Peak Highlights only after the foundation and instrumentation work is understood and protected.

**Priority:** Golden Playthrough stability → architecture/source map → regression protection → authoritative event instrumentation → Field Report/media handling → richer profile and Peak Highlights. Keep unrelated games and Admin Hub platform features out of scope unless an actual shared regression is found.
---

## Shooters Trigger — Initial Source Map (verified against main, 2026-09-26)

This map records inspected source boundaries; it is not permission to refactor. Re-check current files before every change.

### Admin Hub platform

- `src/main.ts`: dynamically loads Phaser, PWA registration and scene classes; constructs the Phaser game and registers the scene list.
- `src/catalog.ts`: HTML overlay Game Library and actual game cards; keep unrelated game entries and launch behavior intact.
- `src/scenes/BootScene.ts`, `PublisherIntroScene.ts`, `NameEntryScene.ts`, `HallIntroScene.ts`, `GameShellScene.ts`: shared shell and Hall path. Hall is protected.
- `src/pwa.ts`, `public/sw.js`, `public/manifest.webmanifest`, `src/style.css`: install/update/offline shell and shared presentation.
- `src/storage/offlineStore.ts`, `src/firebase/firebase.ts`: shared IndexedDB and Firebase/World Notes infrastructure. Shooters local records should not be routed into World Notes or require Firebase.
- `.github/workflows/build.yml` and `verify.yml`: both install dependencies, run Vitest, and build. `package.json` currently defines Vitest but the repository tree has no committed test files/test directory; the test script uses `--passWithNoTests`. Therefore green CI can currently mean zero tests executed. Do not call the shooter regression suite automated-protected until real tests exist and CI confirms they ran.

### Shooters Trigger registration and game flow

- `src/main.ts` registers Shooter Intro, Setup, Training, Lobby, Media and Arena. The canonical Training scene is `ShootersTriggerTrainingScene.ts`; its internal stage state owns Evasion → Break → Shooting and writes the report before the Arena handoff.
- `ShootersTriggerIntroScene.ts` hands to `ShootersTriggerSetupScene.ts`; Setup hands to `ShootersTriggerLobbyScene.ts`.
- `ShootersTriggerLobbyScene.ts` owns Home Field navigation, location interactions, phone UI, equipment/upgrade interaction and recovery check on lobby entry.
- `ShootersTriggerTrainingScene.ts` owns both 30-second drills, role reversal, combat simulation, training report scoring/profile save, break/transition and Training session completion/quit recovery.
- `ShootersTriggerArenaScene.ts` owns Arena round/match rules, rival profile/AI, Arena ammo/weapon state, Arena combat and match result/quit recovery.
- `ShootersTriggerMediaScene.ts` is currently a simple readout screen of shooting/evasion/loadout/budget values and returns to the field. It is not yet a video player, event timeline or replay system.
- `src/shooters-trigger-field-profile.ts` normalizes, validates and stores the versioned canonical four-measurement Training profile. `src/shooters-trigger-session.ts` snapshots/restores selected local keys on interrupted sessions and exposes phone alerts.
- `src/shooters-trigger-mobile-controls.ts` is the shared DOM touch-control layer used by the Training and Arena scenes; it also contains a scene lookup entry for the separate legacy Evasion scene.
- `src/scenes/ShootersTriggerEvasionScene.ts` is a separate legacy/standalone scene in the source tree, currently not registered in `src/main.ts`. Its inspected source describes a 60-second, multi-bot evasion exercise, which conflicts with the current Golden Playthrough's integrated 30-second Evasion drill. Do not register, revive, or reuse it as the current Evasion implementation without explicit source reconciliation and owner approval. Its presence in the mobile-control scene key list is a stale coupling to review separately, not proof it is an active game route.
- `src/scenes/ShootersTriggerArenaScene.ts` and `ShootersTriggerTrainingScene.ts` currently contain large, parallel combat implementations (including their own projectile update and hit-resolution methods). Treat them as behaviorally related but not yet a safely extracted shared engine. A future extraction must first isolate pure geometry/resolution helpers and add behavior tests; do not copy/paste or broadly rewrite either scene.
- `src/audio.ts` provides shared audio support. `src/ui/` contains shared native note/location UI helpers; inspect before modifying shared UI.

### Current architecture assessment and safe next step

The accepted gameplay spine is real, but the code is not yet a clean generic shooter engine: combat mechanics are substantially implemented inside the two scene classes, while profile/session/mobile-control utilities are separate modules. The first safe reusable-core work should be a source-and-test exercise around small pure helpers (geometry classification, profile normalization, event record types/selection) with table-driven tests, then incremental adoption by one scene at a time. No broad combat extraction until the same behavior is demonstrated by tests and a phone playthrough.

Do not mistake the standalone legacy Evasion scene for the current integrated Training Evasion drill. Do not describe Media as already supporting recorded video or Peak Highlights. Do not describe the four-skill profile as complete beyond the currently stored four Training measurements and the existing phone/Arena handoff.

## Shooters Trigger — Owner-Approved Product Roadmap (2026-09-27)

SCOPE LOCK: When Ayanda requests Shooters Trigger work, focus on Shooters Trigger and directly necessary shooter infrastructure only. Do not drift into Wardrobe, Hall, President's Shoes, other games, or unrelated Admin Hub/platform topics. Wardrobe is out of scope unless Ayanda explicitly asks for character-art experimentation or it is a direct dependency. Do not modify other games as collateral work.

This roadmap extends, but never weakens, the authoritative Golden Playthrough and Golden Combat Rules above. Preserve the current integrated Evasion and Shooting mechanics, timers, roles, projectile collision, cover, damage, respawn/recovery, Arena behavior and training-profile handoff.

### Product experience
Shooters Trigger is one connected paintball career: Home Field/base → Training grounds → phone/field reports → equipment and preparation → Arena → result/highlights/fan reaction → return to Home Field. Home Field should feel like a staging base in the same world as Training and Arena, using consistent character, terrain/materials, props and interaction language. Reuse presentation components where safe; do not rebuild working combat scenes or alter collision to achieve visual consistency.

### New Game / Load Game and three local slots
Replace the player-facing Reset Local/name-first flow with New Game and Load Game. New Game selects one of three slots, requires confirmation before replacing an occupied slot, sets operator identity and begins a fresh career. Load Game shows slot occupancy, operator, last played, progress and local/cloud/sync status. Load local first for offline reliability. A reset affects only the selected slot; keep developer reset tooling separate from normal player UI. Never silently erase an occupied slot or unrelated game data.

Each slot is a coherent, versioned career snapshot: identity, budget, equipment/upgrades, training profile/results, Arena records, progression, tutorial/video completion, timestamps, schema/revision and sync metadata. Inspect and migrate existing player data where safely possible. Save locally first at meaningful checkpoints: Training completion, Arena result, purchases, progression milestones and safe exits. Reuse existing persistence after inspection; use IndexedDB for structured snapshots if appropriate. Never block combat on network requests. Clearly distinguish device-saved from cloud-synced status.

### Cloud saves are a later phase
Do not add Firebase cloud save until local three-slot saves, migration and recovery are verified. Reuse the existing Firebase project and security conventions; no new Firebase project or high-volume per-frame writes. When implemented, use per-slot revisions and optimistic concurrency checks. Compare local/cloud copies; if both have diverged, show timestamps/progress and require explicit choice to keep local/upload or use cloud/replace local. Never silently apply last-write-wins to a whole career. Handle offline sessions, account switching, retries, schema migration and cross-device concurrent play. Firebase offline cache is not a complete game-save conflict policy. References: https://firebase.google.com/docs/firestore/manage-data/enable-offline ; https://firebase.google.com/docs/firestore/transaction-data-contention ; https://developer.android.com/games/pgs/savedgames ; https://learn.microsoft.com/en-us/gaming/gdk/docs/features/common/game-save/game-saves-syncing?view=gdk-2510.

### First-time navigation and tutorials
Teach through short actions in the actual world: welcome at Home Field; show a persistent, unobtrusive route marker to the first destination; teach movement with a walk-to-marker/navigate-around-cover task using actual mobile controls; teach aim/fire contextually in a safe step; then guide to the existing Training Camp and explain Evasion → Break → Shooting without changing the drills. After training, show actual field results and guide toward preparation/upgrades and Arena. Explain first-to-three before the first Arena match. Use world-space arrows/ground markers/trails, concise phone/notebook prompts and temporary highlights on the actual controls. Guidance persists until completed but does not trap the player; allow exploration, skip where sensible, and replay from Field Guide. Persist completion per career; never force completed tutorials on every launch. References: https://developer.apple.com/app-store/onboarding-for-games/ ; https://create.roblox.com/docs/production/game-design/onboarding-techniques.

### Videos and fan character
Ayanda has split portrait gameplay footage into a short Training clip and an Arena match ending in his loss. Locate and inspect actual files before integration; do not invent paths, substitute footage, upload elsewhere without permission, or commit large uninspected media. Offer Training video as an optional/skippable first-entry preview and Arena footage before the first Arena match, honestly labelled as Ayanda's recorded example/report and loss—not a guarantee of rival behavior. Remember viewing and allow replay from Field Guide; don't replay automatically every session. Ensure media does not block offline gameplay and provide fallback if unavailable.

A rotating/random fan or field character may appear at Home Field or pre-Arena/media context to comment briefly on the player's actual saved training results, match results or verified highlights. Dialogue must be selected from actual career/event data and authored lines; never invent stats, outcomes or claim to have watched unrecorded gameplay. Make it non-blocking, skippable, cooldown/seed controlled, and never interrupt combat. This is presentation, not a combat actor or gate.

### Peak Highlights and Field Reports
Peak Highlights is a core product feature, not optional forgotten polish. Current Media Coverage Center is only a readout; do not claim it already provides video/replay/highlights. Implement in this order:
1. Add typed, versioned, timestamped events at authoritative gameplay resolution: shot, hit/headshot/body, scrape, cover block, elimination, respawn, reload/refill, close engagement where applicable, drill completion, Arena round/match result, weapon knockout/drop/recovery and upgrade purchase. Do not infer combat truth from UI or visuals.
2. Persist compact match/training result and event summary locally at safe career checkpoints.
3. Deterministically select bounded meaningful highlight candidates: headshot/elimination, cover save, close exchange, comeback, longest evasion/survival, weapon drop/recovery and match-ending event. Avoid event spam; retain timestamps/context.
4. Upgrade Media Coverage Center/phone to show Field Reports, results, career stats, training profile, event timeline and Peak Highlights. Label authored video, event timeline and playable replay distinctly.
5. Test determinism before promising replay; store only necessary versioned initial state/seed/inputs if proven. Otherwise present an honest event timeline or authored footage.
6. Investigate browser/mobile capture, consent, storage, performance, offline and deployment-size limits before any live video recording/export. No always-on recording or expensive capture pipeline as an early task.
Treat owner footage as authored Field Report after review. A loss is valid and must be represented honestly. Avoid bundling large video in the app without inspecting codec, dimensions, duration and size and getting owner approval for hosting.

### Equipment, upgrades and progression
Equipment/upgrades are a central career loop. First audit actual Home Field purchase UI, budget, equipment state, effects, persistence and Training/Arena loadout handoff; distinguish working behavior from display-only controls. Then establish a small transparent upgrade set with cost, effect, trade-off and unlock requirements. Candidate categories to evaluate against existing code: marker handling/cadence/controllability, paint/ammo capacity/refill, protective/cosmetic gear, and movement/evasion. Do not apply effects until specified and tested. No upgrade may enlarge hitboxes, grant auto-hits, bypass cover, violate projectile authority or break Golden Hit rules. Clearly show owned/equipped state, cost and effect; confirm purchases, deduct once, persist locally and make retries idempotent. Arena consumes a validated loadout snapshot. Training mechanics remain unchanged unless specifically approved. Tune from actual playtests and recorded results, not hidden arbitrary bonuses. Log purchase/loadout events for career reports and highlights.

### Ordered roadmap — one phase per checkpoint
Phase 0 — Source/asset audit: inspect latest main, AGENTS, Git state, Home Field, Training, Arena, media/phone, profiles/session, persistence, upgrades/budget, videos, service worker and tests. Identify actual save keys, implemented systems, event hooks, legacy reset/name flow and asset availability. Inspect video metadata if files are available; ask Ayanda if not. Report concise current-state inventory before risky schema/scene changes.
Phase 1 — Protect/instrument Golden Playthrough: add real focused tests for pure combat/profile/save/event logic and lifecycle invariants; ensure CI actually runs tests (passWithNoTests is not proof). Add behavior-neutral authoritative event model/emitters and verify unchanged Golden Hit/cover/recovery.
Phase 2 — Local career saves: versioned three-slot store, migration, New Game/Load Game, per-slot safe reset/replace, checkpoint saves and truthful save status. Test offline restart, slot isolation, interruption, corruption/recovery and storage failure before cloud work.
Phase 3 — Home Field/navigation: align world presentation across Home Field/Training/Arena without changing combat; add contextual movement/aim/fire tutorial, markers, Field Guide replay and per-slot completion. Preserve existing integrated drills and visual/combat separation.
Phase 4 — Field Reports/Peak Highlights V1: integrate reviewed owner clips as optional previews/reports; add factual non-blocking fan reactions; show bounded event-based highlight timeline and match/training history. Do not claim replay/live capture until proven.
Phase 5 — Upgrades/progression: complete audited purchase/equipment/loadout/persistence loop with clear effects and bounded balancing, protected by Golden combat tests and playtesting.
Phase 6 — Optional cloud saves: account linking and three cloud slots with revision/conflict UI, retries, security and quota/cost review only after local stability.
Phase 7 — Release verification: full Golden Playthrough, save/restore and slot isolation, highlights validity, media offline/fallback, purchase/economy, Android phone and production smoke tests. Report automated, device and production checks separately.

Roadmap priority: source audit → behavior tests + authoritative events → three-slot local career saves → Home Field/navigation/tutorial → Field Reports/fan reactions/Peak Highlights V1 → equipment/upgrades/progression → optional Firebase sync → release verification. Do not defer event instrumentation or Peak Highlights indefinitely. Do not skip ahead to cloud sync or live video capture. Do not change shooting/evasion mechanics to implement visuals, navigation, saves, upgrades, fan reactions or highlights. Shared platform changes require a demonstrated Shooters Trigger need and regression checks. Each phase gets its own reviewed diff, tests/build, affected-flow verification and coherent main checkpoint when requested. Unexpected behavior means STOP and inspect.

### Current Shooters Trigger Product Position — 2026-09-29

This is the current owner-approved direction and status. It extends the roadmap above without replacing the Golden Playthrough or Golden Combat Rules.

**Current product status**
- Golden shooter core: established.
- Training → Arena: established.
- Arena AI: good, with one identifiable navigation weakness: the rival can become stuck against an obstacle when backing/retreating into cover geometry. This is an AI navigation/recovery defect, not a combat/collision defect.
- Characters: ready to evolve through the Wardrobe character laboratory. Wardrobe remains the visual-development path; character artwork must not alter shooter combat authority.
- Peak Highlights: important unfinished infrastructure and a core part of the future competitive product.
- Equipment / Armory: important unfinished progression layer.
- Online: potential long-term game structure, not yet implemented.
- Competitive cycles: intended to turn Shooters Trigger from a good playable match into an ongoing competitive game with daily, weekly and championship/title-defence layers.

**Arena navigation recovery checkpoint**
The rival movement system must retain the existing cover collision and tactical modes. Navigation recovery may detect repeated failed movement, temporarily choose a wider escape direction and clear the obstacle before returning to the tactical route. It must never enlarge hitboxes, bypass cover, teleport through obstacles, change projectile authority or modify Golden Hit rules. The current implementation is a bounded movement-only recovery.

**Online 1v1 direction**
The intended first online experiment is a direct **Arena 1v1** replacement for the bot:
- Player A creates/hosts or receives a private match code.
- Player B joins that match from another internet-connected device.
- Both clients load the existing Arena presentation/controls.
- A dedicated realtime match server/room owns the authoritative shared match state.
- Clients send player inputs/actions; the server validates movement, projectile firing, collision, damage, round state, ammo/recovery and match result.
- Other-player presentation is interpolated; local input can use client prediction where needed.
- Match rooms are strictly two-player and isolated.
- Disconnect/reconnect and match-abandon behavior must be explicit.
- Training results can later seed preparation/loadout, but the first online prototype should not rewrite the Golden offline Arena until the network contract is proven.

**Recommended online architecture**
Do not use Firebase Firestore as the realtime combat transport. The repository already uses Firebase for shared persistence/security, but a live shooter needs bidirectional realtime state and authoritative tick processing. Phaser's current multiplayer guidance and Colyseus' Phaser integration provide the appropriate model: a Node/TypeScript realtime server with rooms, synchronized state, fixed-timestep processing and client prediction/interpolation where required. References: https://docs.colyseus.io/learn/tutorial/phaser ; https://docs.colyseus.io/learn/tutorial/phaser/fixed-tickrate ; https://docs.colyseus.io/learn/tutorial/phaser/client-predicted-input.

The first production candidate should be a small dedicated Colyseus server/room rather than embedding a second game backend into the existing Vite client. Colyseus rooms are isolated match instances and support two-player room capacity/matchmaking. Reference: https://docs.colyseus.io/room ; https://docs.colyseus.io/matchmaker.

Hosting must be decided after a minimal local 1v1 prototype. Colyseus officially supports Node-based deployment and managed Colyseus Cloud; current Vercel documentation also reports WebSocket support in public beta, but the long-lived authoritative game-server workload should be benchmarked before choosing Vercel versus a dedicated realtime host. References: https://docs.colyseus.io/deployment ; https://docs.colyseus.io/cloud ; https://vercel.com/changelog/websocket-support-is-now-in-public-beta.

**Online implementation order**
1. Keep the existing offline Arena as the golden gameplay reference.
2. Extract/define a pure authoritative match model for two fighters, inputs, projectiles, cover, hits, rounds and result.
3. Build a local two-client Colyseus room with the same field dimensions and Golden rules.
4. Add input transport, fixed server tick, state replication, interpolation/prediction and latency instrumentation.
5. Add private room code/join flow for exactly two players.
6. Verify disconnect/reconnect, duplicate inputs, late packets, simultaneous hits, round transitions and match completion.
7. Only after that connect the online match to career records, Peak Highlights, Armory/loadout and later daily timezone/weekly/championship competition.

**Competitive-world direction**
The long-term online game can build from verified Arena records:
- match result and performance;
- daily timezone standings;
- 24-hour ranking/check cycle;
- weekly qualification/playoff cycles;
- finals and championship status;
- title defenses and challenger cycles;
- career history and Peak Highlights.

Do not implement rankings, qualifiers, titles or power-up economy before the underlying authoritative match/event record is trustworthy.

## Wardrobe — Field Operator 01 Visual Identity Contract

Field Operator 01 is the initial original Shooters Trigger character prototype. The current Wardrobe prototype uses a CC0 Kenney Toon Characters base as a temporary cartoon construction layer, with Shooters Trigger-specific paintball mask, jersey, trousers, marker, yellow shoulder marking and operator identifier layered over it. This is a Wardrobe experiment only; production artwork can replace the base without changing combat rules.

### Directional Facing

- NORTH/UP = rear view.
- SOUTH/DOWN = front view.
- EAST/WEST = distinct side views.
- Diagonal directions should be architecturally supportable later.
- Do not rotate one directional sprite to fake facing.

### Technical Separation

- Sprite artwork is presentation only.
- Authoritative combat geometry remains separate from sprite bounds.
- Wardrobe visual work must not alter Golden Hit behavior, projectile authority, cover/LOS, damage, weapon drops or recovery rules.

### Wardrobe Lab

Wardrobe is the experimental environment for character/sprite/animation development before integration into Shooters Trigger. It owns the visual prototype, directional presentation, animation timing and asset experiments; Shooters Trigger remains the protected working game.

### Acceptance

The visual system must eventually be verified for:

- four cardinal directions;
- diagonal extensibility;
- idle and walking;
- mobile readability;
- independent movement/facing versus aim where applicable;
- no change to Golden combat rules.


## Wardrobe — Character Laboratory & Future Reuse

Wardrobe is the isolated character laboratory for Admin Hub Games. It is not a second shooter and must not alter Shooters Trigger's combat rules merely to support character experiments.

### Current purpose

Wardrobe currently uses the Shooters Trigger Arena field as its reference environment:
- same world scale and field presentation;
- same player movement speed;
- same cover collision rule;
- same camera follow/deadzone behavior;
- same ground/shadow relationship;
- character presentation is the variable under test.

The laboratory must remain safe to experiment in without changing the live Shooters Trigger runtime.

### Character library

The repository may contain multiple licensed/free character packs under:
```
public/assets/wardrobe/packs/
```

The current primary test library includes the free GegX Walk Pack Pixel: 19 top-down characters, four directions (south/front, north/back, east/west side) and walking cycles. The pack uses a shared 192×192 frame and shared foot line, which makes it suitable for a common Wardrobe pivot. The asset licence permits use in commercial or free projects without credit; do not redistribute the source assets as an asset pack. Verify the source licence before adding future packs.

Wardrobe should make it possible to:
- switch characters without changing gameplay;
- move the selected character around the Arena reference field;
- view front/back/left/right presentation;
- play available walk animations;
- keep a stable ground pivot;
- add future idle, aim, shoot, hit, dodge and elimination animations without changing the Arena collision model.

### Missing-animation rule

A source pack does not have to contain every animation required by a future game.

If a character has walking but no shooting animation, do not invent a broken mapping or substitute an unrelated frame silently. Instead:
1. use the verified walk/directional frames that exist;
2. identify the missing action explicitly;
3. decide whether to layer/animate a weapon separately, construct missing frames from existing art, or generate/edit new artwork;
4. normalize the resulting frames to the Wardrobe pivot and direction convention;
5. verify the animation in Wardrobe before connecting it to a live game.

AI-generated artwork may be used as source material for missing frames or character components, but generated art must be inspected, cleaned, aligned and licensed/cleared appropriately before shipping.

### Future character system

Wardrobe is intended to evolve into a reusable character system for future Admin Hub Games titles, including shooters, western/cowboy games, fantasy games, zombies, sci-fi games and other top-down experiences.

Keep character presentation data-driven where practical:
```
character
  ↓
direction
  ↓
animation state
  ↓
frames / layers
  ↓
game action
```

The long-term system may support complete sprites or layered characters such as:
- head / hair / hat;
- body / clothing;
- arms;
- legs / shoes;
- weapon or held item;
- effects.

Layered construction is allowed only when the source artwork shares compatible scale, perspective, frame timing and pivot rules. Do not mix incompatible packs blindly.

### Shooter-specific future actions

The desired reusable action vocabulary is:
```
IDLE
WALK
RUN
AIM
SHOOT
RECOIL
HIT
DODGE
ELIMINATED
```

Start with the actions a source pack actually provides. Missing actions are future Wardrobe work, not permission to weaken or fake Shooters Trigger's combat implementation.

### Wardrobe change boundary

Default Wardrobe-only changes should stay within:
```
src/scenes/WardrobeIntroScene.ts
public/assets/wardrobe/**
```

Shared files such as `src/main.ts`, catalog/routing, global CSS or PWA caching may be changed only when Wardrobe genuinely requires it and the change is independently verified.

Never modify Shooters Trigger Arena, Training, Evasion or combat mechanics simply to make a Wardrobe character test easier.

### Acceptance gate

A Wardrobe checkpoint must verify:
- the lab opens;
- the selected character is visible as a complete body;
- switching characters changes the actual sprite;
- movement works on the reference Arena field;
- front/back/side direction changes are visible;
- walking animation plays while moving;
- the feet remain grounded;
- cover collision still works;
- mobile touch controls still work;
- the existing Shooters Trigger flow remains unchanged.

Wardrobe is successful when it makes trying a new character cheap and safe: **swap the character, inspect it in the real field, identify missing actions, then decide what artwork or animation needs to be created.**

### Future-game reuse

When a future game needs characters, prefer reusing the proven Wardrobe character pipeline rather than copying character code into each game. The reusable layer should be extracted deliberately only after the Wardrobe experiment has demonstrated the pattern in a real game.

## Wardrobe — Shooter-Ready Character Lab Checkpoint

Wardrobe now has a **shooter-ready presentation test** while remaining isolated from Shooters Trigger combat.

### Character sources currently wired into the lab
- Existing GegX WALK PACK PIXEL: 19 four-direction characters with shared 192x192 framing and the established 165/192 ground pivot.
- Pack A: Soldier 01 and Soldier 02, four-direction 16x16 walking/idle artwork with an embedded weapon, licensed CC BY 4.0 and requiring attribution.
- Pack B: Blue and Red Drone Robot, four-direction views mapped from the free eight-direction pack and its actual WalkingShoot / StandingShoot animation sheets. The source is CC0.
- Packs C, D and E remain imported as action-reference libraries. They provide useful Idle/Walk/Hurt/Death/Attack/Hit coverage but are not silently mixed into a different character's animation set.

### Shooter test contract
- Wardrobe keeps the Arena field, camera, movement speed and cover relationship.
- Left control = movement only.
- Right **AIM · FIRE** control = aim by dragging and shoot while held; there is no separate aim zone.
- Desktop field pointer aiming and Space fire are supported for inspection.
- The weapon layer is independent of the character art. Characters with an embedded weapon keep their artwork; walk-only characters receive a Wardrobe-only weapon presentation layer.
- The projectile is a real moving paintball with swept line-segment collision and cover blocking for this presentation test.
- Headshot = instant target reset; body hits require two hits. These are Wardrobe test feedback only and do not replace or modify the authoritative Shooters Trigger combat rules.
- The Wardrobe target is a real imported Soldier 02 sprite used only as a test target. It is not the final Shooters Trigger bot.
- Character switching clears shots and resets the test state.
- The CC0 robot's actual StandingShoot animation is used to prove that the character pipeline can accept a real shooting animation; human characters without a firearm animation use the independent weapon/muzzle layer until a final player-specific shoot/recoil set is created.

### Reuse boundary
Do not copy Wardrobe's test collision or target state into Shooters Trigger. When the final player and bot are built, connect their approved presentation assets to the existing Shooters Trigger authoritative movement, aim, projectile, cover, head/body, scrape, weapon-drop, damage and recovery systems without changing those Golden Playthrough rules.


## Wardrobe — Armed Character-First Review Order

The Wardrobe shooter lab now deliberately starts its character selector with artwork that already contains a firearm:

1. Soldier 01 — embedded gun, CC BY 4.0
2. Soldier 02 — embedded gun, CC BY 4.0
3. Blue Drone Robot — embedded weapon, CC0
4. Red Drone Robot — embedded weapon, CC0
5. remaining character library — tested afterward, using a Wardrobe-only weapon layer where required

This ordering is a review rule, not a gameplay rule. The purpose is to inspect how real armed character artwork looks and reads inside the shooter presentation before evaluating characters that need a separate weapon layer.

Wardrobe must use the same shared Shooter mobile-control implementation as Shooters Trigger:
- left analogue control = movement;
- right analogue control = drag to aim + hold to fire;
- the shared control layer must route to Wardrobe through the same setMoveVector / setAimVector / setFireHeld interface;
- do not maintain a separate Wardrobe-specific mobile shooting control when the shared Shooter control can be reused.

The Wardrobe projectile/test combat remains a presentation laboratory and must not replace or modify the authoritative Shooters Trigger combat implementation.


## Wardrobe — Generated Player v2 Pipeline Checkpoint

The current generated Wardrobe player source is `public/assets/wardrobe/incoming/2.jpg`.

Its production extraction contract is:
- source sheet: **1408×768**, fixed **8×4** grid, **176×192** cells;
- body cells: row 0 cells 0–7, row 1 cells 8–15, row 2 cells 16–19, row 3 cells 24–27;
- output body atlas: `public/assets/wardrobe/generated-v2/player-body-atlas.png`;
- separated presentation layers: `player-arms.png`, `player-weapon.png`, `player-muzzle.png`;
- all generated PNGs are RGBA and are visually inspected before Wardrobe integration;
- the generated character is assembled in Wardrobe as shadow + body + arms + weapon + muzzle;
- body facing/animation follows movement only; arms/weapon/muzzle rotate from the independent aim vector;
- the body itself must never rotate toward aim;
- this v2 artwork remains Wardrobe-only until explicitly approved for Shooters Trigger.

The extraction workflow is `.github/workflows/wardrobe-generated-player.yml` and the source script is `scripts/wardrobe/extract-generated-player-2.py`. The workflow may commit generated assets to `main`; generated assets must never be treated as verified merely because filenames exist. Inspect the actual PNGs.
## VS Code Image / Sprite Intake Workflow

When the user has an image, sprite sheet, character reference, generated artwork, or other game asset in the Windows Downloads folder, treat it as an **incoming asset**, not as a file that the codebase can magically see.

Use this workflow every time:

1. **Locate the real file first**
   - In VS Code, open the repository.
   - Use the integrated Git Bash terminal.
   - Inspect Downloads explicitly:
     ```
     ls -lah "$HOME/Downloads"
     ```
   - Confirm the exact filename, extension and that the expected file actually exists.
   - Do not guess a path such as `og.jpg`.

2. **Inspect before importing**
   - Check the image dimensions, format, transparency and whether it is a single reference image or an actual sprite sheet.
   - For a character/sprite asset, inspect the artwork visually before writing code around it.
   - Do not treat a JPG as a transparent sprite sheet: JPG has no alpha channel.
   - If the asset is generated artwork, inspect it for inconsistent proportions, duplicated limbs, broken hands/weapons, background pixels, clipping, inconsistent frame alignment and other generation artifacts.

3. **Copy the approved source into the repository**
   - Do not build the application against a user's Downloads path.
   - Create/use an appropriate repository staging location, normally:
     ```
     public/assets/wardrobe/incoming/
     ```
   - Copy the actual file from Downloads into that repository location.
   - Keep the original filename where useful for traceability, but rename it deliberately when the asset becomes a production asset.
   - Never commit an arbitrary Downloads directory or unrelated personal files.

4. **Normalize before integration**
   - Determine whether the asset is reference artwork, a complete sprite sheet, individual frames, or source material for generating/editing sprites.
   - For sprite sheets, establish exact frame width/height, row/column meaning, direction order, animation order, transparent bounds and foot/pivot line before creating Phaser animations.
   - For single-character artwork, treat it as a reference/source image until proper directional frames and animation frames exist.
   - Normalize scale, visible bounds, feet/ground pivot and direction convention in Wardrobe before connecting it to Shooters Trigger.
   - Do not solve inconsistent source padding by blindly applying one `setDisplaySize` to every pack; visible artwork bounds and pivot must be considered.

5. **Use Wardrobe as the character asset test**
   - Import and test new character artwork in Wardrobe first.
   - Verify the character in the real Arena reference field.
   - Verify front/back/left/right presentation, feet grounding, movement, weapon relationship and shooting presentation where applicable.
   - Missing actions are identified explicitly and then filled by reuse, construction, editing or newly generated artwork.
   - Do not modify authoritative Shooters Trigger combat merely to make an incoming sprite fit.

6. **Only promote approved artwork**
   - Once the character looks correct in Wardrobe, place the cleaned/normalized production asset in its final asset location.
   - Record licensing/attribution requirements.
   - Then connect the approved presentation asset to Shooters Trigger using the existing authoritative combat systems.
   - Do not leave code dependent on a Downloads file, temporary reference image or uninspected generated asset.

### Fast Windows/VS Code rule

For a user-provided file such as `Downloads/og.jpg`, the expected sequence is:

```
Downloads/og.jpg
      ↓
locate + confirm
      ↓
inspect image
      ↓
copy into repo staging
      ↓
normalize / clean / split frames if needed
      ↓
Wardrobe test
      ↓
approve
      ↓
production asset
      ↓
Shooter integration only after verification
```

**Never skip the actual-file inspection step. Never invent the Downloads path. Never code against Downloads.**

## Wardrobe — Asset Provenance & Inspection Gate — September 27, 2026

Wardrobe work has a stricter inspection gate because visual asset mistakes can look like successful code changes while the player is still seeing the wrong artwork.

### Non-negotiable START inspection
Before changing Wardrobe, inspect the **current remote main**, not memory:
1. Read this AGENTS.md.
2. Inspect branch/ref state, latest commit, and the exact Wardrobe files/assets involved.
3. Trace the relevant asset through Git history when provenance or identity matters.
4. Inspect the **actual binary asset** and the code path that loads, transforms, selects, and renders it.
5. Inspect the current deployed result when the user reports a visual mismatch.
6. Use current online documentation/research when it can resolve an implementation or asset-handling question; do not substitute generic advice for inspection of this repository.
7. If reality contradicts the expected result, **STOP**. Do not guess, rename things, rewrite the pipeline, or stack another fix on top.

### Generated-artwork identity gate
For the current generated Wardrobe operator:
- The intended source is the generated/fixed operator artwork committed as `public/assets/wardrobe/incoming/og.jpg`.
- Git history establishes the provenance: commit `39196abd` added `og.jpg`; commit `68428cb` integrated it as `gemini_operator`.
- Do **not** infer that an asset is the generated operator merely because its filename, label, or code variable says so.
- Do **not** substitute the existing procedural Shooters Trigger character, Soldier, Robot, or GegX artwork for the generated operator.
- The generated operator must remain the **first Wardrobe character** in the selector until the owner explicitly changes that requirement.
- If the user says the wrong character is appearing, verify all of these before making another code change:
  - the binary at the expected asset path;
  - the rendered image actually coming from that path;
  - the generated character definition and selector index;
  - the runtime texture key and source texture;
  - the extracted frame coordinates/sequence;
  - the production deployment commit and browser/service-worker cache state.
- A source file containing the right path is **not** proof that the right artwork is being rendered.
- A successful TypeScript/build is **not** proof that the correct character is visible.
- Do not claim the generated asset is working until the affected Wardrobe screen has been visually checked.

### Asset extraction rule
When turning a reference grid into Phaser frames:
- inspect the actual image dimensions and visible cell layout first;
- document/verify the cell coordinates against the image rather than relying on remembered coordinates;
- preserve the source frame order exactly;
- remove only the known baked background/transparency artifact;
- keep animation frame dimensions/pivots stable unless the artwork itself requires otherwise;
- never independently resize animation frames in a way that changes apparent character size between frames;
- if a visual result is wrong, inspect the source image and extraction output before changing animation timing or unrelated gameplay code.

### Communication / execution discipline
The owner wants action, not workflow theatre.
- Do not narrate steps that have not been performed.
- Do not say “I will inspect” and then provide a plan instead of inspecting.
- Do not ask the owner to repeat information already established in the repository/history.
- Report only what was actually inspected, changed, verified, and checkpointed.
- Keep explanations short unless the owner asks for detail.
- One controlled Wardrobe change at a time.
- Review the exact diff.
- Run the strongest available verification; if browser/device verification was not possible, say so plainly.
- Never turn an unexpected visual result into a second speculative fix. STOP → inspect reality → then act.

### Wardrobe isolation
Wardrobe experimentation must remain isolated from Shooters Trigger runtime behavior. Do not alter Shooters Trigger combat, AI, projectile, collision, or player systems merely to make Wardrobe artwork work. If the generated artwork cannot be made to render correctly, fix the Wardrobe asset/loading/extraction path first.


### Wardrobe — Generated Operator Presentation Checkpoint — September 27, 2026

The generated operator now has an explicit two-source provenance:
- `public/assets/wardrobe/incoming/og.jpg` remains the original generated reference used by the Wardrobe intro/reference surface.
- `public/assets/wardrobe/incoming/1.jpg` is the newer 8×4 action sheet used by the live generated-operator lab.

The lab extraction contract is:
- preserve the source cell's horizontal alignment;
- remove the baked opaque background only;
- align every extracted frame to one shared foot baseline;
- use one animation-wide visible height so pose changes do not change apparent character scale;
- use nearest-neighbour texture filtering for the generated sprite textures;
- never rotate a directional body sprite to fake a new facing direction.

The generated operator uses the same independent Wardrobe weapon presentation layer as the Shooter presentation test. This deliberately separates:
- character artwork / body facing;
- movement direction;
- aim direction;
- weapon / muzzle presentation.

The mobile control contract remains the shared Shooter control:
- left analogue = movement;
- right AIM · FIRE control = drag to aim + hold to fire.
Desktop Wardrobe inspection uses field pointer movement for aim and Space for fire; clicking the field no longer silently fires.

This checkpoint is Wardrobe-only. Shooters Trigger combat, AI, projectile, collision, damage and recovery were not changed.

## Wardrobe — Generated Operator Alignment Checkpoint — September 27, 2026

The Wardrobe generated operator is the controlled visual laboratory for the future Shooters Trigger player. The current source artwork is `public/assets/wardrobe/incoming/1.jpg`; `og.jpg` remains the original generated reference surface. The live lab must not change Shooters Trigger combat, hitboxes, projectile rules, AI or Golden Playthrough.

The generated sheet is a large 8×4 JPEG contact sheet rather than a small native Phaser sheet. Wardrobe now detects the foreground in each actual cell, removes connected background from the JPEG, trims to the real character bounds, preserves source-cell horizontal alignment, and normalizes every extracted action to one shared foot baseline and animation-wide visible height. Do not reintroduce fixed 176×256 crop assumptions.

The Wardrobe operator uses the same presentation contract as the current Shooters Trigger fighter:
- body/facing remains independent from aim;
- no whole-body rotation toward the weapon;
- movement selects the appropriate generated directional body pose;
- left/right horizontal mirroring is used only where the source direction can be safely mirrored;
- the weapon, forearms, muzzle and firing direction use the Shooter-style independent aim layer;
- the character's ground/foot line remains stable while frames change;
- mobile uses the shared left analogue + right drag-to-aim/hold-fire control layer;
- desktop uses keyboard movement, pointer aim and Space fire.

Phaser's fixed frame indexing is authoritative for the 8×4 source grid: frames are read left-to-right, then top-to-bottom. The generated lab's action map remains explicit rather than inferred at runtime.

### Verification boundary

For this checkpoint, verify:
1. TypeScript/Vite production build;
2. Wardrobe scene loads the generated source without console/runtime extraction failure;
3. generated operator remains grounded while idle and walking;
4. down/right/up/left and diagonal movement select stable visual directions;
5. explicit aim does not rotate the body;
6. weapon/arms/muzzle share the same aim vector;
7. mobile controls still drive Wardrobe through the shared Shooter control contract;
8. Shooter Trigger combat files remain untouched by this Wardrobe visual pass.

This is a Wardrobe visual checkpoint, not a claim of device/offline acceptance.
### Final Wardrobe visual-pass additions — September 27, 2026
- Wardrobe Intro now uses the same 1.jpg generated source family instead of the stale og.jpg crop.
- The live generated operator's extracted textures are compacted to a 128px animation stage so the 20k-wide source JPEG does not become a huge runtime texture set.
- Wardrobe weapon/forearm/muzzle presentation is rendered above the generated body and follows the Shooters Trigger weapon geometry/aim vector.
- No Shooters Trigger gameplay/combat source was changed by this pass.


### Wardrobe — Arena Player/Bot Source Checkpoint — September 27, 2026

The Wardrobe lab now treats the two generated references as the two Arena character candidates:
- `public/assets/wardrobe/incoming/1.jpg` → ARENA PLAYER source.
- `public/assets/wardrobe/incoming/og.jpg` → ARENA BOT source.

Both use the same explicit 8×4 action-grid contract and the same movement/aim/fire controls. Generated extraction is now based on the actual foreground bounds inside each real source cell rather than fixed 176×256 crop assumptions. Each action keeps source-relative horizontal placement and a shared animation-wide foot baseline/visible height.

Wardrobe remains isolated from Shooters Trigger combat/AI/projectile/collision logic. The goal is to make Wardrobe the visual acceptance lab first, then later reuse the accepted character artwork in Arena.


### Wardrobe two-source loader correction — September 28, 2026
- Wardrobe Intro loads and reads `wardrobe-generated-reference-player` (1.jpg), not the removed legacy single-source key.
- Wardrobe Lab preloads both `wardrobe-generated-reference-player` (1.jpg) and `wardrobe-generated-reference-bot` (og.jpg), matching the generated character definitions.
- This fixes texture-key mismatches introduced while separating the player and bot source sheets. It does not establish visual correctness of the extracted actions; image-by-image visual inspection and a production build/browser check remain required before promotion claims.
## Wardrobe — Generated Player Production Asset Rule — September 28, 2026

The current `1.jpg` / `og.jpg` generated sheets are **source/reference artwork**, not production-ready Phaser character textures.

This rule supersedes any earlier Wardrobe wording that treats runtime JPEG background removal as the finished generated-player pipeline.

### Required production pipeline

```
1.jpg / og.jpg
      ↓
inspect actual binary artwork + real cell layout
      ↓
extract the intended character frames
      ↓
clean the artwork outside the game runtime
      ↓
transparent PNG/WebP frames or a transparent texture atlas
      ↓
Phaser texture / animation definitions
      ↓
Wardrobe Arena presentation test
      ↓
approved Shooters Trigger player presentation
```

Non-negotiable rules:

- JPG is a source/reference format here. It has no alpha channel and must not be treated as if its checkerboard/background is transparency.
- The game must not ship with a generated player whose visible background is being removed by a heuristic flood-fill as its production asset pipeline.
- Runtime canvas extraction/background masking may be used temporarily for inspection/debugging only. It is not the final asset solution.
- Production generated-player frames must have real transparent pixels and stable frame dimensions/pivots.
- The generated character must visually sit directly on the Arena field with no white/grey checkerboard rectangle, matte, halo or source-cell boundary.
- Frame extraction must be based on the actual source image dimensions and verified cell layout; never assume a remembered crop size.
- The player body, feet, scale and directional poses must remain stable across frames. Weapon/arms/muzzle presentation remains independent from body facing and aim.
- `1.jpg` and `og.jpg` are two source references for the **one** generated Shooter Trigger player pipeline. They are not two selectable final characters.
- Wardrobe's other character packs remain selectable visual-test characters because comparing real artwork in the game field is an intentional part of the lab.
- A successful TypeScript/build check does not establish visual asset correctness. The generated player must be visually inspected on the Arena field before promotion.
- If the source artwork itself is visibly malformed or contains baked presentation artifacts that cannot be cleanly separated, stop and inspect the source asset rather than stacking more runtime masking heuristics.

### Wardrobe selector/mobile requirement

The Wardrobe character selector is a real visual comparison tool, not desktop-only decoration.

- PREV/NEXT must cycle through the complete Wardrobe visual-test library.
- The generated Shooter Trigger player remains the first/authoritative entry.
- Selector controls must remain reachable and comfortably tappable on narrow Android screens.
- Fixed desktop coordinates that place controls outside a phone viewport are not acceptable.
- The shared Shooter mobile controls remain the movement/aim/fire system; selector controls must not interfere with them.

## Wardrobe — Generated Player 32-Frame Source Audit — September 28, 2026

The current generated-player source artwork has now been visually inspected from the actual binaries on `main`. This audit is an asset finding, not a production promotion.

### 1.jpg — current player source

`public/assets/wardrobe/incoming/1.jpg` is a labelled 8×4 contact sheet containing 32 source cells. The visible authored content is:

- frames 0–3: DOWN, DOWN-RIGHT, RIGHT, UP-RIGHT idle/directional poses;
- frames 4–7: four RUN poses, all authored as a right-facing movement sequence;
- frame 8: LEFT;
- frames 9–10: alternate DOWN and LEFT poses;
- frames 11–15: AIM/READY, SHOOT+RECOIL, READY, MUZZLE FLASH, RECOIL;
- frames 16–18: HIT, HEADSHOT, and an additional standing/weapon pose;
- frames 19–23: DEATH / ELIMINATED sequence;
- frames 24–27: DODGE sequence;
- frames 28–31: RESPAWN sequence.

The source therefore already contains useful player artwork, but it does **not** contain a complete four-direction walking set. In particular, there is no dedicated pure-UP walk sequence, no dedicated pure-DOWN walk sequence, and no dedicated pure-LEFT walk sequence. The four RUN frames are a right-facing sequence that can be horizontally mirrored for LEFT, but that does not create genuine front/back walking artwork. The source also does not provide a full set of authored diagonal walking frames.

### og.jpg — reference source

`public/assets/wardrobe/incoming/og.jpg` is also an 8×4, 32-cell source/reference sheet. It provides broader directional material than `1.jpg`, including front/down, back/up, left and right presentation and multiple WALK sequences. It is useful as visual reference for the same generated operator, but it is **not a second production player** and its weapon/arms are baked into the artwork.

### Current conclusion

Do **not** generate another whole character yet. The existing source material is sufficient to establish the character's visual identity, but the exact Shooter Trigger directional movement contract exposes a real artwork gap: the final generated player needs genuine directional walking coverage, especially UP/DOWN/LEFT, rather than relying on one right-facing RUN sequence and flips.

The next asset decision must therefore be made from this audit:

1. preserve the existing usable 1.jpg artwork;
2. use og.jpg as visual reference where it supplies missing directional/body information;
3. if additional artwork is required, ask Gemini for only the specific missing body frames/sequences, not a new character/system;
4. keep the authored weapon/arms out of the production body layer where possible, because Shooter Trigger's authoritative arms/weapon/muzzle/aim system must remain separate;
5. run any new frames through the existing clean extraction/normalization pipeline and visually compare them against the Arena reference before promotion.

The Wardrobe generated-player work remains isolated from Shooter Trigger combat, projectile, collision, AI and Golden Playthrough logic.

## Wardrobe — Generated Player Visual Isolation — September 29, 2026

- The generated 1.jpg player is the Wardrobe player being tested for Shooter-style movement, aiming and firing.
- The procedural geometric Arena reference remains a selectable Wardrobe reference character. It is the mechanical/presentation reference for movement, aim and shooting.
- When the generated player is selected, its authored artwork is the only visible character artwork. Do not render the geometric Arena body, arms, rifle or muzzle as an overlay on it.
- Generated movement, aim and firing behavior stays in Wardrobe; Shooter Trigger combat, projectile, collision, AI and Golden Playthrough code remain isolated.

## Wardrobe — Bronze Visual Baseline Lock — September 29, 2026

The current Wardrobe Player Lab screenshots are the **bronze baseline** for visual comparison. Do not treat the current generated-player presentation as finished, and do not change it unless the owner explicitly specifies a new visual change.

Figma visual reference:
- File: `7e8DUuQZ4Vj72UaLqV43FV`
- Reference-copy screenshot node: `35:4`
- Generated-authoritative screenshot node: `35:7`
- The two screenshots were inspected directly from the Figma file on September 29, 2026.

### Confirmed visual issue

The two screenshots show a real presentation difference that must remain recorded rather than being guessed away:

- **Reference copy (35:4):** the green-helmeted character's rifle/arms are visually integrated with the body and point up/right. The weapon reads as part of the character silhouette.
- **Generated authoritative copy (35:7):** the dark tactical character's body is upright, while the rifle/forearm presentation is visibly detached and sits down/right of the body. It reads as a floating/separated weapon rather than a naturally held rifle.
- Therefore, the generated character's current weapon/arm relationship is **not visually equivalent to the reference presentation**.
- This is a visual baseline finding, not permission to immediately fix it.

### Bronze lock rules

Until the owner explicitly requests the next visual change:
- Preserve the current Wardrobe presentation as the rollback/checkpoint baseline.
- Do not alter character scale, body pose, weapon position, arm position, aim vector, muzzle, extraction, animation mapping, or overlay visibility merely because this defect is known.
- Do not stack speculative fixes.
- Any future character/weapon visual change must be isolated, inspected against this bronze baseline, and explicitly verified before it becomes the next checkpoint.
- If a proposed fix produces an unexpected visual result: **STOP → inspect the actual rendered result → then act**.
- The current known floating/detached generated weapon is part of the baseline and must not be silently "fixed" as a side effect of unrelated work.

This baseline supersedes any assumption that the generated weapon/forearms are currently visually correct. It does not change Shooters Trigger combat, collision, projectile, AI, or Golden Playthrough behavior.



## Wardrobe — Bronze Baseline Corrected Weapon-Rig Checkpoint — September 29, 2026

The bronze screenshot lock identified a real generated-player presentation defect: the generated authoritative player was using the baked 1.jpg rifle presentation, which visibly separated the rifle/forearm from the dark tactical body.

The corrective implementation is now explicit:

- Wardrobe uses the existing production-candidate v2 pipeline from `public/assets/wardrobe/generated-v2/`.
- The generated player body comes from `player-body-atlas.png`.
- Arms, weapon and muzzle are separate transparent layers.
- The extracted weapon is anchored from its grip to the generated player's hand position rather than from the transparent layer center.
- Weapon display scale is normalized to the Arena reference weapon length.
- Muzzle and projectile origin use the same physical attachment point.
- The procedural geometric Arena arms/weapon/muzzle are hidden whenever the generated player is selected.
- Body facing remains independent from aim; the weapon rig rotates from the aim vector.
- Shooter Trigger combat, projectile, collision, AI and Golden Playthrough systems remain untouched.

This supersedes the bronze-baseline statement that the detached generated rifle is an unresolved presentation defect. The screenshot remains the comparison reference; the implementation target is now the corrected separated v2 rig.

Verification rule for this checkpoint:
- production build must pass;
- Wardrobe generated player must be visually inspected on the field;
- idle, aim-left/right, fire and movement must show one attached weapon with no duplicate geometric gun;
- if the rendered weapon is still detached, STOP and inspect the actual v2 layer bounds/attachment before changing offsets again.


## Wardrobe — Generated v2 Deep Rig Audit — September 29, 2026

The September 29 bronze-corrected deployment was inspected against the actual main source, generated-v2 manifest, extraction script, Wardrobe Phaser scene, package dependency versions, and the current Phaser transform model. This audit is the authoritative follow-up to the Bronze Baseline Corrected Weapon-Rig Checkpoint.

### What is confirmed

- The repository uses Phaser ^4.2.1.
- public/assets/wardrobe/generated-v2/ contains player-body-atlas.png, player-arms.png, player-weapon.png, player-muzzle.png and manifest.json.
- Wardrobe loads the four generated-v2 layers as separate Phaser textures.
- All four layers are children of the same player Container.
- The procedural geometric Arena arms/weapon/muzzle are explicitly hidden when the generated player is selected.
- The generated body remains unrotated while the independent aim vector drives the weapon presentation.
- The generated body atlas is a real RGBA spritesheet and Wardrobe measures its alpha bounds to establish visible-height/grounding scale.
- The current production checkpoint therefore has the correct high-level architecture: body artwork is separated from the independently aimed weapon presentation.

### Critical findings from the implementation audit

The current v2 rig is not yet a true data-driven attachment rig. It is a separated-layer rig with several empirically chosen constants:

- generated arms position: (-7 * bodyScale, -40 * bodyScale);
- generated weapon hand position: (7 * bodyScale, shoulderY + 3 * bodyScale);
- weapon origin: (0.22, 0.52);
- weapon display scale: 50 / 234;
- muzzle distance: 39;
- projectile origin duplicates the same hardcoded 39-pixel relationship instead of deriving its position from the rendered muzzle layer;
- the v2 manifest contains layer names and source/grid information but contains no grip/pivot/muzzle attachment metadata;
- the extraction script crops the arms/weapon/muzzle regions from the source sheet but does not calculate or persist physical attachment points for those layers.

This distinction matters. Phaser's origin is the point around which a Game Object is positioned and rotated, and Phaser supports custom origins/display origins and custom frame pivots. Containers make child positions relative to the player root and propagate parent transforms. The correct long-term solution is therefore to encode the artwork's actual attachment contract rather than accumulating scene-specific offsets.

### Asset-source finding

The checked-in v2 manifest currently identifies its source as public/assets/wardrobe/incoming/2.jpg while the broader Wardrobe history previously described 1.jpg / og.jpg as the authoritative generated source pair. This must not be silently normalized by assumption. Before another artwork extraction or Gemini generation pass, inspect the actual incoming/2.jpg provenance and compare it with 1.jpg/og.jpg. The v2 asset pipeline currently derives its 8x4 grid from 2.jpg, with 176x192 cells.

### Correct next technical target

Do not solve the remaining visual problem by repeatedly changing 7, -40, 3, 0.22, 0.52, 50 / 234, or 39 in isolation.

The next rig pass should establish one explicit artwork attachment definition, including:
- player/root anchor;
- body hand/shoulder attachment point;
- arms attachment point;
- weapon grip point;
- weapon muzzle point;
- weapon display scale;
- optional left/right mirror rules.

The weapon sprite should rotate around its actual grip attachment, and the muzzle position used for both muzzle rendering and projectile spawning should be derived from the same weapon-rig transform. A future character should be able to supply a different attachment definition without changing Wardrobe gameplay code.

### Reusable-character goal

Wardrobe is being developed as a character-production laboratory, not a one-off player fix.

The desired contract is:
Character Definition -> Body + Arms + Weapon + Muzzle + Attachment Data -> common Phaser rig

A new character should therefore require new artwork and attachment metadata, not another custom weapon implementation.

Do not generate a new whole character merely to compensate for this rigging issue. Preserve the current accepted character identity and improve the reusable rig first. If additional Gemini artwork is later required, request only the missing directional/body frames identified by the existing asset audit.

### Verification boundary

This audit does not promote the current v2 artwork to Silver. It records the implementation truth discovered after the Bronze checkpoint.

Before the next visual checkpoint:
1. inspect the actual v2 layer artwork/bounds and confirm grip/muzzle locations;
2. reconcile the 2.jpg source reference against the Wardrobe source history;
3. implement one explicit attachment contract;
4. derive rendered muzzle and projectile origin from that contract;
5. visually verify idle, left/right aim, firing and movement in Wardrobe;
6. verify no geometric duplicate weapon appears;
7. run TypeScript/Vite build and Wardrobe asset workflow;
8. verify Shooters Trigger combat/AI/projectile/collision files remain untouched.

Unexpected visual result remains: STOP -> inspect the actual rendered result and asset geometry -> then act.


---

## Wardrobe v2 attachment-contract checkpoint — 2026-09-29

The v2 generated-player rig has now moved from scene-level weapon constants to an asset-pipeline attachment contract.

### Reconciliation

- The checked-in v2 extraction source is public/assets/wardrobe/incoming/2.jpg.
- 1.jpg and og.jpg remain present historical/source assets, but they are not the source named by the v2 extraction manifest.
- Wardrobe UI/source labeling has been corrected to identify 2.jpg as the v2 authoritative source instead of claiming 1.jpg + og.jpg.
- The generated v2 weapon asset is 234×118 RGBA; the muzzle layer is 66×49 RGBA; the arms layer is 92×103 RGBA.
- The v2 extraction pipeline now persists attachment geometry in generated-v2/manifest.json.
- The weapon grip is represented in source pixels and converted to Phaser's normalized origin at runtime.
- The weapon muzzle is represented in the same source-pixel coordinate system, so muzzle presentation and projectile spawning derive from the same attachment transform.
- Body/arms and body/weapon anchor coordinates are also stored in the contract rather than duplicated inside the scene.

### Runtime contract

WardrobeLabScene now loads generated-v2/manifest.json and derives:

1. weapon display scale from source width + contract display width;
2. weapon origin from the source-pixel grip;
3. muzzle position from the source-pixel grip→muzzle vector rotated by the live aim angle;
4. projectile origin from the same muzzle transform.

The generated player still uses the separated body/arms/weapon/muzzle layers and the geometric Arena weapon remains hidden for that player.

### Verification boundary

The next user QA checkpoint is visual, not speculative:

- idle generated character;
- aim right;
- aim left;
- fire right;
- fire left;
- movement while aiming;
- confirm the hand/grip is visually connected;
- confirm the muzzle sits at the weapon's actual front;
- confirm there is no floating weapon, floating muzzle, or duplicate geometric weapon.

If any of those is wrong: STOP → inspect the rendered asset geometry and contract values → correct the contract/asset pipeline, not the combat engine.

Do not promote the Wardrobe rig to the next baseline until this visual QA passes.

## Shooters Trigger — Home Field as the Arena Launchpad — September 29, 2026

The Home Field is now the **staging version of the same physical world used by the Arena**, rather than a separate lobby environment.

### World foundation

- Home Field uses the Arena's established **2400×1400 world scale, ground treatment, lane bands, trees, bunkers and tire-stack obstacle vocabulary**.
- Movement in Home Field respects the same major physical obstacles used by Arena. The player cannot simply walk through bunkers, trees or tire stacks.
- The Home Field player uses the **exact Arena fighter geometric body construction and walking poses**, but is deliberately **unarmed**. This is the same visual construction already used by the Arena fighter and the Training Camp fighter.
- Do not hand-recreate or approximate a separate lobby character. Home Field must reuse the Arena geometry exactly at the shape/pose level; only combat-specific arms/weapon presentation is omitted.
- This exact visual parity is the bridge toward the future Wardrobe character system.
- Home Field is staging/base space; it does not inherit Arena combat, projectiles, damage or AI.

### Physical launchpad

The field now communicates four destinations through the physical environment:

1. **TRAINING CAMP** — movement/evasion and shooting preparation.
2. **ARMORY & OUTFITTER** — equipment and preparation.
3. **OFFLINE ARENA** — the existing AI first-to-3 Arena.
4. **ONLINE ARENA** — the future two-human first-to-3 Arena using the same battlefield.

The Online Arena is a real physical destination now so the world already communicates the intended future game structure. Until the realtime layer is implemented, entering it shows a truthful preparation message rather than pretending that online combat exists.

### First-time wayfinding

- A new player receives a temporary **FIELD GUIDE** recommendation and directional cue.
- Guidance follows the physical world rather than replacing it with a menu.
- The first-time route is:
  **TRAINING CAMP → ARMORY → OFFLINE ARENA → ONLINE ARENA**.
- Visiting a destination records that the player has discovered it locally; once all four are discovered, the temporary guide disappears.
- This guidance is onboarding only. It is not a quest gate, difficulty gate or permanent floating marker system.
- The player remains free to walk anywhere and can revisit any destination according to the existing open-order rules.

### Character / Wardrobe bridge

Home Field's unarmed character intentionally shares the Arena fighter's geometric proportions and walking treatment. This gives the future Wardrobe work one consistent base character to replace or skin rather than requiring separate lobby and combat rigs.

Wardrobe remains a visual-development lab. Do not move Wardrobe-specific assets or rig logic into Home Field until the actual attachment/character contract is ready.

### Online Arena foundation

The Home Field's Online Arena destination is preparation for the next implementation checkpoint:

**two devices → private two-player room → same Arena field → human opponent replaces AI → first to 3**

The online layer should preserve the offline Arena as the reference implementation. Current Phaser/Colyseus guidance supports the required architecture: server-authoritative fixed-timestep simulation, client prediction/reconciliation for the local player, and interpolation/smoothing for the remote player. citeturn0search0turn0search2turn0search6

Do not replace the current Arena with a network-only implementation. Build the online opponent path beside the offline reference first.

### Acceptance

The Home Field checkpoint is accepted when a phone playtest can confirm:

1. the player arrives unarmed;
2. the character visually belongs to the same world as Arena;
3. the ground, bunkers, trees and tire stacks read as the same physical battlefield vocabulary;
4. major obstacles block walking rather than being decorative only;
5. Training Camp, Armory, Offline Arena and Online Arena are understandable as physical destinations;
6. first-time guidance helps without becoming a permanent HUD/navigation system;
7. Offline Arena still opens the existing combat scene and is unchanged;
8. Online Arena truthfully presents the future 1v1 direction without claiming live networking.

The product principle is:

**HOME FIELD = THE WORLD'S LAUNCHPAD.  
ARENA = THE COMBAT REFERENCE.  
ONLINE ARENA = THE SAME COMBAT WORLD WITH A HUMAN ON THE OTHER END.**



## Wardrobe — Integrated Combat Silhouette Correction — September 29, 2026

The previous v2 implementation separated the body, arms and gun at the asset-pipeline level, but that construction produced the wrong visual result: the body already contained authored anatomy while a separate extracted arm was rendered over it, creating the extra-arm / floating-gun effect identified during visual QA.

The visual contract is now explicit:

- 2.jpg remains the movement/body source.
- 1.jpg supplies the authored AIM / SHOOT combat frames because those frames contain the character, arms/hands and gun as one connected silhouette.
- Wardrobe renders those combat frames as one Phaser sprite.
- The extracted arms, gun and muzzle crops remain audit outputs only; they are not runtime overlays for the generated player.
- Do not return to grip-coordinate tuning to disguise duplicate anatomy.
- Projectile spawning remains gameplay logic and uses an origin near the visible integrated muzzle; Shooters Trigger combat/collision systems remain untouched.

Acceptance target: one character -> one natural arm/hand -> one gun held by that hand.

If the next rendered result is still detached, STOP and inspect the authored combat frame itself before changing offsets or resurrecting the separated-layer rig.


### Verification note — integrated combat atlas

The generated-v2 asset workflow successfully produced `player-combat-atlas.png` from the existing 1.jpg authored combat frames. The current main checkpoint contains that atlas and the Wardrobe scene consumes it as a single sprite. The earlier asset-workflow push rejection was a concurrent-main race; the workflow now has a branch-scoped concurrency group so generated asset commits cannot race each other.


## Wardrobe Generated Player — Character Pipeline Contract (2026-09-30)

The generated Shooters Trigger player is a single character presentation system, not a collection of interchangeable full-body poses.

### Current authoritative assets
- 3.jpg is the authoritative generated movement/body source: 8 columns × 4 rows, 172×192 cells.
- 1.jpg is the authoritative authored combat reference for natural arms, hands and rifle presentation.
- public/assets/wardrobe/generated-v2/manifest.json is the runtime contract and must agree with the source dimensions.
- Extracted arms/weapon/muzzle files are audit/reference outputs unless the implementation explicitly proves that they preserve natural anatomy.

### Required visual architecture
- Movement owns the lower-body direction: DOWN / UP / LEFT / RIGHT from 3.jpg.
- Aim owns the upper-body/weapon presentation.
- Movement and aim must not be represented by swapping the whole character between a walking body and a baked standing combat silhouette during normal gameplay.
- The player must be able to move in one cardinal direction while aiming independently.
- The feet/ground anchor must remain stable across movement, idle, aim and fire states.
- Projectile origin must follow the authoritative weapon/muzzle transform used by the rendered character.
- Do not compensate for a wrong frame size, wrong origin or wrong artwork with arbitrary per-state offsets. Fix the source/loader/rig contract first.

### Implementation order
1. Keep the 3.jpg frame contract exact at 172×192 everywhere.
2. Stabilize the four-direction movement body and its foot anchor.
3. Build aim/fire presentation as an upper-body/weapon layer over the movement body where the artwork permits; do not duplicate authored arms/hands.
4. Keep 1.jpg integrated combat frames as the visual reference/fallback for states that cannot yet be decomposed cleanly.
5. Do not generate another replacement character merely to solve an assembly/rig problem.
6. Verify Wardrobe in-browser after implementation, then build and checkpoint main.

### Acceptance
A Wardrobe checkpoint is not complete merely because TypeScript/build passes. Verify:
- four-way movement does not crop or drift frames;
- idle/walk feet stay grounded;
- movement can continue while aim is active;
- aim direction can differ from movement direction;
- fire/muzzle/projectile origin agree;
- the character does not visibly double-arm or float a weapon;
- the existing Wardrobe target/combat test still works;
- Hall and unrelated game flows remain untouched.


### Wardrobe Generated Player — Freeze Fix Contract (2026-09-30)

The generated-player manifest has two distinct contracts:
- `combat` is a top-level manifest section containing the 176×192 authored `1.jpg` combat atlas contract.
- `rig` contains body/weapon anchor metadata only.

Runtime code must not read `manifest.rig.combat`. A malformed TypeScript shape can compile while still producing an undefined runtime object when the JSON shape differs.

For Phaser 4:
- `setFrame(frame, false, false)` is preferred for the generated combat overlay after its scale/origin have been established, because Phaser 4's `setFrame` updates size and origin by default.
- Combat cropping must remain inside the 176×192 frame. Phaser crop coordinates are frame-local and may not exceed the frame bounds.
- The movement body remains authoritative. The combat overlay is optional presentation only and must never be required for movement to continue.
- A transition/touch event must not be allowed to turn an invalid combat manifest into a movement-loop exception.

If the Wardrobe lab freezes when movement begins, inspect for runtime exceptions first—especially the generated combat manifest contract and any overlay method reached from `update()`—before changing sprite artwork or movement physics.

## Wardrobe / Generated Player — Current Art Contract

The Wardrobe generated player is a visual implementation of the existing Shooters Trigger Arena mechanics, not a second combat system.

### Current authoritative artwork

- 3.jpg / player-body-atlas.png is the authoritative generated movement body: 32 authored frames, 8 frames each for DOWN / UP / RIGHT / LEFT.
- 1.jpg / player-combat-atlas.png is an integrated combat silhouette with authored aim/fire/recoil frames. It is usable only as a horizontal presentation layer after a controlled crop; it must not be continuously rotated as if it were a clean weapon sprite.
- player-arms.png, player-weapon.png, and player-muzzle.png remain audit outputs from the earlier extraction. Do not render them as independent rotating runtime layers unless their source is re-authored into true per-frame transparent layers.
- The Arena geometric rig remains the mechanical reference for projectile origin, movement timing, aim, and combat resolution.

### Current generated-player contract

- Movement remains driven by 3.jpg.
- Aim remains an independent vector.
- Projectile origin follows the Arena 42px aim-vector muzzle contract.
- Projectile speed/lifetime remain 520 / 1100ms.
- Swept collision and weapon → head → body → scrape ordering remain authoritative.
- The integrated 1.jpg combat artwork may appear for compatible horizontal aim only; LEFT uses a mirror, while arbitrary vertical/diagonal aim does not rotate the integrated artwork.
- Do not solve missing artwork by inventing world-space offsets or continuously rotating an integrated full-character crop.
- The next artwork pass should supply the missing independent upper-body/weapon directional layers rather than replacing the working body atlas.

### Wardrobe verification rule

After each generated-art change, verify on a real phone:
1. move in all four authored body directions;
2. aim/fire left and right;
3. aim/fire up and down;
4. move one direction while firing another direction;
5. confirm the projectile direction and visual weapon direction agree;
6. confirm no duplicate/spinning character layer appears;
7. confirm Arena reference still matches its established mechanical contract.

Unexpected visual result = STOP → inspect the actual asset/frame/crop/transform before changing mechanics.


## Wardrobe / Generated Player — Layered Combat Rig Checkpoint

- The generated body atlas remains authoritative for movement: `3.jpg` -> `public/assets/wardrobe/generated-v2/player-body-atlas.png`, 8 columns x 4 rows, 172x192 cells, 32 body frames.
- The generated v2 manifest's `arms`, `weapon`, and `muzzle` files are transparent extracted layers with explicit source dimensions and attachment geometry. They are now valid runtime artwork, not merely audit outputs.
- Runtime generated combat architecture is: **3.jpg body + transparent arms + transparent weapon + transparent muzzle**. These children live in the same Phaser Container as the body, so their local transforms follow the player while their aim rig rotates independently.
- Manifest anchors are authoritative: body arms anchor (-7,-40), weapon grip anchor (7,-37), weapon grip (24.2,75.92) and muzzle (110,75.92) in weapon source pixels. Weapon display width is 50px, so the runtime weapon scale derives from the manifest rather than arbitrary offsets.
- The projectile contract remains Arena-compatible but now shares the generated rig's exact muzzle attachment: projectile speed 520, lifetime 1100ms, swept collision and Arena hit ordering remain authoritative. Do not reintroduce a fixed 42px center-origin for generated shots.
- `1.jpg` / `player-combat-atlas.png` remains valuable authored combat reference artwork, but the integrated silhouette must not be cropped and continuously rotated as a substitute for independent layers. It can be revisited later for precomposed directional states if inspection proves a frame safe.
- Arena geometric arms/weapon/muzzle remain the mechanical and visual fallback/reference for the Arena character only. Do not render Arena geometry simultaneously with generated transparent combat layers.
- Phaser Containers are appropriate for this composition because child positions are relative to the player and parent transforms propagate to children. Keep the hierarchy shallow for mobile performance.
- If additional generated combat states are needed, prefer adding/authoring independent transparent directional layers or precomposed atlas frames. Do not compensate for missing artwork with random world-space offsets, enlarged hitboxes, or arbitrary rotation of integrated full-character artwork.
- Generated body animation rejects empty atlas frames at runtime so an authored blank cell cannot make the player disappear. While stationary, the body follows the dominant aim axis; while moving, body direction remains movement-driven so move-vs-fire can stay independent. Verification must cover generated DOWN/UP/LEFT/RIGHT movement, diagonal movement, stationary cardinal/diagonal aim, move one direction while firing another, visible muzzle vs projectile origin, no duplicate/split body, no spinning/detached weapon, and Arena reference unchanged.
- Unexpected result = **STOP -> inspect the actual frame/layer/anchor/transform -> then change one controlled thing**.


## Wardrobe / Generated Player — Shooting Visual Checkpoint

- Movement is locked: 3.jpg / player-body-atlas.png remains the authoritative generated player body and current directional movement behavior is preserved.
- Shooting presentation: 3.jpg is an armed movement atlas (embeddedWeapon: true), so it is the single visible generated-player weapon presentation. Do not render player-arms.png or player-weapon.png over the body at runtime; those extracted layers remain audit/reference assets.
- Phaser/Arena contract: generated shots use the same simple Arena muzzle geometry: projectile origin is exactly 42px from the player body along the aim vector, with the generated muzzle flash using that same local point. No independently rotated full-character combat overlay is used.
- Aim while moving: when the generated player is aiming/firing, its four-direction body animation follows the aim direction rather than adding a second rotating weapon/body copy. Movement animation continues underneath that directional choice.
- Do not regress: no duplicate player, spinning combat copy, detached weapon, enlarged hitboxes, or changed Arena combat mechanics. If shooting visuals fail again, inspect the generated body + aim-direction contract first rather than adding another full-character overlay.

## Gemini Artwork Generation Protocol — Text-Only Briefs

When requesting new artwork from Gemini, assume **Gemini does not have access to the repository, the existing images, the local Downloads folder, or the user's previous image-generation conversations**.

Therefore, never write a Gemini prompt that says or implies:
- "use the image I uploaded";
- "look at 3.jpg";
- "match the attached image";
- "inspect the existing atlas";
- "use the repository asset";
- "continue from the previous generated image";
- or any other instruction that requires Gemini to see an asset it has not actually been given.

The user should not have to repeatedly upload project artwork just so Gemini can understand the task.

### Required Gemini prompt method

Every new Gemini artwork prompt must be **self-contained and text-only**.

The prompt must explicitly describe, as applicable:

1. **Character identity**
   - who/what the character is;
   - body type/proportions;
   - clothing;
   - colours;
   - hairstyle/headwear;
   - weapon/equipment;
   - overall art style.

2. **Camera and game context**
   - top-down / side / isometric / etc.;
   - mobile/game scale;
   - intended Phaser/game use;
   - required silhouette/readability.

3. **Existing artwork that must be preserved**
   - describe the established character rather than referring to an unseen image;
   - explicitly state what must NOT change;
   - distinguish completion of the existing character from creation of a replacement character.

4. **Exact technical layout**
   - atlas dimensions;
   - frame dimensions;
   - rows/columns;
   - frame counts;
   - exact direction order;
   - animation order;
   - transparent-layer requirements.

5. **Runtime architecture**
   - explain which artwork belongs to the body;
   - explain which artwork is an independent arms/weapon/muzzle layer;
   - explain how movement and aiming are independent;
   - explain any required attachment/grip/muzzle relationship.

6. **Deliverables**
   - state exactly what Gemini must produce;
   - separate body, weapon, arms, muzzle, fire/recoil assets when required;
   - require transparent backgrounds for independent layers.

7. **Negative constraints**
   - explicitly prohibit duplicate bodies;
   - prohibit floating weapons;
   - prohibit redesigned characters;
   - prohibit unwanted backgrounds/effects;
   - prohibit missing directions;
   - prohibit incompatible art structures.

8. **Acceptance checklist**
   - state how we will judge whether the generated artwork is complete;
   - include all required directions and frames;
   - include attachment consistency and mobile readability.

### Current Shooters Trigger generated-character example

For the current generated Shooters Trigger character, the known text specification is:

- adult Black African male;
- grounded athletic recreational-paintball/tactical-outdoor appearance;
- dark green tactical/outdoor clothing;
- dark trousers and sturdy dark boots;
- dark cap or short dark hair;
- compact recreational paintball marker;
- polished readable top-down game-sprite style;
- mobile-first readability;
- four-direction body movement;
- eight-frame walking cycle per body direction;
- body atlas: 8 columns × 4 rows, 172×192 pixels per frame, 32 frames;
- body directions: DOWN, UP, RIGHT, LEFT;
- independent eight-direction weapon aiming: DOWN, DOWN-RIGHT, RIGHT, UP-RIGHT, UP, UP-LEFT, LEFT, DOWN-LEFT;
- separate transparent arms/hands + weapon aiming artwork;
- separate transparent muzzle/fire artwork where useful;
- no second body in the weapon layer;
- hands must visibly grip the same weapon;
- weapon grip and muzzle must remain spatially stable between directional poses;
- the muzzle is the visible projectile-origin point;
- movement direction and weapon aim direction must be independently usable;
- the character must be able to walk one direction while aiming/firing another;
- preserve the established character identity rather than inventing a replacement.

The current generated body already has four authored movement directions. The missing visual capability is **independent diagonal/360-degree weapon aiming**, not permission to redesign the character.

### Prompt-writing rule

Do not make the user translate project terminology into an image-generation prompt.

ChatGPT is responsible for converting the inspected project state into a complete Gemini-ready text specification.

Before producing the prompt, inspect the actual repository/assets/AGENTS.md and resolve:
- what already exists;
- what is missing;
- what must remain unchanged;
- exact dimensions and frame ordering;
- whether a new layer, atlas, or complete replacement is actually required.

Then give Gemini one self-contained prompt that can be pasted directly into a fresh Gemini session with **zero project files attached**.

If the generated result requires multiple assets, describe every asset and its relationship in the same prompt.

### Do not repeatedly remove useful Wardrobe test characters

Wardrobe is also a visual comparison/testing lab. Existing selectable characters are useful because they let the product owner compare movement, aiming, firing, scaling and controls against different sprite constructions.

Do not remove the existing Wardrobe character choices merely because the generated character is being developed.

If mobile performance requires a reduced preload set, treat that as a separate, explicitly verified performance decision. The comparison roster should be restored when the performance constraint is no longer necessary.



## Wardrobe — Reusable Character Production Pipeline (2026-10-01)

Wardrobe is now treated as the **character asset proving ground** for Shooters Trigger. The objective is not to rewrite Phaser combat for every generated character. The objective is:

```
GEMINI ART
   ↓
STRUCTURAL INSPECTION
   ↓
NORMALISE / EXTRACT
   ↓
CHARACTER MANIFEST
   ↓
WARDROBE VISUAL LAB
   ↓
PHASER CHARACTER ADAPTER
   ↓
ONLY THEN → SHOOTERS TRIGGER
```

### Source-of-truth separation

**Gameplay truth**
- Arena movement, aim vectors, fire timing, projectile speed/lifetime, collision and hit ordering remain authoritative.
- Generated artwork must adapt to that contract.
- Never change gameplay mechanics to compensate for a bad sprite sheet, wrong pivot, missing frame or bad crop.

**Artwork truth**
- The generated asset determines what can be rendered cleanly.
- A contact sheet is not automatically a rig.
- Separate layers are only valid when the artwork was actually authored as independent layers.
- An integrated full-character combat frame must not be cropped and continuously rotated as though it were a clean weapon/arm sprite.

### Canonical generated-character contract

Every future generated character must declare a machine-readable manifest covering:
- source image(s);
- exact atlas dimensions and cell dimensions;
- body frame groups and direction order;
- animation frame counts;
- combat/aim frame groups, if supplied;
- whether arms/weapon/muzzle are truly independent;
- stable ground/feet anchor;
- body anchor for upper-body attachments;
- weapon grip anchor;
- visible muzzle/projectile-origin anchor;
- intended display scale;
- fallback states where artwork is not available.

Runtime code must consume this manifest instead of embedding character-specific pixel coordinates in gameplay logic.

### 3.jpg current baseline

The current known-good generated movement baseline remains:
- source: `3.jpg`;
- 8 columns × 4 rows;
- 172 × 192 cells;
- 32 body frames;
- DOWN / UP / RIGHT / LEFT movement coverage;
- armed movement presentation remains the current visual baseline.

Do not replace this baseline merely because a newer generated sheet exists.

### 4.jpg candidate structure

The inspected 4.jpg candidate is **not the same grid as 3.jpg**:
- source size: 1408 × 768;
- 8 columns × 6 rows;
- 176 × 128 cells;
- rows 0–3: 32 body frames;
- rows 4–5: 16 isolated arms/paintball-marker frames.

The 16 lower-row frames must **not** be assumed to be 16 aim sectors. Their semantic ordering must be established from the actual artwork before runtime mapping. The previous attempt failed because the isolated artwork was treated as something Phaser could simply rotate continuously; technical transform support does not make arbitrary pixel art visually correct.

For 4.jpg the correct first question is:

> Are the 16 isolated frames authored as directional aim poses, animation phases, or another sequence?

Only after that is known may they be mapped to discrete aim sectors or another presentation strategy.

### Phaser rig rule

Use a shallow Phaser `Container` when independent artwork genuinely exists:

```
Character
├── BODY
├── ARMS
├── WEAPON
└── MUZZLE
```

Child transforms are local to the character. The body remains movement-facing/grounded while the combat presentation follows the independent aim contract.

For pixel-art characters:
- gameplay aim may remain a continuous vector;
- visual aim should normally use authored discrete sectors when the artwork provides discrete directional poses;
- continuous rotation is appropriate only for artwork explicitly authored to support it;
- weapon grip and muzzle are attachment points, not arbitrary world-space offsets;
- projectile origin must equal the rendered muzzle transform;
- recoil must move the weapon along its local barrel axis.

Phaser supports fixed-cell sprite sheets, per-sprite origins and Containers, but those APIs do not solve incorrect artwork or incorrect pivots. See the official Phaser documentation when implementing loader/origin/container behavior.

### Character compiler / validator gate

Before a generated character is allowed into Shooter Trigger, the asset pipeline must answer automatically:
1. Is the source image the declared size?
2. Does the declared grid divide it exactly?
3. Are the frame dimensions correct?
4. Are the expected body/combat frame counts present?
5. Are output PNGs actually transparent where transparency is required?
6. Do body frames have a stable visible-height range?
7. Do body frames have a stable feet/ground baseline?
8. Are independent layers actually separate rather than containing a second body?
9. Are grip and muzzle anchors present?
10. Does the manifest match the generated files?
11. Which requirements are direct artwork, reconstructed artwork, safe mirroring, or unavailable?

A structural pass does **not** certify visual quality. Wardrobe browser QA remains mandatory.

### Wardrobe acceptance matrix

Every candidate must be tested before production integration:

**Movement**
- DOWN / UP / LEFT / RIGHT;
- diagonal movement;
- idle → walk transitions;
- feet remain grounded.

**Aim**
- stationary cardinal aim;
- stationary diagonal aim;
- movement direction different from aim direction;
- no body rotation caused by aim.

**Fire**
- repeated fire;
- weapon direction agrees with projectile direction;
- visible muzzle agrees with projectile origin;
- recoil follows barrel direction;
- no duplicate body, extra arm, floating weapon or spinning integrated silhouette.

**Mobile**
- touch movement;
- drag-to-aim;
- hold-fire;
- resize/orientation;
- no keyboard dependency.

**Regression**
- Arena geometric reference remains unchanged;
- Hall remains unchanged;
- existing Wardrobe comparison characters remain available unless a separately verified performance decision requires otherwise.

### Fast future-character workflow

For each new character:
1. Put the source artwork in the incoming asset area.
2. Inspect dimensions/grid/frame semantics before writing Phaser code.
3. Generate/normalise transparent assets.
4. Generate the manifest.
5. Run the structural validator.
6. Load the character in Wardrobe only.
7. Pass the full movement/aim/fire/mobile matrix.
8. Only then integrate the character into Shooter Trigger.
9. If artwork fails, fix the artwork/manifest/adapter—not Arena mechanics.

**One character = one manifest + one adapter configuration.**

The next character should require data changes and asset preparation, not a new combat implementation.

### Recovery rule for generated artwork

If a generated character looks wrong:
**STOP → identify the exact frame/layer/pivot/anchor that is wrong → inspect the source artwork → correct the asset contract → retest.**

Do not respond to visual failures by stacking another sprite, adding random offsets, enlarging hitboxes, continuously rotating an integrated character crop, or changing Arena mechanics.


## Wardrobe / 4.jpg Exact Cell Contract — 2026-10-01

The archived 4.jpg was inspected at pixel level, not by trusting the generator description.

### Exact source geometry

- 1408 × 768 pixels
- 8 columns × 6 rows
- every cell is exactly 176 × 128
- cells 0–31 are BODY
- cells 32–47 are isolated ARMS + paintball-marker artwork

### BODY semantic layout

The 32 body cells are four directional groups of eight animation frames:

- DOWN: 0,1,2,3,16,17,18,19
- UP: 4,5,6,7,20,21,22,23
- RIGHT: 8–15
- LEFT: 24–31

Rows 0 and 2 each contain four DOWN/front frames followed by four UP/back frames. Row 1 is the eight-frame RIGHT walking sequence. Row 3 is the eight-frame LEFT walking sequence.

This is a materially better contract than the previous assumption that each complete row represented one direction.

### Lower 16 frames: exact conclusion

The lower 16 cells are **not 16 aim sectors**.

- row 4 / frames 32–39 = eight isolated arms + marker poses in the right-side presentation family;
- row 5 / frames 40–47 = eight isolated arms + marker poses in the left-side presentation family;
- barrel directions repeat within each row;
- the frames are not ordered monotonically by angle;
- there is no verified common grip pivot/muzzle anchor shared by all 16 frames.

Therefore they are classified as **combat audit artwork**, not a runtime aim atlas.

Do not continuously rotate these raster frames. Phaser can rotate Game Objects and Containers, but the source artwork does not provide the semantic/pivot contract required to make arbitrary rotation visually correct. See the Phaser Texture/Frame, Container and Origin documentation when changing this contract.

### 4.jpg runtime rule

4.jpg body artwork is approved for Wardrobe movement testing.

4.jpg lower combat artwork is displayed only as an audit set until a future generated asset supplies:
- named aim sectors;
- verified sector ordering;
- per-frame grip anchor;
- per-frame muzzle anchor;
- clear fire/recoil relationship.

The Shooter Trigger mechanical contract remains unchanged.

### Immutable source note

The exact inspected 4.jpg currently exists in the archived 4.jpg attempt commit. The Wardrobe manifest records its immutable source URL and blob SHA so the visual lab can inspect the exact artifact without asking the user to re-upload it. When the asset is formally promoted into the repository asset tree, the manifest source can be changed to the local asset without changing its semantic contract.

## Wardrobe / 1.jpg Combat Contract — 2026-10-03

The generated combat attempt after the 24807712 checkpoint was inspected against the actual 1.jpg and 3.jpg artwork and has been rolled back. The rollback target is 24807712ef3eaf2dcf92bf8f55e7270899caf13a, whose Build and Verify workflows both passed.

### Exact 1.jpg finding

1.jpg is a labeled 8×4 combat/reference sheet, not a continuously rotatable weapon layer.

Its authored cells include:

- top row: DOWN, DOWN-RIGHT, RIGHT, UP-RIGHT, then RUN variants;
- second row: LEFT, DOWN, LEFT, AIM / READY, SHOOT + RECOIL, READY, MUZZLE FLASH, RECOIL;
- lower rows: HIT, HEADSHOT, death/eliminated, DODGE, RESPAWN and related combat states.

The weapon is integrated into the full character pixels in these combat poses.

### Runtime conclusion

Do not solve Wardrobe combat by blindly swapping the entire 3.jpg locomotion sprite to a 1.jpg frame and treating the combat frame as the final character rig.

The target is:

3.jpg locomotion body
        +
authored combat presentation where the artwork genuinely supports it
        +
continuous aim vector
        +
authoritative muzzle transform
        +
the same projectile/collision mechanics as the geometric Arena reference

If clean independent arms/weapon artwork can be extracted without duplicating the body, use the shallow Phaser BODY → ARMS → WEAPON → MUZZLE rig. If the source cannot provide clean independent layers, the combat adapter must use authored full-body combat frames deliberately, preserve one authoritative ground point, and derive the firing point from the actual rendered combat pose rather than a guessed world offset.

### Rollback lesson

The reverted combat attempt used hard-coded pose numbers and hard-coded muzzle coordinates from 1.jpg. Those coordinates were not established from a verified per-frame grip/muzzle contract. The next implementation must inspect and label the actual combat frames first, establish their grounding and attachment geometry, then bind Phaser presentation and projectile origin to that contract.

Do not change Shooter Trigger Arena mechanics to compensate for Wardrobe artwork.


## Shooters Trigger — Online Arena Mobile & Public Endpoint Contract — October 3, 2026

- Online Arena is phone-first. The Create Match / Join Match menu must fit the real mobile viewport, including safe-area insets; use bounded responsive width, max-height and internal scrolling rather than allowing controls below the viewport.
- Reuse the existing Shooter Setup player name. Never ask for a second name.
- Keep the 2400×1400 Online Arena coordinate space and existing movement/combat geometry unchanged. Presentation-only landscape changes must not alter collision geometry.
- **Production must never fall back to `http://localhost:2567`.** A public HTTPS game falling back to localhost can trigger the browser's loopback/local-device permission prompt and is not a valid production connection path.
- Localhost is allowed only when the page itself is running on localhost for local development.
- If `VITE_COLYSEUS_URL` is absent in production, show a truthful server-not-configured state and make no localhost request.
- A production Online Arena requires a public HTTPS/WSS-capable Colyseus endpoint supplied through `VITE_COLYSEUS_URL`.
- Browser prompts about accessing other apps/services on the device are browser Local Network/loopback security controls, not a game feature and not required for normal public Online Arena play.
- Never instruct players to Allow that prompt to make production Online Arena work.
- The current online checkpoint remains deliberately limited to two-player connection, synchronized movement and server-side body-hit/first-to-3; full offline Arena combat parity remains a later checkpoint.

## Wardrobe / 1.jpg Combat Manifest Implemented — 2026-10-03

The 1.jpg combat sheet was inspected cell-by-cell and is now consumed through the generated-v2 manifest.

### Source-sheet contract

- 1.jpg is 1408 × 768, an 8 × 4 sheet of 176 × 192 cells.
- The upper-left combat cells provide authored DOWN, DOWN-RIGHT, RIGHT and UP-RIGHT presentations.
- The second row provides LEFT plus authored AIM/READY, SHOOT+RECOIL, READY, MUZZLE FLASH and RECOIL states.
- The remaining rows contain HIT, HEADSHOT, DEATH/ELIMINATED, DODGE and RESPAWN artwork.
- These labels describe authored character/combat presentations; they are not proof that the gun barrel supplies eight exact aim sectors.

### Runtime contract

1.jpg is rendered as a single full-body combat presentation while generated combat is active. It is never stacked with the extracted arms/weapon/muzzle crops and is never continuously rotated.

The manifest now owns:
- combat frame selection;
- visual aim-sector selection;
- per-pose muzzle coordinates in source pixels;
- authored fire/ready/muzzle-flash/recoil state frames;
- the explicit continuous-projectile / discrete-visual contract.

Combat pose grounding is derived from the actual transparent frame alpha bounds on every frame. The character world position therefore remains the feet/ground point when switching between 3.jpg locomotion and 1.jpg combat presentation.

The projectile contract remains continuous: the projectile velocity is the exact normalized aim vector used by the Arena reference mechanics. Projectile origin is the transformed muzzle anchor belonging to the currently rendered combat pose. The muzzle flash uses that same transformed point.

### Coverage limitation that must remain explicit

1.jpg does not contain a verified pure UP combat pose or a verified eight-sector authored aim set. The manifest therefore uses the nearest available authored pose for uncovered visual sectors and uses horizontal mirroring only where the artwork supports it. The projectile still follows the exact requested aim vector.

Do not describe the manifest's visual sectors as eight authored barrel directions. They are presentation sectors backed by actual 1.jpg cells.

### Verification gate

`scripts/wardrobe/inspect-generated-character.py` now validates combat frame IDs, muzzle-anchor bounds and minimum visual-sector coverage in addition to the existing structural checks.

Phaser implementation follows the documented Sprite frame/origin behavior and Container transform model. See the official Phaser Game Objects / Origin documentation when changing this adapter.

### Protected boundary

Shooters Trigger Arena projectile speed, continuous aim, swept collision, hit ordering and mobile mechanics remain the source of truth. Wardrobe artwork must adapt to that contract; Arena mechanics must not be changed to compensate for generated-artwork problems.


## Shooters Trigger — Online Room Entry Contract — October 3, 2026

The Online Arena lobby is a real two-player handoff, not a second gameplay name screen.

### Required flow

```
PLAYER 1
existing game name
  ↓
Online Arena
  ↓
CREATE MATCH
  ↓
room is created by Colyseus
  ↓
room code remains visible in the lobby
  ↓
share code
  ↓
PLAYER 2
existing game name on their own device
  ↓
Online Arena
  ↓
enter room code
  ↓
JOIN MATCH / Enter
  ↓
same Colyseus room
  ↓
two-player Arena
```

### Keyboard / desktop contract

- Room-code input must accept normal laptop keyboard typing.
- Pressing **Enter** while the room-code input is focused must trigger JOIN MATCH.
- Lobby buttons must work through normal keyboard activation as well as pointer/touch activation.
- Do not require a second name entry to join a room.
- CREATE MATCH must visibly transition from the create/join menu to a waiting state containing the actual Colyseus room ID.
- The room code is the actual room ID used by `joinById(roomId, options)`; do not invent a separate code that the server cannot resolve.

### Endpoint contract

- `VITE_COLYSEUS_URL` must be read and used when configured.
- Production HTTPS pages must never silently fall back to localhost.
- Localhost fallback is permitted only when the page itself is served from localhost/127.0.0.1.
- If no public endpoint is configured in production, show a truthful server-not-configured state.
- A successful frontend build does not prove that the Colyseus server exists or is reachable.
- The public Colyseus server must be deployed separately as a long-running WebSocket-capable Node service before two-device production multiplayer can work.

### Colyseus / Phaser reference boundary

The implementation follows the current Colyseus room model: `create()` creates a room, `joinById()` joins the specific room, and the server owns room state. Phaser remains responsible for presentation, input and local rendering; authoritative multiplayer state belongs to Colyseus.

Do not fake a second player locally when the room has only one client. Do not treat the lobby staying open as a successful connection. The visible room code and WAITING state are the proof that room creation succeeded; LIVE is the proof that the second client joined.

## Wardrobe / Combat Freeze Fix — 2026-10-03

The generated 1.jpg combat path had a runtime performance hazard: fitGeneratedCombatSprite performed a full Canvas getImageData alpha scan across every 176x192 combat frame every Phaser update tick while aiming/firing. Continuous firing therefore repeated canvas allocation, pixel readback and JavaScript scanning. The movement path is the accepted baseline and must not be changed.

The combat adapter now caches measured scale/origin per authored combat frame and only re-fits when the selected frame or mirror changes. Projectile mechanics remain unchanged. fireShot also rejects non-finite muzzle/velocity values so a malformed manifest cannot poison the update loop.

This is a Wardrobe presentation/performance fix only. Do not modify Shooter Trigger Arena projectile speed, continuous aim, swept collision or hit ordering to compensate for this issue.


## Shooters Trigger — Online Lobby Activation Hardening — October 3, 2026

The Online Arena lobby is a DOM overlay above the Phaser canvas. Its action controls must remain directly interactive on desktop and touch devices.

- Use `pointerdown` as the primary activation path for lobby actions because Phaser owns the underlying canvas input system.
- Keep normal `click` as the keyboard/accessibility fallback.
- Guard duplicate pointer/click activation so one physical press cannot create two rooms or two joins.
- The overlay and buttons must explicitly accept pointer events.
- A CREATE/JOIN activation must immediately update the visible Online Arena status before any asynchronous Colyseus import or connection work begins.
- Never leave a user with a silent button press.

## Wardrobe Shooting Freeze — second pass — 2026-10-03

The first freeze fix correctly removed per-tick combat alpha scans, but shooting still freezes in the browser. The projectile path has therefore been audited against the proven Shooter Trigger Arena implementation. Wardrobe must use the same swept Line/Circle and Line/Rectangle collision structure; only the projectile origin is artwork/manifest-driven. A finite-value guard and a bounded 12-shot list are defensive protections, not gameplay changes. Do not change the accepted 3.jpg movement baseline or Arena projectile speed/collision contract to compensate for artwork.


## Living World — Shared Simulation Foundation (NEW GAME FOUNDATION, NOT YET A RELEASE)

**Product direction:** Build one persistent living-world simulation that can later power three related play styles: (1) Tamagotchi-style animal care, (2) goat/herd management, and (3) wildlife exploration/tracking/hunting. They are modes over shared world state, not three separate simulation engines.

**Current status:** This is an approved product direction and implementation contract, not a claim that the game is playable or deployed. The living-world module is being prepared as a separate game. Do not label it PLAY NOW or put a non-functional placeholder in the production library. Add its library card only when a real playable foundation can be launched end-to-end; it may then be labelled IN DEVELOPMENT while the prototype grows.

### First principle: world simulation before 3D gameplay

Build the underlying world-state and time-progression layer first. The renderer and animal control are clients of this simulation, not the source of truth. The first implementation should be a small, testable TypeScript module with deterministic inputs and outputs before adding a large map, 3D physics, Firebase, or downloaded art.

The simulation contract must cover:
- world clock and last-simulated timestamp;
- animal identity, species, age/life stage, needs, health/comfort, energy, personality, trust and location;
- herd membership, leader/follower relationships, separation/cohesion and fear/stress;
- food patches, grazing depletion/recovery, water stores, shelter/shade and farm resources;
- plant growth stages, seasonal conditions, weather and habitat state;
- breeding eligibility/cooldowns and offspring milestones when later enabled;
- event log / return report explaining meaningful changes since last visit;
- versioned save data, validation, migration strategy and recovery from malformed or older saves.

### Offline progression is elapsed-time simulation, not background rendering

Persist the last simulation timestamp and state. On resume, compute bounded elapsed time and advance the world in deterministic steps or analytically where appropriate. Never pretend the browser continues rendering while closed. Avoid double-applying elapsed time after repeated resume/reload. Handle clock rollback, long absences, corrupted saves and duplicate cloud reconciliation safely.

Offline progress must be humane and understandable. Default care settings should not casually kill animals because a player missed a few days. Animals should autonomously seek available food, water, shade and safety where the model supports it. Severe outcomes must be condition-based, capped and tested, with an optional harder challenge setting later.

### Three future modes share the same world data

1. **Animal life/care:** bond with individual animals, feed, water, train, observe growth and relationships.
2. **Herding/farm:** guide goats or a herding dog/herder, move a herd through gates, manage grazing/water/shelter and respond to individual animal behaviour.
3. **Wildlife exploration:** use the same ecosystem, time, weather, plants, tracks, animal perception and fear/flight behaviour for observation, tracking and (if later approved) hunting.

Do not duplicate species needs, growth, weather, world time or persistence per mode. A mode may add its own missions, controls, camera and progression, but shared ecological rules belong in the simulation layer.

### Rendering, controls and physics direction

- Do not use generic geometric placeholders as final animal art or spend time hand-drawing substitute animals before auditing available models.
- First audit Vula's existing `game-assets/source-zips/` inventory, extract candidate packs outside production paths, and inspect actual models, skeletons, animation clips, scale, materials, texture sizes and licence files.
- Target a coherent stylized 3D/2.5D art direction. Prototype a real animated animal and terrain before committing to a renderer or downloading a large library.
- Keep the current Phaser 4/Vite/TypeScript hub intact. Evaluate a dedicated Three.js/WebGL scene for the 3D world without rewriting existing Phaser games; keep simulation and saves renderer-independent.
- Use physical collision for player/terrain/fences/gates where appropriate, animation-aware locomotion for animals, and steering/AI behaviours for herd cohesion, separation, obstacle avoidance, wandering, grazing, following, fear and flight. Do not force every goat into rigid-body simulation if it produces unstable or expensive behaviour.
- Mobile-first touch controls, readable camera, pause/resume and reduced-motion/performance fallbacks are release requirements.

### Persistence and platform boundary

- Local-first save is mandatory; core play must work offline after assets are cached.
- Do not introduce Firebase or new server infrastructure for the first world simulation. Add cloud sync only after the local data model, conflict policy and offline behaviour are proven and a genuine product requirement exists.
- Keep all living-world code, data, assets and tests inside a dedicated `src/games/living-world/` or similarly scoped module, plus dedicated scene files when needed.
- Do not alter Hall, President's Shoes, Shooters Trigger, Wardrobe, shared catalog behaviour, PWA install/update handling or service-worker rules to accommodate this game unless a specific required integration is proven and separately verified.
- Large model/texture/audio assets must be size-audited and explicitly added to the service-worker caching plan before claiming offline support.

### Roadmap and acceptance gates

1. Inspect asset inventory and current hub boundaries; record candidates/licences.
2. Implement pure, versioned world-state types and deterministic elapsed-time simulation with unit tests.
3. Implement local save/load, schema validation, migration, clock rollback and repeated-resume tests.
4. Add seasonal vegetation/resource progression and a concise return report.
5. Integrate a dedicated library entry only when the first end-to-end playable foundation exists.
6. Add one genuine rigged/animated animal and compatible terrain/environment assets; no final geometric stand-ins.
7. Implement animal movement and behaviour; QA mobile controls, collisions, fences, slopes and herd response.
8. Add care/feeding/water interactions and one complete herding objective.
9. Harden offline PWA caching, save recovery, performance and Android device behaviour.
10. Expand into breeding, richer seasons, additional habitats and wildlife mode only after prior gates pass.

For every gate: review the diff, run the relevant tests and production build, inspect the actual browser/device flow, preserve the existing games, commit a coherent checkpoint, and report exactly what was verified. A build passing alone does not prove gameplay or offline progression.

See `docs/LIVING-WORLD-SIMULATION-ROADMAP.md` for the staged plan and `docs/LIVING-WORLD-ASSET-SHORTLIST.md` for candidate downloads and licence/QA notes.

## Living World — Jackie, Tiger and Percy (OWNER-PROVIDED IDENTITY CONTRACT)

These are the three real dogs that anchor the first playable open world. Their real-world descriptions below are authoritative creative reference, not a request to infer exact DNA/breed. Keep them visually distinct and do not substitute goats or generic dogs for these named companions.

- **Jackie:** small, lightweight, lean and agile female dog; short, smooth coat; predominantly white torso and legs with black patches across the back, black ears/face forming a possible mask, and a visible white blaze on the muzzle/possibly between the eyes. Jack Russell Terrier-like appearance.
- **Percy:** adolescent/young dog, visibly taller/larger than Jackie but still youthful; slender, athletic build; white base coat, warm chestnut/tan-brown patches over the head and shoulders/torso, a solid brown head with a white muzzle, floppy ears, moderately long snout, white legs, and a brown patch at the base of the white tail. Likely Jack Russell/terrier-type mix; breed is uncertain. He is **not related to Tiger or Jackie**.
- **Tiger:** the largest and heaviest-set of the three; solid brown coat; muscular, sturdy, powerful build and strong legs, distinctly bulkier than both Jackie and Percy. Described by the owner as a mixed Tswana dog of sorts; exact breed is unknown.

**Relationship and scope:** Jackie and Tiger are mates in real life and have puppies/kids; Percy is unrelated to them. For the first playable release, include **only these three dogs**—do not add their real-life puppies, offspring, or additional animals yet. Their relationship may be represented in world lore/metadata, but do not implement breeding or puppies in this first slice.

**First playable world loop:** a traversable open world with direct control of the player/companions; herding/returning the three dogs to a room-and-board/shelter area; dogs can seek food and water, hunt for nourishment, and drink from water sources. Integrate these activities with the existing persistent/offline world simulation rather than replacing it. Keep needs fair and readable; do not punish normal absences harshly.

**Implementation guardrails:** preserve the existing world clock, season progression, save format/migration safety and simulation tests. Build the Three.js/WebGL world as a dedicated Living World module beside Phaser; do not rewrite the shared Phaser shell or Hall, Shooters, Wardrobe, President's Shoes, or other games. Load the committed GLB assets from `assets/living-world/` where appropriate, but do not use farm animals as substitutes for Jackie, Tiger, or Percy. Treat the descriptions above as the baseline for models/materials/scale until the owner provides better reference images. Mobile-first controls, physical world/fence collision, pause/resume and offline asset caching remain required.

### Living World — Expanded animal-work loop (owner clarification, 2026-10-23)

The dogs do **not** herd Jackie, Tiger and Percy back to a shelter. The working loop is:
- **Herding:** Jackie, Tiger and Percy work sheep and goats, and eventually other farm animals, moving stragglers and groups across the open world into a designated sleeping pen/shelter. The reference is trained dogs moving a flock of Dorper-style black-headed/white-bodied sheep into a corrugated-roof sleeping enclosure. Herding must be active positional work: flank, circle, pressure, gather stragglers, and guide the flock through the gate—not a single “herd” button that teleports animals.
- **Predation/hunting:** when food is needed, the dogs may stalk, approach quietly, chase, and hunt herbivores. Support opportunistic solo hunting and occasional coordinated teamwork between dogs. Keep this as simulated wildlife behaviour with clear state/feedback, not gratuitous gore.
- **Needs and water:** hunger and thirst persist through the existing offline simulation; dogs can drink at natural/man-made water sources and hunt for nourishment. The player should be able to observe or direct the dogs in the open world.
- **World progression:** build the open world around these loops and integrate them into the existing world clock, seasonal progression, and save/migration safety. Do not replace the current simulation or make the existing goat-care dashboard the final gameplay.
- **Scope:** only Jackie, Tiger, and Percy are player dogs for this first playable slice. Sheep, goats and wildlife are world animals/prey/herd targets—not additional controllable companion pets. No puppies/breeding in the first slice.



## Paws World — latest playable-slice direction and imported asset checkpoint (2026-10-23)

**This newer owner direction supersedes the earlier three-named-dog requirement for the current Paws World playable slice:** build around one player-named dog, not a selector for Jackie, Tiger and Percy. Let the player set and retain the companion's name. The core loop is care, open-range exploration, responsive wildlife, and positional herding of sheep/goats into the pen. Keep touch and keyboard movement, clear map landmarks, local save continuity and the existing offline/PWA foundation.

### Imported asset source inventory

The owner bulk-imported the Downloads/assets collection to `public/assets/imported-packs/` in commit `8a16e1e`. At the first remote inventory checkpoint it contains 96 files (~71.0 MB): 61 ZIPs, 13 RARs, one 7z, 19 PNGs, one DOCX and one PDF. Dog candidates include `CatnDog.zip`, `dog.zip`, `dogcharacterbystyloo.zip`, `Dog_medium.png`, and the black/brown/white spritesheet PNGs. Kenney animal archives are also present. These are **source archives/candidates**, not proof of production-ready integration; inspect contents, view angle, animation frames, licence and attribution before extracting into runtime assets. Preserve readmes/licences and never stretch side-view art to fake an overhead angle.

The brown CC0 dog spritesheet is integrated in Paws World with idle, movement/stalking and herding animation cycles, plus a procedural fallback. The row mapping is an informed interpretation and still requires owner visual QA. Other imported archives remain uninspected source material; do not integrate them until their contents, view angle, animation layout and licence are verified. See `docs/PAWS-WORLD-ASSET-SHORTLIST.md` for inventory and QA status.

### Paws World checkpoint gates

1. One player-named dog only; name and needs survive reload without breaking older local save recovery.
2. Use mobile-first movement and actions; check portrait and landscape, touch targets, safe areas and small screens.
3. Keep herd movement positional and observable; do not make the herd button teleport animals.
4. Preserve the existing shared world simulation, save migration, PWA caching and every other game.
5. Report build/deployment status separately from real-device and airplane-mode QA. Never claim the latter without actually performing it.

---

## Wardrobe / Shooters Trigger Asset Roadmap

This roadmap preserves the product objective: **Wardrobe exists to turn the working geometric Shooters Trigger fighter into a real, animated character-driven shooter. It is not a disconnected dress-up demo.** The current implementation checkpoint is the three-candidate character bake-off. Keep this section organized and update its status at each meaningful main checkpoint; do not mark a stage complete until its acceptance criteria are verified.

### Product and technical guardrails

- Preserve the known-good Arena movement, aiming input, projectile simulation, hitboxes, combat resolution, rival AI, scoring, mobile controls, and game flow while changing character presentation.
- Treat the actual Arena runtime as gameplay source of truth. Wardrobe is the visual/animation laboratory; do not claim its test shots prove Arena combat is correct.
- Keep movement, facing, aim direction, authored animation pose, weapon/muzzle presentation, and projectile trajectory as separate concepts wherever the art supports it.
- No cosmetic/asset change may silently change speed, hit radius, damage, projectile trajectory, cooldown, or rival behaviour.
- Never invent animation states or claim a model is animated just because it exists in an archive. Verify source frames, animation files, pivots, license and browser loading.
- Do not download or preload every asset pack on phones. Load only the selected candidate and the minimum required comparison/target assets. Handle asset-load errors visibly rather than crashing on a missing optional pack.
- Keep the existing PWA/install contract protected. Do not alter installation behaviour to support Wardrobe or a game mode.
- Preserve Hall and unrelated games. Avoid broad scene rewrites when a narrow presentation adapter will do.
- Asset archives stored in Git LFS are a recoverable source library, not browser-ready runtime files. Extract only selected assets into the public asset pipeline, record provenance/licence, and validate production URLs and file sizes.
- Do not claim deployment or mobile QA from a source commit/build alone. The product owner performs the real browser/device QA.

### Stage 01 — Prove the real shooter character (CURRENT)

**Goal:** Replace the geometric placeholder presentation with a real character without damaging the proven shooter.

Wardrobe must expose exactly these three initial comparison candidates on desktop and mobile:

1. **Candidate 1 — Soldier 01:** authored armed directional sprite sheets from `public/assets/wardrobe/free-packs/a/export_folder/soldier_01`.
2. **Candidate 2 — LowPolyManny Blue:** eight-direction robot, with authored `WalkingShoot` and `StandingShoot` sequences under `public/assets/wardrobe/free-packs/b/Free8DirRobot`.
3. **Candidate 3 — Generated Field Operator:** existing generated-v2 body/combat atlas and manifest under `public/assets/wardrobe/generated-v2`; preserve the audited authored combat-pose/muzzle contract.

The Arena reference remains a diagnostic reference, not a fourth candidate. Do not turn the wider wardrobe catalogue into the current bake-off.

**Required visual/gameplay checks:**
- Compare the same character scale, ground contact and test environment.
- Walk up/down/left/right and diagonally; no foot sliding beyond the authored animation's normal motion, unexplained hovering, or ground penetration.
- Aim in all eight directions and move independently from aim direction where supported.
- Fire repeatedly while stationary and moving; confirm the visible weapon/muzzle and projectile direction agree. Explicitly inspect diagonal fire and ensure bullets never appear behind/from the character's body.
- Test hit, down/death and respawn presentation where supported by each candidate; unsupported states must degrade cleanly rather than showing a false animation.
- Verify keyboard and touch interaction, resize, asset loading and console errors.
- Confirm the Arena combat values and controls are unchanged.
- Compare the three candidates in the lab, then record the product owner's chosen character before promoting any one to the Arena runtime.

**Acceptance gate:** the product owner can switch among the three candidates in Wardrobe on a phone and desktop, understand which candidate is shown, observe movement/aim/fire, and report which art best fits. A successful build is not proof that the real Arena has adopted the selected character.

### Stage 02 — Reusable character contract

After Stage 01 QA chooses a candidate:
- Create/maintain a versioned character manifest covering source/licence, frame dimensions, directional mapping, idle/walk/fire/hit/death/respawn support, ground/pivot anchor, weapon grip, per-pose muzzle anchor, and mirroring rules.
- Validate all required frames and anchor bounds automatically where practical.
- Keep a candidate-specific presentation adapter; do not force fundamentally different sprite rigs into one inaccurate rig.
- Keep continuous aim/projectile direction independent from discrete animation direction. Only use pose mirroring when verified visually.
- Add a regression checklist/test fixture for muzzle origin, diagonal aim, grounding and movement. Do not promote unverified offsets into production.

### Stage 03 — Wardrobe customisation and progression

Only after the selected character works in Arena:
- Add a small set of verified outfits/palettes, helmets, masks, packs and team colours.
- Use layered equipment only when source art has genuine separable layers and compatible pivots; otherwise use complete authored variants.
- Add saved presets and preview controls without making cosmetics affect hitboxes or combat balance.
- Weapon skins, sound, muzzle effects and reload/fire presentation may vary cosmetically; mechanics must remain explicit and balanced.
- Research player response to meaningful choice, readable feedback and achievable challenge. Do not equate asset count with engagement.

### Stage 04 — One coherent themed environment

Build one complete, performant environment from the asset library before multiplying maps:
- Candidate source packs include the pixel rooms/dungeons/RPG assets and Living World models (farm animals, barn, fences, crop rows, tractor, hay, trees and farm equipment).
- First classify whether the target is a 2D Phaser map or a separate 3D scene. Do not assume GLB assets can be rendered directly in Phaser; the existing Vula racing scene uses a Three.js pipeline.
- For a Phaser arena, use verified 2D art/tiles/props and deliberate collision, cover, concealment, navigation and line-of-sight rules.
- For 3D Living World, validate GLB scale, materials, animation, performance and licence in an appropriate 3D renderer before proposing gameplay integration.
- Keep scenery gameplay-relevant: cover and routes should be readable, mobile performance stable, and collision/AI paths tested.

### Stage 05 — Separate 3D vehicle / flight prototypes

Treat these as distinct prototypes, not automatic additions to the 2D shooter:
- **Vehicle garage/racing:** Vula's existing asset preparation approach and Kenney Racing Kit/Racing Pack are candidates for real models to replace procedural placeholder cars. Validate each model and handling/camera setup before integration.
- **Aircraft/space flight:** inspect Space Kit, Planets, Space Shooter Extension and Watercraft archives. Confirm actual aircraft versus spacecraft, licence and available animations; implement a separate flight/camera/physics loop.
- **Dragons/fantasy flight:** the current asset inventory does not yet prove a rigged, animated dragon. Source a properly licensed rigged/animated model or deliberately scope a static/pose-based experience. A static GLB is not a flying creature.
- Do not couple the 3D renderer to Phaser's 2D Arena. Reuse asset provenance, controls research and UI patterns, not incompatible rendering assumptions.

### Further game opportunities from the asset library

Maintain as ideas, not built features:
- Farm-world exploration/animal care using the Living World models.
- Tactical training maps built from dungeon, room, forest and shooter packs.
- A character/weapon preview workshop and saved cosmetic loadouts.
- A real 3D car garage and time-trial/racing environment based on validated Vula/Kenney assets.
- A space flight or spacecraft combat prototype using verified Space Kit assets.
- A fantasy exploration/dragon-riding prototype only after suitable animated assets are confirmed.
- A reusable asset catalogue with previews, licence/provenance, file validation, runtime-ready status and intended renderer.

### Roadmap checkpoint format

At each stage update this section with:
- **Status:** Not started / In progress / Awaiting owner QA / Accepted / Blocked.
- **Main commit:** exact SHA.
- **Evidence:** tests/build and actual browser/device checks performed.
- **Owner QA:** feedback and chosen candidate/design decisions.
- **Next gate:** one clearly defined next task.

Current state: **Stage 01 — In progress; three candidate definitions are curated in Wardrobe. Awaiting code/build/runtime verification and owner QA.** No later stage is accepted yet.


## Khoi Khoi Hunt — Authoritative Product, Gameplay & Engineering Contract (2026-12-31)

This section replaces the older Khoi Khoi Hunt startup notes, superseded priority ladders, speculative roadmaps and historical implementation instructions below the previous Khoi Khoi section. It is the current handoff for every future chat working on this game. The general Admin Hub Games, Hall, PWA and unrelated-game instructions above remain in force.

### Product identity and non-negotiable world

Khoi Khoi Hunt is a phone-first, third-person Botswana bushveld hunting game. It must remain a playable game with a coherent world—not become a walking simulator, empty performance demo, or stripped-down test scene.

Preserve and improve the existing game:
- The hunter's original field camp remains the starting point and safe return/progression anchor.
- The village remains a separate, explorable destination with its existing locations, buildings, supply points and environmental dressing.
- Preserve the full playable landscape, coast, waterhole, crater, rock arch, paths, vegetation and landmarks.
- Preserve the approved 64-animal starting population and the seven Botswana wildlife species. Current initial habitat plan: impala 18, zebra 15, wildebeest 7, kudu 12, elephant 4, rhino 3 and giraffe 5. Do not silently reduce the population to improve performance.
- Preserve the active spear weapon, spear pickup/resupply, hunting, hit/miss/collapse, carcass carrying and camp return loop.
- Preserve the current single movement joystick on the lower left and action controls on the lower right. No second joystick and no centre-screen action controls.
- Preserve the grounded third-person hunter, chase camera, walking/running/sprinting and the existing flight mechanic.
- Preserve tracking and the world map, including the player's position/facing indicator.
- Protect local field records and saved wildlife state. Do not reset player progress or local storage as a debugging shortcut without explicit approval and a clear migration/recovery plan.

The active weapon is the spear. Bow-and-arrow, weapon swapping and independent aim controls are not authorised by this contract unless the owner explicitly changes direction.

### Current playable baseline — owner report, 2026-12-31

The owner reports a successful offline gameplay loop on an Android phone at 384×750, touch/mobile profile, 8 CPU threads and 4 GB reported device RAM: hunted an animal, returned to the village and collected spears while offline. The following is the latest owner-supplied offline diagnostics sample. It is a baseline observation, not proof that every gameplay scenario meets the targets.

| Metric | Observed sample |
|---|---:|
| Average frame rate | 43.0 FPS |
| Average frame time | 23.3 ms |
| P95 / worst frame time | 33.4 / 33.4 ms |
| Game update CPU | 0.4 ms |
| Wildlife simulation step | 24.5 ms |
| CPU render submission | 3.6 ms |
| Long tasks over 50 ms | 0 |
| A* searches in report interval | 11; 204.6 ms total; 31.5 ms worst |
| Draw calls / submitted triangles | 132 / 31,890 |
| Geometries / textures / shader programs | 803 / 18 / 18 |
| Scene objects / meshes / instanced meshes | 1,488 / 990 / 73 |
| Skinned meshes / animal mixers | 25 / 0 |
| Wildlife shown by diagnostics | 56 living; 60 retained records |
| Wildlife AI cadence | 12 Hz |
| Source assets | 7 meshes; 98,149 triangles; 16 textures across 5 loaded models |
| Asset load state | 6 loaded; 26 failed |
| JS heap | 26.3 MB of 1,459 MB reported limit |
| WebGL / shadows | WebGL OK; shadows OFF |

Interpretation rules:
- 40 FPS is playable, but the objective is stable frame pacing, not merely a high average. Track P90/P95/P99 and worst frame time during actual movement and hunting.
- A 33.4 ms P95 is close to the 33.3 ms budget for 30 FPS and above the 16.7 ms budget for 60 FPS.
- The 30.8 ms wildlife-step sample is a priority for profiling, but one report interval is not enough to conclude it is always the bottleneck. Capture repeated measurements across different parts of the world and different AI states.
- CPU render submission is not GPU frame time. Standard WebGL does not expose actual GPU execution time through the current diagnostic panel.
- Draw calls, triangles, scene objects and memory counts must be interpreted together with frame pacing and device behaviour. Do not remove world content merely because a count looks large.
- Zero long tasks in this sample is encouraging, but does not prove there are no recurring simulation or GPU bottlenecks.
- Do not claim device performance is accepted from a build, CI result or this single sample.

### Mobile performance and expansion quality gates

The game is developed and tested phone-first. Every meaningful gameplay or asset expansion must preserve the playable experience and pass these gates.

**Performance targets**
- Supported-phone floor: sustain at least 30 FPS during representative gameplay.
- Preferred target: stable 60 FPS where the device can support it.
- Track average FPS and P90/P95/P99/worst frame time, not average FPS alone.
- Track wildlife simulation time, A* count/time, long tasks, CPU update/render-submit time, draw calls, triangles, geometry/texture/program counts, active skinned meshes/mixers, asset loading and memory where exposed.
- Profile the same device and repeatable route before/after a change. Do not compare unrelated devices or different gameplay scenes as if they were controlled tests.
- Do not impose a blanket 30 FPS cap as a substitute for fixing a measured bottleneck.
- Keep the full world and wildlife population. Prefer distance-based simulation tiers, staggered AI decisions, spatial queries, instancing, bounded asset loading and correct resource lifecycle over deleting content.

**Required phone gameplay scenarios**
1. Start a new field record and load an existing field record.
2. Spawn at camp; inspect first-minute loading and controls.
3. Run, turn and sprint through the village; inspect scale, collisions, landmarks and supplies.
4. Travel through wildlife habitats and approach herds.
5. Observe animals grazing, resting, drinking, noticing threats, alarming, fleeing and regrouping.
6. Approach an impala, throw the spear, verify both miss and hit paths, collapse and collect the animal.
7. Encounter the lion and verify predator behaviour and flight escape.
8. Carry catch back to camp, unload and verify the resulting field-record/progression state.
9. Explore the waterhole, crater, rock arch, coast and world boundaries.
10. Continue for 10–15 minutes and check frame pacing, heat-related slowdown, memory/resource growth, population and cleanup.

**Enjoyability and gameplay acceptance**
- Orientation: the player can understand their facing direction and location.
- Controls: joystick response is immediate; walk/run/sprint are distinct and predictable.
- Exploration: camp, village, wildlife habitats and landmarks feel worth visiting.
- Wildlife: animals look alive and react believably; they are not static decorations or a synchronized crowd.
- Hunting: spotting, approach, throw, impact/miss, animal response, pickup and return form a satisfying complete loop.
- Feedback: the player can understand what happened and what action is available.
- Progression: resources and field records have clear purpose and consequences.
- Navigation: routes are understandable; animals and the player can navigate around world geometry without repeatedly pressing into obstacles.
- Recovery: death, respawn, save/load and return to camp are understandable and do not silently erase progress.

### Wildlife population integrity — known regression to investigate

The owner reported on 2026-12-31 that the animals appeared to be running toward a wall/boundary again and that there seemed to be fewer animals during this hunt. Treat both observations as open gameplay regressions. Do not mark the previous wall-avoidance work as permanently solved.

The current source inspection establishes:
- The initial habitat plan in `ImpalaHuntGame.tsx` sums to 64 animals: impala 18, zebra 15, wildebeest 7, kudu 12, elephant 4, rhino 3 and giraffe 5.
- The game restores `khoi-hunt-wildlife-population` from localStorage. During initial spawn, each habitat group is capped by the remaining saved count for its species. A saved count below the initial plan can therefore produce fewer than 64 animals on load.
- The current recovery logic checks population on an eight-second clock, waits at least 48 seconds before recovery, and only recovers a species when it is below that species' recovery threshold. A species between its recovery threshold and target can remain below target.
- The current diagnostic line reports living and retained-record counts, but does not yet provide a per-species population breakdown or clearly identify whether the shortfall is caused by saved state, hunting, failed spawn, retirement or delayed recovery.
- The source's current initial plan and population-rule targets are not identical for every species. Do not silently alter the approved 64-animal baseline or target/cap policy while investigating.

Required next investigation:
1. Read the current `herdPlans`, saved-population restoration, population persistence, recovery thresholds, spawn function and retirement/carcass lifecycle in the actual current `main` source.
2. Add/read a per-species diagnostic breakdown: planned, restored-from-save, spawned, living, hunted/downed, carried, retired, pending recovery and cap. Make the total reconcile exactly.
3. Reproduce with a fresh field record and an existing saved field record. Determine whether the perceived reduction is a legitimate saved/hunted state or a population restoration defect.
4. Define an owner-approved rule for population restoration after a hunt. Do not wipe existing saves or silently respawn hunted animals. If a migration or correction is required, preserve the player's meaningful progress and document it.
5. Verify the intended total and species counts in the actual running phone game, not just the source constants.

### Wildlife wall/boundary navigation — known regression to investigate

The owner has again observed animals running toward a wall/boundary. The source currently contains `wildlifeCanOccupy`, `moveActorWithWorldCollision` and a forward-fan detour helper, but the presence of collision code is not proof that animals navigate boundaries correctly.

Required next investigation:
- Identify the exact wall/boundary and the affected animal species/state from the owner's next useful observation; do not assume every boundary is the same collider.
- Inspect world bounds, boundary-rock placement, collider generation, collider spatial indexing, animal collision radius/height, pathfinding destination selection, flee vectors, water-seeking routes, herd regrouping and the detour trigger.
- Check whether animals repeatedly choose destinations outside the traversable world or whether the collision resolver blocks movement without updating the AI's desired heading/route.
- Check both straight movement and detour behaviour at narrow passages, corners, the village, habitat edges, waterhole and map boundaries.
- Distinguish a visible wall from an invisible collider and distinguish animals merely approaching a boundary from animals persistently pushing against it.
- Fix the actual cause. Do not just increase detour distance, move the wall, weaken collision or let animals pass through obstacles without understanding the gameplay impact.
- Add a reproducible test or instrumentation for blocked movement, detour attempts/successes, repeated blocked duration and destination validity. Keep diagnostics lightweight on mobile.
- Verify on phone that animals turn away, choose a viable route or select a reachable destination and continue their intended behaviour.

### Wildlife simulation and mobile scalability

Keep the approved wildlife population and believable ecosystem while controlling computational cost:
- Near the hunter: full visible animation, threat response, movement, collision and hunting interactions.
- In the surrounding area: lower-frequency AI decisions, simplified route updates and staggered animation/simulation work.
- Far away: lightweight background state updates; avoid unnecessary pathfinding, ray/visibility work and skeletal animation.
- Distance tiers must preserve believable continuity when the player approaches or leaves an area. Animals must not visibly pop, freeze permanently or teleport without a deliberate gameplay rule.
- Stagger herd reactions, path searches, water-seeking and other expensive decisions. Keep a bounded pathfinding budget and measure deferrals/retries.
- Use spatial indexing for nearby herd separation, player collision and spear collision where it is correct.
- Profile the actual wildlife step and active AnimationMixers; do not assume the current 12 Hz AI rate alone guarantees low CPU cost.
- Downed, carried and retired animals must leave the living AI state machine correctly. Cleanup must remove obsolete scene objects, mixers, tracking marks and collection references without disposing shared GLB resources still used by living animals.

### Asset reliability and visual completeness

The latest 2026-12-31 offline device report showed 26 failed assets (including local wildlife models and remote environment/animation assets):
`baobab-tree.glb`, `straw-hut.glb`, `Dying.fbx`, `lion.glb`, `campfire.glb`, `crafting-table.glb`, `firewood-pile.glb`, `Hard-Landing.fbx`, `wood-log-bundle.glb`, `village-well.glb`, `dead-tree.glb`, `boulder-rock-set.glb`, `Running.fbx`, `mining-node-stone.glb`, `tree-branch.glb`, `Stand-To-Freehang.fbx`, `wooden-fence.glb`, `Throwing.fbx`, `beach-segment.glb`, `ocean-wave-tile.glb`, `sand-dune.glb`, `impala.glb`, `zebra.glb`, `wildebeest.glb`, `rhino.glb`, `giraffe.glb`.

This is a captured device/network observation, not proof that all 20 assets are permanently broken or that all are essential. Investigate each against the manifest and actual gameplay:
- Record its URL, purpose, required/optional classification, file type, expected size, load/parse result, fallback and visible in-game consequence.
- Distinguish temporary `Failed to fetch`/network errors from 404, CORS, invalid content, parse errors and unsupported animation/rig errors.
- Retry transient failures with bounded backoff; do not create endless retry loops or block game startup.
- Critical hunter animation/interaction assets must have a verified working fallback or be treated as a release-blocking defect. Specifically inspect Running, Throwing, Dying and Hard-Landing clips in the actual gameplay.
- Village, camp, coast and environmental assets must not fail silently and leave the world looking empty. If a fallback is used, ensure it is intentional, visible and documented.
- Preserve local/offline caching behaviour and asset provenance. Do not claim offline readiness merely because an asset URL is present in source.
- Continue using the mobile diagnostics panel and COPY REPORT; phone QA must not depend on desktop DevTools/F12.

### World, camp, village and interaction direction

Keep the original field camp as the spawn and safe return point. Keep the village as a separate destination with its own visual identity and intended supplies/work areas. Preserve the existing huts, well, crafting area, supply points, campfire, paths, landscape and other placed assets while verifying what actually loads.

Do not describe a prop as a working service, NPC role or crafting station until its interaction exists and has been tested. Do not add speculative crowds, NPC routines, dogs, resource economies or new survival menus as part of an unrelated fix. New camp/village systems must be separately scoped, phone-tested and performance-profiled.

Cultural and environmental art direction must be respectful and grounded. Do not label generic stylized/modern character clothing as authentic Khoi Khoi clothing or invent cultural symbols/rituals. Inspect real assets in the gameplay camera before adopting them.

### Mobile diagnostics contract

The in-game `PERF` diagnostics panel and `COPY REPORT` action are the primary field-debugging tools for phone QA. Future diagnostics work must remain usable on a phone and avoid introducing per-frame synchronous GPU queries or other expensive instrumentation.

Retain and, where useful, improve visibility into:
- device profile, viewport, DPR and canvas dimensions;
- average FPS, frame time, P90/P95/P99 and worst frame;
- game update, wildlife simulation and CPU render-submit time;
- long tasks and A* count/total/worst;
- draw calls, triangles, lines and renderer geometry/texture/program counts;
- scene object/mesh/instanced/skinned counts and active mixers;
- per-species wildlife population and blocked/detour movement diagnostics;
- asset queue/loading/loaded/failed state and failed asset names;
- JS heap where exposed and WebGL context state.

Do not describe CPU render-submit time as GPU frame time. Do not sample `gl.getError()` continuously; expensive diagnostic probes should run only when the panel/report is requested.

### Offline-first asset delivery — newly confirmed issue

The owner's latest offline QA completed hunting, village return and spear pickup, but 26 asset requests failed and the report showed zero animal animation mixers. The six locally bundled wildlife GLBs exist in the repository and are listed in the service-worker core precache. This release adds model caching by .glb, .gltf and .fbx URL extension because Three.js fetch/XHR requests commonly have an empty request.destination. It also explicitly allows the www.dropbox.com host used by Mixamo animation URLs and waits for successful cache writes before resolving asset responses. These changes still require the owner's next offline phone QA; source changes are not proof that every remote asset is now cached.

Release requirements:
- Cache same-origin GLB/GLTF/FBX requests and approved remote model hosts, including the exact Dropbox download host used by the game.
- Keep cache-first delivery for previously downloaded assets; never require Firebase or a live network for local hunting.
- Install the service worker even if one non-critical core asset is unavailable; report failed precache entries rather than allowing one missing optional file to cancel the entire worker installation.
- Bump the cache version at this release boundary.
- Verify that the six local wildlife GLBs are served from cache offline and that the appropriate animal mixers become active. The current 0-mixer report is a visible quality regression, not an accepted fallback state.
- External environment assets and hunter FBX animations must be warmed by a successful online launch before offline availability can be claimed. Preserve procedural fallbacks when a remote asset is genuinely unavailable.
- Distinguish cache miss, network failure, HTTP failure, CORS failure and model parse failure in diagnostics where feasible.

### Flight presentation — owner-approved visual direction

The owner wants the existing flight mechanic retained, with a more convincing forward-leaning body posture and restrained aerodynamic banking during turns. Sprint-running ground dust is approved and should remain unchanged. The previous soft white spherical puffs emitted behind the hunter during sprint-flight read like airborne exhaust and are not wanted.

Required visual treatment:
- Ground dust is emitted only while grounded/near-ground sprinting; do not leave ground-level dust puffs directly beneath a flying hunter.
- Sprint-flight uses a small, subtle pool of narrow, short-lived airflow streaks beside the body, travelling rearward with the slipstream. Avoid spherical clouds, large opaque puffs, persistent trails, flames or exaggerated exhaust.
- Increase the readable forward lean with speed and add a restrained bank into turns; soften the nose-down pitch during descent.
- Keep takeoff and landing dust bursts, flight controls, height limits, camera, movement speed and existing flight state transitions intact.
- Keep the particle pool bounded and allocation-free during the render loop.

### Approved product direction — living Botswana wilderness

Khoi Khoi Hunt remains a complete, playable, phone-first third-person hunting game. Its longer-term direction is a living Botswana bushveld simulation in which hunting, exploration and wildlife observation are all meaningful. Improve the existing game and reuse the Living World roadmap's ecological principles without merging game engines or disrupting the current hunt loop.

Prioritised evolution:
1. Dependability first: spear/carcass interactions, animal boundary navigation, population accounting, offline assets and sustained phone performance.
2. Believable ecology: species-appropriate grazing, browsing, resting, drinking, vigilance, alarm propagation, flight, separation and regrouping.
3. Skilled hunting: observation, careful approach, tracking, positioning, spear accuracy, understandable outcomes and return to camp.
4. World depth: meaningful village/camp activity, waterhole use, weather and environmental variation, introduced only when the foundations pass.
5. Wider ecosystem: animal care, herd management, grazing, water/food availability, seasonal change and observation activities.

Use evidence-informed behaviour rather than generic synchronized flocking: balance separation, cohesion and alignment; make individual reactions vary by awareness and temperament; ensure obstacle avoidance and reachable destinations override an impossible herd-centre pull. Feeding herds should remain dispersed; moving herds align more; fleeing groups gain spacing and choose viable escape routes; regrouping is gradual.

Psychological design should favour autonomy, understandable feedback, exploration, mastery and a sense of connection to the world. Do not substitute compulsory grinding, arbitrary XP, artificial sickness or constant mission prompts for meaningful gameplay. Illness/injury must not be introduced as a hunting-ease mechanic.

Offline/local-first is the current product requirement. The game must remain fully playable without Firebase or a live connection after a successful asset warm-up. Online services are reserved for a future multiplayer phase; do not add matchmaking, server-authoritative simulation, cloud-dependent gameplay or network requirements now. Preserve deterministic/local gameplay state and keep future multiplayer as a later architecture consideration, not a current implementation target.

### Mandatory future-chat workflow for Khoi Khoi Hunt

Every future chat working on Khoi Khoi Hunt must:
1. Read this authoritative section of `AGENTS.md` first, then inspect the latest `main` branch and actual relevant source. Historical notes above this section are not a reason to resurrect old designs.
2. Establish the exact user-requested scope. Preserve all unrelated game behaviour and assets.
3. For the current known open issues, prioritise evidence-led investigation of (a) animal wall/boundary navigation and (b) the apparent wildlife population shortfall. Do not assume either is fixed.
4. Inspect actual code, saved-state logic, assets, URLs and current deployed behaviour as needed. Do not invent causes or claim a fallback is visible without checking.
5. Make one coherent, bounded change at a time. Do not combine unrelated gameplay additions with performance fixes.
6. Review the actual diff. Run the relevant tests/typecheck and production build. Fix failures caused by the change.
7. Push to `main` when requested and report the exact commit SHA and CI result.
8. Treat GitHub CI/build, deployment verification and actual Android gameplay QA as separate evidence. Never claim phone QA, smooth performance, successful asset loading or a complete hunt unless actually observed.
9. Do not use desktop DevTools/F12 as the required player-facing diagnostic workflow. Use the in-game phone diagnostics panel.
10. Never reset the owner's local save or wildlife population to make a test pass without explicit permission.

### Definition of done for any expansion

A feature or asset expansion is not complete because it compiles or appears in source. It must:
- preserve the camp, village, map, world routes, spear controls and existing hunt loop;
- preserve the approved wildlife population and show any population change explicitly;
- load or deliberately fall back for every required asset;
- keep animals and the player navigating traversable space without persistent wall-pushing;
- meet the supported-phone performance floor during representative gameplay;
- pass the gameplay acceptance scenarios relevant to the change;
- pass tests and production build;
- be pushed to the requested branch and verified at the exact commit;
- report source/build/deployment/device QA evidence separately.

**Operating principle:** protect the playable world first. Expand its depth, behaviour, visual quality and enjoyment without quietly sacrificing responsiveness, wildlife, navigation or existing gameplay.


## Khoi Khoi Hunt — Living Bushveld / Predator Ecosystem Roadmap — December 31, 2026

The approved product direction is a living Botswana bushveld, not a chain of hunting missions. The player should be able to gather and observe peacefully, respond to genuine predator danger, hunt selectively, return resources to the village, and see wildlife populations recover over time. Preserve the existing third-person hunt, camp, separate village, map, spear controls, local saves, offline operation and phone-first performance.

### Product rules
- Keep the ecosystem deterministic and local-first. No Firebase, live network service, matchmaking or server-authoritative simulation is required for single-player ecology.
- Use a bounded simulation clock and advance background ecology at intervals, never once per rendered frame. Persist meaningful state locally and resume it safely after reload/offline launch.
- Ecological pressure must be evidence-led and legible: prey availability, food/water access, habitat and predator success influence pressure. Do not invent constant predation or force a hunting mission.
- Village messages should communicate broad states (balanced, rising predator pressure, prey under pressure, critical, recovering) with hysteresis/cooldowns so messages do not flicker.
- Hunting quality should reward accuracy, clean hunts, survival and conservation. Do not make raw kill count the only measure, and do not award bonus spears for wasteful firing.
- Do not introduce illness/injury as an artificial way to make prey easy to hunt.

### Predator implementation layers
1. **Combat/lifecycle foundation (first implementation):** make the existing locally bundled lion huntable with individual health, spear collision that respects solid blockers, clear hit feedback, a persistent downed/carcass state and a delayed local respawn. Preserve the current fallback model and animation path. This first slice deliberately proves the lifecycle with the existing lion before multiplying active predators.
2. **Combat readability:** add a readable attack wind-up, context-sensitive brace/block using the existing spear control (without adding another mobile button), and meaningful hunter damage/escape outcomes. Correct model-facing/animation orientation from evidence; never reverse movement blindly.
3. **Three-lion territory:** after layer 1 and 2 pass mobile QA, introduce three individual lions with independent health, injury, patrol/stalk/chase/attack/retreat/feeding states, distance-tiered animation and bounded AI. Do not simply duplicate expensive full-rate animation.
4. **Ecological connection:** connect actual predator feeding/success and prey population trends to the local ecosystem clock and village warnings. Predator replacement/recruitment must be delayed and pressure-dependent; avoid infinite respawn loops.
5. **Hunting records/rewards:** extend the existing local archive with hit accuracy, clean hunts, lion encounters survived, lions defeated, earned spear bonuses and conservation outcomes. Keep historical archive data backwards compatible.

### First-slice acceptance
- A thrown spear can hit the lion only when its swept path reaches the lion before the first solid blocker; missed/blocked spears remain wasted and are not silently refunded.
- The lion has multiple hits worth of health; a single spear does not instantly kill it.
- A defeated lion remains visibly down as a carcass and its dead/respawn timestamp survives reload on the same device.
- A delayed respawn restores the existing lion safely without resetting prey populations or player field records.
- A dead lion cannot chase, attack, animate as living, or trigger prey fear.
- The mobile diagnostics report predator state/health and per-species prey counts so the next phone report can distinguish population state from animation/asset state.
- The existing local lion GLB and procedural fallback remain available offline. Do not add new remote model dependencies in this slice.

### Performance and release boundaries
- Preserve the current 12 Hz wildlife decision cadence, existing local GLB animation recovery, spear collision broad phase and phone diagnostics.
- Keep the first slice to the existing lion; defer three-lion expansion until measured mobile performance supports it.
- Do not alter the approved 64-animal initial habitat plan, species targets/caps, saved population, carcass debt, or wildlife recovery policy as part of predator combat.
- Bump the service-worker cache version for a production release boundary. A build or precache entry is not proof of offline asset availability; the owner must perform the installed-PWA airplane-mode test.
- Report source changes, CI/build, deployment and real Android/offline QA as separate evidence.

### Next owner QA after this checkpoint
1. Launch online once so the updated worker and local lion/prey assets are cached.
2. Reload after the deployment is available; continue the existing field record rather than creating a new one unless intentionally testing a fresh save.
3. Try the lion encounter and spear hit/carcass lifecycle if the lion is encountered.
4. Open PERF → COPY REPORT after a sustained session and share the complete report, especially predator and per-species population diagnostics.
5. Repeat launch in airplane mode. Report which assets still fail; do not infer success from the source manifest alone.

## Khoi Khoi Hunt — Current Progress Track & Device QA Baseline — December 31, 2026

### Owner-confirmed state

The product owner has completed an online Android/mobile QA session against the current pre-next-change `main` build and reports that the game is "playing marvellously". Treat this as a positive playable online baseline. Do not infer that offline acceptance has passed; the owner has not yet supplied a fresh airplane-mode report for this checkpoint.

Reported device: touch/mobile, 384×750 viewport, 8 CPU threads, 4 GB RAM.

Reported diagnostics:
- 37.7 FPS average; 26.6 ms average frame; 50.0 ms p95; 58.3 ms worst.
- CPU: update 0.3 ms; wildlife step 51.7 ms; render submit 2.5 ms; 26,450 ms cumulative clamped simulation.
- Pathfinding: 9 A* searches; 303.1 ms total; 50.2 ms worst in the report interval.
- Main thread: 3 long tasks over 50 ms; 161 ms total; 55.0 ms worst.
- GPU submission: 40 draw calls; 31,444 triangles. GPU frame time is not exposed by standard WebGL.
- Scene: 1,278 objects, 498 meshes, 73 instanced, 66 skinned; 53 living wildlife, 40 animal mixers, AI at 12 Hz.
- JS heap: 28.0 MB.
- 12 assets loaded and 20 failed. The hunter GLB is absent from the failed list, unlike the previous QA report; this is encouraging evidence that the rigged hunter loaded online.

### Asset failure investigation

The 20 failed entries in the owner's report separate into:
- 15 Grab3D environment GLBs: baobab-tree, straw-hut, campfire, crafting-table, firewood-pile, wood-log-bundle, village-well, dead-tree, boulder-rock-set, mining-node-stone, tree-branch, wooden-fence, beach-segment, ocean-wave-tile and sand-dune.
- Five Dropbox FBX retarget clips: Dying, Hard-Landing, Running, Stand-To-Freehang and Throwing.

Investigation performed on December 31:
- The official Grab3D API metadata endpoint returned HTTP 200 for all 15 model slugs. Each is still listed as CC0-1.0 and exposes an official GLB URL.
- Direct live fetches of the baobab and straw-hut GLBs returned HTTP 200 with `model/gltf-binary` content.
- The Dying FBX Dropbox share URL returned HTTP 200 with binary content.
- The current game source retains procedural fallbacks for huts, campfires, tables, logs and the village well. Beach, wave and dune have simple fallback geometry. Several optional landmarks/props (including baobab, dead tree, boulder set, mining node, tree branches and fence) do not have equivalent model-quality fallbacks.
- The hunter GLB is still served from an external Dropbox URL and is not part of the service worker's core precache. The five FBX files are optional retargets: the hunter's embedded GLB clips remain the fallback when they fail.
- The service worker install precache currently includes the shell and six locally bundled wildlife GLBs. External approved-host assets are runtime-cached only after a successful fetch and cache write.

A generic browser `Failed to fetch` does not identify whether a particular failure is caused by transient network delivery, CORS, a redirect, browser policy, or cache behaviour. Do not claim a single root cause without a device-side status/header/console capture. The verified HTTP 200 responses show that the checked source URLs and model records still exist; they do not prove that every player's browser can fetch them reliably.

### Release and development track

**Current milestone — playable online baseline:** preserve the current feel, movement, wildlife animation, predator behaviour and owner-approved visual quality. No broad rewrite or speculative reduction of wildlife is authorised.

**Next milestone — offline parity and asset reliability:**
1. Make the rigged hunter a same-origin bundled asset so the intended character does not depend on Dropbox availability. Retain the procedural hunter as a last-resort fallback.
2. Bundle the essential village identity and interaction assets locally (huts, well, campfire, crafting/work station and wood props), plus the most important savanna landmarks. Prefer lightweight variants and optimise file size/texture cost before adding them to the initial precache.
3. Keep optional decoration lazy-loaded and runtime-cacheable; a missing optional model must never remove a gameplay interaction or make a route impassable.
4. Decide whether the five Mixamo FBX retargets add enough visible value to justify local storage. Prefer embedded hunter GLB animations when they provide equivalent quality; if an FBX clip is essential, bundle it same-origin rather than relying on a redirecting third-party URL.
5. Bump the service-worker cache version only with the release that actually introduces the local assets. Verify first online install/cache completion, then real Android airplane-mode relaunch and play. A successful build is not offline proof.

**Performance investigation track:**
1. Preserve the 12 Hz wildlife cadence and the current 40 animated animal mixers until profiling identifies a reproducible cost.
2. Investigate the 50.2 ms worst A* search and 51.7 ms wildlife-step sample. Profile the occupancy callback and repeated walkability checks before changing pathfinding limits. Candidate scoped optimisation: memoise walkability per grid cell during a single A* search and measure before/after; retain route quality and deterministic behaviour.
3. Treat 26,450 ms clamped simulation as cumulative discarded frame delta, not queued catch-up work. Do not add catch-up processing.
4. Keep FPS, p95/worst frame, wildlife-step max, A* max, long-task max, asset status and offline success as separate signals. Do not use CPU render-submit time as GPU frame time.

**World-completeness track:**
1. Restore reliable village and landmark asset delivery without making the settlement dependent on the network.
2. Verify village visibility and every interaction station in the actual deployed build.
3. Continue ecosystem balance and predator lifecycle only after asset/offline reliability and performance are stable.
4. Keep the experience locally playable: wildlife, hunting, village interactions, saved field records and core environment must not require Firebase or live services.

### Owner QA checkpoint

Latest owner-confirmed online baseline is the report above. Next device QA should use the deployment built from the new checkpoint:
- launch online and confirm the rigged hunter, village, landmarks and flight effect;
- verify all core village interactions;
- install/cache the new release fully online;
- close the app, enable airplane mode, relaunch the installed PWA and play;
- report asset status, FPS/p95, wildlife-step and A* maxima, and any missing visual/interaction.

Do not describe this checkpoint as offline-verified until the airplane-mode test has passed.


## Khoi Khoi Hunt — Village Fallback Reliability Checkpoint — December 31, 2026

### Owner-confirmed gold baseline
The product owner has now completed both online and airplane-mode/offline Android QA and reports the gameplay as excellent in both modes: beautiful wildlife, smooth movement, improved flight visuals, and near-identical playability offline. This supersedes the previous note that offline acceptance was still pending.

Latest owner-supplied offline diagnostics (touch/mobile profile, 384×750, 8 CPU threads, 4 GB RAM):
- 42.0 FPS average; 23.8 ms average frame; 33.4 ms p95 and worst frame.
- CPU: update 0.4 ms; wildlife step 24.4 ms; render submit 4.9 ms; cumulative clamped simulation 671 ms.
- Pathfinding: 10 A* searches; 161.0 ms total; 26.1 ms worst in report interval.
- Main thread: zero long tasks over 50 ms.
- GPU submission: 91 draw calls; 93,434 triangles. GPU frame time is not exposed by standard WebGL.
- 1,296 scene objects; 502 meshes; 69 instanced; 67 skinned; 3 lights.
- 55 living wildlife; 41 animal mixers; AI cadence 12 Hz; lion alive at 3/3 and patrolling.
- 9 assets loaded, 23 failed; JS heap 31.6 MB.
- Offline QA is owner-confirmed. Do not conflate this report with the following source checkpoint's future device QA.

### This release slice — village visual fallback detail
- The remote Grab3D village models remain optional enhancement assets. The game must retain locally generated village props when any remote model fails.
- The procedural round hut fallback now adds a low-poly earthen plinth, restrained ochre decorative band, a slightly higher-sided conical thatch silhouette, a door header and a small round window. This uses lightweight Three.js geometry; no new remote asset or gameplay interaction was introduced.
- The local fallback now differentiates cross-laid firewood from a parallel log bundle with two simple fibre-like bindings rather than rendering both as the same scattered-log silhouette.
- Existing fallback placement, village/camp station coordinates, collision and projectile blockers, interactions, resource flow, wildlife, flight and saved data remain unchanged.
- The PWA cache version advances from v70 to v71 for this app release boundary.

### Evidence boundary and next QA
- Online reference research was used to inform the procedural village shapes/material cues: round mud/earthen walls, conical thatch roofs, decorated earthen surfaces, and family-yard/compound forms. These are broad visual cues, not a claim that the game recreates a specific historical homestead or community.
- GitHub CI/build verification is still required for this source checkpoint.
- This commit has not yet received a new deployed-device QA session. Preserve the owner-confirmed prior gold baseline; once a deployment from this checkpoint is available, compare the village visuals and PERF report, then repeat offline launch/play. Do not claim the new fallback art is device-verified before that test.

## Khoi Khoi Hunt — Village Eco-Monitor & Field Guidance Checkpoint — December 31, 2026

### Implemented on main
- Added a pure, deterministic village-eco-monitor.ts rules module and focused Vitest coverage. It derives transparent tasks from living prey, delivered village food, and an explicit active-lion-threat signal; it does not infer danger merely from the lion existing.
- Added a phone-readable VILLAGE ECO-MONITOR board showing why each task exists, priority, where to go, completion condition and village benefit.
- The live monitor reads the current retained wildlife records and the existing locally saved village delivery count. A hunt task is issued only when food deliveries are low and living prey remains.
- The lion task is issued only while the lion is actively chasing/attacking and is close to the village or hunter. A patrolling lion alone does not trigger a kill request.
- Stick and stone needs are shown as the next resource priorities, but the board explicitly says their collection actions are not yet connected. Do not claim these gathering tasks can be completed until the shared pickup/inventory interaction slice is implemented and device-tested.
- Replaced the opening saved-record toast with plain-language direction to open the task board. Simplified the HUD to player-facing travel, carry, spear, health and delivered-food information.
- Corrected the world-map facing arrow convention: north-facing (the hunter's zero-yaw forward direction) now points up instead of down. Added a separate gold travel-direction line derived from actual world-space X/Z velocity, so facing and movement can differ visibly.
- Preserved the field camp spawn, village stations, spear supply, hunting, carcass delivery, wildlife population, wildlife AI cadence, chase camera and flight logic. No new meshes, models, animation clips or recurring rendering work were added.
- Advanced the service-worker cache from v71 to v72.

### Verification boundary
- Pure rules tests cover healthy stores/no urgent work, no prey/no hunt task, active lion threat priority, and explicit stick/stone gathering needs.
- GitHub Actions build/test verification and owner Android QA must be checked against the exact resulting main commit before claiming success.
- The gathering pickup/inventory system remains a separate next slice; the current task board surfaces those needs and completion criteria without pretending that the interaction already works.
- This checkpoint does not expand the animal population or claim a complete ecosystem model. Keep the current population architecture and mobile performance gates unchanged.

## Khoi Khoi Hunt — Village Eco-Monitor Decision Rules Checkpoint — December 31, 2026

### Implemented on main
- Simplified village guidance to one clear current job: reduce genuinely high lion pressure, pause hunting while prey are under pressure/recovering/critical, hunt one clean animal only when food is low and herds are available, otherwise explore and observe.
- Replaced the previous active-chase lion trigger. The monitor now accepts an explicit `predatorPressure` signal from the future predator simulation; a lion merely existing, patrolling or approaching the hunter is not treated as proof of excessive population.
- Added an explicit `preyCondition` input (`balanced`, `recovering`, `under-pressure`, `critical`, `unknown`). Until the predator/ecology layer supplies a measured trend, the live game reports `unknown`; it does not invent a recovery or pressure state.
- The live monitor currently reads living prey and delivered village food. The single-lion predator population/feeding model is the next gameplay slice and will supply the pressure and prey-condition signals.
- Removed fake firewood/stone tasks. They will return only after their pickup/inventory interactions are real and completable.
- Updated the saved/new field-record guidance and the board note to explain the current job in plain language and state exactly which ecology readings are live versus awaiting the lion simulation.
- Preserved wildlife counts, saved populations, carcass debt, recovery policy, hunting/carrying, flight, map and performance cadence. No new animals, models or rendering work.
- Advanced service-worker cache from v72 to v73.

### Verification boundary
- Added focused tests for high predator pressure, balanced hunting, one-clean-hunt guidance, no-hunt recovery states, and absence of fake gathering tasks.
- GitHub Actions build/test and actual Android QA must be checked against this exact main commit. This checkpoint does not claim that lion feeding, multiple-lion population, herd trends or gathering pickups are implemented.

## Khoi Khoi Hunt — Lion Combat Lifecycle & Bounded Carcass Decay — December 31, 2026

### First implementation slice

- Keep the existing single locally bundled lion and procedural fallback; do not multiply predators in this slice.
- Preserve the three-hit spear combat contract and swept projectile collision against the first solid blocker.
- Persist a versioned local downed record with both `deadAt` and `deadUntil`. Existing saves containing only `deadUntil` remain readable by deriving the earlier timestamp.
- The lion carcass has a bounded three-minute lifecycle. Its existing mesh/materials receive a low-cost visual decay treatment: cloned materials are darkened progressively and the existing visual is scaled/sunk slightly. No new model, geometry, particle system, texture, light, or animation mixer is created for decay.
- At expiry, restore and dispose the temporary cloned materials, reset the existing lion visual, and resume the existing lion after the delayed local respawn. The lion remains one scene object; no corpse objects accumulate.
- A downed lion stops its mixer and cannot chase, attack, or frighten prey. Existing prey carcass cleanup remains bounded at three minutes and removes expired carcass records from active collections.
- Diagnostics now distinguish predator health from carcass decay progress and report the number of prey carcasses currently aging.
- Added pure lifecycle timing helpers and tests for three-hit health, bounded decay progression, and backwards-compatible legacy timestamps.
- No wildlife starting population, species target/cap, saved prey count, carcass debt, recovery policy, village monitor decision rule, spear loop, map, or player progression changes.
- Service worker cache bumped to v74.

### QA boundaries

- CI/build and unit tests are source verification only. The owner must still test spear hits, blocker behaviour, visible carcass decay, reload persistence, respawn, and device performance on the installed Android PWA.
- Capture PERF reports while the lion is alive, immediately after defeat, and near carcass expiry. Compare frame pacing, draw calls, geometries, textures, scene objects, JS heap and long tasks with the owner-supplied 44.6 FPS / 33.3 ms p95 baseline.
- This slice is the combat/lifecycle foundation only. Real lion hunting/feeding, predator population pressure and prey trend integration remain subsequent ecology work; no village pressure signal is fabricated here.


## Khoi Khoi Hunt — Lion Den Placement, Camp Exclusion & Map Heading — December 31, 2026

- The former single-lion start `(-25, -86)` was too close to the crater landmark (approximately `(-27, -102)`). The current QA lion now starts and respawns at the eastern den `(130, -170)`, in the eastern prey habitat rather than at the crater.
- Three mapped den/territory reservations are defined: Den 1 eastern `(130, -170)`, Den 2 western `(-150, -260)`, Den 3 southern `(115, -335)`. The map labels all three. **Only Den 1 has an active lion in this checkpoint.** Do not activate or duplicate lions 2 and 3 until the earlier lion combat/lifecycle and attack-readability layers pass mobile QA, per the Predator Ecosystem Roadmap.
- The active lion's patrol is centred on its den, not the crater/waterhole midpoint. Lion patrol, stalk and chase movement use the existing bounded wildlife detour helper so a blocked direct step can choose an alternate heading instead of repeatedly pressing into an obstacle.
- Shared wildlife movement now rejects positions within 24 world units of the field camp and 28 of the village (plus actor radius). This applies to all wild animals and the lion; domestic animals are a future separate system. Population recovery also avoids the village safe zone. Do not reduce these boundaries without explicit owner approval.
- The north-up world map now displays the three den markers. The red facing arrow angle is derived explicitly from the Three.js local -Z forward vector and converted to the CSS north-up triangle angle; verify it against the avatar in all four cardinal directions on Android before calling the visual QA complete.
- Den placement is a gameplay abstraction informed by lion habitat selection: prey-rich habitats, proximity to water/cover at landscape scale, and separation from human settlement. It is not a claim that the coordinates represent real Botswana den GPS locations. Research reviewed: Davidson et al. (2012), lion habitat and kill-site selection; Valeix et al. (2010), lion movements around waterholes; Botswana Makgadikgadi lion avoidance of cattle posts; mobile map-orientation research on north-up versus track-up displays.
- Performance architecture remains distance-tiered: wildlife AI is bounded at 12 Hz; distant animal mixers remain paused and nearby mixers update on a capped interval. Keep far lion territories deterministic/low-cost and activate detailed animation/behaviour only as the player approaches. Do not instantiate three full-rate animated lions or extra den models in this checkpoint.
- QA boundary: source pushed and CI must be checked. No Android device QA, online deployment, or measured performance result is claimed by this checkpoint. Compare against the owner-supplied 44.6 FPS / 33.3 ms p95 baseline after deployment is available.


## Khoi Khoi Hunt — Three Lion Territories, Map Heading & Village Resource Loop — December 31, 2026

- The north-up world-map player arrow is intentionally reversed by exactly 180 degrees from the previous rendering. The gold movement vector remains independent. Verify the four cardinal headings on an actual phone after deployment; source math alone is not device QA.
- All three reserved den locations are now active predator territories: Eastern Den 1, Western Den 2 and Southern Den 3. Each territory has its own actor position, health, patrol, chase/attack state, carcass timer and persisted death state. The primary lion retains the existing v2 save compatibility; the shared predator record now writes version 3 with the two additional territory states.
- The two additional detailed skinned lion visuals are cloned from the existing bundled lion rig only when the hunter approaches within 90 world units. Far territory actors continue deterministic patrol simulation at a reduced 500 ms cadence; detailed animation mixers run only when the hunter is within 42 units. The primary lion's detailed visual is hidden beyond 90 units. No extra source lion asset is downloaded.
- All three lions are excluded from the camp and village safe zones through the existing wildlife collision rules. All three can chase and attack the player; wildlife awareness uses the nearest living territory lion. Spear swept-collision can damage the additional lions before a solid blocker, and each additional lion has its own three-minute carcass/respawn cycle.
- Village predator-pressure warnings now use live state: when all three lions are alive and the sampled living-prey population is declining across a 30-second sample, the monitor raises the urgent "Bring lion numbers down" task. Prey condition is derived from the live population count and recent trend (critical at 25 or fewer; under pressure at 40 or fewer unless recovering; recovering when the sample rises). This is a pressure signal, not proof of lion feeding: lions do not yet record successful prey kills or feeding events. Do not describe this as full predator-prey feeding simulation.
- Existing map resource markers are now interactive gathering sites: sticks at (-30, -58), stone at (-52, -82). The sites use existing tree-branch and boulder placements; procedural local fallbacks keep both sites visible when optional remote models fail. The player can carry up to five sticks and five stones, interact at each site, deliver both materials at the village drop-off, and craft one spear per stick plus one stone at the village workbench, up to the existing 10-spear carrying limit. Village stocks and carried materials persist locally. The village monitor now assigns stick/stone gathering jobs after food needs are met.
- No changes to the approved 64-animal habitat plan, species targets/caps, wildlife carcass debt, recovery policy, camp/village exclusion radii, or player spear damage rules.
- Production service-worker cache is admin-hub-games-v79.
- Verification boundary: this checkpoint is source work only until GitHub Actions, Vercel deployment, and Android QA are checked. Do not claim device testing, deployed behaviour, or offline validation from source inspection.

- The live village task signature now emits a player-facing VILLAGE UPDATE toast when the active ecology job changes; the village board continues to show the full task and completion instructions.


## Khoi Khoi Hunt — Forward Flight Animation & Hunter Pose — December 31, 2026

- The owner observed that flight looked like a suspended statue. Inspection confirmed that the normal Running clip was selected for ground sprint only; airborne mode selected the Stand-To-Freehang clip, whose upper-body pose alone did not communicate powered forward flight.
- Airborne now retains the freehang upper-body pose while splitting the retargeted Running clip and layering only its lower-body tracks (upper/lower legs, feet and toes) over the flight body. The leg cycle is active only during actual forward movement in airborne states, fades in/out, and is speed-scaled; it does not pump the arms or replace the flight pose. If the flight clip is unavailable, the full Running clip is used as a fallback rather than freezing on idle.
- Forward pitch is stronger and speed-responsive: getFlightLean now ranges from -0.58 radians at rest to -0.84 at maximum horizontal speed, with a 0.12-radian easing during descent. The root pitch damping was made more responsive. Existing steering bank, flight height, controls, takeoff/landing transitions, speed and camera are unchanged.
- The existing Running and Stand-To-Freehang FBX assets remain the sources; no new model, download, geometry, particles or animation mixer was added.
- Added flight-lean boundary assertions. Service-worker cache is admin-hub-games-v80.
- QA boundary: verify CI/build first, then check online Android flight at slow/fast speed, hover, turning, descent and landing. Source/CI verification does not prove the retargeted leg tracks bind correctly or that the resulting pose looks natural on the phone.


## Khoi Khoi Hunt — Mobile HUD, Toast & Diagnostics Layout — December 31, 2026

- Keep the gameplay HUD compact on narrow touch screens: status readouts occupy their own clipped rows and action toggles wrap instead of competing for one horizontal line.
- Player messages are brief, non-interactive toast overlays below the HUD and fade away automatically; changing the message restarts the toast lifetime.
- Keep the optional PERF toggle out of the upper HUD/toast stack, positioned above the touch controls. Its detailed report remains hidden until the player explicitly opens it.
- This is a presentation-only correction. Do not change gameplay state, simulation cadence, diagnostic measurements, or controls while adjusting these overlays.


## Khoi Khoi Hunt — Direct HUD Task & Header PERF Placement Correction — December 31, 2026

- Corrected the mobile layout after owner QA: the PERF toggle is now in the game header, not floating above the touch controls. Its report opens beneath the header only when requested; cleanup removes it from whichever parent mounted it.
- The HUD keeps the current field instruction visible in short plain language: reduce lion numbers, let wildlife recover, hunt one for food, collect sticks/stone, or explore without hunting. The village board remains optional for full rationale and details.
- Routine ecology task changes no longer emit long “VILLAGE UPDATE” toasts. Toasts are reserved for immediate gameplay feedback and clear after 3.5 seconds via an explicit timeout; empty toast nodes are not rendered.
- On narrow screens, secondary header metadata is hidden to make room for the PERF control. Health, food, spear supply and inventory/store details remain in HUD rows.
- Added focused tests for each compact task instruction. Service worker cache is `admin-hub-games-v82`.
- Verification boundary: source/CI verification is not deployed-shell or offline Android QA. Owner will verify the updated installed PWA offline after deployment becomes available.


### Flight animation correction — 2027-01-01

The current owner QA target is the complete hunter flight arc: forward-facing animation, readable take-off/ascent/hover/descent silhouettes, and a landing recovery that remains visible after ground contact.

Implementation checkpoint:
- Correct the animation-only Mesh2Motion rig's opposite local forward axis at the retargeted pelvis quaternion track. Do not rotate the gameplay root, camera or joystick heading to compensate for an animation-source convention.
- Keep the dedicated take-off and landing one-shots; extend the landing window to 1.3 seconds so the recovery pose is not cut off immediately after ground contact.
- Add distinct additive rig poses for take-off, ascent, hover, descent and landing. Remove prior-frame offsets before advancing mixers so untracked joints cannot accumulate rotational drift.
- Prefer the super-flight clip during ascent; retain speed-based selection for sustained forward flight.
- Bump the service-worker cache version. No wildlife, world, weapon, save-data or unrelated game systems are changed.

Status: implementation committed to main; automated checks and deployed/device visual QA must be recorded separately. Owner QA is required to confirm actual facing and animation quality on the target phone.


## Khoi Khoi Hunt — Flight Feel Correction — January 1, 2027

- The hunter must communicate self-propelled flight, not appear suspended by an external force. Keep the gameplay root upright; animate the authored flight upper-body pose and blend the retargeted Running leg cycle according to horizontal movement.
- Neutral hover uses relaxed legs and no full-body tilt. Moving flight increases run-leg overlay weight and cadence; take-off begins immediately with a short powered push rather than input delay.
- Fixed additive joint poses were removed because they fought the authored flight clip and held the character in a static angled pose. Preserve flight physics, ground locomotion, camera and controls.
- Verify on Android: take-off, powered cruise, fast cruise, neutral hover, acceleration/deceleration, turns, descent and landing recovery. CI is not visual device QA.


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


## Khoi Khoi Hunt — World Map Heading & Visible Coast Travel — January 2, 2027

- Correct the north-up world-map player triangle using the hunter's Three.js local -Z forward vector: map bearing is `atan2(-sin(heading), cos(heading))`. Do not add a 180-degree reversal; the CSS triangle's unrotated border shape already points north. Validate all four cardinal headings on Android.
- Make WORLD MAP a persistent control in the compact HUD rather than hiding it inside the expanded HUD details.
- Add a persistent COAST fast-travel action beside WORLD MAP. It invokes the existing coast teleport routine and closes the map. Keep the existing TELEPORT TO COAST and RETURN TO CAMP actions inside the map as well.
- Do not change world coordinates, coast access/wading, camera/teleport mechanics, player movement, wildlife, save data or unrelated HUD content.
- Verification boundary: run repository CI/build against the exact pushed commit. Owner must visually verify arrow alignment and coast-button visibility/function on the installed Android PWA; source and CI do not prove device QA.
- Replaced the zero-size CSS border triangle for the world-map player with a 20×26px clipped shape. Its nonzero box gives rotation a real centre; keep the red tip aligned to the hunter's local -Z forward vector using `atan2(-sin(heading), cos(heading))`. The gold movement vector remains independent. Check north/east/south/west headings on Android; CI is not device QA.



### Khoi Khoi Hunt — World-map forward vector & grounded sprint recovery — January 2, 2027
- Render a clearly readable arrow with an explicit tip, and derive its map bearing from the hunter root's actual local -Z world-forward vector (quaternion), not a separately inferred heading. Keep the gold movement vector independent.
- Grounded sprint must remain visibly animated if the optional remote Running.fbx fails or retargets without usable leg tracks. Reject run clips with fewer than two usable leg tracks and drive the mapped hunter leg bones with a speed-driven procedural sprint fallback. Do not disable all grounded gait merely because the character GLB loaded.
- The sprint hold button captures its pointer until pointer-up/cancel so touch movement outside the button bounds cannot silently cancel sprint.
- Bump the service-worker cache version for this release so installed PWAs install the new worker and discard the prior app cache. CI/deployment are not Android visual QA.


## Ocean milestone 2 — underwater habitat, atmosphere and swim presentation — January 2, 2027

- Added deterministic, low-poly shelf habitat details to the continuous ocean: three coral colour families, swaying kelp, and an animated instanced fish school. Placement is seeded from world coordinates and the habitat is concentrated on the shelf/upper slope rather than filling the deep basin uniformly.
- Added a bounded underwater plankton/sediment point cloud that is only visible while the player is submerged. Touch devices use a smaller fish school and particle count.
- Added a lightweight animated caustic contribution to the seabed material, shoreline foam patches, and an instanced low-poly cloud deck driven by the existing weather-cycle cloudiness.
- Added procedural swim strokes for the fully rigged hunter using the existing detected arm/forearm and leg bones, applied after animation mixer updates. The rest quaternions are retained so the authored idle/walk/flight animations can resume when leaving the water.
- Fixed an atmosphere transition defect: the depth-specific underwater fog now restores the existing day/night/weather fog values when the player surfaces or returns to land.
- Bumped the service-worker cache from v99 to v100 so installed PWAs request the updated application assets. This is a cache-version change, not proof of offline acceptance.
- Mobile limits: fewer fish and suspended particles on touch devices; coral, kelp, fish and clouds use shared/instanced geometry where possible. No post-processing render pass or new external model dependency was introduced.
- Acceptance still outstanding: run CI/typecheck/tests and production build; inspect a real browser preview; verify underwater appearance, rigged animation and surface/beach/flight transitions on the owner's Android device; verify an online install/launch followed by airplane-mode reopen. Do not claim visual, mobile or offline acceptance until those tests are actually performed.
- Atmospheric work remains partial: the cloud deck now responds to the weather cycle, and existing sky/sun/fog continue to follow the day/night cycle. A fully developed horizon/sky gradient, volumetric haze, sun path/reflection and sunset lighting pass remains outstanding.


## Ocean correction and transition pass — January 2, 2027

- Replaced the semi-transparent ocean surface with an opaque water surface so the seabed and its details cannot bleed through as surface-level moving patches. Reduced specular intensity and wave amplitude/frequency for a calmer mobile-friendly read.
- Removed the 18 detached shoreline foam planes; they read as an artificial repeated strip rather than a continuous surf boundary. Shoreline polish is deferred until a coherent shore-following treatment can be implemented and visually reviewed.
- Removed animated view-space seabed caustics for this pass. The previous moving pattern could appear through the transparent surface as an unexplained brown moving feature. The seabed remains matte and region-coloured.
- Ocean entry is contact-based: players retain flight above the water and enter swimming only when they reach the surface. At the surface, an intentional ascend input now initiates takeoff directly from the water; diving still requires surfacing first. Beach exit remains available by swimming to shore.
- This is a targeted visual/transition correction, not proof of Android visual QA. Recheck the ocean boundary, surface appearance, beach return and device performance on the owner's phone before declaring acceptance.



## Khoi Khoi Hunt — Atmosphere, animation recovery & mobile optimisation roadmap — January 2, 2027

### Current verified checkpoint
- Latest inspected `main` checkpoint: `11c5f73d16aafb62fa4e6297ab45b43f2e8f07ee` — ocean surface and flight-transition correction.
- Build, Verify Admin Hub Games, and Wardrobe Generated Player Assets workflows all completed successfully on this exact main SHA.
- This is CI evidence only. No current browser visual QA, Vercel deployment verification, Android QA, or offline-device acceptance is claimed.
- The atmosphere is still a placeholder-quality system, not complete: `ImpalaHuntGame.tsx` currently uses a flat `scene.background` colour interpolation, `THREE.Fog` around 42–190 world units, and only 18 touch / 30 desktop instanced low-poly cloud ellipsoids in a small area around Z=-125. The camera currently has a 260-unit far plane. The day/night/weather loop already drives basic sky/fog/light colours and rain; extend that source of truth rather than creating a competing clock.
- Renderer baseline is Three.js WebGL, ACES filmic tone mapping, touch pixel ratio capped at 1.0, and touch shadow maps disabled. Preserve WebGL and the phone-first frame budget.

### Next milestone A — real distant horizon and atmosphere (do this before animation/mobile work)
Goal: the player should see a coherent, atmospheric world edge from the savanna, high ground, coast and ocean, with distant landforms fading naturally into the sky rather than seeing a short fog cutoff or a small local cloud cluster.

Implementation order:
1. Inspect the actual terrain sampler, terrain chunk LOD, ocean surface bounds, camera follow/altitude and current day/weather loop before changing any rendering ranges. Keep one shared world clock and sun direction.
2. Establish a world-scale-aware far-view budget. The current 260-unit camera far plane and 42–190 fog range are too short for the intended continent-to-ocean views. Extend useful visibility deliberately, set a sensible near/far pair, and tune distance fog to blend distant terrain/ocean into the horizon. Do not simply set an enormous far plane without checking depth precision, z-fighting, terrain chunk visibility and mobile fill cost.
3. Add a proper sky dome/sky shader using the official Three.js WebGL `Sky` addon (`three/addons/objects/Sky.js`) as the first candidate, with the existing Three.js version. Drive its sun position and atmospheric parameters from the existing day cycle. Keep a simple shader/gradient fallback if device testing exposes a driver or performance issue.
4. Build the distant horizon from the actual regional landform language: distant terrain/mesa silhouettes should remain consistent with the existing terrain sampler and region layout. Use a low-detail horizon representation/LOD only where the current terrain chunks do not already cover the view; do not add an arbitrary enclosing wall, cylinder or disconnected backdrop.
5. Replace the small local cloud cluster with a broad, stable, seeded cloud field: horizon-scale layers plus a restrained overhead layer, varied cloud profiles and soft silhouettes. Use shared geometry/instancing or a small number of shader/billboard layers; avoid one mesh/material/draw call per cloud. Keep clouds world-stable (no obvious orbit around the player), wind-driven, and tied to existing weather cloudiness. Avoid transparent overlap sorting artefacts and sphere-bubble appearance.
6. Add aerial perspective with distance/height-aware fog and colour desaturation. Use the same atmospheric palette for sky, fog and distant terrain so the horizon does not show a seam. Underwater fog must continue to override the above-water atmosphere only while submerged and restore it on surfacing/shore exit.
7. Make sunlight physically legible: one coherent sun direction drives the sky, directional light, terrain/cloud tint and ocean highlights. Use warm low-angle sunrise/sunset colour and long readable light direction, a restrained sun disc/glow if it survives mobile testing, cool twilight transition, and a deliberate night state. Keep exposure/ACES consistent; avoid stacking fake glows or expensive bloom.
8. Sunset must be a visible transition rather than a brief colour lerp: warm horizon band, orange/rose light on clouds, warm low-angle illumination and matching fog/ocean response, then twilight/night. Keep the existing day-cycle duration unless product review explicitly changes it.
9. Keep rain/weather integration working. Weather changes cloud density/colour and haze gently; it must not abruptly change fog distance or make the world disappear.

Technical constraints:
- Stay on Three.js WebGLRenderer; do not adopt WebGPU-only packages or `@pmndrs/sky` (its documented renderer target is WebGPU).
- No paid assets, paid services, new external model dependencies, volumetric raymarching, or mandatory post-processing pipeline for this pass.
- Prefer official Three.js addons/APIs and small custom GLSL only where required. Keep shader code GLSL-safe; add tests for any extracted pure atmosphere math.
- Do not modify player movement, camera controls, map-facing, flight/swim transitions, wildlife AI, combat, terrain collision, or world bounds as part of atmosphere work.
- Keep cloud/sky rendering independent of terrain collision and gameplay simulation.
- Update `public/sw.js` cache version only if shipped application assets/code require a release cache boundary; an AGENTS-only documentation update does not need a cache bump.

Atmosphere acceptance:
- Visually inspect at ground level in savanna, from the highest accessible mountain, along the rocky transition, on the beach, while flying above land/ocean, and from the ocean surface.
- Horizon remains coherent through camera turns and player movement; no visible fog wall, hard sky/terrain seam, cloud orbit, cloud popping, z-fighting or detached cloud strip.
- Sunrise, midday, sunset, twilight and night are distinct and smoothly connected; sun direction, sky, clouds, terrain, fog and ocean agree.
- Underwater colour/fog remains isolated and restores correctly on surfacing.
- Check a real desktop browser and the owner's Android phone. CI alone is not visual acceptance.

### Next milestone B — remaining hunter animation recovery (after atmosphere checkpoint)
Known outstanding signal from recent device diagnostics: `Running.fbx` fails to load/retarget, with `ANIMATION RETARGET ERROR · run · run retarget produced fewer than two usable leg tracks`. A procedural gait fallback exists; preserve it as a safety net.

1. Inspect every animation source actually used by the hunter (embedded GLB clips, local GLB flight clips and remote FBX fallbacks), source skeleton names, target skin/bones, clip duration and track paths. Do not assume a Mixamo naming scheme without inspecting the loaded source.
2. Diagnose the run retarget failure from source/target skeleton mapping and track binding. Validate the mapping and usable left/right leg tracks before creating an action; normalise naming only where evidence supports it.
3. Ensure mixer roots match the target skinned mesh/bone hierarchy. Preserve root-motion ownership in gameplay physics; animation must not move the gameplay root or alter camera/heading.
4. Audit idle → walk → sprint, takeoff → flight/hover/descent → landing, swim strokes, death and recovery. Prevent competing mixers/actions from writing the same bones unintentionally; use explicit weights/fades and restore rest poses.
5. Prefer reliable local/free assets already in the repository. Remote animation downloads must fail gracefully; a failed optional clip must never freeze or disable the working procedural fallback.
6. Add focused tests for pure track classification/mapping/clip acceptance where possible. Verify the actual rendered hunter on desktop and Android; passing a retarget unit test is not proof of correct posing.

Animation acceptance:
- No missing/failed required animation assets; optional remote failures are clearly reported and have a working fallback.
- Grounded walk and sprint show a natural alternating leg cycle; flight transitions are readable; swim animation works without corrupting land/flight poses.
- No root drift, skating beyond expected movement, broken limbs, pose snapping, frozen mixer or console/WebGL errors.

### Next milestone C — measured mobile optimisation (after animation checkpoint)
Recent owner diagnostics on a 384×750 touch profile / 8 CPU threads / 4 GB device showed about 42 FPS average, 23.8 ms average frame, 33.4 ms p95/worst, 32 draw calls, 79,402 triangles, 290 geometries, 85 textures, 25 shader programs, 1,657 scene objects, 741 meshes, 158 instanced meshes, 66 skinned meshes and ~51 MB JS heap. Treat these as a baseline snapshot, not a guaranteed target or GPU-time measurement. The 3.6 ms render-submit figure is CPU submission time, not GPU frame time.

Optimisation order:
1. Re-run the same diagnostic workload after atmosphere and animation; compare like-for-like scene, device, viewport and duration. Track average and p95 frame time, dropped frames, CPU update/wildlife/pathfinding/render-submit, draw calls, triangles, geometries, textures, shader programs, scene objects and JS heap.
2. Profile before cutting quality. Find per-frame allocations, repeated traversals, unnecessary matrix uploads, per-object update loops, shader compile stutter, texture pressure and hidden/offscreen objects.
3. Use the existing proximity architecture consistently: distance tiers for terrain, vegetation, static props, wildlife, animation and effects; frustum/distance culling; deterministic seeds; shared geometry/materials; instancing for repeated static/animated populations.
4. Move expensive decorative animation to bounded update rates or distance tiers. Do not update distant kelp/fish/cloud/ambient effects at full frame rate when their visual difference is imperceptible.
5. Set explicit mobile budgets for visible draw calls, triangles, texture dimensions/memory, skinned characters and active animation mixers. Avoid adding post-processing or expensive transparent layers to solve visual problems.
6. Keep adaptive quality conservative and observable: reduce optional particles/cloud detail/shadows/vegetation density when sustained frame-time thresholds are exceeded; restore gradually with hysteresis. Never reduce control responsiveness, simulation correctness, collision or essential wildlife behaviour.
7. Check GPU resource disposal on chunk/scene teardown, texture reuse, shader variant count and context-loss recovery. Avoid per-frame garbage collection pressure.
8. Keep touch pixel ratio cap at or below the current 1.0 until measurements justify a change. Preserve responsive controls and 60 Hz input/simulation feel; do not impose a blanket 30 FPS cap.
9. Repeat Android checks at the owner's 384×750 touch profile and on desktop. Separately test install/update/offline behaviour; build success is not PWA acceptance.

Mobile acceptance:
- Maintain responsive controls and stable movement; no visual popping or missing nearby detail from LOD changes.
- Demonstrate a measured improvement or a clearly justified quality/performance trade-off against the same baseline workload.
- No WebGL errors/context loss, shader compilation failures, unbounded scene/resource growth or severe long tasks.
- Owner's real Android device QA remains mandatory; never report it as complete without actual device evidence.

### Execution sequence and protected boundaries
- Complete A (atmosphere/horizon) as its own scoped branch/checkpoint and return it to `main); then B (animation), then C (mobile optimisation). Do not bundle all three into one broad refactor.
- At each milestone: inspect current `main` and this contract, make scoped changes, review the diff, add/update focused tests, run CI/build, checkpoint to `main`, and report exactly what was and was not verified.
- Do not reopen the completed ocean correction unless a specific new defect is demonstrated.
- Do not claim visual/Android/offline acceptance from CI, code inspection, or a Vercel build.



## Khoi Khoi Hunt — follow-up coastal strip and installed-PWA cache correction — January 2, 2027

- Owner Android screenshot showed the detached coastal strip was still visible after the ocean correction, and the previous moving brown surface effect / poor underwater appearance remained reported.
- Root cause investigation found a second, separate coastal ribbon named `coastTrail` in `ImpalaHuntGame.tsx` (a translucent triangulated ribbon running from Z=-454 to Z=-574). It was not one of the 18 foam planes removed in the ocean correction. The remaining ribbon has now been removed; no replacement strip/foam is added.
- Critical release-cache issue: `public/sw.js` still used `admin-hub-games-v100` after the ocean correction changed application code. An installed PWA could continue serving cached old JavaScript, making removed foam/caustics appear to remain. The cache key is now `admin-hub-games-v101` so the next service-worker update can replace the stale cache. This cache bump is required for this code release.
- Current direct-to-main fix commits: `fae8ffcea1d77a7d917a7ca7430b7df6a313f837` (remove coastal ribbon) and `60fd4c0948c8e619e072780ee4dc9a33200228db` (service-worker cache v101).
- The user's screenshot confirms the strip and generally poor scene presentation, but it does not show the underwater view or identify the moving brown object with certainty. The stale cache is a strong explanation for old effects persisting, not proof that every reported defect is solved.
- Next owner QA must first confirm the installed app has updated to the v101 worker (close/reopen or accept the app update/reload when prompted), then check the coast and underwater. If the brown object remains on the newly updated build, isolate it by toggling/temporarily disabling candidate underwater fish/particles and inspect the rendered surface from above and below. Do not label fish or particles as the cause without a controlled reproduction.
- Underwater quality is still an open visual acceptance issue. After cache refresh, inspect actual phone screenshots/video at shallow, mid and maximum dive depth. Evaluate surface visibility, light falloff, seabed scale/material, fog colour/distance, coral/kelp/fish density and character visibility. Avoid adding more decorative assets until the base water colour, visibility, scale and depth layering are convincing.
- The screenshot also reconfirms that the current sky/horizon implementation is a placeholder and remains a separate planned atmosphere milestone. Do not conflate the coast ribbon/cache fix with completion of horizon/cloud/sunset work.
- CI/build or a cache-version bump is not proof of Android visual acceptance. Report the fixes as code changes until the owner verifies the updated installed app.


## Khoi Khoi Hunt — marine asset audit and reliable PWA update checkpoint — January 2, 2027

### Asset audit findings (verified from the main-branch binary asset records)
- `public/assets/khoi-khoi-hunt/environment/ocean-wave-tile/ocean-wave-tile.glb` is a real GLB containing two mesh nodes: `ocean-wave-tile_body` and `ocean-wave-tile_water`. Its water material has PBR roughness approximately 0.06 and embedded colour texture; the body includes embedded normal, base-colour and metallic/roughness textures. The model is already listed in `ASSET_URLS` and in the service-worker core asset list, but the current game does not call `loadGrab3D(ASSET_URLS.oceanWaveTile, ...)`. Do not blindly repeat this tile along the coast: its glossy water material and repeated geometry could create another obvious ribbon/strip. First inspect actual geometry bounds, mesh orientation, material appearance and placement in a rendered scene; if used, confine it to small local shoreline/wave-break details and tune its material against the continuous ocean shader.
- `beach-segment.glb` is a separate textured GLB with one body mesh, embedded normal/base-colour/metallic-roughness textures; it is already loaded by the current game. Preserve the established beach placement and do not disturb the village/hunter camp.
- `kenney_fish-pack_2.zip` contains 392 archive entries. It is a 2D sprite/texture pack (PNG, SVG and sprite sheets), including fish colour variants, seaweed, bubbles, rocks and terrain tiles. It does not provide rigged 3D fish or 3D coral models. Use it only as 2D/sprite-sheet visual material if the game deliberately adds a compatible billboard/sprite layer; do not present its images as 3D models.
- `fishing_free.zip` contains only five entries: two PNG sprite sheets, an item list and a licence file. It is not a 3D environment/model pack. Inspect the licence text before reusing the sheets in shipped runtime content.
- Existing underwater scene is still mostly procedural: continuous vertex-coloured seabed, instanced primitive outcrops/coral, cylinder kelp, procedural fish and particles. Avoid adding more generic primitive clutter. The next meaningful asset pass should identify actual 3D marine assets already present elsewhere in the repo or use authored, coherent low-poly silhouettes with a deliberate art direction. No new paid assets or services.
- Do not treat the unused ocean-wave tile as the cause of the earlier strip without visual proof. The removed coast ribbon and detached foam planes are separate previous corrections.

### PWA update behaviour — release checkpoint v102
- Previous `public/sw.js` called `self.skipWaiting()` automatically at the end of installation. This activated new workers without waiting for the running app to show its existing update notice; consequently `controllerchange` could occur while no notice existed, so the current page was not reloaded. This matches the owner's report of two recent commits not showing a reload prompt.
- New worker lifecycle must wait by default. Only the explicit `SKIP_WAITING` message sent by the visible RELOAD GAME button may activate a waiting worker. The active page reloads on `controllerchange` after that user action.
- App update notice wording is now `GAME UPDATE READY / RELOAD GAME`; it is announced as a status/live region. Check for updates at registration, when the page is shown, and when the installed app returns to foreground (throttled to avoid repeated checks).
- Service-worker cache version is `admin-hub-games-v102`. Keep this version in sync with release changes to ensure the browser fetches the new worker.
- First install should not show an update prompt; a later worker update should wait and display the prompt. If offline, update checks may fail harmlessly and retry on next foreground/online visit.
- The service worker still calls `clients.claim()` on activation. Do not force a page reload for first install; only reload after an explicit waiting-worker activation with the update notice visible.
- Acceptance requires an actual installed Android PWA update test: deploy a version change, open/resume the app, confirm the notice is visible, tap RELOAD GAME, confirm the page reloads into the new build, and confirm no repeated prompt. CI cannot prove this browser lifecycle.

### Marine environment execution boundaries
1. Binary asset inventory and GLB metadata audit are complete to the extent available through repository blob metadata. The ZIP directory listings are inspected; image contents and the text inside compressed licence files have not yet been extracted/rendered. Do not claim a full visual asset review of those archives.
2. Next inspect the ocean tile's bounds/materials in a local/rendered viewer before runtime integration. Keep its glossy water surface separate from the continuous ocean plane unless visual tests prove they can coexist without z-fighting, tiling seams or a second visible strip.
3. For a convincing ocean, work in layers: shore transition; shallow sandy shelf; mid-depth reef/kelp; deep rocky basin; marine life; underwater light/fog. Use existing bathymetry for placement and keep decoration separate from swim/collision logic.
4. Kenney sprite sheets are suitable for a low-cost distant sprite layer only if atlas extraction and orientation/billboarding are implemented cleanly; they are not substitutes for near-field 3D fish.
5. Keep proximity rendering and touch budgets: share geometry/materials, instance repeated static assets, update distant life at reduced rates, and avoid a large transparent particle cloud or full-scene raymarching.
6. Preserve village and hunter camp assets/placement, player movement, map-facing, wildlife AI, combat, terrain collision and ocean swim/flight transitions.
7. Do not claim steps 3–7 complete merely because the asset inventory and PWA fix are committed. Visual integration, underwater art direction, tests, CI, deployed update prompt and real Android QA must each be verified independently.


## Khoi Khoi Hunt — Coastline / Ocean Surface Contract

- The CC0 Beach Segment GLB is one combined textured mesh (not separately addressable sand and water submeshes). Its 4 m footprint is instanced across the central beach frontage.
- Beach placements are centred at Z=-598 so the seaward edge meets the continuous ocean surface boundary at Z=-600; avoid leaving a detached 6 m water/terrain gap.
- The beach tile's glossy shallow-water portion is retained as part of the authored single mesh. Do not add a second overlapping wave-tile water mesh at this boundary.
- The CC0 Ocean Wave Tile GLB contains separate body and glossy water meshes, 6,254 triangles per tile. It is an inspected reference asset, not currently part of runtime rendering: large repeated fields would add substantial geometry and risk obvious 4 m repetition on mobile.
- The continuous ocean plane remains the sole authority for surface rendering, swimming and depth. Its vertex shader swell equations must match `sampleOceanSurfaceY` in `ocean-world.ts`; update both together if wave motion changes.
- Ocean vertex colours encode the shared bathymetry: turquoise shallows transition through shelf teal to deep blue. Keep the surface opaque and double-sided so the underwater seabed does not visually bleed through it.
- Preserve the shared bathymetry sampler, seabed, beach approach, player swim/flight transitions and proximity-rendered land systems when iterating on coastal appearance.
- No detached shoreline ribbon or foam decal may be introduced without a demonstrated, camera-tested reason.
- CI/build success does not establish visual or Android QA. Verify land-to-water transition from beach, waterline, underwater and aerial viewpoints on real devices before calling the coast visually accepted.
