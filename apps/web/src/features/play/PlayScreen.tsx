import { distanceMeters, type LngLat } from "@sendquest/shared/geo";
import {
  type Category,
  type PackId,
  type PackView,
  packIdSchema,
  type QuestId,
  type QuestView,
  type RewardKind,
} from "@sendquest/shared/pack";
import { questStatuses, rewardAmount, rewardTotals } from "@sendquest/shared/progress";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  Crosshair,
  Flag,
  Funnel,
  type LucideIcon,
  Navigation,
  X,
} from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { useState } from "react";
import { ErrorScreen } from "../../app/RouteStatus.tsx";
import { CategoryRail } from "../hud/CategoryRail.tsx";
import { ControlPrompts, type Prompt } from "../hud/ControlPrompts.tsx";
import { CATEGORY_ICON, CATEGORY_LABEL } from "../hud/categories.ts";
import { HudShell } from "../hud/HudShell.tsx";
import { KeyCap } from "../hud/KeyCap.tsx";
import { type Gain, RewardCounter } from "../hud/Reward.tsx";
import { TopBar } from "../hud/TopBar.tsx";
import { useControls } from "../hud/useControls.ts";
import { useIsDesktop } from "../hud/useMediaQuery.ts";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { GameMap, viewOf, WORLD_VIEW } from "../map/GameMap.tsx";
import { MapMarker } from "../map/MapMarker.tsx";
import { WaypointLine } from "../map/WaypointLine.tsx";
import { packQuery, useCompleteQuest } from "../packs/queries.ts";
import { CompleteFlash } from "./CompleteFlash.tsx";
import { checkIn } from "./checkIn.ts";
import { HowToPanel, LetterPanel, ProgressPanel } from "./InfoPanels.tsx";
import { QuestCard } from "./QuestCard.tsx";
import { PlayerDot, QuestMarker } from "./QuestMarker.tsx";
import { QuestPanel } from "./QuestPanel.tsx";
import { type GeoProblem, useGeolocation } from "./useGeolocation.ts";

export type PlayTab = "pair" | "map" | "brief" | "progress";

const at = (q: QuestView): LngLat => ({ lng: q.lng, lat: q.lat });

const PANEL_WIDTH = 400;

const bringIntoView = (chip: HTMLElement | null) =>
  chip?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });

export function PlayScreen() {
  const { t } = useI18n();
  const { id } = useParams({ from: "/play/$id" });
  const packId = packIdSchema.safeParse(id);
  if (!packId.success) return <ErrorScreen message={t("error.notFound")} />;
  return <PlayLoader id={packId.data} />;
}

function PlayLoader({ id }: { id: PackId }) {
  const { data: pack } = useSuspenseQuery(packQuery(id));
  return <PlayView pack={pack} />;
}

