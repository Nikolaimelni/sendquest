import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const packs = sqliteTable("packs", {
  id: text("id").primaryKey(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
