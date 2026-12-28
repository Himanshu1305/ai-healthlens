"use client";

import { usePathname } from "next/navigation";
import { homeLangFromPath } from "@/lib/i18n/home-lang";

/** The native homepages bring their own header and footer, so hide the English ones. */
export function HideOnNativeHome({ children }: { children: React.ReactNode }) {
  return homeLangFromPath(usePathname() || "/") ? null : <>{children}</>;
}
