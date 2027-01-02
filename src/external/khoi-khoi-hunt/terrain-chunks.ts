import * as THREE from "three";
import { getKhoiTerrainSurfaceWeights, sampleKhoiTerrainHeight, type TerrainColourStop } from "./terrain";

export type KhoiTerrainLod = 0 | 1 | 2;
export type KhoiTerrainChunk = { id: string; centerX: number; centerZ: number; mesh: THREE.Mesh; lod: KhoiTerrainLod };
export const KHOI_TERRAIN_CHUNK_WIDTH = 115;
export const KHOI_TERRAIN_CHUNK_DEPTH = 125;
export const KHOI_TERRAIN_CHUNK_COLUMNS = 4;
export const KHOI_TERRAIN_CHUNK_ROWS = 8;
const KHOI_TERRAIN_CHUNK_COUNT = KHOI_TERRAIN_CHUNK_COLUMNS * KHOI_TERRAIN_CHUNK_ROWS;
const TERRAIN_NORMAL_SAMPLE_STEP = 1.25;
const TERRAIN_SKIRT_DEPTH = 34;

export function getKhoiTerrainLod(distance: number): KhoiTerrainLod {
  if (distance <= 155) return 0;
  if (distance <= 325) return 1;
  return 2;
}

export function getKhoiTerrainChunkCenters() {
  return Array.from({ length: KHOI_TERRAIN_CHUNK_COUNT }, (_, index) => {
    const column = index % KHOI_TERRAIN_CHUNK_COLUMNS;
    const row = Math.floor(index / KHOI_TERRAIN_CHUNK_COLUMNS);
    return { id: `${column}:${row}`, centerX: -230 + KHOI_TERRAIN_CHUNK_WIDTH * (column + .5), centerZ: 250 - KHOI_TERRAIN_CHUNK_DEPTH * (row + .5) };
  });
}

/** Keep active edge-neighbours within one LOD step to bound silhouette and seam error. */
export function getBalancedKhoiTerrainLods(playerX: number, playerZ: number, activeRadius = 680): KhoiTerrainLod[] {
  const centers = getKhoiTerrainChunkCenters();
  const active = centers.map(({ centerX, centerZ }) => Math.hypot(centerX - playerX, centerZ - playerZ) <= activeRadius);
  const levels = centers.map(({ centerX, centerZ }, index) => active[index]
    ? getKhoiTerrainLod(Math.hypot(centerX - playerX, centerZ - playerZ))
    : 2 as KhoiTerrainLod);
  let changed = true;
  while (changed) {
    changed = false;
    for (let row = 0; row < KHOI_TERRAIN_CHUNK_ROWS; row++) {
      for (let column = 0; column < KHOI_TERRAIN_CHUNK_COLUMNS; column++) {
        const index = row * KHOI_TERRAIN_CHUNK_COLUMNS + column;
        if (!active[index]) continue;
        const neighbours = [column + 1 < KHOI_TERRAIN_CHUNK_COLUMNS ? index + 1 : -1,
          row + 1 < KHOI_TERRAIN_CHUNK_ROWS ? index + KHOI_TERRAIN_CHUNK_COLUMNS : -1];
        for (const neighbour of neighbours) {
          if (neighbour < 0 || !active[neighbour]) continue;
          if (levels[index] > levels[neighbour] + 1) {
            levels[index] = (levels[neighbour] + 1) as KhoiTerrainLod;
            changed = true;
          } else if (levels[neighbour] > levels[index] + 1) {
            levels[neighbour] = (levels[index] + 1) as KhoiTerrainLod;
            changed = true;
          }
        }
      }
    }
  }
  return levels;
}

