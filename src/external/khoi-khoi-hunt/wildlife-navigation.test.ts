import { describe, expect, it } from "vitest";
import { chooseWildlifeDetour } from "./wildlife-navigation";

describe("chooseWildlifeDetour", () => {
  it("keeps the intended heading when the route ahead is clear", () => {
    const direction = chooseWildlifeDetour(0, 0, 1, 0, () => true);
    expect(direction?.x).toBeCloseTo(1);
    expect(direction?.z).toBeCloseTo(0);
  });

  it("chooses a clear side route when a wall blocks the direct path", () => {
    const direction = chooseWildlifeDetour(
      0, 0, 1, 0,
      (x, z) => !(x > 0.35 && x < 2.1 && Math.abs(z) < 0.42),
    );
    expect(direction).not.toBeNull();
    expect(Math.abs(direction!.z)).toBeGreaterThan(0.3);
  });

  it("returns null when every candidate route is blocked", () => {
    const direction = chooseWildlifeDetour(0, 0, 1, 0, () => false);
    expect(direction).toBeNull();
  });

  it("does not invent a direction for zero movement", () => {
    expect(chooseWildlifeDetour(0, 0, 0, 0, () => true)).toBeNull();
  });
  it("routes around a wide wall with A* waypoints", async () => {
    const { findWildlifePath } = await import("./wildlife-navigation");
    const path = findWildlifePath(-8, 0, 8, 0, (x,z) => !(Math.abs(x) < 2.2 && Math.abs(z) < 8), 1.5);
    expect(path).not.toBeNull();
    expect(path!.some(point => Math.abs(point.z) >= 8)).toBe(true);
    expect(path!.at(-1)?.x).toBe(8);
  });

  it("returns null when a complete barrier blocks every route", async () => {
    const { findWildlifePath } = await import("./wildlife-navigation");
    expect(findWildlifePath(-8,0,8,0,(x) => Math.abs(x) > 1.2,1.5)).toBeNull();
  });

  it("keeps a discovered escape heading clear on the following AI step", () => {
    const blocked = (x: number, z: number) => !(x > 0.35 && x < 2.1 && Math.abs(z) < 0.42);
    const first = chooseWildlifeDetour(0, 0, 1, 0, blocked);
    expect(first).not.toBeNull();
    // The flee state retains the returned detour heading after this step.
    const next = chooseWildlifeDetour(first!.x * 0.22, first!.z * 0.22, first!.x, first!.z, blocked);
    expect(next).not.toBeNull();
    expect(next!.x * first!.x + next!.z * first!.z).toBeGreaterThan(0.9);
  });
});
