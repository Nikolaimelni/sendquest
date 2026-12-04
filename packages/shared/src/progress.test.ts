import { describe, expect, test } from "vitest";
import type { RewardKind } from "./pack.ts";
import { questStatuses, rewardTotals } from "./progress.ts";

const quest = (
  position: number,
  reward: number,
  done = false,
  rewardKind: RewardKind = "hearts",
) => ({
  position,
  reward,
  rewardKind,
  completedAt: done ? "2026-12-08T10:00:00.000Z" : null,
});

describe("rewardTotals", () => {
  test("sums rewards of finished quests only", () => {
    const quests = [quest(0, 2, true), quest(1, 3), quest(2, 3, true)];
    expect(rewardTotals(quests)).toEqual([{ kind: "hearts", amount: 5 }]);
  });

  test("keeps each kind apart and scales levels by it", () => {
    const quests = [
      quest(0, 3, true, "cash"),
      quest(1, 2, true, "respect"),
      quest(2, 1, true, "cash"),
      quest(3, 1, false, "hearts"),
    ];
    expect(rewardTotals(quests)).toEqual([
      { kind: "hearts", amount: 0 },
      { kind: "respect", amount: 20 },
      { kind: "cash", amount: 200 },
    ]);
  });

  test("leaves out kinds no quest pays", () => {
    expect(rewardTotals([quest(0, 2, false, "cash")])).toEqual([{ kind: "cash", amount: 0 }]);
  });
});

describe("questStatuses", () => {
  test("opens every unfinished quest when the pack is not sequential", () => {
    const quests = [quest(0, 1), quest(1, 1, true), quest(2, 1)];
    expect([...questStatuses(quests, false).values()]).toEqual(["active", "done", "active"]);
  });

  test("opens only the first unfinished quest in a sequential pack", () => {
    const quests = [quest(0, 1, true), quest(1, 1), quest(2, 1)];
    const statuses = questStatuses(quests, true);
    expect(quests.map((q) => statuses.get(q))).toEqual(["done", "active", "locked"]);
  });

  test("uses position, not array order", () => {
    const first = quest(0, 1);
    const second = quest(1, 1);
    const statuses = questStatuses([second, first], true);
    expect(statuses.get(first)).toBe("active");
    expect(statuses.get(second)).toBe("locked");
  });

  test("keeps quests finished out of order as done", () => {
    const quests = [quest(0, 1), quest(1, 1, true), quest(2, 1)];
    const statuses = questStatuses(quests, true);
    expect(quests.map((q) => statuses.get(q))).toEqual(["active", "done", "locked"]);
  });
});
