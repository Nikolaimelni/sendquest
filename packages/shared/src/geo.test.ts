import { describe, expect, test } from "vitest";
import { distanceMeters, isWithinCheckIn } from "./geo.ts";

const brandenburgGate = { lng: 13.377704, lat: 52.516275 };
const reichstag = { lng: 13.376198, lat: 52.518623 };
const eiffelTower = { lng: 2.294481, lat: 48.85837 };

describe("distanceMeters", () => {
  test("is zero for the same point", () => {
    expect(distanceMeters(brandenburgGate, brandenburgGate)).toBe(0);
  });

  test("matches a known short walk within a few metres", () => {
    expect(distanceMeters(brandenburgGate, reichstag)).toBeCloseTo(280, -1);
  });

  test("matches Berlin to Paris within half a kilometre", () => {
    expect(distanceMeters(brandenburgGate, eiffelTower) / 1000).toBeCloseTo(878, -0.5);
  });

  test("is symmetric", () => {
    expect(distanceMeters(reichstag, eiffelTower)).toBeCloseTo(
      distanceMeters(eiffelTower, reichstag),
      6,
    );
  });
});

describe("isWithinCheckIn", () => {
  test("accepts a player standing at the gate", () => {
    expect(isWithinCheckIn({ lng: 13.3779, lat: 52.5163 }, brandenburgGate)).toBe(true);
  });

  test("rejects a player at the Reichstag", () => {
    expect(isWithinCheckIn(reichstag, brandenburgGate)).toBe(false);
  });
});
