import { describe, expect, it } from "vitest";
import { segmentSphereEntryT } from "./projectile-collision";

describe("segmentSphereEntryT", () => {
  it("detects contact when a close-range throw starts inside the animal hit volume", () => {
    expect(segmentSphereEntryT({x:0,y:1,z:0},{x:3,y:1,z:0},{x:0.35,y:1,z:0},0.7)).toBe(0);
  });

  it("returns the first surface contact rather than the sphere centre", () => {
    expect(segmentSphereEntryT({x:0,y:1,z:0},{x:4,y:1,z:0},{x:2,y:1,z:0},0.5)).toBeCloseTo(0.375);
  });

  it("rejects a spear that passes outside the target", () => {
    expect(segmentSphereEntryT({x:0,y:1,z:0},{x:4,y:1,z:0},{x:2,y:2,z:0},0.5)).toBeNull();
  });

  it("does not report a target behind the projectile segment", () => {
    expect(segmentSphereEntryT({x:0,y:1,z:0},{x:1,y:1,z:0},{x:2,y:1,z:0},0.5)).toBeNull();
  });
});
