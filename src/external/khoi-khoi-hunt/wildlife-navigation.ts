export type NavigationDirection = { x: number; z: number };

/**
 * Pick a locally traversable direction when an animal's direct movement is
 * blocked. This is a lightweight steering fallback, not a teleport or a
 * replacement for world collision. The caller supplies the same clearance
 * test used by the actor's movement controller.
 */
export function chooseWildlifeDetour(
  originX: number,
  originZ: number,
  desiredX: number,
  desiredZ: number,
  canOccupy: (x: number, z: number) => boolean,
  probeDistance = 1.8,
): NavigationDirection | null {
  const desiredLength = Math.hypot(desiredX, desiredZ);
  if (desiredLength < 0.0001) return null;

  const baseAngle = Math.atan2(desiredZ, desiredX);
  const offsets = [0, 0.38, -0.38, 0.78, -0.78, 1.18, -1.18, 1.58, -1.58, 2.05, -2.05, Math.PI];
  const steps = Math.max(2, Math.ceil(probeDistance / 0.22));
  let best: NavigationDirection | null = null;
  let bestScore = -Infinity;

  for (let index = 0; index < offsets.length; index += 1) {
    const angle = baseAngle + offsets[index];
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    let clear = true;
    for (let step = 1; step <= steps; step += 1) {
      const distance = (probeDistance * step) / steps;
      if (!canOccupy(originX + x * distance, originZ + z * distance)) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;

    // Prefer progress toward the intended destination; the tiny index bias
    // makes equal left/right choices deterministic rather than jittery.
    const alignment = (x * desiredX + z * desiredZ) / desiredLength;
    const score = alignment - index * 0.0001;
    if (score > bestScore) {
      bestScore = score;
      best = { x, z };
    }
  }

  return best;
}
