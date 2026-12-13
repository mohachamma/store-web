"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { countVisit } from "@/lib/visits";

/** Invisible: counts each page opened and each search (see src/lib/visits.ts). */
export function VisitCounter() {
  const pathname = usePathname();
  const q = useSearchParams().get("q")?.trim() ?? "";
  useEffect(() => {
    countVisit({ type: "view" });
    if (q && /\/search$/.test(pathname)) countVisit({ type: "search", query: q.slice(0, 200) });
  }, [pathname, q]);
  return null;
}
