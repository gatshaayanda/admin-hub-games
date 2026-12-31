import { describe, expect, it } from "vitest";
import {
  getCarcassDecayProgress,
  getLegacyCarcassStartedAt,
  LION_CARCASS_LIFETIME_MS,
  LION_MAX_HEALTH,
} from "./predator-lifecycle";

describe("lion carcass lifecycle", () => {
  it("keeps the first combat slice at three spear hits", () => {
    expect(LION_MAX_HEALTH).toBe(3);
  });

  it("does not decay before the carcass is downed", () => {
    expect(getCarcassDecayProgress(10_000, 10_000)).toBe(0);
    expect(getCarcassDecayProgress(9_000, 10_000)).toBe(0);
    expect(getCarcassDecayProgress(10_000, 0)).toBe(0);
  });

  it("progresses smoothly and remains bounded through the three-minute lifecycle", () => {
    expect(getCarcassDecayProgress(30_000, 0)).toBe(0);
    expect(getCarcassDecayProgress(45_000, 15_000)).toBeCloseTo(1 / 6);
    expect(getCarcassDecayProgress(105_000, 15_000)).toBeCloseTo(.5);
    expect(getCarcassDecayProgress(195_000, 15_000)).toBe(1);
    expect(getCarcassDecayProgress(300_000, 15_000)).toBe(1);
    expect(LION_CARCASS_LIFETIME_MS).toBe(180_000);
  });

  it("derives the decay start for existing saves that only stored deadUntil", () => {
    expect(getLegacyCarcassStartedAt(200_000)).toBe(20_000);
    expect(getLegacyCarcassStartedAt(0)).toBe(0);
  });
});
