import * as THREE from "three";

export type TerrainColourStop = { z: number; color: THREE.Color };

const smooth01 = (value: number) => {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

const smoothRange = (value: number, from: number, to: number) =>
  smooth01((value - from) / Math.max(0.0001, to - from));

const gaussian = (x: number, z: number, centreX: number, centreZ: number, radiusX: number, radiusZ: number) => {
  const dx = (x - centreX) / radiusX;
  const dz = (z - centreZ) / radiusZ;
  return Math.exp(-0.5 * (dx * dx + dz * dz));
};

// Integer-lattice value noise: stable across sessions and independent of Math.random().
const lattice = (x: number, z: number) => {
  let h = Math.imul(x, 0x1f123bb5) ^ Math.imul(z, 0x5f356495);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967295;
};

const valueNoise = (x: number, z: number) => {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = THREE.MathUtils.lerp(lattice(ix, iz), lattice(ix + 1, iz), ux);
  const b = THREE.MathUtils.lerp(lattice(ix, iz + 1), lattice(ix + 1, iz + 1), ux);
  return THREE.MathUtils.lerp(a, b, uz) * 2 - 1;
};

const fbm = (x: number, z: number) =>
  valueNoise(x, z) * 0.57
  + valueNoise(x * 2.03 + 17.1, z * 2.03 - 9.4) * 0.29
  + valueNoise(x * 4.11 - 5.7, z * 4.11 + 23.8) * 0.14;

/**
 * Deterministic world-space elevation shared by rendering, ground contact and placement.
 *
 * The world keeps its established central village/waterhole/coast routes, while the
 * surrounding interior becomes gently rolling country and the southern scrub develops
 * into a connected escarpment with two climbable massifs and a lower central saddle.
 */
export function sampleKhoiTerrainHeight(x: number, z: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;

  // Preserve the established central beach approach and dune corridor exactly.
  if (Math.abs(x) < 55 && z < -440) return 0;
  // The beach, shoreline and ocean floor are handled by the coastal/water system.
  if (z < -500) return 0;

  const westMassif = gaussian(x, z, -116, -424, 37, 82);
  const eastMassif = gaussian(x, z, 122, -418, 43, 91);
  const westShoulder = gaussian(x, z, -116, -424, 59, 116);
  const eastShoulder = gaussian(x, z, 122, -418, 66, 126);

  const westRidge = 15.5 * westMassif;
  const eastRidge = 21.5 * eastMassif;
  // Outer shoulder spurs broaden the escarpment into a regional landform rather
  // than leaving two isolated peaks against an otherwise level scrub plain.
  const westOuterSpur = 5.2 * gaussian(x, z, -194, -392, 27, 78);
  const eastOuterSpur = 5.8 * gaussian(x, z, 198, -388, 30, 82);
  const westBench = 2.0 * gaussian(x, z, -178, -322, 46, 58);
  const eastBench = 2.2 * gaussian(x, z, 180, -318, 48, 62);
  const foothills = 3.8 * (westShoulder + eastShoulder);

  // Broad, low hills give the interior real topography without turning the village
  // and its established travel lanes into an obstacle course.
  const interiorWeight = smoothRange(z, -390, -225);
  const westInteriorHill = 2.7 * gaussian(x, z, -92, -235, 66, 88);
  const eastInteriorHill = 2.25 * gaussian(x, z, 112, -278, 78, 102);
  const northernRoll = fbm(x * 0.012, z * 0.012) * 1.05
    + fbm(x * 0.029 + 31, z * 0.029 - 13) * 0.42;

  // A rougher, smaller-scale surface belongs to the rocky southern scrub.
  const scrubWeight = smoothRange(z, -520, -465) * (1 - smoothRange(z, -350, -285));
  const scrubRelief = fbm(x * 0.025 - 7, z * 0.025 + 19) * 1.15
    + fbm(x * 0.061 + 41, z * 0.061 - 3) * 0.38;

  // A broad central saddle keeps the existing north/south route legible between massifs.
  const saddle = 1 - 0.88 * gaussian(x, z, 0, -416, 42, 100);

  // Protect the actual camp, village and waterhole clearings from accidental ground lift.
  const campClear = gaussian(x, z, 0, 5, 27, 27);
  const villageClear = gaussian(x, z, -96, -58, 34, 29);
  const waterholeClear = gaussian(x, z, 24, -92, 18, 18);
  const clearingMask = 1 - Math.max(campClear, villageClear, waterholeClear) * 0.995;

  const mountainNoise = fbm(x * 0.047 + 8, z * 0.047 - 16) * (westShoulder + eastShoulder) * 1.15;
  const westWash = 1.25 * gaussian(x, z, -169, -420, 8.5, 76);
  const eastWash = 1.35 * gaussian(x, z, 171, -416, 9.5, 80);
  const landform = westRidge + eastRidge + westOuterSpur + eastOuterSpur
    + westBench + eastBench + foothills + mountainNoise - westWash - eastWash;
  const lowland = (northernRoll + westInteriorHill + eastInteriorHill) * interiorWeight;
  const scrub = scrubRelief * scrubWeight;
  const elevation = Math.max(0, (landform * saddle + lowland + scrub) * clearingMask);
  return elevation < 0.28 ? 0 : elevation;
}

/**
 * Build the continuous sampled terrain surface.
 * A 2.5 m nominal grid captures the broad landforms without introducing an expensive
 * per-frame terrain mesh. Normals and slope/elevation colour masks use the same sampler.
 */
export function createKhoiTerrainGeometry(stops: TerrainColourStop[]): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(460, 1000, 184, 400);
  const positions = geometry.attributes.position as any;
  const colours = new Float32Array(positions.count * 3);
  const colour = new THREE.Color();
  const rockColour = new THREE.Color("#77766d");
  const drySoil = new THREE.Color("#9b8054");

  // First establish the shared heightfield, then derive normals from the actual mesh.
  // This avoids four extra terrain-function evaluations per vertex on mobile startup.
  for (let vertex = 0; vertex < positions.count; vertex++) {
    const worldX = positions.getX(vertex);
    const worldZ = -250 - positions.getY(vertex);
    positions.setZ(vertex, sampleKhoiTerrainHeight(worldX, worldZ));
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal as any;

  for (let vertex = 0; vertex < positions.count; vertex++) {
    const worldX = positions.getX(vertex);
    const worldZ = -250 - positions.getY(vertex);
    const height = positions.getZ(vertex);

    let stopIndex = stops.length - 2;
    for (let index = 0; index < stops.length - 1; index++) {
      if (worldZ <= stops[index].z && worldZ >= stops[index + 1].z) {
        stopIndex = index;
        break;
      }
    }
    const from = stops[stopIndex];
    const to = stops[stopIndex + 1];
    const blend = THREE.MathUtils.clamp((from.z - worldZ) / Math.max(0.001, from.z - to.z), 0, 1);
    colour.copy(from.color).lerp(to.color, blend);

    // The plane is rotated into the XZ world; local normal Z is world-up.
    const slope = Math.hypot(normals.getX(vertex), normals.getY(vertex))
      / Math.max(0.001, Math.abs(normals.getZ(vertex)));
    const exposedRock = THREE.MathUtils.smoothstep(slope, 0.2, 0.78);
    const highRock = THREE.MathUtils.smoothstep(height, 5, 16) * 0.34;
    const scrubSoil = smoothRange(worldZ, -505, -455) * (1 - smoothRange(worldZ, -355, -305)) * 0.16;
    colour.lerp(rockColour, Math.max(exposedRock, highRock));
    colour.lerp(drySoil, scrubSoil);

    // Subtle, broad colour variation avoids a single flat vertex-colour wash.
    const variation = 0.965 + fbm(worldX * 0.035 + 71, worldZ * 0.035 - 29) * 0.055;
    colour.multiplyScalar(variation);
    colours[vertex * 3] = colour.r;
    colours[vertex * 3 + 1] = colour.g;
    colours[vertex * 3 + 2] = colour.b;
  }
  positions.needsUpdate = true;
  geometry.setAttribute("color", new (THREE as any).BufferAttribute(colours, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
