import { describe, expect, it } from "vitest";
import { sampleKhoiTerrainHeight } from "./terrain";

describe("Khoi Khoi terrain heightfield", () => {
  it("keeps established camp, village, waterhole and central coast approach at their current elevation", () => {
    expect(sampleKhoiTerrainHeight(0, 5)).toBe(0);
    expect(sampleKhoiTerrainHeight(-96, -58)).toBe(0);
    expect(sampleKhoiTerrainHeight(24, -92)).toBe(0);
    expect(sampleKhoiTerrainHeight(0, -576)).toBe(0);
    expect(sampleKhoiTerrainHeight(0, -740)).toBe(0);
  });

  it("creates deterministic positive elevation across both southern escarpment massifs", () => {
    const west = sampleKhoiTerrainHeight(-116, -424);
    const east = sampleKhoiTerrainHeight(122, -418);
    expect(west).toBeGreaterThan(10);
    expect(east).toBeGreaterThan(west);
    expect(sampleKhoiTerrainHeight(122, -418)).toBe(east);
  });

  it("adds rolling interior landforms outside protected village and waterhole clearings", () => {
    expect(sampleKhoiTerrainHeight(-92, -235)).toBeGreaterThan(1.5);
    expect(sampleKhoiTerrainHeight(112, -278)).toBeGreaterThan(1.2);
    expect(sampleKhoiTerrainHeight(0, -250)).toBeLessThan(2.2);
  });

  it("extends the southern escarpment into connected outer spurs and benches", () => {
    expect(sampleKhoiTerrainHeight(-194, -392)).toBeGreaterThan(3.5);
    expect(sampleKhoiTerrainHeight(198, -388)).toBeGreaterThan(4);
    expect(sampleKhoiTerrainHeight(-178, -322)).toBeGreaterThan(1);
    expect(sampleKhoiTerrainHeight(180, -318)).toBeGreaterThan(1);
  });

  it("keeps the central southern saddle lower than the adjacent massif peaks", () => {
    const saddle = sampleKhoiTerrainHeight(0, -416);
    expect(saddle).toBeLessThan(sampleKhoiTerrainHeight(-116, -424));
    expect(saddle).toBeLessThan(sampleKhoiTerrainHeight(122, -418));
  });

  it("transitions to the established flat coastal corridor and rejects invalid coordinates", () => {
    expect(sampleKhoiTerrainHeight(0, -450)).toBe(0);
    expect(sampleKhoiTerrainHeight(54, -480)).toBe(0);
    expect(sampleKhoiTerrainHeight(90, -510)).toBe(0);
    expect(sampleKhoiTerrainHeight(Number.NaN, 0)).toBe(0);
    expect(sampleKhoiTerrainHeight(0, Number.POSITIVE_INFINITY)).toBe(0);
  });
});
