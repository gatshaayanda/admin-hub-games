import { describe, expect, it } from "vitest";
import {
  LANDING_TRANSITION_SECONDS,
  getFlightLegDrive,
  getFlightCycleRate,
  getFlightAnimationHoldSeconds,
  TAKEOFF_TRANSITION_SECONDS,
  updateFlightMotion,
  type FlightMotion,
} from "./flight-state";

const grounded: FlightMotion = { height: 0, verticalVelocity: 0, state: "grounded" };

describe("updateFlightMotion", () => {
  it("keeps a grounded protagonist on the ground without lift input", () => {
    expect(updateFlightMotion(grounded, 0, 1 / 60)).toEqual(grounded);
  });

  it("holds the takeoff state long enough for its animation clip", () => {
    let motion = updateFlightMotion(grounded, 1, 1 / 60);
    expect(motion.state).toBe("takeoff");
    expect(motion.height).toBeGreaterThan(0);
    for (let frame = 0; frame < 8; frame += 1) {
      motion = updateFlightMotion(motion, 1, 1 / 60);
      expect(motion.state).toBe("takeoff");
    }
    for (let frame = 0; frame < Math.ceil(TAKEOFF_TRANSITION_SECONDS * 60) + 2 && motion.state === "takeoff"; frame += 1) {
      motion = updateFlightMotion(motion, 1, 1 / 60);
    }
    expect(motion.state).toBe("ascending");
    expect(motion.transitionTime ?? 0).toBe(0);
    expect(TAKEOFF_TRANSITION_SECONDS).toBeGreaterThan(0.3);
  });

  it("transitions from ascent to a stable hover when lift is released", () => {
    let motion = updateFlightMotion(grounded, 1, 1 / 30);
    for (let frame = 0; frame < 30; frame += 1) {
      motion = updateFlightMotion(motion, 0, 1 / 60);
    }
    expect(motion.state).toBe("hovering");
    expect(motion.height).toBeGreaterThan(0);
    expect(Math.abs(motion.verticalVelocity)).toBeLessThan(0.05);
  });

  it("descends under downward input and enters a stable landing transition", () => {
    let motion: FlightMotion = { height: 1, verticalVelocity: 0, state: "hovering" };
    for (let frame = 0; frame < 120 && motion.state !== "landing"; frame += 1) {
      motion = updateFlightMotion(motion, -1, 1 / 30);
    }
    expect(motion.state).toBe("landing");
    expect(motion.height).toBe(0);
    expect(motion.verticalVelocity).toBe(0);
    for (let frame = 0; frame < 10; frame += 1) {
      motion = updateFlightMotion(motion, 0, 1 / 60);
      expect(motion.state).toBe("landing");
      expect(motion.height).toBe(0);
    }
  });

  it("returns to grounded only after the landing animation window", () => {
    let motion: FlightMotion = { height: 0, verticalVelocity: 0, state: "landing", transitionTime: 0 };
    for (let frame = 0; frame < Math.ceil(LANDING_TRANSITION_SECONDS * 60); frame += 1) {
      motion = updateFlightMotion(motion, 0, 1 / 60);
    }
    expect(motion.state).toBe("grounded");
    expect(motion.height).toBe(0);
  });

  it("clamps the protagonist to the maximum flight height", () => {
    const high: FlightMotion = { height: 23.99, verticalVelocity: 5.5, state: "ascending" };
    const next = updateFlightMotion(high, 1, 1 / 30);
    expect(next.height).toBe(24);
    expect(next.verticalVelocity).toBe(0);
  });
});


describe("flight animation timing", () => {
  it("holds transition clips for at least the physics transition window", () => {
    expect(getFlightAnimationHoldSeconds("takeoff", 0.2)).toBe(TAKEOFF_TRANSITION_SECONDS);
    expect(getFlightAnimationHoldSeconds("land", 0.2)).toBe(LANDING_TRANSITION_SECONDS);
  });

  it("allows longer authored one-shots to finish", () => {
    expect(getFlightAnimationHoldSeconds("takeoff", 1.8)).toBe(1.8);
    expect(getFlightAnimationHoldSeconds("land", 2.1)).toBe(2.1);
  });
});

describe("flight presentation helpers", () => {
  it("keeps hover relaxed and blends running effort from horizontal movement", () => {
    expect(getFlightLegDrive(0, "hovering")).toBe(0);
    expect(getFlightLegDrive(0, "ascending")).toBe(0);
    expect(getFlightLegDrive(4.5, "hovering")).toBe(1);
    expect(getFlightLegDrive(3, "descending")).toBeGreaterThan(0);
    // Preserve the authored jump/freehang leg pose during take-off.
    expect(getFlightLegDrive(0, "takeoff")).toBe(0);
    expect(getFlightLegDrive(10, "grounded")).toBe(0);
    expect(getFlightLegDrive(10, "landing")).toBe(0);
  });

  it("scales the run cycle with actual horizontal speed", () => {
    expect(getFlightCycleRate(8)).toBeGreaterThan(getFlightCycleRate(2));
    expect(getFlightCycleRate(0)).toBeCloseTo(0.62, 3);
    expect(getFlightCycleRate(100)).toBe(1.95);
  });

  it("banks into a turn and clamps extreme steering", async () => {
    const { getFlightBank } = await import("./flight-state");
    expect(getFlightBank(0)).toBe(0);
    expect(getFlightBank(1)).toBeLessThan(0);
    expect(getFlightBank(-1)).toBeGreaterThan(0);
    expect(Math.abs(getFlightBank(9))).toBeLessThanOrEqual(0.24);
  });
});
