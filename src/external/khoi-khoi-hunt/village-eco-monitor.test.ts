import { describe, expect, it } from "vitest";
import { generateVillageTasks, getVillageTaskActionLabel } from "./village-eco-monitor";

describe("generateVillageTasks", () => {
  const healthy = {
    livingPrey: 55,
    foodStock: 3,
    sticksStock: 2,
    rocksStock: 2,
    predatorPressure: false,
    preyCondition: "balanced" as const,
  };

  it("does not ask for a lion kill merely because one lion exists or is nearby", () => {
    const tasks = generateVillageTasks(healthy);
    expect(tasks).toHaveLength(1);
    expect(tasks[0].id).toBe("hunt");
    expect(tasks[0].title).toContain("Hunt selectively");
  });

  it("keeps selective hunting as the main action when herds are healthy", () => {
    const task = generateVillageTasks({ ...healthy, foodStock: 0 })[0];
    expect(task.id).toBe("hunt");
    expect(task.completion).toContain("Recover one prey carcass");
    expect(task.reward).toContain("2 spears");
  });

  it("prioritises reducing lions when predator pressure is genuinely high", () => {
    const task = generateVillageTasks({ ...healthy, predatorPressure: true })[0];
    expect(task.id).toBe("protect");
    expect(task.priority).toBe("URGENT");
    expect(task.title).toBe("Bring lion numbers down");
  });

  it("pauses hunting while prey are under pressure", () => {
    const task = generateVillageTasks({ ...healthy, foodStock: 0, preyCondition: "under-pressure" })[0];
    expect(task.id).toBe("recover");
    expect(task.priority).toBe("HIGH");
  });

  it("pauses hunting while prey are recovering", () => {
    expect(generateVillageTasks({ ...healthy, foodStock: 0, preyCondition: "recovering" })[0].id).toBe("recover");
  });

  it("treats critical or absent wildlife as a no-hunt state", () => {
    expect(generateVillageTasks({ ...healthy, foodStock: 0, preyCondition: "critical" })[0].id).toBe("recover");
    expect(generateVillageTasks({ ...healthy, livingPrey: 0, preyCondition: "unknown" })[0].id).toBe("recover");
  });

  it("assigns stick gathering when the village lacks wood for spears", () => {
    const task = generateVillageTasks({ ...healthy, sticksStock: 0, rocksStock: 4, spearCount: 2 })[0];
    expect(task.id).toBe("gather-sticks");
    expect(task.completion).toContain("deliver");
  });

  it("assigns stone gathering when the village lacks spearhead material", () => {
    const task = generateVillageTasks({ ...healthy, sticksStock: 4, rocksStock: 0, spearCount: 2 })[0];
    expect(task.id).toBe("gather-rocks");
    expect(task.reward).toContain("crafted into more spears");
  });

  it("does not make supply gathering the default progression loop", () => {
    const task = generateVillageTasks(healthy)[0];
    expect(task.id).toBe("hunt");
    expect(task.reason).not.toContain("firewood");
    expect(task.reason).not.toContain("building materials");
  });
});


describe("getVillageTaskActionLabel", () => {
  const healthy = { livingPrey: 55, foodStock: 3, sticksStock: 2, rocksStock: 2, predatorPressure: false, preyCondition: "balanced" as const };
  it("turns each current village task into a short direct HUD instruction", () => {
    expect(getVillageTaskActionLabel(generateVillageTasks({ ...healthy, predatorPressure: true })[0])).toBe("REDUCE LION NUMBERS");
    expect(getVillageTaskActionLabel(generateVillageTasks({ ...healthy, preyCondition: "recovering" })[0])).toBe("LET WILDLIFE RECOVER");
    expect(getVillageTaskActionLabel(generateVillageTasks({ ...healthy, foodStock: 0 })[0])).toBe("HUNT · RETURN CARCASS");
    expect(getVillageTaskActionLabel(generateVillageTasks({ ...healthy, sticksStock: 0, spearCount: 2 })[0])).toBe("COLLECT STICKS");
    expect(getVillageTaskActionLabel(generateVillageTasks({ ...healthy, rocksStock: 0, spearCount: 2 })[0])).toBe("COLLECT STONE");
    expect(getVillageTaskActionLabel(generateVillageTasks(healthy)[0])).toBe("HUNT · RETURN CARCASS");
  });
  it("has a plain fallback before the first ecology reading", () => {
    expect(getVillageTaskActionLabel(undefined)).toBe("OBSERVE THE HERDS");
  });
});
