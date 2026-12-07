import { z } from "zod";

export const placeSchema = z.object({
  key: z.string(),
  name: z.string(),
  detail: z.string(),
  lng: z.number(),
  lat: z.number(),
});
export type Place = z.infer<typeof placeSchema>;

export const suggestionSchema = placeSchema.partial({ lng: true, lat: true });
export type Suggestion = z.infer<typeof suggestionSchema>;

export const placeNameSchema = z.object({ name: z.string().nullable() });
