"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Hides the app's floating helpers (warm-up banner, quick add, goal burst) on full-bleed routes (/story, /workout). */
export default function ChromeGate({ children }: { children: ReactNode }) {
  const path = usePathname() || "";
  if (
    path === "/story" ||
    path.startsWith("/story/") ||
    path === "/workout" ||
    path.startsWith("/workout/")
  ) {
    return null;
  }
  return <>{children}</>;
}
