import { PLACE_NAME_MAX } from "@sendquest/shared/pack";
import { describe, expect, test } from "vitest";
import { clampPlaceName, nameToFill } from "./autoName.ts";

describe("clampPlaceName", () => {
  test("leaves a short name alone", () => {
    expect(clampPlaceName("Bonanza Coffee")).toBe("Bonanza Coffee");
  });

  test("cuts a long name to what the schema accepts", () => {
    const long = `Café ${"Lorem ipsum ".repeat(10)}`;
    expect(clampPlaceName(long).length).toBeLessThanOrEqual(PLACE_NAME_MAX);
    expect(long.startsWith(clampPlaceName(long))).toBe(true);
  });

  test("never splits an emoji in half", () => {
    const name = `${"a".repeat(PLACE_NAME_MAX - 1)}👨‍👩‍👧`;
    expect(clampPlaceName(name)).toBe("a".repeat(PLACE_NAME_MAX - 1));
  });
});

describe("nameToFill", () => {
  test("fills an empty field", () => {
    expect(nameToFill("", undefined, "Rua Direita 4")).toBe("Rua Direita 4");
  });

  test("replaces a name the geocoder put there", () => {
    expect(nameToFill("Rua Direita 4", "Rua Direita 4", "Praia da Rainha")).toBe("Praia da Rainha");
  });

  test("keeps a name typed by hand", () => {
    expect(nameToFill("Our bench", "Rua Direita 4", "Praia da Rainha")).toBeNull();
  });

  test("skips a write that changes nothing", () => {
    expect(nameToFill("Rua Direita 4", "Rua Direita 4", "Rua Direita 4")).toBeNull();
  });

  test("clears an auto name when the new spot has none", () => {
    expect(nameToFill("Rua Direita 4", "Rua Direita 4", "")).toBe("");
  });
});
