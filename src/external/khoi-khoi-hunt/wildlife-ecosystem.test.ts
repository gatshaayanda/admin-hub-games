import { describe, expect, it } from "vitest";
import { addCareerReward, EMPTY_HUNTER_CAREER, getEcosystemReading, readHunterCareer } from "./wildlife-ecosystem";

describe("wildlife ecosystem balance", () => {
  it("recognises the current healthy field population as prosperous", () => {
    expect(getEcosystemReading(55, 3).stage).toBe("prosperous");
  });
  it("marks prey below huntable as a predator-reduction priority", () => {
    const reading = getEcosystemReading(39, 3);
    expect(reading.stage).toBe("under-pressure");
    expect(reading.shouldReducePredators).toBe(true);
  });
  it("does not demand a lion kill when no lions remain", () => {
    expect(getEcosystemReading(25, 0).shouldReducePredators).toBe(false);
  });
  it("marks extinction as game over", () => {
    expect(getEcosystemReading(0, 2).gameOver).toBe(true);
  });
});

describe("hunter career record", () => {
  it("safely reads missing and malformed saves", () => {
    expect(readHunterCareer(null)).toEqual(EMPTY_HUNTER_CAREER);
    expect(readHunterCareer("{bad").lionTrophies).toBe(0);
  });
  it("accumulates trophy, delivery and spear effectiveness statistics", () => {
    expect(addCareerReward(EMPTY_HUNTER_CAREER, { lionTrophies: 1, carcassesDelivered: 2, spearsEarned: 9, spearsEffectivelyUsed: 2 }))
      .toEqual({ lionTrophies: 1, carcassesDelivered: 2, spearsEarned: 9, spearsEffectivelyUsed: 2 });
  });
});
