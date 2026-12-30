import { describe, expect, it } from "vitest";
import { getSpearThrowPose, SPEAR_THROW_DURATION, SPEAR_THROW_RELEASE_AT } from "./spear-throw-state";

describe("spear throw animation timing", () => {
  it("keeps the hand in its ready pose outside a throw", () => {
    expect(getSpearThrowPose(-1).active).toBe(false);
    expect(getSpearThrowPose(SPEAR_THROW_DURATION).rightArm).toBe(0);
  });
  it("winds the throwing arm back before accelerating it forward", () => {
    const windup = getSpearThrowPose(0.17);
    const release = getSpearThrowPose(SPEAR_THROW_RELEASE_AT);
    expect(windup.active).toBe(true);
    expect(windup.rightArm).toBeLessThan(0);
    expect(release.rightArm).toBeGreaterThan(windup.rightArm);
    expect(release.torso).toBeGreaterThan(windup.torso);
  });
  it("keeps a follow-through and smoothly returns to ready", () => {
    const followThrough = getSpearThrowPose(0.4);
    const recovery = getSpearThrowPose(0.6);
    expect(followThrough.rightArm).toBeGreaterThan(0);
    expect(Math.abs(recovery.rightArm)).toBeLessThan(Math.abs(followThrough.rightArm));
    expect(getSpearThrowPose(SPEAR_THROW_DURATION).active).toBe(false);
  });
  it("releases before the arm's follow-through completes", () => {
    expect(SPEAR_THROW_RELEASE_AT).toBeGreaterThan(0.18);
    expect(SPEAR_THROW_RELEASE_AT).toBeLessThan(0.34);
  });
});
