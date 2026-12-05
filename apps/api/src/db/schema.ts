import { CATEGORIES, type PackId, type QuestId, REWARD_KINDS } from "@sendquest/shared/pack";
import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const packs = sqliteTable("packs", {
  id: text("id").$type<PackId>().primaryKey(),
  editTokenHash: text("edit_token_hash").notNull(),
  fromName: text("from_name").notNull(),
  toName: text("to_name").notNull(),
  brief: text("brief").notNull(),
  sequential: integer("sequential", { mode: "boolean" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const quests = sqliteTable(
  "quests",
  {
    id: text("id").$type<QuestId>().primaryKey(),
    packId: text("pack_id")
      .$type<PackId>()
      .notNull()
      .references(() => packs.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    category: text("category", { enum: CATEGORIES }).notNull(),
    title: text("title").notNull(),
    note: text("note").notNull(),
    placeName: text("place_name").notNull(),
    lng: real("lng").notNull(),
    lat: real("lat").notNull(),
    reward: integer("reward").notNull(),
    rewardKind: text("reward_kind", { enum: REWARD_KINDS }).notNull(),
    checkIn: integer("check_in", { mode: "boolean" }).notNull(),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
  },
  (t) => [index("quests_pack_id_idx").on(t.packId)],
);
