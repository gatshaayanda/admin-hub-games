import { describe, expect, it } from "vitest";
import { sampleKhoiTerrainHeight } from "./terrain";

describe("Khoi Khoi terrain heightfield", () => {
  it("keeps established village, waterhole and coast approach areas at their current elevation", () => {
    expect(sampleKhoiTerrainHeight(-96, -58)).toBe(0);
    expect(sampleKhoiTerrainHeight(24, -92)).toBe(0);
    expect(sampleKhoiTerrainHeight(0, -576)).toBe(0);
  });

  it("creates deterministic positive elevation across both southern escarpment massifs", () => {
    const west = sampleKhoiTerrainHeight(-116, -424);
    const east = sampleKhoiTerrainHeight(122, -418);
    expect(west).toBeGreaterThan(10);
    expect(east).toBeGreaterThan(west);
    expect(sampleKhoiTerrainHeight(122, -418)).toBe(east);
  });

  it("transitions back to the existing flat gameplay terrain outside the massifs", () => {
    expect(sampleKhoiTerrainHeight(0, -250)).toBe(0);
    expect(sampleKhoiTerrainHeight(0, -740)).toBe(0);
    expect(sampleKhoiTerrainHeight(Number.NaN, 0)).toBe(0);
  });
});