function PlayView({ pack }: { pack: PackView }) {
  const { t, distance: formatAway } = useI18n();
  const search = useSearch({ from: "/play/$id" });
  const navigate = useNavigate({ from: "/play/$id" });
  const isDesktop = useIsDesktop();
  const complete = useCompleteQuest(pack.id);
  const { geo, requestLocation } = useGeolocation();

  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [destinationId, setDestinationId] = useState<QuestId | null>(null);
  const [flash, setFlash] = useState<{
    title: string;
    kind: RewardKind;
    amount: number;
    finale: string | null;
  } | null>(null);
  const [gain, setGain] = useState<Gain | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const tab: PlayTab = search.tab;
  const category: Category | null = search.cat ?? null;
  const statuses = questStatuses(pack.quests, pack.sequential);
  const visible = pack.quests.filter((q) => category === null || q.category === category);
  const selected = pack.quests.find((q) => q.id === search.q) ?? null;
  const selectedStatus = selected ? statuses.get(selected) : undefined;
  const destination = pack.quests.find((q) => q.id === destinationId) ?? null;
  const present = new Set(pack.quests.map((q) => q.category));
  const playerAt = geo.status === "ok" ? geo.position : null;

  const showNotice = (message: string) => {
    setNotice(message);
    setTimeout(() => setNotice((current) => (current === message ? null : current)), 4500);
  };

  const showGeoProblem = (problem: GeoProblem) =>
    showNotice(t(problem === "denied" ? "geo.denied" : "geo.unavailable"));

  const select = (questId: QuestId | null) => {
    void navigate({ search: (prev) => ({ ...prev, q: questId ?? undefined }), replace: true });
    const quest = pack.quests.find((q) => q.id === questId);
    if (quest && map) {
      map.easeTo({
        center: [quest.lng, quest.lat],
        zoom: Math.max(map.getZoom(), 14.5),
        offset: isDesktop ? [-150, 60] : [0, -120],
        duration: 650,
      });
    }
  };

  const recenter = () => {
    if (!map) return;
    if (playerAt) {
      map.easeTo({ center: [playerAt.lng, playerAt.lat], zoom: 15.5, duration: 650 });
      return;
    }
    const view = viewOf(pack.quests, WORLD_VIEW);
    if ("bounds" in view) map.fitBounds(view.bounds, { padding: 120, maxZoom: 15.5 });
    else map.easeTo({ center: [view.center.lng, view.center.lat], zoom: view.zoom });
  };

  const locate = () =>
    requestLocation({
      onFix: (position) =>
        map?.easeTo({ center: [position.lng, position.lat], zoom: 15.5, duration: 650 }),
      onProblem: showGeoProblem,
    });

  const setDestination = () => {
    if (!selected) return;
    setDestinationId((current) => (current === selected.id ? null : selected.id));
    if (geo.status !== "ok") requestLocation({ onProblem: showGeoProblem });
  };

  const finish = (quest: QuestView) =>
    complete.mutate(quest.id, {
      onSuccess: () => {
        setNotice(null);
        const last = pack.quests.every((q) => q.id === quest.id || q.completedAt);
        setFlash({
          title: quest.title,
          kind: quest.rewardKind,
          amount: rewardAmount(quest.rewardKind, quest.reward),
          finale: last ? t("progress.allDone", { from: pack.fromName }) : null,
        });
        if (destinationId === quest.id) setDestinationId(null);
      },
      onError: () => showNotice(t("error.generic")),
    });

  const canComplete = selectedStatus === "active" && !complete.isPending && !flash;

  const completeSelected = () => {
    if (!selected || !canComplete) return;
    const verdict = checkIn(selected, playerAt);
    if (verdict.kind === "complete") return finish(selected);
    if (verdict.kind === "tooFar") {
      return showNotice(t("checkIn.tooFar", { distance: formatAway(verdict.meters) }));
    }
    showNotice(t("checkIn.needLocation"));
    requestLocation({ onProblem: showGeoProblem });
  };

  const backToMap = () => void navigate({ search: (prev) => ({ ...prev, tab: "map" }) });

  const exit = () => {
    if (filtersOpen) return setFiltersOpen(false);
    if (tab !== "map") return backToMap();
    if (selected) select(null);
  };

  const tabs = [
    { id: "pair", label: t("tab.pair", { from: pack.fromName, to: pack.toName }) },
    { id: "map", label: t("tab.map") },
    { id: "brief", label: t("tab.brief") },
    { id: "progress", label: t("tab.progress") },
  ] as const;

  const cycleTab = (delta: 1 | -1) => {
    const index = tabs.findIndex((t) => t.id === tab);
    const next = tabs[(index + delta + tabs.length) % tabs.length];
    if (next) void navigate({ search: (prev) => ({ ...prev, tab: next.id }) });
  };

  const prompts: Prompt[] = [
    {
      id: "recenter",
      label: t("prompt.recenter"),
      keyLabel: "R",
      icon: Crosshair,
      onPress: recenter,
    },
    {
      id: "complete",
      label: t("prompt.complete"),
      keyLabel: "C",
      icon: Check,
      hint: t("howto.complete"),
      onPress: completeSelected,
      disabled: !canComplete,
    },
    {
      id: "destination",
      label: t("prompt.destination"),
      keyLabel: "D",
      icon: Flag,
      hint: t("howto.destination"),
      onPress: setDestination,
      disabled: !selected,
    },
    {
      id: "exit",
      label: t("prompt.exit"),
      keyLabel: "Esc",
      icon: X,
      onPress: exit,
    },
  ];

  useControls([
    ...prompts.map((p) => ({
      key: p.keyLabel === "Esc" ? "Escape" : p.keyLabel,
      onPress: p.onPress,
    })),
    { key: "q", onPress: () => cycleTab(-1) },
    { key: "e", onPress: () => cycleTab(1) },
  ]);

  const position = selected ? pack.quests.indexOf(selected) : -1;
  const card = selected && selectedStatus && (
    <QuestCard
      quest={selected}
      status={selectedStatus}
      fromName={pack.fromName}
      step={pack.sequential ? { n: position + 1, total: pack.quests.length } : null}
      distanceMeters={playerAt ? distanceMeters(playerAt, at(selected)) : null}
    />
  );

  const filterBy = (cat: Category | null) => {
    setFiltersOpen(false);
    void navigate({ search: (prev) => ({ ...prev, cat: cat ?? undefined }) });
  };
  const FilterIcon: LucideIcon = category ? CATEGORY_ICON[category] : Funnel;

  return (
    <HudShell
      sideWidth={PANEL_WIDTH}
      topBar={
        <TopBar
          tabs={tabs}
          active={tab}
          onSelect={(next) => void navigate({ search: (prev) => ({ ...prev, tab: next }) })}
          cycleHints={{
            prev: <KeyCap>Q</KeyCap>,
            next: <KeyCap>E</KeyCap>,
          }}
        />
      }
      map={
        <>
          <GameMap
            initialView={viewOf(pack.quests, WORLD_VIEW)}
            panelWidth={PANEL_WIDTH}
            onReady={setMap}
            onMapClick={() => {
              setFiltersOpen(false);
              select(null);
            }}
          />
          {map && (
            <>
              {destination && playerAt && (
                <WaypointLine map={map} from={playerAt} to={at(destination)} />
              )}
              {playerAt && (
                <MapMarker map={map} at={playerAt} anchor="center" zIndex={0}>
                  <PlayerDot />
                </MapMarker>
              )}
              {pack.quests.map((quest) => {
                const status = statuses.get(quest) ?? "active";
                const hidden = category !== null && quest.category !== category;
                return hidden ? null : (
                  <MapMarker
                    key={quest.id}
                    map={map}
                    at={at(quest)}
                    zIndex={quest === selected ? 3 : 1}
                  >
                    <QuestMarker
                      category={quest.category}
                      status={status}
                      label={quest.title}
                      isSelected={quest === selected}
                      isDestination={quest.id === destinationId}
                      onSelect={() => select(quest.id)}
                    />
                  </MapMarker>
                );
              })}
              {isDesktop && selected && card && !flash && (
                <MapMarker map={map} at={at(selected)} anchor="left" offset={[38, -40]} zIndex={4}>
                  {card}
                </MapMarker>
              )}
            </>
          )}
        </>
      }
      side={
        <>
          <div className="self-start">
            <CategoryRail
              active={category}
              present={present}
              onLocate={locate}
              onSelect={filterBy}
            />
          </div>
          <QuestPanel
            heading={category ? t(CATEGORY_LABEL[category]) : t("rail.story")}
            quests={visible}
            statuses={statuses}
            selectedId={selected?.id ?? null}
            onSelect={select}
          />
        </>
      }
      bottomBar={isDesktop ? undefined : <ControlPrompts prompts={prompts} touch />}
      mobileStrip={
        <div className="bg-ink-900/85 backdrop-blur">
          <div className="flex items-center gap-2 px-3 py-2">
            <button
              type="button"
              aria-label={`${t("editor.category")}: ${category ? t(CATEGORY_LABEL[category]) : t("rail.story")}`}
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((open) => !open)}
              className={`flex h-9 shrink-0 items-center gap-1 px-2 ${filtersOpen ? "bg-white text-ink-900" : "bg-white/10"}`}
            >
              <FilterIcon aria-hidden size={20} strokeWidth={2.1} />
              <ChevronDown aria-hidden size={14} />
            </button>
            <ul className="fade-scroll-edges -mr-3 flex min-w-0 flex-1 gap-2 overflow-x-auto pr-3 [scrollbar-width:none]">
              {visible.map((quest) => (
                <li key={quest.id}>
                  <button
                    ref={quest === selected ? bringIntoView : undefined}
                    type="button"
                    aria-current={quest === selected ? "true" : undefined}
                    onClick={() => select(quest.id)}
                    className={`block h-9 max-w-64 truncate px-3 text-sm ${quest === selected ? "bg-white text-ink-900" : "bg-white/10"}`}
                  >
                    {quest.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {filtersOpen && (
            <CategoryRail active={category} present={present} layout="grid" onSelect={filterBy} />
          )}
        </div>
      }
    >
      {!isDesktop && (
        <button
          type="button"
          aria-label={t("rail.locate")}
          onClick={locate}
          className="absolute top-16 left-3 z-10 grid size-10 place-items-center rounded-full bg-ink-900/90 text-white shadow-lg ring-1 ring-white/10"
        >
          <Navigation aria-hidden size={18} />
        </button>
      )}

      <div className="pointer-events-none absolute top-16 right-3 z-10 md:top-6 md:right-8">
        <RewardCounter
          totals={rewardTotals(pack.quests)}
          label={t("tab.progress")}
          gain={gain}
          onGainShown={() => setGain(null)}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 p-3 pb-11 *:pointer-events-auto md:inset-x-auto md:right-8 md:bottom-8 md:p-0">
        {!isDesktop && !flash && card}
        {isDesktop && <ControlPrompts prompts={prompts} />}
      </div>

      {notice && (
        <p
          role="alert"
          className="absolute top-20 left-1/2 z-30 w-[min(90%,520px)] -translate-x-1/2 border-l-[3px] border-pink-400 bg-ink-900/95 px-4 py-3 text-white shadow-xl"
        >
          {notice}
        </p>
      )}

      {tab === "pair" && <LetterPanel pack={pack} onClose={backToMap} />}
      {tab === "brief" && (
        <HowToPanel
          touch={!isDesktop}
          onClose={backToMap}
          controls={[
            ...prompts.map((p) => ({
              key: p.keyLabel,
              icon: p.icon,
              label: p.label,
              hint: p.hint,
            })),
            { key: "Q / E", icon: null, label: t("howto.switchTabs") },
          ]}
        />
      )}
      {tab === "progress" && <ProgressPanel pack={pack} onClose={backToMap} />}

      {flash && (
        <CompleteFlash
          {...flash}
          onDone={() => {
            setGain({ id: Date.now(), kind: flash.kind, amount: flash.amount });
            setFlash(null);
          }}
        />
      )}
    </HudShell>
  );
}
