import type { PackId } from "@sendquest/shared/pack";
import { Link, useNavigate } from "@tanstack/react-router";
import { Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/I18nProvider.tsx";
import { useDeletePack } from "../packs/queries.ts";

type Props = { packId: PackId; editToken: string; toName: string; onClose: () => void };

function CopyRow({ label, url }: { label: string; url: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const resetTimer = useRef(0);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => {
        setCopied(true);
        clearTimeout(resetTimer.current);
        resetTimer.current = window.setTimeout(() => setCopied(false), 1800);
      },
      () => input.current?.focus(),
    );

  return (
    <div>
      <p className="mb-1 text-sm text-white/70">{label}</p>
      <div className="flex">
        <input
          ref={input}
          readOnly
          value={url}
          aria-label={label}
          onFocus={(e) => e.target.select()}
          className="min-w-0 flex-1 border border-white/15 bg-ink-950/70 px-3 py-2 font-mono text-sm text-white outline-none focus:border-pink-400"
        />
        <button
          type="button"
          onClick={() => void copy()}
          className="shrink-0 bg-pink-400 px-4 font-display font-bold uppercase text-ink-950 hover:bg-pink-300"
        >
          <span aria-live="polite">{copied ? t("share.copied") : t("share.copy")}</span>
        </button>
      </div>
    </div>
  );
}

export function SharePanel({ packId, editToken, toName, onClose }: Props) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const origin = window.location.origin;

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="share-title"
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-xl space-y-5 border-t-[3px] border-pink-400 bg-ink-900 p-7 text-white shadow-2xl backdrop:bg-ink-950/70 backdrop:backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={() => dialog.current?.close()}
        aria-label={t("common.close")}
        className="absolute top-3 right-3 p-1 text-white/60 hover:text-white"
      >
        <X size={20} />
      </button>
      <h2 id="share-title" className="font-display text-4xl font-bold uppercase">
        {t("share.title")}
      </h2>
      <CopyRow label={t("share.playLink", { to: toName })} url={`${origin}/play/${packId}`} />
      <CopyRow label={t("share.editLink")} url={`${origin}/edit/${packId}#${editToken}`} />
      <p className="border-l-[3px] border-amber-300 pl-3 text-sm text-white/75">
        {t("share.editWarning")}
      </p>
      <Link
        to="/play/$id"
        params={{ id: packId }}
        search={{ tab: "map" }}
        className="inline-block font-display text-lg font-bold uppercase text-pink-300 hover:text-pink-200"
      >
        {t("share.open")} →
      </Link>
      <DeletePack packId={packId} editToken={editToken} />
    </dialog>
  );
}

function DeletePack({ packId, editToken }: { packId: PackId; editToken: string }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const remove = useDeletePack();
  const [armed, setArmed] = useState(false);

  const onClick = () => {
    if (!armed) return setArmed(true);
    remove.mutate(
      { id: packId, token: editToken },
      { onSuccess: () => void navigate({ to: "/" }) },
    );
  };

  return (
    <div className="space-y-2 border-t border-white/10 pt-4 text-sm text-white/60">
      <p>{t("share.retention")}</p>
      <button
        type="button"
        onClick={onClick}
        disabled={remove.isPending}
        className="flex items-center gap-2 text-red-300 hover:text-red-200 disabled:opacity-60"
      >
        <Trash2 aria-hidden size={15} />
        {armed ? t("share.deleteConfirm") : t("share.delete")}
      </button>
      {remove.isError && (
        <p role="alert" className="text-pink-200">
          {t("error.generic")}
        </p>
      )}
    </div>
  );
}
