import { z } from "zod";

// Order matters: it is the order of the category rail in the UI.
export const CATEGORIES = [
  "money",
  "fitness",
  "ride",
  "style",
  "food",
  "love",
  "gift",
  "home",
  "other",
] as const;

export const categorySchema = z.enum(CATEGORIES);
export type Category = z.infer<typeof categorySchema>;

export const packIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{11}$/)
  .brand<"PackId">();
export type PackId = z.infer<typeof packIdSchema>;

export const questIdSchema = z.uuid().brand<"QuestId">();
export type QuestId = z.infer<typeof questIdSchema>;

// Control characters and bidi overrides are invisible or reorder the text around them, so a
// name could read as something else in a link preview. Multi-line fields keep \n and \t.
const HIDDEN = /[\p{Cc}\u202A-\u202E\u2066-\u2069]/u;
const HIDDEN_EXCEPT_BREAKS = /[^\P{Cc}\n\t]|[\u202A-\u202E\u2066-\u2069]/u;
const hiddenMessage = { message: "Must not contain control characters" };

const line = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((s) => !HIDDEN.test(s), hiddenMessage);
const paragraph = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((s) => !HIDDEN_EXCEPT_BREAKS.test(s), hiddenMessage);

export const REWARD_KINDS = ["hearts", "respect", "cash"] as const;
export const rewardKindSchema = z.enum(REWARD_KINDS);
export type RewardKind = z.infer<typeof rewardKindSchema>;

export const REWARD_LEVELS = [1, 2, 3] as const;

export const MAX_QUESTS = 26;
export const PLACE_NAME_MAX = 80;

export const questInputSchema = z.object({
  id: questIdSchema,
  category: categorySchema,
  title: line(1, 60),
  note: paragraph(280),
  placeName: line(0, PLACE_NAME_MAX),
  lng: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
  reward: z.number().int().min(1).max(REWARD_LEVELS.length),
  rewardKind: rewardKindSchema,
  checkIn: z.boolean(),
});
export type QuestInput = z.infer<typeof questInputSchema>;

export const packInputSchema = z.object({
  fromName: line(1, 24),
  toName: line(1, 24),
  brief: paragraph(500),
  sequential: z.boolean(),
  quests: z
    .array(questInputSchema)
    .min(1)
    .max(MAX_QUESTS)
    .refine((quests) => new Set(quests.map((q) => q.id)).size === quests.length, {
      message: "Quest ids must be unique",
    }),
});
export type PackInput = z.infer<typeof packInputSchema>;

export const questViewSchema = questInputSchema.extend({
  position: z.number().int().min(0),
  completedAt: z.iso.datetime({ offset: true }).nullable(),
});
export type QuestView = z.infer<typeof questViewSchema>;

export const packViewSchema = z.object({
  id: packIdSchema,
  fromName: z.string(),
  toName: z.string(),
  brief: z.string(),
  sequential: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
  quests: z.array(questViewSchema),
  canEdit: z.boolean(),
});
export type PackView = z.infer<typeof packViewSchema>;

export const createdPackSchema = z.object({
  id: packIdSchema,
  editToken: z.string().min(20),
});
export type CreatedPack = z.infer<typeof createdPackSchema>;

export const apiErrorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});
