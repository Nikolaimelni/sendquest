import { zodResolver } from "@hookform/resolvers/zod";
import type { LngLat } from "@sendquest/shared/geo";
import {
  MAX_QUESTS,
  type PackId,
  type PackInput,
  type PackView,
  packIdSchema,
  packInputSchema,
  type RewardKind,
} from "@sendquest/shared/pack";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { type ReactNode, useId, useRef, useState } from "react";
import { type FieldErrors, useFieldArray, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { ErrorScreen } from "../../app/RouteStatus.tsx";
import { CATEGORY_ICON } from "../hud/categories.ts";
import { HudShell, PHONE_SHEET } from "../hud/HudShell.tsx";
import { TopBar } from "../hud/TopBar.tsx";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { GameMap, type InitialView, viewOf, WORLD_VIEW } from "../map/GameMap.tsx";
import { MapMarker } from "../map/MapMarker.tsx";
import { ApiError } from "../packs/api.ts";
import { packQuery, useCreatePack, useUpdatePack } from "../packs/queries.ts";
import { QuestMarker } from "../play/QuestMarker.tsx";
import { clampPlaceName, nameToFill } from "./autoName.ts";
import { newQuest, startViewQuery } from "./defaults.ts";
import { Field, inputClass } from "./Field.tsx";
import { GhostPin } from "./GhostPin.tsx";
import { PlaceSearch } from "./PlaceSearch.tsx";
import { placeNameAt } from "./places.ts";
import { QuestFields } from "./QuestFields.tsx";
import { SharePanel } from "./SharePanel.tsx";

export type PackForm = z.input<typeof packInputSchema>;

const PANEL_WIDTH = 440;

type Mode =
  | { kind: "new" }
  | { kind: "edit"; id: PackId; token: string; pack: PackView; justCreated: boolean };

const EMPTY_PACK: PackInput = {
  fromName: "",
  toName: "",
  brief: "",
  sequential: false,
  quests: [],
};

export function NewPackScreen() {
  const { data: start } = useSuspenseQuery(startViewQuery);
  return <PackEditor mode={{ kind: "new" }} initial={EMPTY_PACK} view={start} />;
}

export function EditPackScreen() {
  const { id } = useParams({ from: "/edit/$id" });
  const hash = useLocation({ select: (l) => l.hash });
  const { created } = useSearch({ from: "/edit/$id" });
  const token = hash.replace(/^#/, "");
  const packId = packIdSchema.safeParse(id);
  if (!packId.success || token.length < 20) return <BadEditLink />;
  return <LoadedEditor id={packId.data} token={token} justCreated={created === true} />;
}

function LoadedEditor({
  id,
  token,
  justCreated,
}: {
  id: PackId;
  token: string;
  justCreated: boolean;
}) {
  const { data: pack } = useSuspenseQuery(packQuery(id, token));
  if (!pack.canEdit) return <BadEditLink />;
  const { canEdit: _canEdit, id: _id, createdAt: _createdAt, quests, ...rest } = pack;
  const initial: PackInput = {
    ...rest,
    quests: quests.map(({ position: _p, completedAt: _c, ...quest }) => quest),
  };
  return (
    <PackEditor
      key={pack.id}
      mode={{ kind: "edit", id, token, pack, justCreated }}
      initial={initial}
      view={viewOf(quests, WORLD_VIEW)}
    />
  );
}

function BadEditLink() {
  const { t } = useI18n();
  return <ErrorScreen message={t("error.badEditLink")} />;
}

type EditorProps = { mode: Mode; initial: PackInput; view: InitialView };

function PackEditor({ mode, initial, view }: EditorProps) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const create = useCreatePack();
  const update = useUpdatePack();
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const sequentialHintId = useId();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [shareOpen, setShareOpen] = useState(mode.kind === "edit" && mode.justCreated);
  const [saved, setSaved] = useState(false);
  const [version, setVersion] = useState(mode.kind === "edit" ? mode.pack.updatedAt : "");

  const form = useForm<PackForm, unknown, PackInput>({
    resolver: zodResolver(packInputSchema),
    defaultValues: initial,
    mode: "onSubmit",
  });
  const { register, control, handleSubmit, setValue, getValues, formState } = form;
  const quests = useFieldArray({ control, name: "quests", keyName: "key" });
  const values = useWatch({ control, name: "quests" });
  const toName = useWatch({ control, name: "toName" });

  const selected = quests.fields[selectedIndex] ? (values[selectedIndex] ?? null) : null;
  const progressById = new Map<string, string | null>(
    mode.kind === "edit" ? mode.pack.quests.map((q) => [q.id, q.completedAt]) : [],
  );
  const doneCount = values.filter((q) => progressById.get(q.id)).length;
  const saving = create.isPending || update.isPending;
  const questErrors = formState.errors.quests;

  // Names the geocoder filled in: moving a pin may replace these, never a name typed by hand.
  const autoNames = useRef(new Map<string, string>());

  const revealNext = useRef(false);
  const reveal = (section: HTMLElement | null) => {
    if (!section || !revealNext.current) return;
    revealNext.current = false;
    section.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const setAutoName = (index: number, questId: string, found: string) => {
    const name = clampPlaceName(found);
    if (name) autoNames.current.set(questId, name);
    else autoNames.current.delete(questId);
    setValue(`quests.${index}.placeName`, name, { shouldDirty: true });
  };

  // The lookup can take seconds; by then the quest may have moved, gone or been renamed.
  const nameFromMap = async (questId: string, at: LngLat) => {
    const name = (await placeNameAt(at, locale)) ?? "";
    const index = getValues("quests").findIndex((q) => q.id === questId);
    const quest = index < 0 ? undefined : getValues(`quests.${index}`);
    if (!quest || quest.lng !== at.lng || quest.lat !== at.lat) return;
    const next = nameToFill(quest.placeName, autoNames.current.get(questId), name);
    if (next !== null) setAutoName(index, questId, next);
  };

  const moveSelectedTo = (at: LngLat, placeName?: string) => {
    if (!selected) return;
    setValue(`quests.${selectedIndex}.lng`, at.lng, { shouldDirty: true });
    setValue(`quests.${selectedIndex}.lat`, at.lat, { shouldDirty: true });
    if (placeName) setAutoName(selectedIndex, selected.id, placeName);
    else void nameFromMap(selected.id, at);
  };

  const selectQuest = (index: number) => {
    setSelectedIndex(index);
    const quest = getValues(`quests.${index}`);
    if (quest && map)
      map.easeTo({
        center: [quest.lng, quest.lat],
        zoom: Math.max(map.getZoom(), 14),
        duration: 500,
      });
  };

  const nextRewardKind = (): RewardKind => getValues("quests").at(-1)?.rewardKind ?? "hearts";

  const addQuestAt = (at: LngLat, placeName?: string) => {
    if (quests.fields.length >= MAX_QUESTS) return;
    const quest = newQuest(at, nextRewardKind());
    revealNext.current = true;
    const name = placeName && clampPlaceName(placeName);
    if (name) autoNames.current.set(quest.id, name);
    quests.append(name ? { ...quest, placeName: name } : quest);
    setSelectedIndex(quests.fields.length);
    if (!placeName) void nameFromMap(quest.id, at);
  };

  // The centre is often a pin already (picking a place flies there), so step right until clear.
  const freeSpotNearCenter = (): LngLat => {
    const center = map?.getCenter() ?? initial.quests[0] ?? WORLD_VIEW.center;
    if (!map) return { lng: center.lng, lat: center.lat };
    const taken = getValues("quests").map((q) => map.project([q.lng, q.lat]));
    const spot = map.project(center);
    while (taken.some((p) => Math.abs(p.x - spot.x) < 40 && Math.abs(p.y - spot.y) < 40))
      spot.x += 48;
    const at = map.unproject(spot);
    return { lng: at.lng, lat: at.lat };
  };

  const addQuest = () => {
    revealNext.current = true;
    quests.append(newQuest(freeSpotNearCenter(), nextRewardKind()));
    setSelectedIndex(quests.fields.length);
  };

  const removeQuest = (index: number) => {
    quests.remove(index);
    setSelectedIndex((current) => Math.max(0, current >= index ? current - 1 : current));
  };

  const selectFirstInvalid = ({ quests: invalid }: FieldErrors<PackForm>) => {
    const index = invalid ? Object.keys(invalid).map(Number).find(Number.isInteger) : undefined;
    if (index !== undefined) setSelectedIndex(index);
  };

  const onSubmit = handleSubmit((input) => {
    if (mode.kind === "new") {
      create.mutate(input, {
        onSuccess: ({ id, editToken }) =>
          void navigate({
            to: "/edit/$id",
            params: { id },
            hash: editToken,
            search: { created: true },
          }),
      });
    } else {
      update.mutate(
        { id: mode.id, token: mode.token, version, input },
        {
          onSuccess: (pack) => {
            setSaved(true);
            setVersion(pack.updatedAt);
            form.reset(input);
          },
        },
      );
    }
  }, selectFirstInvalid);
  const tabs = [
    { id: "edit", label: mode.kind === "new" ? t("editor.titleNew") : t("editor.titleEdit") },
    ...(mode.kind === "edit" ? [{ id: "share", label: t("share.title") }] : []),
  ] as const;

  return (
    <HudShell
      sideOnMobile
      sideWidth={PANEL_WIDTH}
      topBar={
        <TopBar
          tabs={tabs}
          active={shareOpen ? "share" : "edit"}
          onSelect={(id) => setShareOpen(id === "share")}
        />
      }
      map={
        <>
          <div className="h-full w-full [&_.maplibregl-canvas-container.maplibregl-interactive]:cursor-crosshair! [&_.maplibregl-canvas-container.maplibregl-interactive:active]:cursor-grabbing!">
            <GameMap
              initialView={view}
              panelWidth={PANEL_WIDTH}
              phoneSheet={PHONE_SHEET}
              onReady={setMap}
              onMapClick={(at) => (selected ? moveSelectedTo(at) : addQuestAt(at))}
            />
          </div>
          {map && <GhostPin map={map} mode={selected ? "move" : "add"} />}
          {map && (
            <div className="absolute inset-x-3 top-3 z-10 md:right-auto md:left-[calc(var(--hud-left)+20px)] md:w-96">
              <PlaceSearch
                near={() => {
                  const c = map.getCenter();
                  return { lng: c.lng, lat: c.lat };
                }}
                label={t("editor.mapSearch")}
                onPick={(place) => {
                  map.flyTo({ center: [place.lng, place.lat], zoom: Math.max(map.getZoom(), 16) });
                  if (selected) moveSelectedTo(place, place.name);
                  else addQuestAt(place, place.name);
                }}
              />
            </div>
          )}
          {map &&
            values.map((quest, index) => (
              <MapMarker
                key={quests.fields[index]?.key ?? quest.id}
                map={map}
                at={{ lng: quest.lng, lat: quest.lat }}
                zIndex={index === selectedIndex ? 3 : 1}
              >
                <QuestMarker
                  category={quest.category}
                  status={progressById.get(quest.id) ? "done" : "active"}
                  label={quest.title || t("editor.untitled")}
                  isSelected={index === selectedIndex}
                  isDestination={false}
                  onSelect={() => selectQuest(index)}
                />
              </MapMarker>
            ))}
        </>
      }
      side={
        <form onSubmit={onSubmit} noValidate className="flex min-h-0 w-full flex-col">
          <div className="relative min-h-0 flex-1 space-y-6 overflow-y-auto pr-3 pb-6 [scrollbar-gutter:stable] [mask-image:linear-gradient(to_bottom,black_calc(100%-28px),transparent)]">
            <section className="grid grid-cols-2 gap-3">
              <Field label={t("editor.from")} invalid={!!formState.errors.fromName}>
                {(id) => (
                  <input
                    id={id}
                    {...register("fromName")}
                    maxLength={24}
                    aria-invalid={!!formState.errors.fromName}
                    className={inputClass}
                  />
                )}
              </Field>
              <Field label={t("editor.to")} invalid={!!formState.errors.toName}>
                {(id) => (
                  <input
                    id={id}
                    {...register("toName")}
                    maxLength={24}
                    aria-invalid={!!formState.errors.toName}
                    className={inputClass}
                  />
                )}
              </Field>
            </section>

            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-3xl font-bold uppercase tracking-wide">
                  {t("editor.quests")}
                </h2>
                {mode.kind === "edit" && (
                  <span className="text-sm text-white/60">
                    {t("editor.progress", { done: doneCount, total: values.length })}
                  </span>
                )}
              </div>
              {quests.fields.length === 0 && (
                <p className="mt-3 text-white/70">{t("editor.emptyHint")}</p>
              )}
              <ol className="mt-3 flex flex-col gap-1.5">
                {quests.fields.map((field, index) => {
                  const quest = values[index];
                  const hasError = !!questErrors?.[index];
                  const isSelected = index === selectedIndex;
                  const Icon = CATEGORY_ICON[quest?.category ?? field.category];
                  return (
                    <li key={field.key} className="flex items-stretch gap-1">
                      <button
                        type="button"
                        onClick={() => selectQuest(index)}
                        aria-current={isSelected ? "true" : undefined}
                        className={`flex min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
                          isSelected ? "bg-white text-ink-900" : "bg-white/6 hover:bg-white/12"
                        } ${hasError ? "ring-2 ring-red-400" : ""}`}
                      >
                        <span className="grid size-7 shrink-0 place-items-center bg-pink-300 text-ink-900">
                          <Icon aria-hidden size={16} strokeWidth={2.2} />
                        </span>
                        <span className="truncate">{quest?.title || t("editor.untitled")}</span>
                        {quest && progressById.get(quest.id) && (
                          <Check
                            aria-label={t("quest.tag.done")}
                            size={16}
                            className="ml-auto shrink-0"
                          />
                        )}
                      </button>
                      {isSelected && (
                        <div className="flex">
                          <IconButton
                            label={t("editor.moveUp")}
                            disabled={index === 0}
                            onClick={() => {
                              quests.move(index, index - 1);
                              setSelectedIndex(index - 1);
                            }}
                          >
                            <ArrowUp size={16} />
                          </IconButton>
                          <IconButton
                            label={t("editor.moveDown")}
                            disabled={index === quests.fields.length - 1}
                            onClick={() => {
                              quests.move(index, index + 1);
                              setSelectedIndex(index + 1);
                            }}
                          >
                            <ArrowDown size={16} />
                          </IconButton>
                          <IconButton
                            label={t("editor.removeQuest")}
                            onClick={() => removeQuest(index)}
                          >
                            <Trash2 size={16} />
                          </IconButton>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
              <button
                type="button"
                onClick={addQuest}
                disabled={quests.fields.length >= MAX_QUESTS}
                className="mt-2 flex w-full items-center justify-center gap-2 border border-dashed border-white/25 py-2 text-white/80 hover:border-pink-400 hover:text-white disabled:opacity-40"
              >
                <Plus aria-hidden size={16} />
                {t("editor.addQuest")}
              </button>
            </section>

            {selected && (
              <section
                ref={reveal}
                key={quests.fields[selectedIndex]?.key}
                aria-label={selected.title || t("editor.untitled")}
                className="border-t-[3px] border-pink-400 bg-ink-950/40 p-4"
              >
                <QuestFields
                  index={selectedIndex}
                  near={() => {
                    const c = map?.getCenter() ?? selected;
                    return { lng: c.lng, lat: c.lat };
                  }}
                  onPlacePick={(place) => {
                    map?.flyTo({
                      center: [place.lng, place.lat],
                      zoom: Math.max(map.getZoom(), 16),
                    });
                    moveSelectedTo(place, place.name);
                  }}
                  control={control}
                  register={register}
                  errors={{
                    title: !!questErrors?.[selectedIndex]?.title,
                    placeName: !!questErrors?.[selectedIndex]?.placeName,
                  }}
                />
              </section>
            )}

            <section className="space-y-3">
              <Field label={t("editor.brief")}>
                {(id) => (
                  <textarea
                    id={id}
                    {...register("brief")}
                    rows={2}
                    maxLength={500}
                    className={`${inputClass} resize-none`}
                  />
                )}
              </Field>
              <label className="flex cursor-pointer items-center gap-3 text-white/90">
                <input
                  type="checkbox"
                  {...register("sequential")}
                  aria-describedby={sequentialHintId}
                  className="size-4 accent-pink-400"
                />
                {t("editor.sequential")}
              </label>
              <p id={sequentialHintId} className="-mt-1 pl-7 text-sm text-white/60">
                {t("editor.sequentialHint")}
              </p>
            </section>
          </div>

          <div className="space-y-2 pt-4">
            <p aria-live="polite" className="min-h-5 text-sm text-pink-200">
              {update.error instanceof ApiError && update.error.code === "pack_changed"
                ? t("editor.conflict")
                : create.isError || update.isError
                  ? t("error.generic")
                  : formState.submitCount > 0 && quests.fields.length === 0
                    ? t("editor.needQuest")
                    : saved && !formState.isDirty
                      ? t("editor.saved")
                      : ""}
            </p>
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-pink-400 py-3 font-display text-xl font-bold uppercase tracking-wide text-ink-950 transition-colors hover:bg-pink-300 disabled:opacity-60"
            >
              {saving
                ? t("editor.saving")
                : mode.kind === "new"
                  ? t("editor.save")
                  : t("editor.saveChanges")}
            </button>
          </div>
        </form>
      }
    >
      {shareOpen && mode.kind === "edit" && (
        <SharePanel
          packId={mode.id}
          editToken={mode.token}
          toName={toName || mode.pack.toName}
          onClose={() => setShareOpen(false)}
        />
      )}
    </HudShell>
  );
}

type IconButtonProps = {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
};

function IconButton({ label, disabled = false, onClick, children }: IconButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid w-8 place-items-center bg-white/6 text-white/80 hover:bg-white/15 hover:text-white disabled:opacity-30"
    >
      {children}
    </button>
  );
}
