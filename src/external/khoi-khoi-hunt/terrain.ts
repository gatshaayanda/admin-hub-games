import * as THREE from "three";

export type TerrainColourStop = { z: number; color: THREE.Color };

const gaussian = (x: number, z: number, centreX: number, centreZ: number, radiusX: number, radiusZ: number) => {
  const dx = (x - centreX) / radiusX;
  const dz = (z - centreZ) / radiusZ;
  return Math.exp(-0.5 * (dx * dx + dz * dz));
};

/**
 * Deterministic world-space elevation shared by terrain rendering and ground contact.
 * The first landform pass establishes two climbable southern escarpment massifs while
 * keeping the established camp, village, waterhole, central coast route and dune lanes flat.
 */
export function sampleKhoiTerrainHeight(x: number, z: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
  // Preserve the established central beach approach and the dune corridor.
  if (Math.abs(x) < 55 && z < -440) return 0;

  const westMassif = gaussian(x, z, -116, -424, 37, 82);
  const eastMassif = gaussian(x, z, 122, -418, 43, 91);
  const westShoulder = gaussian(x, z, -116, -424, 59, 116);
  const eastShoulder = gaussian(x, z, 122, -418, 66, 126);

  const westRidge = 15.5 * westMassif;
  const eastRidge = 21.5 * eastMassif;
  const foothills = 3.8 * (westShoulder + eastShoulder);
  const geologicalVariation = 0.91
    + 0.075 * Math.sin(x * 0.115 + z * 0.061)
    + 0.045 * Math.cos(x * 0.19 - z * 0.047);

  const elevation = Math.max(0, (westRidge + eastRidge) * geologicalVariation + foothills);
  return elevation < 0.6 ? 0 : elevation;
}

/**
 * Build the first continuous, sampled terrain surface.
 * A denser two-axis grid replaces the old one-axis-subdivided plane; vertex heights,
 * normals and biome/slope colours all come from the same deterministic world coordinates.
 */
export function createKhoiTerrainGeometry(stops: TerrainColourStop[]): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(460, 1000, 96, 192);
  const positions = geometry.attributes.position as THREE.BufferAttribute;
  const colours = new Float32Array(positions.count * 3);
  const colour = new THREE.Color();
  const rockColour = new THREE.Color("#77766d");

  for (let vertex = 0; vertex < positions.count; vertex++) {
    const worldX = positions.getX(vertex);
    const worldZ = -250 - positions.getY(vertex);
    const height = sampleKhoiTerrainHeight(worldX, worldZ);
    positions.setZ(vertex, height);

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

    const slopeX = (sampleKhoiTerrainHeight(worldX + 1, worldZ) - sampleKhoiTerrainHeight(worldX - 1, worldZ)) * 0.5;
    const slopeZ = (sampleKhoiTerrainHeight(worldX, worldZ + 1) - sampleKhoiTerrainHeight(worldX, worldZ - 1)) * 0.5;
    const slope = Math.sqrt(slopeX * slopeX + slopeZ * slopeZ);
    const exposedRock = THREE.MathUtils.smoothstep(slope, 0.22, 0.72);
    const highRock = THREE.MathUtils.smoothstep(height, 5, 15) * 0.28;
    colour.lerp(rockColour, Math.max(exposedRock, highRock));

    colours[vertex * 3] = colour.r;
    colours[vertex * 3 + 1] = colour.g;
    colours[vertex * 3 + 2] = colour.b;
  }

  positions.needsUpdate = true;
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
