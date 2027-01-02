export const OCEAN_SHORE_Z = -600;
export const OCEAN_WEST = -260;
export const OCEAN_EAST = 260;
export const OCEAN_SOUTH = -1600;
export const OCEAN_MAX_DEPTH = 220;

export type OceanSwimState = { depth: number };

export function isInsideOcean(x: number, z: number): boolean {
  return Number.isFinite(x) && Number.isFinite(z)
    && x >= OCEAN_WEST && x <= OCEAN_EAST
    && z <= OCEAN_SHORE_Z && z >= OCEAN_SOUTH;
}

/** Smooth continental shelf into a deep, gently undulating ocean basin. */
export function sampleOceanDepth(x: number, z: number): number {
  if (!isInsideOcean(x, z)) return 0;
  const offshore = Math.max(0, OCEAN_SHORE_Z - z);
  const shelf = 4 + 42 * (1 - Math.exp(-offshore / 95));
  const basin = 178 * (1 - Math.exp(-Math.max(0, offshore - 100) / 410));
  const ridge = 8 * Math.sin(x * 0.021 + z * 0.006) + 5 * Math.sin(z * 0.017 - x * 0.009);
  const trench = 18 * Math.exp(-Math.pow((x - 72 - Math.sin(z * .006) * 28) / 42, 2)) * Math.min(1, offshore / 170);
  return Math.max(2, Math.min(OCEAN_MAX_DEPTH, shelf + basin + ridge - trench));
}

/** Keep the CPU swim/ripple height exactly aligned with the rendered ocean vertex shader. */
export function sampleOceanSurfaceY(x: number, z: number, timeSeconds = 0): number {
  const swellA = Math.sin(x * .035 + z * .018 + timeSeconds * .72) * .11;
  const swellB = Math.sin(x * .014 - z * .031 + timeSeconds * .43) * .075;
  const cross = Math.sin((x + z) * .052 - timeSeconds * .91) * .035;
  return swellA + swellB + cross;
}

export function updateOceanSwimState(state: OceanSwimState, lift: number, dt: number): OceanSwimState {
  const safeDt = Math.max(0, Math.min(.05, Number.isFinite(dt) ? dt : 0));
  const safeLift = Number.isFinite(lift) ? Math.max(-1, Math.min(1, lift)) : 0;
  return { depth: Math.max(0, Math.min(OCEAN_MAX_DEPTH - 2, state.depth - safeLift * 8.5 * safeDt)) };
}

export function getOceanDepthBand(depth: number): "shelf" | "slope" | "deep" {
  return depth < 28 ? "shelf" : depth < 105 ? "slope" : "deep";
}
