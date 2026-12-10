import { type LngLat, type MapView, mapViewSchema } from "@sendquest/shared/geo";
import type { QuestId, QuestInput, RewardKind } from "@sendquest/shared/pack";
import { queryOptions } from "@tanstack/react-query";
import { WORLD_VIEW } from "../map/GameMap.tsx";

export const startViewQuery = queryOptions({
  queryKey: ["start-view"],
  queryFn: async (): Promise<MapView> => {
    const res = await fetch("/api/here", { signal: AbortSignal.timeout(1500) }).catch(() => null);
    const body: unknown = res?.status === 200 ? await res.json().catch(() => null) : null;
    const view = mapViewSchema.safeParse(body);
    return view.success ? view.data : WORLD_VIEW;
  },
  staleTime: Number.POSITIVE_INFINITY,
});

export function newQuest(at: LngLat, rewardKind: RewardKind): QuestInput {
  return {
    id: crypto.randomUUID() as QuestId,
    category: "other",
    title: "",
    note: "",
    placeName: "",
    lng: at.lng,
    lat: at.lat,
    reward: 1,
    rewardKind,
    checkIn: false,
  };
}
