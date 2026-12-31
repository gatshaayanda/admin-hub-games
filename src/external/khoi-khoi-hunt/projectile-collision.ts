export type Vector3Like = { x: number; y: number; z: number };

/**
 * Earliest normalized contact point (0..1) between a swept projectile segment
 * and a sphere. Returning zero when the segment starts inside the sphere is
 * important for close-range throws whose release point overlaps the target.
 */
export function segmentSphereEntryT(
  from: Vector3Like,
  to: Vector3Like,
  center: Vector3Like,
  radius: number,
): number | null {
  if (!(radius > 0)) return null;
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const mx = from.x - center.x, my = from.y - center.y, mz = from.z - center.z;
  const c = mx * mx + my * my + mz * mz - radius * radius;
  if (c <= 0) return 0;
  const a = dx * dx + dy * dy + dz * dz;
  if (a <= 1e-12) return null;
  const b = mx * dx + my * dy + mz * dz;
  const discriminant = b * b - a * c;
  if (discriminant < 0) return null;
  const t = (-b - Math.sqrt(discriminant)) / a;
  return t >= 0 && t <= 1 ? t : null;
}
