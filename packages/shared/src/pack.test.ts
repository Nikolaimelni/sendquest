import { describe, expect, test } from "vitest";
import { packInputSchema } from "./pack.ts";

const pack = (overrides: Record<string, unknown>) => ({
  fromName: "Max",
  toName: "Lena",
  brief: "",
  sequential: false,
  quests: [
    {
      id: "7f1c6f7e-3b1a-4c55-9a43-2b0c3f0b8e11",
      category: "food",
      title: "Coffee",
      note: "",
      placeName: "",
      lng: 13.4,
      lat: 52.5,
      reward: 1,
      rewardKind: "hearts",
      checkIn: false,
    },
  ],
  ...overrides,
});

describe("packInputSchema text fields", () => {
  test("refuse bidi overrides that would flip a name in a preview", () => {
    expect(packInputSchema.safeParse(pack({ fromName: "Max\u202Eanel" })).success).toBe(false);
    expect(packInputSchema.safeParse(pack({ toName: "Lena\u2066" })).success).toBe(false);
  });

  test("refuse control characters in names but keep line breaks in the brief", () => {
    expect(packInputSchema.safeParse(pack({ toName: "Le\nna" })).success).toBe(false);
    expect(packInputSchema.safeParse(pack({ brief: "Sat\u0000urday" })).success).toBe(false);
    expect(packInputSchema.safeParse(pack({ brief: "Saturday\n\tplan" })).success).toBe(true);
  });

  test("keep emoji, including joined ones", () => {
    const parsed = packInputSchema.safeParse(pack({ fromName: "Max 👨‍👩‍👧 ❤️" }));
    expect(parsed.success).toBe(true);
  });
});
