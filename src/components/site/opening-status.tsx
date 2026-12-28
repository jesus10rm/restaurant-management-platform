"use client";

import { useEffect, useState } from "react";
import { getOpeningStatus } from "@/lib/opening-status";

export function OpeningStatus({ days, timeZone, initialNow }: {
  days: Parameters<typeof getOpeningStatus>[0]; timeZone: string; initialNow: number;
}) {
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    refresh();
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  const status = getOpeningStatus(days, timeZone, new Date(now));
  return <span className="font-medium">{status.open ? `Abierto · hasta las ${status.closes}${status.tomorrow ? " de mañana" : ""}` : "Ahora cerrado"}</span>;
}
