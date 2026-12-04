import { REWARD_KINDS, type RewardKind } from "./pack.ts";

type ProgressQuest = {
  position: number;
  reward: number;
  rewardKind: RewardKind;
  completedAt: string | Date | null;
};

export type QuestStatus = "done" | "active" | "locked";

const REWARD_STEP: Record<RewardKind, number> = { hearts: 1, respect: 10, cash: 50 };

export function rewardAmount(kind: RewardKind, level: number): number {
  return level * REWARD_STEP[kind];
}

export type RewardTotal = { kind: RewardKind; amount: number };

export function rewardTotals(quests: readonly ProgressQuest[]): RewardTotal[] {
  return REWARD_KINDS.filter((kind) => quests.some((q) => q.rewardKind === kind)).map((kind) => ({
    kind,
    amount: quests.reduce(
      (sum, q) =>
        q.completedAt && q.rewardKind === kind ? sum + rewardAmount(kind, q.reward) : sum,
      0,
    ),
  }));
}

/** Quests finished out of order (the creator switched the mode later) stay done. */
export function questStatuses<Q extends ProgressQuest>(
  quests: readonly Q[],
  sequential: boolean,
): Map<Q, QuestStatus> {
  const ordered = [...quests].sort((a, b) => a.position - b.position);
  const statuses = new Map<Q, QuestStatus>();
  let openSlotTaken = false;
  for (const quest of ordered) {
    if (quest.completedAt) {
      statuses.set(quest, "done");
    } else if (!sequential || !openSlotTaken) {
      statuses.set(quest, "active");
      openSlotTaken = true;
    } else {
      statuses.set(quest, "locked");
    }
  }
  return statuses;
}
