import { useEffect, useState } from "react";
import { useI18n } from "../i18n/I18nProvider.tsx";

export function Clock() {
  const { intlLocale } = useI18n();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);

  const text = new Intl.DateTimeFormat(intlLocale, { hour: "numeric", minute: "2-digit" })
    .format(now)
    .toLowerCase();

  return (
    <time dateTime={now.toISOString()} className="text-lg tabular-nums text-white/90">
      {text}
    </time>
  );
}
