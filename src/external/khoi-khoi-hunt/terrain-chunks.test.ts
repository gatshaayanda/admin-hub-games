import { describe, expect, it } from "vitest";
import { getKhoiTerrainChunkCenters, getKhoiTerrainLod, KHOI_TERRAIN_CHUNK_COLUMNS, KHOI_TERRAIN_CHUNK_ROWS } from "./terrain-chunks";

describe("Khoi terrain chunk layout and LOD", () => {
  it("covers the established 460 by 1000 terrain bounds with stable chunk IDs", () => {
    const chunks = getKhoiTerrainChunkCenters();
    expect(chunks).toHaveLength(KHOI_TERRAIN_CHUNK_COLUMNS * KHOI_TERRAIN_CHUNK_ROWS);
    expect(new Set(chunks.map((chunk) => chunk.id)).size).toBe(chunks.length);
    expect(chunks[0]).toEqual({ id: "0:0", centerX: -172.5, centerZ: 187.5 });
    expect(chunks[chunks.length - 1]).toEqual({ id: "3:7", centerX: 172.5, centerZ: -687.5 });
  });
  it("selects progressively coarser detail with distance", () => {
    expect(getKhoiTerrainLod(40)).toBe(0); expect(getKhoiTerrainLod(155)).toBe(0);
    expect(getKhoiTerrainLod(220)).toBe(1); expect(getKhoiTerrainLod(325)).toBe(1);
    expect(getKhoiTerrainLod(500)).toBe(2);
  });
});
