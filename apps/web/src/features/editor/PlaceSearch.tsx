import type { LngLat } from "@sendquest/shared/geo";
import { PLACE_NAME_MAX } from "@sendquest/shared/pack";
import type { Place, Suggestion } from "@sendquest/shared/place";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { inputClass } from "./Field.tsx";
import { resolvePlace, searchPlaces, suggestPlaces } from "./places.ts";

type FieldMode = {
  id: string;
  value: string;
  onChange: (text: string) => void;
  invalid: boolean;
};

type Props = {
  near: () => LngLat;
  label: string;
  onPick: (place: Place) => void;
  field?: FieldMode;
};

export function PlaceSearch({ near: getNear, label, onPick, field }: Props) {
  const { t, locale } = useI18n();
  const ownId = useId();
  const [ownText, setOwnText] = useState("");
  const text = field ? field.value : ownText;
  const setText = field ? field.onChange : setOwnText;
  const inputId = field ? field.id : ownId;
  // A field opens with a saved name; looking that up on every quest switch would waste the quota.
  const [edited, setEdited] = useState(!field);
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [open, setOpen] = useState(false);
  const [pickFailed, setPickFailed] = useState(false);
  const typed = text.trim();
  const near = getNear();
  const nearKey = [near.lng.toFixed(2), near.lat.toFixed(2)];

  useEffect(() => {
    const id = setTimeout(() => setQuery(typed), 350);
    return () => clearTimeout(id);
  }, [typed]);

  const suggestions = useQuery({
    queryKey: ["places", "suggest", query, locale, ...nearKey],
    queryFn: () => suggestPlaces(query, near, locale),
    enabled: edited && query.length >= 3 && submitted !== typed,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const found = useQuery({
    queryKey: ["places", "search", submitted, locale, ...nearKey],
    queryFn: () => searchPlaces(submitted, near, locale),
    enabled: submitted.length >= 2 && submitted === typed,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const active = submitted === typed && submitted ? found : query === typed ? suggestions : null;
  const nothing = active?.isError || active?.data?.length === 0;
  const status = pickFailed
    ? t("editor.placeSearchFailed")
    : !active
      ? null
      : active.isFetching
        ? t("editor.placeSearching")
        : !nothing
          ? null
          : active === suggestions
            ? t("editor.placeSearchPressEnter")
            : found.isError
              ? t("editor.placeSearchFailed")
              : t("editor.placeSearchEmpty");

  const pick = async (suggestion: Suggestion) => {
    const place: Place | null = await resolvePlace(suggestion, locale).catch(() => null);
    setPickFailed(!place);
    if (!place) return;
    onPick(place);
    if (field) {
      setEdited(false);
      setOpen(false);
    } else setText("");
    setQuery("");
    setSubmitted("");
  };

  return (
    <search
      className="relative block"
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      {!field && (
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
      )}
      <div
        className={
          field
            ? "relative"
            : "flex items-center gap-2 border border-white/15 bg-ink-950/90 px-3 backdrop-blur-sm focus-within:border-pink-400"
        }
      >
        {!field && <Search aria-hidden size={16} className="text-white/50" />}
        <input
          id={inputId}
          type={field ? "text" : "search"}
          value={text}
          maxLength={field ? PLACE_NAME_MAX : undefined}
          aria-invalid={field?.invalid}
          onChange={(e) => {
            setText(e.target.value);
            setEdited(true);
            setOpen(true);
            setPickFailed(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key !== "Enter") return;
            e.preventDefault();
            setOpen(true);
            if (typed.length >= 2) setSubmitted(typed);
          }}
          placeholder={field ? undefined : label}
          autoComplete="off"
          className={
            field
              ? inputClass
              : "w-full bg-transparent py-2 text-white outline-none placeholder:text-white/40"
          }
        />
      </div>
      <p aria-live="polite" className="text-sm text-white/60">
        {status && <span className="mt-1 block bg-ink-950/90 px-3 py-1.5">{status}</span>}
      </p>
      {open && active?.data && active.data.length > 0 && (
        // Safari never focuses a clicked button, so the input's blur would close the list before the click lands.
        <ul
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto border border-white/10 bg-ink-900 shadow-2xl"
        >
          {active.data.map((place) => (
            <li key={place.key}>
              <button
                type="button"
                onClick={() => void pick(place)}
                className="block w-full px-3 py-2 text-left hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none"
              >
                <span className="block text-white">{place.name}</span>
                {place.detail && (
                  <span className="block text-xs text-white/50">{place.detail}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </search>
  );
}
