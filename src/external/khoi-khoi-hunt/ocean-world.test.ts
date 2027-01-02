import { describe, expect, it } from "vitest";
import { getOceanDepthBand, isInsideOcean, sampleOceanDepth, sampleOceanSurfaceY, updateOceanSwimState } from "./ocean-world";

describe("Khoi Khoi ocean bathymetry", () => {
  it("starts at the established shoreline and extends to a deep offshore basin", () => {
    expect(isInsideOcean(0, -600)).toBe(true);
    expect(isInsideOcean(0, -1600)).toBe(true);
    expect(isInsideOcean(0, -599)).toBe(false);
    expect(sampleOceanDepth(0, -620)).toBeGreaterThan(0);
    expect(sampleOceanDepth(0, -1500)).toBeGreaterThan(120);
    expect(sampleOceanDepth(0, -1500)).toBeLessThanOrEqual(220);
  });

  it("keeps bathymetry deterministic and smoothly increases offshore", () => {
    const near = sampleOceanDepth(0, -620);
    const far = sampleOceanDepth(0, -1250);
    expect(sampleOceanDepth(0, -1250)).toBe(far);
    expect(far).toBeGreaterThan(near);
    expect(sampleOceanDepth(0, -599)).toBe(0);
  });

  it("generates bounded continuous surface swell", () => {
    const a = sampleOceanSurfaceY(12, -840, 3);
    expect(a).toBeGreaterThan(-.23);
    expect(a).toBeLessThan(.23);
    expect(sampleOceanSurfaceY(12, -840, 3)).toBe(a);
    expect(sampleOceanSurfaceY(12, -840, 4)).not.toBe(a);
  });

  it("supports surface swimming, controlled diving and resurfacing", () => {
    const surface = { depth: 0 };
    const dive = updateOceanSwimState(surface, -1, .04);
    expect(dive.depth).toBeGreaterThan(0);
    const deeper = updateOceanSwimState(dive, -1, .04);
    expect(deeper.depth).toBeGreaterThan(dive.depth);
    const rise = updateOceanSwimState(deeper, 1, .04);
    expect(rise.depth).toBeLessThan(deeper.depth);
    let state = { depth: 0 };
    for (let i = 0; i < 1000; i++) state = updateOceanSwimState(state, -1, .04);
    expect(state.depth).toBeLessThanOrEqual(218);
    for (let i = 0; i < 1000; i++) state = updateOceanSwimState(state, 1, .04);
    expect(state.depth).toBe(0);
  });

  it("classifies the continental shelf, slope and deep basin", () => {
    expect(getOceanDepthBand(12)).toBe("shelf");
    expect(getOceanDepthBand(60)).toBe("slope");
    expect(getOceanDepthBand(160)).toBe("deep");
  });
});
