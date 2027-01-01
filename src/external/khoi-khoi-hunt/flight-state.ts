export type FlightState =
  | "grounded"
  | "takeoff"
  | "ascending"
  | "hovering"
  | "descending"
  | "landing";

export type FlightMotion = {
  height: number;
  verticalVelocity: number;
  state: FlightState;
  /** Seconds spent in the current one-shot transition animation. */
  transitionTime?: number;
};

export const MAX_FLIGHT_HEIGHT = 24;
export const TAKEOFF_TRANSITION_SECONDS = 0.72;
export const LANDING_TRANSITION_SECONDS = 1.3;

/** One-shot animation must survive both the physics transition and its authored clip. */
export function getFlightAnimationHoldSeconds(
  action: "takeoff" | "land",
  clipDuration = 0,
): number {
  const minimum = action === "takeoff" ? TAKEOFF_TRANSITION_SECONDS : LANDING_TRANSITION_SECONDS;
  return Math.max(minimum, Number.isFinite(clipDuration) ? Math.max(0, clipDuration) : 0);
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/**
 * Running-leg overlay weight. Neutral hover relaxes the legs; horizontal
 * movement progressively blends the authored run cycle. Take-off gets a
 * small powered push without delaying the physics response.
 */
export function getFlightLegDrive(speed: number, state: FlightState): number {
  if (state === "grounded" || state === "landing" || state === "takeoff") return 0;
  const horizontalSpeed = clamp(speed, 0, 14);
  if (state === "takeoff") return clamp(0.42 + horizontalSpeed * 0.075, 0.42, 1);
  return clamp((horizontalSpeed - 0.25) / 4.25, 0, 1);
}

/** Cycle rate tracks actual movement rather than wall-clock time. */
export function getFlightCycleRate(speed: number): number {
  return clamp(0.62 + clamp(speed, 0, 14) * 0.105, 0.62, 1.95);
}

/** A restrained bank into the steering turn while airborne. */
export function getFlightBank(steer: number): number {
  if (steer === 0) return 0;
  return clamp(-clamp(steer, -1, 1) * 0.14, -0.24, 0.24);
}

/**
 * Advances the hunter's vertical flight mode. Takeoff and landing remain
 * active long enough for their authored one-shot clips to play instead of
 * disappearing after a single render frame. Neutral input stabilises a hover.
 */
export function updateFlightMotion(
  current: FlightMotion,
  liftInput: number,
  deltaSeconds: number,
): FlightMotion {
  const dt = clamp(deltaSeconds, 0, 0.05);
  const lift = clamp(liftInput, -1, 1);

  if (current.state === "landing") {
    const transitionTime = (current.transitionTime ?? 0) + dt;
    return transitionTime < LANDING_TRANSITION_SECONDS
      ? { height: 0, verticalVelocity: 0, state: "landing", transitionTime }
      : { height: 0, verticalVelocity: 0, state: "grounded" };
  }

  if (current.height <= 0 && current.state === "grounded" && lift <= 0) {
    return { height: 0, verticalVelocity: 0, state: "grounded" };
  }

  let verticalVelocity = current.verticalVelocity;
  if (lift > 0) {
    verticalVelocity = Math.min(5.5, verticalVelocity + 18 * dt);
  } else if (lift < 0) {
    verticalVelocity = Math.max(-6, verticalVelocity - 18 * dt);
  } else {
    verticalVelocity += (0 - verticalVelocity) * (1 - Math.exp(-7 * dt));
  }

  const previousHeight = Math.max(0, current.height);
  const height = clamp(previousHeight + verticalVelocity * dt, 0, MAX_FLIGHT_HEIGHT);
  if (height === 0 && lift < 0 && previousHeight > 0) {
    return { height: 0, verticalVelocity: 0, state: "landing", transitionTime: 0 };
  }
  if (height === 0 && lift <= 0) {
    return { height: 0, verticalVelocity: 0, state: "grounded" };
  }
  if (height === MAX_FLIGHT_HEIGHT && verticalVelocity > 0) {
    verticalVelocity = 0;
  }

  let state: FlightState;
  if (lift > 0) {
    const takeoffStillPlaying = current.state === "takeoff"
      && (current.transitionTime ?? 0) + dt < TAKEOFF_TRANSITION_SECONDS;
    state = previousHeight === 0 || takeoffStillPlaying ? "takeoff" : "ascending";
  } else if (lift < 0) {
    state = "descending";
  } else {
    state = "hovering";
  }

  const transitionTime = state === current.state
    ? (current.transitionTime ?? 0) + dt
    : 0;

  return {
    height,
    verticalVelocity,
    state,
    ...(state === "takeoff" ? { transitionTime } : {}),
  };
}
