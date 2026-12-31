export type EcosystemStage = "prosperous" | "huntable" | "under-pressure" | "critical" | "extinct";

export const ECOSYSTEM_THRESHOLDS = {
  prosperous: 55,
  huntable: 40,
  critical: 18,
  recoveryTarget: 55,
} as const;

export type EcosystemReading = {
  livingPrey: number;
  livingLions: number;
  stage: EcosystemStage;
  progress: number;
  huntable: number;
  target: number;
  shouldReducePredators: boolean;
  gameOver: boolean;
};

export function getEcosystemReading(livingPrey: number, livingLions: number): EcosystemReading {
  const prey = Math.max(0, Math.floor(Number.isFinite(livingPrey) ? livingPrey : 0));
  const lions = Math.max(0, Math.floor(Number.isFinite(livingLions) ? livingLions : 0));
  const stage: EcosystemStage = prey === 0 ? "extinct"
    : prey < ECOSYSTEM_THRESHOLDS.critical ? "critical"
      : prey < ECOSYSTEM_THRESHOLDS.huntable ? "under-pressure"
        : prey < ECOSYSTEM_THRESHOLDS.prosperous ? "huntable" : "prosperous";
  return {
    livingPrey: prey, livingLions: lions, stage,
    progress: Math.min(100, Math.round(prey / ECOSYSTEM_THRESHOLDS.prosperous * 100)),
    huntable: ECOSYSTEM_THRESHOLDS.huntable,
    target: ECOSYSTEM_THRESHOLDS.prosperous,
    shouldReducePredators: prey < ECOSYSTEM_THRESHOLDS.huntable && lions > 0,
    gameOver: prey === 0,
  };
}

export type HunterCareerRecord = {
  lionTrophies: number;
  carcassesDelivered: number;
  spearsEarned: number;
  spearsEffectivelyUsed: number;
};

export const EMPTY_HUNTER_CAREER: HunterCareerRecord = {
  lionTrophies: 0, carcassesDelivered: 0, spearsEarned: 0, spearsEffectivelyUsed: 0,
};

export function readHunterCareer(raw: string | null): HunterCareerRecord {
  if (!raw) return { ...EMPTY_HUNTER_CAREER };
  try {
    const value = JSON.parse(raw);
    return Object.fromEntries(Object.keys(EMPTY_HUNTER_CAREER).map((key) => [
      key, Number.isFinite(value?.[key]) ? Math.max(0, Math.floor(value[key])) : 0,
    ])) as HunterCareerRecord;
  } catch { return { ...EMPTY_HUNTER_CAREER }; }
}

export function addCareerReward(
  current: HunterCareerRecord,
  update: Partial<HunterCareerRecord>,
): HunterCareerRecord {
  return {
    lionTrophies: current.lionTrophies + Math.max(0, update.lionTrophies || 0),
    carcassesDelivered: current.carcassesDelivered + Math.max(0, update.carcassesDelivered || 0),
    spearsEarned: current.spearsEarned + Math.max(0, update.spearsEarned || 0),
    spearsEffectivelyUsed: current.spearsEffectivelyUsed + Math.max(0, update.spearsEffectivelyUsed || 0),
  };
}
