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
export const TAKEOFF_TRANSITION_SECONDS = 0.38;
export const LANDING_TRANSITION_SECONDS = 0.82;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Forward body pitch for readable, aerodynamic sprint-flight. */
export function getFlightLean(speed: number, state: FlightState): number {
  // Give each part of the flight arc a distinct silhouette: launch/climb
  // lifts the chest, cruise streamlines the body, hover relaxes the pitch,
  // and descent commits to a controlled dive before the landing animation.
  const speedPitch = clamp(speed, 0, 14) * 0.018;
  if (state === "takeoff") return clamp(-0.12 - speedPitch * 0.45, -0.32, -0.12);
  if (state === "ascending") return clamp(-0.34 - speedPitch * 0.7, -0.58, -0.34);
  if (state === "hovering") return clamp(-0.16 - speedPitch * 0.3, -0.3, -0.12);
  if (state === "descending") return clamp(-0.68 - speedPitch * 0.55, -0.84, -0.68);
  return clamp(-0.56 - speedPitch, -0.82, -0.5);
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
