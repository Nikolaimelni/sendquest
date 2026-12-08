import type { z } from "zod";

export const ERROR_STATUS = {
  invalid_input: 400,
  unauthorized: 401,
  pack_not_found: 404,
  quest_not_found: 404,
  place_not_found: 404,
  quest_locked: 409,
  quest_id_taken: 409,
  pack_changed: 409,
  payload_too_large: 413,
  rate_limited: 429,
  places_unavailable: 503,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: (typeof ERROR_STATUS)[ErrorCode];

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = ERROR_STATUS[code];
  }
}

export function parseInput<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const first = result.error.issues[0];
    const where = first?.path.length ? `${first.path.join(".")}: ` : "";
    throw new AppError("invalid_input", `${where}${first?.message ?? "Invalid input"}`);
  }
  return result.data;
}