/** Build a chunk from the global heightfield, with identical edge normals and crack-covering skirts. */
export function buildKhoiTerrainChunkGeometry(stops: TerrainColourStop[], centerX: number, centerZ: number, segments: number) {
  const geometry = new THREE.PlaneGeometry(KHOI_TERRAIN_CHUNK_WIDTH, KHOI_TERRAIN_CHUNK_DEPTH, segments, segments);
  const positions = geometry.attributes.position as any;
  const baseVertexCount = positions.count;
  const basePositions = new Float32Array(positions.array as ArrayLike<number>);
  const baseColours = new Float32Array(baseVertexCount * 3);
  const baseNormals = new Float32Array(baseVertexCount * 3);
  const colour = new THREE.Color();
  const rock = new THREE.Color("#77766d");
  const drySoil = new THREE.Color("#9b8054");
  const gravelColour = new THREE.Color("#8b8170");
  const grassColour = new THREE.Color("#a18b5f");

  for (let i = 0; i < baseVertexCount; i++) {
    const x = centerX + positions.getX(i);
    const z = centerZ - positions.getY(i);
    const height = sampleKhoiTerrainHeight(x, z);
    positions.setZ(i, height);

    let stopIndex = stops.length - 2;
    for (let j = 0; j < stops.length - 1; j++) {
      if (z <= stops[j].z && z >= stops[j + 1].z) { stopIndex = j; break; }
    }
    const from = stops[stopIndex], to = stops[stopIndex + 1];
    const blend = THREE.MathUtils.clamp((from.z - z) / Math.max(.001, from.z - to.z), 0, 1);
    colour.copy(from.color).lerp(to.color, blend);
    const variation = .965 + Math.sin(x * .035 + z * .017) * .018 + Math.cos(z * .029 - x * .011) * .012;
    const dhdx = (sampleKhoiTerrainHeight(x + TERRAIN_NORMAL_SAMPLE_STEP, z) - sampleKhoiTerrainHeight(x - TERRAIN_NORMAL_SAMPLE_STEP, z)) / (2 * TERRAIN_NORMAL_SAMPLE_STEP);
    const dhdz = (sampleKhoiTerrainHeight(x, z + TERRAIN_NORMAL_SAMPLE_STEP) - sampleKhoiTerrainHeight(x, z - TERRAIN_NORMAL_SAMPLE_STEP)) / (2 * TERRAIN_NORMAL_SAMPLE_STEP);
    const slope = Math.hypot(dhdx, dhdz);
    const surface = getKhoiTerrainSurfaceWeights(x, z, height, slope);
    colour.lerp(rock, surface.rock).lerp(drySoil, surface.scrub).lerp(gravelColour, surface.gravel).lerp(grassColour, surface.dryGrass * .12).multiplyScalar(variation);
    baseColours[i * 3] = colour.r; baseColours[i * 3 + 1] = colour.g; baseColours[i * 3 + 2] = colour.b;

    // Fixed world-space central differences give neighbouring chunks the same edge normal,
    // independent of their mesh resolution (computeVertexNormals cannot guarantee this).
    const normal = new THREE.Vector3(-dhdx, dhdz, 1).normalize();
    baseNormals[i * 3] = normal.x; baseNormals[i * 3 + 1] = normal.y; baseNormals[i * 3 + 2] = normal.z;
  }

  const edgeVertices: { indices: number[]; nx: number; ny: number }[] = [
    { indices: Array.from({ length: segments + 1 }, (_, column) => column), nx: 0, ny: 1 },
    { indices: Array.from({ length: segments + 1 }, (_, column) => segments * (segments + 1) + (segments - column)), nx: 0, ny: -1 },
    { indices: Array.from({ length: segments + 1 }, (_, row) => (segments - row) * (segments + 1)), nx: -1, ny: 0 },
    { indices: Array.from({ length: segments + 1 }, (_, row) => row * (segments + 1) + segments), nx: 1, ny: 0 },
  ];
  const skirtVertexCount = edgeVertices.reduce((sum, edge) => sum + edge.indices.length, 0);
  const finalPositions = new Float32Array((baseVertexCount + skirtVertexCount) * 3);
  const finalColours = new Float32Array((baseVertexCount + skirtVertexCount) * 3);
  const finalNormals = new Float32Array((baseVertexCount + skirtVertexCount) * 3);
  finalPositions.set(basePositions); finalColours.set(baseColours); finalNormals.set(baseNormals);
  const baseIndex = Array.from((geometry.index as any).array as ArrayLike<number>);
  let nextVertex = baseVertexCount;
  const skirtIndices: number[] = [];

  for (const edge of edgeVertices) {
    const lower: number[] = [];
    for (const topIndex of edge.indices) {
      const offset = nextVertex * 3;
      finalPositions[offset] = basePositions[topIndex * 3];
      finalPositions[offset + 1] = basePositions[topIndex * 3 + 1];
      finalPositions[offset + 2] = basePositions[topIndex * 3 + 2] - TERRAIN_SKIRT_DEPTH;
      finalColours[offset] = baseColours[topIndex * 3];
      finalColours[offset + 1] = baseColours[topIndex * 3 + 1];
      finalColours[offset + 2] = baseColours[topIndex * 3 + 2];
      finalNormals[offset] = edge.nx; finalNormals[offset + 1] = edge.ny; finalNormals[offset + 2] = 0;
      lower.push(nextVertex++);
    }
    for (let i = 0; i < edge.indices.length - 1; i++) {
      const topA = edge.indices[i], topB = edge.indices[i + 1], bottomA = lower[i], bottomB = lower[i + 1];
      skirtIndices.push(topA, topB, bottomB, topA, bottomB, bottomA);
    }
  }

  geometry.setAttribute("position", new (THREE as any).BufferAttribute(finalPositions, 3));
  geometry.setAttribute("color", new (THREE as any).BufferAttribute(finalColours, 3));
  geometry.setAttribute("normal", new (THREE as any).BufferAttribute(finalNormals, 3));
  geometry.setIndex([...baseIndex, ...skirtIndices]);
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return geometry;
}

