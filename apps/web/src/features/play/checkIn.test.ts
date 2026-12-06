import { describe, expect, test } from "vitest";
import { checkIn } from "./checkIn.ts";

const gate = { lng: 13.377704, lat: 52.516275 };
const reichstag = { lng: 13.376198, lat: 52.518623 };

describe("checkIn", () => {
  test("completes a quest that needs no visit, wherever the player is", () => {
    expect(checkIn({ ...gate, checkIn: false }, null)).toEqual({ kind: "complete" });
    expect(checkIn({ ...gate, checkIn: false }, reichstag)).toEqual({ kind: "complete" });
  });

  test("asks for the location when the quest needs a visit", () => {
    expect(checkIn({ ...gate, checkIn: true }, null)).toEqual({ kind: "needLocation" });
  });

  test("completes on site", () => {
    expect(checkIn({ ...gate, checkIn: true }, { lng: 13.3779, lat: 52.5163 })).toEqual({
      kind: "complete",
    });
  });

  test("says how far off the player is", () => {
    const verdict = checkIn({ ...gate, checkIn: true }, reichstag);
    expect(verdict.kind).toBe("tooFar");
    expect(verdict.kind === "tooFar" && Math.round(verdict.meters / 10) * 10).toBe(280);
  });
});
