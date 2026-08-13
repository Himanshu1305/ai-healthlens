// vitest global setup — load .dev.vars into process.env so integration tests
// (live Supabase) have credentials locally. In CI (no .dev.vars) these vars are
// absent and the DB-dependent describe blocks self-gate via `describe.runIf`.
import { loadDevVars } from "../scripts/_env";

loadDevVars();
