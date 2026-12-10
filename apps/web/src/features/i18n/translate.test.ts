import { describe, expect, test } from "vitest";
import {
  detectLocale,
  dictionaries,
  formatDistance,
  LOCALES,
  translate,
  translatePlural,
} from "./translate.ts";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("dictionaries", () => {
  test("every translation keeps the placeholders of the English source", () => {
    const mismatches: string[] = [];
    for (const locale of LOCALES) {
      for (const [key, source] of Object.entries(dictionaries.en)) {
        const target = dictionaries[locale][key as keyof typeof dictionaries.en];
        const sourceText = typeof source === "string" ? source : source.other;
        const targetTexts = typeof target === "string" ? [target] : Object.values(target);
        for (const text of targetTexts) {
          if (placeholders(text).join() !== placeholders(sourceText).join()) {
            mismatches.push(`${locale}:${key}`);
          }
        }
      }
    }
    expect(mismatches).toEqual([]);
  });
});

describe("detectLocale", () => {
  test("matches on the language part of a regional tag", () => {
    expect(detectLocale(["de-AT", "en"])).toBe("de");
  });

  test("skips languages it does not ship", () => {
    expect(detectLocale(["nl-NL", "fr-BE"])).toBe("fr");
  });

  test("falls back to English", () => {
    expect(detectLocale(["ja"])).toBe("en");
    expect(detectLocale([])).toBe("en");
  });
});

describe("translate", () => {
  test("fills named placeholders", () => {
    expect(translate("en", "quest.reward", { from: "Lena" })).toBe("Lena will appreciate this");
  });

  test("leaves unknown placeholders visible instead of printing undefined", () => {
    expect(translate("en", "quest.reward")).toBe("{from} will appreciate this");
  });
});

describe("translatePlural", () => {
  test("uses the English one/other split", () => {
    expect(translatePlural("en", "reward.count.hearts", 1)).toBe("1 heart");
    expect(translatePlural("en", "reward.count.hearts", 4)).toBe("4 hearts");
  });

  test("uses all three Polish integer forms", () => {
    expect(translatePlural("pl", "reward.count.hearts", 1)).toBe("1 serce");
    expect(translatePlural("pl", "reward.count.hearts", 3)).toBe("3 serca");
    expect(translatePlural("pl", "reward.count.hearts", 5)).toBe("5 serc");
    expect(translatePlural("pl", "reward.count.hearts", 22)).toBe("22 serca");
    expect(translatePlural("pl", "reward.count.hearts", 12)).toBe("12 serc");
  });

  test("picks the Russian form from the last digits, not the size", () => {
    expect(translatePlural("ru", "reward.count.hearts", 1)).toBe("1 сердце");
    expect(translatePlural("ru", "reward.count.hearts", 3)).toBe("3 сердца");
    expect(translatePlural("ru", "reward.count.hearts", 11)).toBe("11 сердец");
    expect(translatePlural("ru", "reward.count.hearts", 21)).toBe("21 сердце");
    expect(translatePlural("ru", "reward.count.respect", 50)).toBe("50 очков респекта");
  });

  test("treats zero as singular in French", () => {
    expect(translatePlural("fr", "reward.count.hearts", 0)).toBe("0 cœur");
  });

  test("follows Portugal, not Brazil, for zero in Portuguese", () => {
    expect(translatePlural("pt", "reward.count.hearts", 0)).toBe("0 corações");
  });
});

describe("formatDistance", () => {
  test("rounds short distances to ten metres", () => {
    expect(formatDistance("en", 143)).toBe("140 m");
  });

  test("switches to kilometres with one decimal", () => {
    expect(formatDistance("en", 2345)).toBe("2.3 km");
    expect(formatDistance("de", 2345)).toBe("2,3 km");
  });
});
