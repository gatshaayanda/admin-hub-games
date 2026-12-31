export type WildlifeAwarenessInput = {
  distance: number;
  detectionRange: number;
  awareness: number;
  hunterHeight: number;
  lineOfSight: boolean;
  movingNoise: boolean;
  shotNoise: boolean;
  lionThreat: boolean;
  weaponHeld: boolean;
};

export type WildlifeAwarenessResult = {
  seesHunter: boolean;
  hearsHunter: boolean;
  detected: boolean;
};

/** Wildlife sees a hunter at ordinary flight heights, but a hunter well above
 * the canopy/animal sightline is not a ground threat. Footstep and spear sounds
 * only propagate from near-ground movement; flight itself is quiet to wildlife.
 */
export function evaluateWildlifeAwareness(input: WildlifeAwarenessInput): WildlifeAwarenessResult {
  const visibleAltitudeLimit = 7.5;
  const groundedSoundLimit = 2.2;
  const effectiveRange = input.detectionRange * input.awareness;
  const seesHunter = input.weaponHeld
    && input.hunterHeight <= visibleAltitudeLimit
    && input.distance <= effectiveRange
    && input.lineOfSight;
  const hearsHunter = input.weaponHeld
    && input.hunterHeight <= groundedSoundLimit
    && (input.movingNoise || input.shotNoise)
    && input.distance <= effectiveRange + (input.movingNoise ? 12 : 0);
  return {
    seesHunter,
    hearsHunter,
    detected: seesHunter || hearsHunter || input.lionThreat,
  };
}
