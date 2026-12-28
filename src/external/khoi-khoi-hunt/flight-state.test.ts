import { describe, expect, it } from "vitest";
import { updateFlightMotion, type FlightMotion } from "./flight-state";

const grounded: FlightMotion = { height: 0, verticalVelocity: 0, state: "grounded" };

describe("updateFlightMotion", () => {
  it("keeps a grounded protagonist on the ground without lift input", () => {
    expect(updateFlightMotion(grounded, 0, 1 / 60)).toEqual(grounded);
  });

  it("enters takeoff and gains height when upward lift is held", () => {
    const next = updateFlightMotion(grounded, 1, 1 / 30);
    expect(next.state).toBe("takeoff");
    expect(next.height).toBeGreaterThan(0);
    expect(next.verticalVelocity).toBeGreaterThan(0);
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

  it("descends under downward input and lands without negative height", () => {
    let motion: FlightMotion = { height: 1, verticalVelocity: 0, state: "hovering" };
    for (let frame = 0; frame < 120 && motion.state !== "landing"; frame += 1) {
      motion = updateFlightMotion(motion, -1, 1 / 30);
    }
    expect(motion.state).toBe("landing");
    expect(motion.height).toBe(0);
    expect(motion.verticalVelocity).toBe(0);
  });

  it("returns to grounded state after the landing transition", () => {
    const landed: FlightMotion = { height: 0, verticalVelocity: 0, state: "landing" };
    expect(updateFlightMotion(landed, 0, 1 / 60).state).toBe("grounded");
  });

  it("clamps the protagonist to the maximum flight height", () => {
    const high: FlightMotion = { height: 23.99, verticalVelocity: 5.5, state: "ascending" };
    const next = updateFlightMotion(high, 1, 1 / 30);
    expect(next.height).toBe(24);
    expect(next.verticalVelocity).toBe(0);
  });
});
