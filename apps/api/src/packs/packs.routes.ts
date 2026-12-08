import { packIdSchema, packInputSchema, questIdSchema } from "@sendquest/shared/pack";
import type { Context } from "hono";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../bindings.ts";
import { AppError, parseInput } from "../errors.ts";
import { log } from "../log.ts";
import { rateLimit } from "../rate-limit.ts";
import { completeQuest, createPack, deletePack, getPack, updatePack } from "./packs.repo.ts";
import { bearerToken } from "./tokens.ts";

const packParams = z.object({ id: packIdSchema });
const questParams = z.object({ id: packIdSchema, questId: questIdSchema });
const ifMatch = z
  .string()
  .transform((value) => value.replace(/^"|"$/g, ""))
  .pipe(z.iso.datetime({ offset: true }))
  .transform((value) => new Date(value));

function requireToken(c: Context<AppEnv>): string {
  const token = bearerToken(c.req.header("authorization"));
  if (!token) throw new AppError("unauthorized", "Missing edit token");
  return token;
}

async function readBody(c: Context<AppEnv>): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new AppError("invalid_input", "Body must be JSON");
  }
}

export const packRoutes = new Hono<AppEnv>()
  .post("/", rateLimit("CREATE_LIMITER"), async (c) => {
    const input = parseInput(packInputSchema, await readBody(c));
    const created = await createPack(c.var.db, input);
    log("info", "pack created", { packId: created.id, quests: input.quests.length });
    return c.json(created, 201);
  })
  .get("/:id", async (c) => {
    const { id } = parseInput(packParams, c.req.param());
    return c.json(await getPack(c.var.db, id, bearerToken(c.req.header("authorization"))));
  })
  .put("/:id", async (c) => {
    const { id } = parseInput(packParams, c.req.param());
    const token = requireToken(c);
    const seen = parseInput(ifMatch, c.req.header("if-match"));
    const input = parseInput(packInputSchema, await readBody(c));
    return c.json(await updatePack(c.var.db, id, token, seen, input));
  })
  .delete("/:id", async (c) => {
    const { id } = parseInput(packParams, c.req.param());
    await deletePack(c.var.db, id, requireToken(c));
    log("info", "pack deleted", { packId: id });
    return c.body(null, 204);
  })
  .post("/:id/quests/:questId/complete", rateLimit("COMPLETE_LIMITER"), async (c) => {
    const { id, questId } = parseInput(questParams, c.req.param());
    return c.json(await completeQuest(c.var.db, id, questId));
  });
