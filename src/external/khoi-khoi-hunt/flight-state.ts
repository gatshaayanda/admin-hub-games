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
export const LANDING_TRANSITION_SECONDS = 0.82;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Forward body pitch for readable, aerodynamic sprint-flight. */
export function getFlightLean(speed: number, state: FlightState): number {
  // Distinct silhouettes for each phase while preserving the established
  // forward-flight pitch: launch and climb lift the chest; cruise streamlines;
  // descent eases the nose up for a controlled approach to landing.
  const horizontalSpeed = clamp(speed, 0, 14);
  if (state === "takeoff") return clamp(-0.12 - horizontalSpeed * 0.01, -0.28, -0.12);
  if (state === "ascending") return clamp(-0.36 - horizontalSpeed * 0.014, -0.56, -0.36);
  const cruisePitch = -0.58 - horizontalSpeed * 0.019;
  if (state === "descending") return clamp(cruisePitch + 0.16, -0.68, -0.34);
  return clamp(cruisePitch, -0.84, -0.5);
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
