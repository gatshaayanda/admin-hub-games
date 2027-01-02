import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { sampleKhoiTerrainHeight } from "./terrain";
import {
  buildKhoiTerrainChunkGeometry, getBalancedKhoiTerrainLods, getKhoiTerrainChunkCenters,
  getKhoiTerrainLod, KHOI_TERRAIN_CHUNK_COLUMNS, KHOI_TERRAIN_CHUNK_ROWS,
} from "./terrain-chunks";

const stops = [
  { z: 250, color: new THREE.Color("#a58a59") },
  { z: -750, color: new THREE.Color("#d6c39b") },
];

describe("Khoi terrain chunk layout and LOD", () => {
  it("covers the established terrain bounds with stable chunk IDs", () => {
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

  it("keeps every active edge-neighbour within one LOD level over the playable region", () => {
    const chunks = getKhoiTerrainChunkCenters();
    for (let playerX = -250; playerX <= 250; playerX += 50) {
      for (let playerZ = -750; playerZ <= 250; playerZ += 50) {
        const levels = getBalancedKhoiTerrainLods(playerX, playerZ);
        chunks.forEach((chunk, index) => {
          const active = Math.hypot(chunk.centerX - playerX, chunk.centerZ - playerZ) <= 680;
          if (!active) return;
          const row = Math.floor(index / KHOI_TERRAIN_CHUNK_COLUMNS), col = index % KHOI_TERRAIN_CHUNK_COLUMNS;
          for (const neighbour of [col + 1 < KHOI_TERRAIN_CHUNK_COLUMNS ? index + 1 : -1,
            row + 1 < KHOI_TERRAIN_CHUNK_ROWS ? index + KHOI_TERRAIN_CHUNK_COLUMNS : -1]) {
            if (neighbour < 0) continue;
            const other = chunks[neighbour];
            if (Math.hypot(other.centerX - playerX, other.centerZ - playerZ) > 680) continue;
            expect(Math.abs(levels[index] - levels[neighbour])).toBeLessThanOrEqual(1);
          }
        });
      }
    }
  });

  it("adds a downward skirt to all four chunk edges", () => {
    const geometry = buildKhoiTerrainChunkGeometry(stops, -172.5, 187.5, 8);
    expect(geometry.attributes.position.count).toBe(9 * 9 + 4 * 9);
    expect(geometry.index?.count).toBe(6 * 8 * 8 + 4 * 8 * 6);
    geometry.dispose();
  });

  it("keeps shared edge heights and normals identical across different LODs", () => {
    const fine = buildKhoiTerrainChunkGeometry(stops, -172.5, -437.5, 32);
    const coarse = buildKhoiTerrainChunkGeometry(stops, -57.5, -437.5, 16);
    const finePosition = fine.attributes.position, coarsePosition = coarse.attributes.position;
    const fineNormal = fine.attributes.normal, coarseNormal = coarse.attributes.normal;
    for (let row = 0; row <= 16; row++) {
      const fineIndex = (row * 2) * 33 + 32;
      const coarseIndex = row * 17;
      expect(finePosition.getZ(fineIndex)).toBeCloseTo(coarsePosition.getZ(coarseIndex), 6);
      expect(fineNormal.getX(fineIndex)).toBeCloseTo(coarseNormal.getX(coarseIndex), 6);
      expect(fineNormal.getY(fineIndex)).toBeCloseTo(coarseNormal.getY(coarseIndex), 6);
      expect(fineNormal.getZ(fineIndex)).toBeCloseTo(coarseNormal.getZ(coarseIndex), 6);
    }
    fine.dispose(); coarse.dispose();
  });
});
