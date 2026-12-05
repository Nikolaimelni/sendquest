import type { PackId, PackInput, PackView, QuestId, QuestInput } from "@sendquest/shared/pack";
import { and, asc, eq, exists, gte, inArray, isNull, lt, ne, not, notInArray } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import type { Db } from "../db/client.ts";
import { packs, quests } from "../db/schema.ts";
import { AppError } from "../errors.ts";
import { hashToken, newEditToken, newPackId, tokenMatches } from "./tokens.ts";

type PackRow = typeof packs.$inferSelect;
type QuestRow = typeof quests.$inferSelect;

function toView(pack: PackRow, rows: QuestRow[], canEdit: boolean): PackView {
  return {
    id: pack.id,
    fromName: pack.fromName,
    toName: pack.toName,
    brief: pack.brief,
    sequential: pack.sequential,
    createdAt: pack.createdAt.toISOString(),
    updatedAt: pack.updatedAt.toISOString(),
    canEdit,
    quests: rows.map((q) => ({
      id: q.id,
      position: q.position,
      category: q.category,
      title: q.title,
      note: q.note,
      placeName: q.placeName,
      lng: q.lng,
      lat: q.lat,
      reward: q.reward,
      rewardKind: q.rewardKind,
      checkIn: q.checkIn,
      completedAt: q.completedAt?.toISOString() ?? null,
    })),
  };
}

function questValues(packId: PackId, quest: QuestInput, position: number) {
  return {
    id: quest.id,
    packId,
    position,
    category: quest.category,
    title: quest.title,
    note: quest.note,
    placeName: quest.placeName,
    lng: quest.lng,
    lat: quest.lat,
    reward: quest.reward,
    rewardKind: quest.rewardKind,
    checkIn: quest.checkIn,
  };
}

// Quest ids come from the client, and every player of a pack can read its ids.
async function assertQuestIdsFree(db: Db, ids: QuestId[], ownPack?: PackId) {
  const taken = await db
    .select({ id: quests.id })
    .from(quests)
    .where(and(inArray(quests.id, ids), ownPack ? ne(quests.packId, ownPack) : undefined));
  if (taken.length > 0) {
    throw new AppError("quest_id_taken", "A quest id belongs to another pack");
  }
}

export async function createPack(db: Db, input: PackInput) {
  await assertQuestIdsFree(
    db,
    input.quests.map((q) => q.id),
  );
  const id = newPackId();
  const editToken = newEditToken();
  // Quests go in one statement each because D1 caps a statement at 100 bound parameters.
  await db.batch([
    db.insert(packs).values({
      id,
      editTokenHash: hashToken(editToken),
      fromName: input.fromName,
      toName: input.toName,
      brief: input.brief,
      sequential: input.sequential,
    }),
    ...input.quests.map((q, i) => db.insert(quests).values(questValues(id, q, i))),
  ]);
  return { id, editToken };
}

async function findPack(db: Db, id: PackId): Promise<PackRow> {
  const [pack] = await db.select().from(packs).where(eq(packs.id, id));
  if (!pack) throw new AppError("pack_not_found", "No pack with this id");
  return pack;
}

const questsOf = (db: Db, id: PackId) =>
  db.select().from(quests).where(eq(quests.packId, id)).orderBy(asc(quests.position));

export async function getPack(db: Db, id: PackId, editToken: string | null): Promise<PackView> {
  const pack = await findPack(db, id);
  const canEdit = editToken !== null && tokenMatches(editToken, pack.editTokenHash);
  return toView(pack, await questsOf(db, id), canEdit);
}

async function findEditablePack(db: Db, id: PackId, editToken: string): Promise<PackRow> {
  const pack = await findPack(db, id);
  if (!tokenMatches(editToken, pack.editTokenHash)) {
    throw new AppError("unauthorized", "Edit token does not match this pack");
  }
  return pack;
}

