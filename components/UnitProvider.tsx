"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

/**
 * Day 8 unit-system context. Holds the user's chosen unit system in React state
 * (NOT localStorage — banned in this codebase). Mounted by the /parameters
 * layout so the choice SURVIVES client-side navigation between parameter/panel
 * pages (the layout does not remount). Display only — canonical values never change.
 */
export type UnitSystem = "conventional" | "si";

interface UnitCtx {
  system: UnitSystem;
  toggle: () => void;
  setSystem: (s: UnitSystem) => void;
}

const Ctx = createContext<UnitCtx | null>(null);

export function UnitProvider({ children }: { children: ReactNode }) {
  const [system, setSystem] = useState<UnitSystem>("conventional");
  return (
    <Ctx.Provider
      value={{
        system,
        setSystem,
        toggle: () => setSystem((s) => (s === "conventional" ? "si" : "conventional")),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

/** Falls back to a local default if used outside a provider (e.g. isolated tests). */
export function useUnitSystem(): UnitCtx {
  const ctx = useContext(Ctx);
  if (ctx) return ctx;
  return { system: "conventional", toggle: () => {}, setSystem: () => {} };
}
