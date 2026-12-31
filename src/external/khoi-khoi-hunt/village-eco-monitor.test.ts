import { describe, expect, it } from "vitest";
import { generateVillageTasks } from "./village-eco-monitor";

describe("generateVillageTasks", () => {
  const healthy = { livingPrey: 20, foodStock: 4, lionThreat: false, firewoodStock: 4, stoneStock: 4 };

  it("does not issue a lion-kill task just because a lion exists", () => {
    const tasks = generateVillageTasks(healthy);
    expect(tasks.some((task) => task.id === "protect")).toBe(false);
    expect(tasks).toHaveLength(1);
    expect(tasks[0].title).toBe("Explore and observe");
  });

  it("asks for food only when stores are low and living prey is available", () => {
    expect(generateVillageTasks({ ...healthy, foodStock: 0 }).some((task) => task.id === "hunt")).toBe(true);
    expect(generateVillageTasks({ ...healthy, foodStock: 0, livingPrey: 0 }).some((task) => task.id === "hunt")).toBe(false);
  });

  it("prioritises an active predator threat", () => {
    const tasks = generateVillageTasks({ ...healthy, lionThreat: true });
    expect(tasks[0].id).toBe("protect");
    expect(tasks[0].priority).toBe("URGENT");
  });

  it("issues transparent gathering tasks when stores are low", () => {
    const tasks = generateVillageTasks({ ...healthy, firewoodStock: 0, stoneStock: 0 });
    expect(tasks.map((task) => task.id)).toEqual(["sticks", "stones"]);
    expect(tasks.every((task) => task.reason && task.location && task.completion && task.reward)).toBe(true);
  });

  it("does not tell the hunter to hunt when no prey remains", () => {
    const tasks = generateVillageTasks({ ...healthy, foodStock: 0, livingPrey: 0 });
    expect(tasks.some((task) => task.id === "hunt")).toBe(false);
  });
});
