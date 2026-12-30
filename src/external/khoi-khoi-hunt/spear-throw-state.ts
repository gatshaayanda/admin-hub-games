export const SPEAR_THROW_DURATION = 0.62;
export const SPEAR_THROW_RELEASE_AT = 0.28;

export type SpearThrowPose = { active: boolean; rightArm: number; leftArm: number; torso: number };

/** A compact wind-up, forward release and follow-through, expressed as additive radians. */
export function getSpearThrowPose(elapsed: number): SpearThrowPose {
  if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= SPEAR_THROW_DURATION) {
    return { active: false, rightArm: 0, leftArm: 0, torso: 0 };
  }
  const mix = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
  if (elapsed < 0.18) {
    const t = elapsed / 0.18;
    return { active: true, rightArm: mix(-0.12, -0.48, t), leftArm: mix(0, -0.12, t), torso: mix(0, -0.1, t) };
  }
  if (elapsed < 0.34) {
    const t = (elapsed - 0.18) / 0.16;
    return { active: true, rightArm: mix(-0.48, 0.92, t), leftArm: mix(-0.12, 0.18, t), torso: mix(-0.1, 0.16, t) };
  }
  if (elapsed < 0.46) {
    const t = (elapsed - 0.34) / 0.12;
    return { active: true, rightArm: mix(0.92, 0.28, t), leftArm: mix(0.18, 0.08, t), torso: mix(0.16, 0.06, t) };
  }
  const t = (elapsed - 0.46) / (SPEAR_THROW_DURATION - 0.46);
  return { active: true, rightArm: mix(0.28, 0, t), leftArm: mix(0.08, 0, t), torso: mix(0.06, 0, t) };
}
