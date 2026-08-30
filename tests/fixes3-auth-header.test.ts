import { describe, it, expect } from "vitest";
import {
  AUTH_COOKIE,
  parseAuthCookie,
  decideAuthView,
  initialAuthState,
} from "@/lib/auth/auth-cookie";

/**
 * Finding 1 — the header must reflect the signed-in state and NEVER fall back to
 * "Sign in" while it does not yet know. These test the pure decision logic the
 * client island renders from; Playwright asserts the visible header (lesson #10:
 * a .tsx island can't import into vitest).
 */
describe("fixes3 auth header — parseAuthCookie", () => {
  it("positive: reads a signed-in flag", () => {
    expect(parseAuthCookie(`${AUTH_COOKIE}=1`)).toBe(true);
    expect(parseAuthCookie(`foo=x; ${AUTH_COOKIE}=1; bar=y`)).toBe(true);
  });

  it("positive: reads a signed-out flag", () => {
    expect(parseAuthCookie(`${AUTH_COOKIE}=0`)).toBe(false);
    expect(parseAuthCookie(`bar=y; ${AUTH_COOKIE}=0`)).toBe(false);
  });

  it("negative: absent flag is unknown (null), not signed-out", () => {
    expect(parseAuthCookie("")).toBeNull();
    expect(parseAuthCookie(null)).toBeNull();
    expect(parseAuthCookie(undefined)).toBeNull();
    expect(parseAuthCookie("other=1; something=2")).toBeNull();
  });

  it("edge: does not match a cookie whose name merely ends with the flag name", () => {
    expect(parseAuthCookie(`xrmr_auth=1`)).toBeNull();
  });

  it("edge: a malformed value is treated as unknown, never signed-out", () => {
    expect(parseAuthCookie(`${AUTH_COOKIE}=`)).toBeNull();
    expect(parseAuthCookie(`${AUTH_COOKIE}=yes`)).toBeNull();
  });
});

describe("fixes3 auth header — decideAuthView", () => {
  it("positive: ready + signedIn → signed-in", () => {
    expect(decideAuthView({ ready: true, signedIn: true })).toBe("signed-in");
  });

  it("positive: ready + not signedIn → signed-out", () => {
    expect(decideAuthView({ ready: true, signedIn: false })).toBe("signed-out");
  });

  it("negative — critical: NOT ready never resolves to signed-out (it is loading)", () => {
    // The bug was: a not-yet-known state rendered "Sign in". It must be loading.
    expect(decideAuthView({ ready: false, signedIn: false })).toBe("loading");
    expect(decideAuthView({ ready: false, signedIn: true })).toBe("loading");
  });
});

describe("fixes3 auth header — initialAuthState", () => {
  it("positive: a present flag makes the first render already ready + correct", () => {
    expect(initialAuthState(`${AUTH_COOKIE}=1`)).toEqual({
      ready: true,
      signedIn: true,
    });
    expect(initialAuthState(`${AUTH_COOKIE}=0`)).toEqual({
      ready: true,
      signedIn: false,
    });
  });

  it("negative: an absent flag starts not-ready (loading), never signed-out view", () => {
    const s = initialAuthState(null);
    expect(s).toEqual({ ready: false, signedIn: false });
    // ...and the derived view is loading, not signed-out.
    expect(decideAuthView(s)).toBe("loading");
  });

  it("edge: a signed-in cookie mid-string is still read on first render", () => {
    expect(initialAuthState(`a=b; ${AUTH_COOKIE}=1; c=d`)).toEqual({
      ready: true,
      signedIn: true,
    });
  });
});