export function createKhoiTerrainChunkSet(scene: THREE.Scene, stops: TerrainColourStop[]) {
  const material = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true });
  const chunks: KhoiTerrainChunk[] = getKhoiTerrainChunkCenters().map(({ id, centerX, centerZ }) => {
    const mesh = new THREE.Mesh(buildKhoiTerrainChunkGeometry(stops, centerX, centerZ, 8), material);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(centerX, -.08, centerZ);
    mesh.receiveShadow = true; mesh.frustumCulled = true; mesh.userData.terrainChunkId = id;
    scene.add(mesh);
    return { id, centerX, centerZ, mesh, lod: 2 as KhoiTerrainLod };
  });
  return { chunks, material, lastUpdate: -Infinity };
}

export function updateKhoiTerrainChunkSet(set: ReturnType<typeof createKhoiTerrainChunkSet>, playerX: number, playerZ: number, now: number, stops: TerrainColourStop[]) {
  if (now - set.lastUpdate < 250) return;
  set.lastUpdate = now;
  const levels = getBalancedKhoiTerrainLods(playerX, playerZ);
  for (let index = 0; index < set.chunks.length; index++) {
    const chunk = set.chunks[index];
    const distance = Math.hypot(chunk.centerX - playerX, chunk.centerZ - playerZ);
    chunk.mesh.visible = distance <= 680;
    const nextLod = levels[index];
    if (nextLod === chunk.lod) continue;
    const segments = nextLod === 0 ? 32 : nextLod === 1 ? 16 : 8;
    const previous = chunk.mesh.geometry;
    chunk.mesh.geometry = buildKhoiTerrainChunkGeometry(stops, chunk.centerX, chunk.centerZ, segments);
    previous.dispose();
    chunk.lod = nextLod;
  }
}

export function disposeKhoiTerrainChunkSet(set: ReturnType<typeof createKhoiTerrainChunkSet>) {
  set.chunks.forEach((chunk) => { chunk.mesh.removeFromParent(); chunk.mesh.geometry.dispose(); });
  set.material.dispose();
}
