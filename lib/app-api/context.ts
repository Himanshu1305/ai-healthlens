/**
 * lib/app-api/context.ts — who is calling, for the Android app's own addresses
 * (/api/app/*) only.
 *
 * The website knows a user by httpOnly cookies. The app has no cookies: it sends
 * its Supabase access token in the Authorization header. `appRoute` verifies that
 * token, then runs the handler inside this context; `createClient()` uses the
 * context's token when there is one. Website routes never enter the context, so
 * an Authorization header sent to them changes nothing.
 */
import { AsyncLocalStorage } from "node:async_hooks";

export interface AppCall {
  token: string;
  lang: "en" | "hi";
}

const store = new AsyncLocalStorage<AppCall>();

export const currentAppCall = (): AppCall | undefined => store.getStore();
export const runAsApp = <T>(call: AppCall, fn: () => T): T => store.run(call, fn);
