import type { LngLat } from "@sendquest/shared/geo";
import {
  type Place,
  placeNameSchema,
  placeSchema,
  type Suggestion,
  suggestionSchema,
} from "@sendquest/shared/place";
import { z } from "zod";
import type { Locale } from "../i18n/translate.ts";
import { request } from "../packs/api.ts";

const query = (params: Record<string, string | number>) =>
  new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();

export const suggestPlaces = (text: string, near: LngLat, locale: Locale) =>
  request(
    `/api/places/suggest?${query({ q: text, lat: near.lat, lng: near.lng, lang: locale })}`,
    z.array(suggestionSchema),
  );

export const searchPlaces = (text: string, near: LngLat, locale: Locale): Promise<Place[]> =>
  request(
    `/api/places/search?${query({ q: text, lat: near.lat, lng: near.lng, lang: locale })}`,
    z.array(placeSchema),
  );

export async function resolvePlace(suggestion: Suggestion, locale: Locale): Promise<Place> {
  const { lng, lat } = suggestion;
  if (lng !== undefined && lat !== undefined) return { ...suggestion, lng, lat };
  return request(`/api/places/details?${query({ id: suggestion.key, lang: locale })}`, placeSchema);
}

export async function placeNameAt(at: LngLat, locale: Locale): Promise<string | null> {
  const found = await request(
    `/api/places/name?${query({ lat: at.lat, lng: at.lng, lang: locale })}`,
    placeNameSchema,
  ).catch(() => null);
  return found?.name ?? null;
}
