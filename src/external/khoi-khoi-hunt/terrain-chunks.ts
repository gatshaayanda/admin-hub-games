import * as THREE from "three";
import { sampleKhoiTerrainHeight, type TerrainColourStop } from "./terrain";

export type KhoiTerrainLod = 0 | 1 | 2;
export type KhoiTerrainChunk = { id: string; centerX: number; centerZ: number; mesh: THREE.Mesh; lod: KhoiTerrainLod };
export const KHOI_TERRAIN_CHUNK_WIDTH = 115;
export const KHOI_TERRAIN_CHUNK_DEPTH = 125;
export const KHOI_TERRAIN_CHUNK_COLUMNS = 4;
export const KHOI_TERRAIN_CHUNK_ROWS = 8;
const KHOI_TERRAIN_CHUNK_COUNT = KHOI_TERRAIN_CHUNK_COLUMNS * KHOI_TERRAIN_CHUNK_ROWS;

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
const KHOI_TERRAIN_CHUNK_CHUNK_COUNT = KHOI_TERRAIN_CHUNK_COLUMNS * KHOI_TERRAIN_CHUNK_ROWS;

function buildChunkGeometry(stops: TerrainColourStop[], centerX: number, centerZ: number, segments: number) {
  const geometry = new THREE.PlaneGeometry(KHOI_TERRAIN_CHUNK_WIDTH, KHOI_TERRAIN_CHUNK_DEPTH, segments, segments);
  const positions = geometry.attributes.position as any;
  const colours = new Float32Array(positions.count * 3);
  const colour = new THREE.Color();
  const rock = new THREE.Color("#77766d");
  const drySoil = new THREE.Color("#9b8054");
  for (let i = 0; i < positions.count; i++) {
    const x = centerX + positions.getX(i);
    const z = centerZ - positions.getY(i);
    positions.setZ(i, sampleKhoiTerrainHeight(x, z));
    let stopIndex = stops.length - 2;
    for (let j = 0; j < stops.length - 1; j++) {
      if (z <= stops[j].z && z >= stops[j + 1].z) { stopIndex = j; break; }
    }
    const from = stops[stopIndex], to = stops[stopIndex + 1];
    const blend = THREE.MathUtils.clamp((from.z - z) / Math.max(.001, from.z - to.z), 0, 1);
    colour.copy(from.color).lerp(to.color, blend);
    const height = positions.getZ(i);
    const variation = .965 + Math.sin(x * .035 + z * .017) * .018 + Math.cos(z * .029 - x * .011) * .012;
    const exposedRock = THREE.MathUtils.smoothstep(height, 7, 19) * .28;
    const scrub = THREE.MathUtils.smoothstep(-z, 455, 510) * (1 - THREE.MathUtils.smoothstep(-z, 520, 555)) * .14;
    colour.lerp(rock, exposedRock).lerp(drySoil, scrub).multiplyScalar(variation);
    colours[i * 3] = colour.r; colours[i * 3 + 1] = colour.g; colours[i * 3 + 2] = colour.b;
  }
  positions.needsUpdate = true;
  geometry.setAttribute("color", new (THREE as any).BufferAttribute(colours, 3));
  geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return geometry;
}

export function createKhoiTerrainChunkSet(scene: THREE.Scene, stops: TerrainColourStop[]) {
  const material = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true });
  const chunks: KhoiTerrainChunk[] = getKhoiTerrainChunkCenters().map(({ id, centerX, centerZ }) => {
    const mesh = new THREE.Mesh(buildChunkGeometry(stops, centerX, centerZ, 8), material);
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
  for (const chunk of set.chunks) {
    const distance = Math.hypot(chunk.centerX - playerX, chunk.centerZ - playerZ);
    chunk.mesh.visible = distance <= 680;
    // Hidden chunks return to the cheapest geometry tier so exploration does not
    // leave a trail of high-detail meshes resident behind the player.
    const nextLod = chunk.mesh.visible ? getKhoiTerrainLod(distance) : 2;
    if (nextLod === chunk.lod) continue;
    const segments = nextLod === 0 ? 32 : nextLod === 1 ? 16 : 8;
    const previous = chunk.mesh.geometry;
    chunk.mesh.geometry = buildChunkGeometry(stops, chunk.centerX, chunk.centerZ, segments);
    previous.dispose();
    chunk.lod = nextLod;
  }
}

export function disposeKhoiTerrainChunkSet(set: ReturnType<typeof createKhoiTerrainChunkSet>) {
  set.chunks.forEach((chunk) => { chunk.mesh.removeFromParent(); chunk.mesh.geometry.dispose(); });
  set.material.dispose();
}
