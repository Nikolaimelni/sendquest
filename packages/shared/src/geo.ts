import { z } from "zod";

export type LngLat = { lng: number; lat: number };

export const mapViewSchema = z.object({
  center: z.object({ lng: z.number().min(-180).max(180), lat: z.number().min(-90).max(90) }),
  zoom: z.number().min(0).max(22),
});
export type MapView = z.infer<typeof mapViewSchema>;

const EARTH_RADIUS_M = 6_371_008.8;

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function distanceMeters(a: LngLat, b: LngLat): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const CHECK_IN_RADIUS_M = 150;

export function isWithinCheckIn(player: LngLat, target: LngLat): boolean {
  return distanceMeters(player, target) <= CHECK_IN_RADIUS_M;
}
