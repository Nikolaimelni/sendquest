import { distanceMeters, isWithinCheckIn, type LngLat } from "@sendquest/shared/geo";

export type CheckIn =
  | { kind: "complete" }
  | { kind: "needLocation" }
  | { kind: "tooFar"; meters: number };

export function checkIn(quest: LngLat & { checkIn: boolean }, playerAt: LngLat | null): CheckIn {
  if (!quest.checkIn) return { kind: "complete" };
  if (!playerAt) return { kind: "needLocation" };
  if (isWithinCheckIn(playerAt, quest)) return { kind: "complete" };
  return { kind: "tooFar", meters: distanceMeters(playerAt, quest) };
}
