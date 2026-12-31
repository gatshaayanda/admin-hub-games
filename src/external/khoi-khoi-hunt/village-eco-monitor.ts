export type VillageTaskPriority = "URGENT" | "HIGH" | "NORMAL";
export type VillageTaskKind = "protect" | "hunt" | "sticks" | "stones";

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
  lionThreat: boolean;
  firewoodStock: number;
  stoneStock: number;
};

/**
 * Derive a small, explainable task list from the current local world state.
 * This is deliberately a pure rules module: no rendering, timers, randomness,
 * storage or network access.
 */
export function generateVillageTasks(state: VillageEcoState): VillageTask[] {
  const tasks: VillageTask[] = [];

  if (state.lionThreat) {
    tasks.push({
      id: "protect",
      title: "Protect the hunting grounds",
      reason: "The lion is actively threatening the settlement or a nearby hunter.",
      priority: "URGENT",
      location: "Follow the lion's current position on the world map.",
      completion: "The lion is no longer actively threatening the area.",
      reward: "The village and nearby herds are safer.",
    });
  }

  if (state.foodStock < 2 && state.livingPrey > 0) {
    tasks.push({
      id: "hunt",
      title: "Bring food to the village",
      reason: state.foodStock === 0
        ? "The village has no delivered food and living prey is available."
        : "The village food reserve is low and living prey is available.",
      priority: state.foodStock === 0 ? "HIGH" : "NORMAL",
      location: "Track a nearby living herd in the bushveld.",
      completion: "Bring a hunted animal back to the village drop-off.",
      reward: "Each delivered carcass adds to village food stores.",
    });
  }

  if (state.firewoodStock < 3) {
    tasks.push({
      id: "sticks",
      title: "Gather firewood",
      reason: "The village firewood store is running low.",
      priority: state.firewoodStock === 0 ? "NORMAL" : "NORMAL",
      location: "Look for fallen branches in the marked sticks area.",
      completion: "Collect and deliver 3 bundles of sticks.",
      reward: "Restores the village firewood supply.",
    });
  }

  if (state.stoneStock < 3) {
    tasks.push({
      id: "stones",
      title: "Gather building stones",
      reason: "The village has few building materials available.",
      priority: "NORMAL",
      location: "Search the marked rock and mining area.",
      completion: "Collect and deliver 3 stones.",
      reward: "Restores the village building-material supply.",
    });
  }

  if (tasks.length === 0) {
    tasks.push({
      id: "stones",
      title: "Explore and observe",
      reason: "Food, firewood and building supplies are healthy, and no active predator threat is detected.",
      priority: "NORMAL",
      location: "Explore the bushveld and watch the wildlife.",
      completion: "No urgent task — return when the village needs help.",
      reward: "Keeps the village informed about the surrounding world.",
    });
  }

  return tasks;
}
