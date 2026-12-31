import { describe, expect, it } from "vitest";
import { evaluateWildlifeAwareness } from "./wildlife-awareness";

const base = {
  distance: 18,
  detectionRange: 30,
  awareness: 1,
  hunterHeight: 0,
  lineOfSight: true,
  movingNoise: false,
  shotNoise: false,
  lionThreat: false,
  weaponHeld: true,
};

describe("evaluateWildlifeAwareness", () => {
  it("detects a grounded hunter in clear sight", () => {
    expect(evaluateWildlifeAwareness(base).detected).toBe(true);
  });

  it("does not detect a high-flying hunter even when directly overhead", () => {
    const result = evaluateWildlifeAwareness({ ...base, distance: 2, hunterHeight: 18, movingNoise: true, shotNoise: true });
    expect(result.seesHunter).toBe(false);
    expect(result.hearsHunter).toBe(false);
    expect(result.detected).toBe(false);
  });

  it("does not see a grounded hunter through a blocking rock or tree", () => {
    const result = evaluateWildlifeAwareness({ ...base, lineOfSight: false });
    expect(result.seesHunter).toBe(false);
    expect(result.detected).toBe(false);
  });

  it("allows a grounded sprint to be heard beyond normal sight range", () => {
    const result = evaluateWildlifeAwareness({ ...base, distance: 38, movingNoise: true, lineOfSight: false });
    expect(result.hearsHunter).toBe(true);
    expect(result.detected).toBe(true);
  });

  it("does not let airborne movement or spear noise travel as ground sound", () => {
    const result = evaluateWildlifeAwareness({ ...base, distance: 35, hunterHeight: 4, movingNoise: true, shotNoise: true, lineOfSight: false });
    expect(result.hearsHunter).toBe(false);
    expect(result.detected).toBe(false);
  });

  it("lets prey continue normal behaviour while the hunter is unarmed", () => {
    const result = evaluateWildlifeAwareness({ ...base, weaponHeld: false, movingNoise: true, shotNoise: true });
    expect(result.seesHunter).toBe(false);
    expect(result.hearsHunter).toBe(false);
    expect(result.detected).toBe(false);
  });

  it("keeps lion threat independent of whether the hunter is armed", () => {
    const result = evaluateWildlifeAwareness({ ...base, weaponHeld: false, hunterHeight: 20, lionThreat: true });
    expect(result.detected).toBe(true);
  });
});
