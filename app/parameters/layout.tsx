import type { ReactNode } from "react";
import { UnitProvider } from "@/components/UnitProvider";

/**
 * Layout for all /parameters/* routes. Mounts the unit-system provider so the
 * user's conventional/SI choice persists across client-side navigation between
 * parameter and panel pages. The layout itself stays a server component; only
 * the provider is a client island.
 */
export default function ParametersLayout({ children }: { children: ReactNode }) {
  return <UnitProvider>{children}</UnitProvider>;
}
