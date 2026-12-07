import { PLACE_NAME_MAX } from "@sendquest/shared/pack";

export function clampPlaceName(name: string): string {
  if (name.length <= PLACE_NAME_MAX) return name;
  let kept = "";
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
    name,
  )) {
    if (kept.length + segment.length > PLACE_NAME_MAX) break;
    kept += segment;
  }
  return kept.trimEnd();
}

export function nameToFill(current: string, lastFilled: string | undefined, found: string) {
  const typedByHand = current !== "" && current !== lastFilled;
  const next = clampPlaceName(found);
  return typedByHand || current === next ? null : next;
}
