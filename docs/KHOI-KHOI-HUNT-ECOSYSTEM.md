# Khoi Khoi Hunt — ecosystem and field economy

This document records the active-field rules introduced for the Khoi Khoi Hunt golden baseline. The game owns this simulation; it is not a claim that the separate Living World game or an offline/background world clock is complete.

## Core loop

- The player hunts prey, retrieves a carcass and delivers it to the village.
- Each delivered prey carcass adds **2 spears**, subject to a **20-spear carrying cap**.
- Each lion kill records a **lion trophy** and adds **5 spears**, subject to the same cap.
- Sticks and stones remain optional supply gathering and crafting paths only when the carried spear reserve is three or fewer. Selective hunting and returning carcasses is the normal field objective.
- Local career records retain lion trophies, carcasses delivered, spears earned and successful carcass hunts. Death-milestone archives include trophy and delivery counts. Wildlife extinction creates a separate local field archive.

## Wildlife balance

The live prey count is summarized against these player-facing thresholds:

| Stage | Living prey | Meaning |
|---|---:|---|
| Prosperous | 55+ | Healthy hunting ground; prey can support the hunter and territorial lions. |
| Huntable | 40–54 | Hunt selectively; do not overharvest. |
| Under pressure | 18–39 | Reduce lion pressure; the ecology board prioritizes taking down a lion. |
| Critical | 1–17 | Immediate conservation pressure; a lion kill is the priority while any lion remains. |
| Extinct | 0 | Field lost; input and population recovery stop, and a local extinction record is archived. |

Three lion territories feed locally. Each living lion can take a nearby prey animal on a staggered 90-second feeding interval. Lion kills become ordinary recoverable prey carcasses and count against the population.

When prey is between 40 and 54, species may recover toward their targets. Below 40, recovery is deliberately gated until at least one of the three lions has been killed, creating the intended three-minute reprieve. Recovery then advances on a 30-second per-species clock, subject to habitat caps and carcass-retention limits. A lion carcass remains in its three-minute lifecycle before that territory's lion returns. The player can use this reprieve to let the herds recover toward the prosperous threshold.

## Simulation boundary

- The field ecology runs while a field session is active, regardless of the hunter's current location in the world.
- It does **not** continue simulating while the game is closed, suspended, or sitting on the title screen. Persisted wildlife counts and predator lifecycle are local-first; full elapsed-time background simulation is a separate future capability and must not be claimed here.
- Animal rendering and animation remain subject to the existing mobile performance constraints. Do not increase herd counts, model detail, or mixer counts until profiling demonstrates headroom.
- The current 12 Hz wildlife decision loop is retained. Performance work should reduce the measured wildlife-step cost before expanding the active ecosystem.

## Extension rule

New habitat and wildlife assets should be added through the existing asset registry and bounded loader queue, with source triangle/texture cost and licence recorded. Prefer shared geometry/materials, low-cost distant representations, bounded animation mixers, and proximity-based detail. A larger world should increase what the player encounters without linearly increasing per-frame simulation work.
