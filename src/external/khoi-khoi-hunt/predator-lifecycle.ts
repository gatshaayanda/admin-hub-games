export const LION_MAX_HEALTH = 3;
export const LION_CARCASS_LIFETIME_MS = 180_000;

/** Returns a bounded 0..1 visual decay value for a saved carcass timestamp. */
export function getCarcassDecayProgress(now: number, carcassAt: number): number {
  if (!Number.isFinite(now) || !Number.isFinite(carcassAt) || carcassAt <= 0 || now <= carcassAt) return 0;
  return Math.max(0, Math.min(1, (now - carcassAt) / LION_CARCASS_LIFETIME_MS));
}

/** Keep legacy saves readable while newer saves persist both timestamps. */
export function getLegacyCarcassStartedAt(deadUntil: number): number {
  return Number.isFinite(deadUntil) && deadUntil > 0
    ? Math.max(0, deadUntil - LION_CARCASS_LIFETIME_MS)
    : 0;
}
