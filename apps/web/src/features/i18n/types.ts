import type { en } from "./messages/en.ts";

type Source = typeof en;

export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

export type TextKey = {
  [K in keyof Source]: Source[K] extends string ? K : never;
}[keyof Source];

export type PluralKey = Exclude<keyof Source, TextKey>;

export type Messages = { [K in TextKey]: string } & { [K in PluralKey]: PluralForms };

export type Vars = Record<string, string | number>;