async function claimVersion(db: Db, id: PackId, seen: Date): Promise<Date> {
  const version = new Date(Math.max(Date.now(), seen.getTime() + 1));
  const claimed = await db
    .update(packs)
    .set({ updatedAt: version })
    .where(and(eq(packs.id, id), eq(packs.updatedAt, seen)))
    .returning({ id: packs.id });
  if (claimed.length === 0) {
    throw new AppError("pack_changed", "The pack was changed since you opened it");
  }
  return version;
}

export async function updatePack(
  db: Db,
  id: PackId,
  editToken: string,
  seen: Date,
  input: PackInput,
): Promise<PackView> {
  await findEditablePack(db, id, editToken);
  const ids = input.quests.map((q) => q.id);
  await assertQuestIdsFree(db, ids, id);
  const version = await claimVersion(db, id, seen);

  const saving = db.batch([
    db
      .update(packs)
      .set({
        fromName: input.fromName,
        toName: input.toName,
        brief: input.brief,
        sequential: input.sequential,
      })
      .where(eq(packs.id, id)),
    db.delete(quests).where(and(eq(quests.packId, id), notInArray(quests.id, ids))),
    // Upsert keeps completed_at, so fixing a typo does not reset the player's progress.
    // setWhere stops an id that another pack claimed after the check above from being taken over.
    ...input.quests.map((quest, i) => {
      const values = questValues(id, quest, i);
      const { id: _id, packId: _packId, ...content } = values;
      return db
        .insert(quests)
        .values(values)
        .onConflictDoUpdate({ target: quests.id, set: content, setWhere: eq(quests.packId, id) });
    }),
  ]);
  await saving.catch(async (err: unknown) => {
    // Without this the next save from the same tab would be refused as a conflict.
    await db
      .update(packs)
      .set({ updatedAt: seen })
      .where(and(eq(packs.id, id), eq(packs.updatedAt, version)));
    throw err;
  });

  return getPack(db, id, editToken);
}

// The check-in radius is checked in the browser only: the pack response already holds the
// coordinates, so a server-side check would prove nothing.
const earlier = alias(quests, "earlier");

export async function completeQuest(db: Db, id: PackId, questId: QuestId): Promise<PackView> {
  const pack = await findPack(db, id);
  const before = await questsOf(db, id);
  const quest = before.find((q) => q.id === questId);
  if (!quest) throw new AppError("quest_not_found", "No quest with this id in the pack");

  if (!quest.completedAt) {
    const openBefore = db
      .select({ id: earlier.id })
      .from(earlier)
      .where(
        and(
          eq(earlier.packId, id),
          lt(earlier.position, quests.position),
          isNull(earlier.completedAt),
        ),
      );
    const done = await db
      .update(quests)
      .set({ completedAt: new Date() })
      .where(
        and(
          eq(quests.id, questId),
          eq(quests.packId, id),
          isNull(quests.completedAt),
          pack.sequential ? not(exists(openBefore)) : undefined,
        ),
      )
      .returning({ id: quests.id });
    if (done.length === 0) {
      const after = await questsOf(db, id);
      if (!after.find((q) => q.id === questId)?.completedAt) {
        throw new AppError("quest_locked", "Finish the earlier quests first");
      }
      return toView(pack, after, false);
    }
  }

  return toView(pack, await questsOf(db, id), false);
}

export async function deletePack(db: Db, id: PackId, editToken: string) {
  await findEditablePack(db, id, editToken);
  await db.delete(packs).where(eq(packs.id, id));
}

export const RETENTION_DAYS = 365;

export async function deleteStalePacks(db: Db, now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const recentlyPlayed = db
    .select({ id: quests.id })
    .from(quests)
    .where(and(eq(quests.packId, packs.id), gte(quests.completedAt, cutoff)));
  const gone = await db
    .delete(packs)
    .where(and(lt(packs.updatedAt, cutoff), not(exists(recentlyPlayed))))
    .returning({ id: packs.id });
  return gone.length;
}
