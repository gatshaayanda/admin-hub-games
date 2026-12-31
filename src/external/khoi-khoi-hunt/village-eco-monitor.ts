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
  spearCount?: number;
};

/**
 * The ecology board prioritises ecosystem balance. Supply gathering is a fallback
 * only when the hunter is running low on spears; it is never the main progression loop.
 */
export function generateVillageTasks(state: VillageEcoState): VillageTask[] {
  if (state.predatorPressure) {
    return [{
      id: "protect",
      title: "Bring lion numbers down",
      reason: "Prey has fallen below the huntable threshold while lions remain active. Take down one lion to give the herds a three-minute recovery window.",
      priority: "URGENT",
      location: "Track a lion in the bushveld near one of the marked dens.",
      completion: "Take down one lion. Its territory stays empty for three minutes while prey can recover.",
      reward: "A three-minute predator reprieve gives the herds time to grow back above huntable.",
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

  if ((state.spearCount ?? 10) <= 3 && (state.sticksStock ?? 0) < 2) {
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

  if ((state.spearCount ?? 10) <= 3 && (state.rocksStock ?? 0) < 2) {
    return [{
      id: "gather-rocks",
      title: "Restock spear stone",
      reason: "Your spear reserve is low; collect stone only if you want to craft a reserve.",
      priority: "NORMAL",
      location: "Visit the marked stone-gathering site in the bushveld.",
      completion: "Collect stones and deliver them to the village store.",
      reward: "Stone and sticks can be crafted into more spears.",
    }];
  }

  if (state.livingPrey >= 40) {
    return [{
      id: "hunt",
      title: "Hunt selectively · return a carcass",
      reason: "The herds are huntable. A clean hunt replenishes spears and builds your field record.",
      priority: "NORMAL",
      location: "Track a nearby herd in the bushveld.",
      completion: "Recover one prey carcass and deliver it to the village.",
      reward: "Earn 2 spears on delivery; keep the prey population above the huntable threshold.",
    }];
  }

  return [{
    id: "observe",
    title: "Watch the recovering herds",
    reason: "The ecosystem is rebuilding. Keep pressure off the remaining prey.",
    priority: "NORMAL",
    location: "Explore away from the herds and watch the wildlife balance.",
    completion: "Let prey recover above the huntable threshold.",
    reward: "A healthy population supports future hunting and lion territories.",
  }];
}


/** Compact player-facing instruction for the always-visible field HUD. */
export function getVillageTaskActionLabel(task: VillageTask | undefined): string {
  if (!task) return "OBSERVE THE HERDS";
  switch (task.id) {
    case "protect": return "REDUCE LION NUMBERS";
    case "recover": return "LET WILDLIFE RECOVER";
    case "hunt": return "HUNT · RETURN CARCASS";
    case "gather-sticks": return "COLLECT STICKS";
    case "gather-rocks": return "COLLECT STONE";
    case "observe": return "EXPLORE · NO HUNT NEEDED";
  }
}
