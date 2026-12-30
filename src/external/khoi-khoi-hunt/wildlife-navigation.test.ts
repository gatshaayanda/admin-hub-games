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
});
