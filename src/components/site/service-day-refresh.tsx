"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getServiceDate } from "@/lib/service-date";

/** Refresh an already-open page after local midnight or returning to the tab. */
export function ServiceDayRefresh({ serviceDate, timeZone }: { serviceDate: string; timeZone: string }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible" && getServiceDate(new Date(), timeZone) !== serviceDate) router.refresh();
    };
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    refresh();
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [router, serviceDate, timeZone]);
  return null;
}
