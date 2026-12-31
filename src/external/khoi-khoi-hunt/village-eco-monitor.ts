export type VillageTaskPriority = "URGENT" | "HIGH" | "NORMAL";
export type VillageTaskKind = "protect" | "hunt" | "recover" | "gather-sticks" | "gather-rocks" | "observe";
export type VillagePreyCondition = "balanced" | "recovering" | "under-pressure" | "critical" | "unknown";

export type VillageTask = {
  id: VillageTaskKind;
  title: string;
  reason: string;
  priority: VillageTaskPriority;
  location: string;
  completion: string;
  reward: string;
};

export type VillageEcoState = {
  livingPrey: number;
  foodStock: number;
  /** True when the live prey population has fallen below the huntable threshold while lions remain. */
  predatorPressure: boolean;
  /** Derived from the live prey count and its recent direction of change. */
  preyCondition: VillagePreyCondition;
  sticksStock?: number;
  rocksStock?: number;
};

/**
 * Small, explainable village rules. Predator pressure always takes priority;
 * hunting is paused when the herd is under pressure or recovering.
 */
export function generateVillageTasks(state: VillageEcoState): VillageTask[] {
  if (state.predatorPressure) {
    return [{
      id: "protect",
      title: "Bring lion numbers down",
      reason: "All three lion territories are active while the herds are shrinking. Reduce predator pressure before hunting for food.",
      priority: "URGENT",
      location: "Track a lion in the bushveld near one of the marked dens.",
      completion: "Take down one lion. The village will check the balance again.",
      reward: "Fewer active predators give the herds more room to recover.",
    }];
  }

  if (state.livingPrey <= 0 || state.preyCondition === "critical" || state.preyCondition === "under-pressure" || state.preyCondition === "recovering") {
    return [{
      id: "recover",
      title: "Give the wildlife a rest",
      reason: state.livingPrey <= 0 || state.preyCondition === "critical"
        ? "Wildlife is critically low. Do not hunt; give the herds time to return."
        : state.preyCondition === "under-pressure"
          ? "The herds are under pressure. Pause hunting so wildlife can recover."
          : "The herds are recovering. Leave them alone for now.",
      priority: state.preyCondition === "critical" || state.livingPrey <= 0 ? "URGENT" : "HIGH",
      location: "Leave the herds in peace and explore away from the wildlife.",
      completion: "Let the local wildlife population recover before hunting again.",
      reward: "Healthy herds support future food and hunting.",
    }];
  }

  if (state.foodStock < 2) {
    return [{
      id: "hunt",
      title: "Bring one animal back for food",
      reason: state.foodStock === 0
        ? "The village food store is empty and wildlife is available."
        : "The village food store is low and wildlife is available.",
      priority: state.foodStock === 0 ? "HIGH" : "NORMAL",
      location: "Track a nearby herd in the bushveld.",
      completion: "Make one clean hunt and deliver the carcass to the village.",
      reward: "The village gets food. Leave the rest of the herd alive.",
    }];
  }

  if ((state.sticksStock ?? 0) < 2) {
    return [{
      id: "gather-sticks",
      title: "Collect sticks for spears",
      reason: "The village is short of straight wood for new hunting spears.",
      priority: "NORMAL",
      location: "Visit the marked stick-gathering site in the bushveld.",
      completion: "Collect sticks and deliver them to the village store.",
      reward: "Wood is ready for spear making at the village workbench.",
    }];
  }

  if ((state.rocksStock ?? 0) < 2) {
    return [{
      id: "gather-rocks",
      title: "Collect stone for spearheads",
      reason: "The village needs stone to make more spearheads.",
      priority: "NORMAL",
      location: "Visit the marked stone-gathering site in the bushveld.",
      completion: "Collect stones and deliver them to the village store.",
      reward: "Stone and sticks can be crafted into new spears.",
    }];
  }

  return [{
    id: "observe",
    title: "Explore and watch the herds",
    reason: "Village food is healthy. No hunting job is needed right now.",
    priority: "NORMAL",
    location: "Explore the bushveld and keep an eye on the wildlife.",
    completion: "Return when food is low or the village reports a wildlife problem.",
    reward: "Healthy herds and supplies keep the world going.",
  }];
}


/** Compact player-facing instruction for the always-visible field HUD. */
export function getVillageTaskActionLabel(task: VillageTask | undefined): string {
  if (!task) return "OBSERVE THE HERDS";
  switch (task.id) {
    case "protect": return "REDUCE LION NUMBERS";
    case "recover": return "LET WILDLIFE RECOVER";
    case "hunt": return "HUNT 1 FOR FOOD";
    case "gather-sticks": return "COLLECT STICKS";
    case "gather-rocks": return "COLLECT STONE";
    case "observe": return "EXPLORE · NO HUNT NEEDED";
  }
}
