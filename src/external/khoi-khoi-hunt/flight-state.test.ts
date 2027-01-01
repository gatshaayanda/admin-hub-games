import { describe, expect, it } from "vitest";
import {
  LANDING_TRANSITION_SECONDS,
  TAKEOFF_TRANSITION_SECONDS,
  getFlightPoseAngles,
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


describe("flight presentation helpers", () => {
  it("leans further into forward flight as horizontal speed increases", async () => {
    const { getFlightLean } = await import("./flight-state");
    expect(getFlightLean(10, "hovering")).toBeLessThan(getFlightLean(2, "hovering"));
    expect(getFlightLean(0, "hovering")).toBeCloseTo(-0.58, 3);
    expect(getFlightLean(14, "hovering")).toBe(-0.84);
    expect(getFlightLean(100, "hovering")).toBe(-0.84);
    expect(getFlightLean(6, "ascending")).toBeGreaterThan(getFlightLean(6, "hovering"));
    expect(getFlightLean(6, "takeoff")).toBeGreaterThan(getFlightLean(6, "ascending"));
  });

  it("softens the forward pitch during descent", async () => {
    const { getFlightLean } = await import("./flight-state");
    expect(getFlightLean(6, "descending")).toBeGreaterThan(getFlightLean(6, "hovering"));
  });

  it("banks into a turn and clamps extreme steering", async () => {
    const { getFlightBank } = await import("./flight-state");
    expect(getFlightBank(0)).toBe(0);
    expect(getFlightBank(1)).toBeLessThan(0);
    expect(getFlightBank(-1)).toBeGreaterThan(0);
    expect(Math.abs(getFlightBank(9))).toBeLessThanOrEqual(0.24);
  });
});


describe("flight stage poses", () => {
  it("gives take-off, ascent, hover, descent and landing distinct silhouettes", () => {
    const a=getFlightPoseAngles("takeoff"), b=getFlightPoseAngles("ascending");
    const c=getFlightPoseAngles("hovering"), d=getFlightPoseAngles("descending");
    const e=getFlightPoseAngles("landing");
    expect(a.knee).toBeGreaterThan(b.knee);
    expect(b.upperArm).toBeLessThan(c.upperArm);
    expect(d.thigh).toBeGreaterThan(c.thigh);
    expect(e.knee).toBeGreaterThan(d.knee);
    expect(getFlightPoseAngles("grounded")).toEqual({upperArm:0,forearm:0,thigh:0,knee:0,foot:0});
  });
  it("adds restrained alternating leg movement during ascent", () => {
    expect(getFlightPoseAngles("ascending",Math.PI/2).thigh-getFlightPoseAngles("ascending",0).thigh).toBeCloseTo(0.045,3);
  });
});
