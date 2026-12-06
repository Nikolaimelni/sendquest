import {
  apiErrorSchema,
  createdPackSchema,
  type PackId,
  type PackInput,
  packViewSchema,
  type QuestId,
} from "@sendquest/shared/pack";
import { z } from "zod";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  token?: string | null;
  version?: string;
};

export async function request<S extends z.ZodType>(
  path: string,
  schema: S,
  { method = "GET", body, token, version }: RequestOptions = {},
): Promise<z.output<S>> {
  const headers = new Headers();
  if (body !== undefined) headers.set("content-type", "application/json");
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (version) headers.set("if-match", `"${version}"`);

  const res = await fetch(path, {
    method,
    headers,
    body: body === undefined ? null : JSON.stringify(body),
  });
  const json: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const parsed = apiErrorSchema.safeParse(json);
    const error = parsed.success
      ? parsed.data.error
      : { code: "http_error", message: res.statusText };
    throw new ApiError(error.code, res.status, error.message);
  }
  return schema.parse(json);
}

export const fetchPack = (id: PackId, token: string | null) =>
  request(`/api/packs/${id}`, packViewSchema, { token });

export const createPack = (input: PackInput) =>
  request("/api/packs", createdPackSchema, { method: "POST", body: input });

export const updatePack = (id: PackId, token: string, version: string, input: PackInput) =>
  request(`/api/packs/${id}`, packViewSchema, { method: "PUT", body: input, token, version });

export const deletePack = (id: PackId, token: string) =>
  request(`/api/packs/${id}`, z.null(), { method: "DELETE", token });

export const completeQuest = (id: PackId, questId: QuestId) =>
  request(`/api/packs/${id}/quests/${questId}/complete`, packViewSchema, { method: "POST" });
