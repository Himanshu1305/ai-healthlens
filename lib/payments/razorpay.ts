/**
 * lib/payments/razorpay.ts — the SERVER-SIDE Razorpay API client.
 *
 * NEVER import this into a client component: it reads RAZORPAY_KEY_SECRET and
 * authenticates with HTTP Basic (key id : key secret). The browser only ever
 * receives the subscription/order id and the PUBLIC key id (RAZORPAY_KEY_ID).
 *
 * TEST MODE ONLY — the keys are `rzp_test_*` credentials.
 *
 * UPI AUTOPAY (BornClock bug #6 — do not leave it to dashboard config). Razorpay
 * does NOT accept a method field on subscription CREATE; the customer selects the
 * rail at the Checkout authorization step. So the explicit code lever is at
 * checkout (we return preferredMethod:'upi' for INR and the client opens Checkout
 * with UPI preferred). At the API layer we pass `customer_notify: 1` so Razorpay
 * handles customer notifications for the mandate, and carry the tax context in
 * `notes`. What we send is documented in SESSION_A_REPORT.md.
 */

const API_BASE = "https://api.razorpay.com/v1";

export interface RazorpayEnv {
  keyId: string | undefined;
  keySecret: string | undefined;
}

export function razorpayEnvFromProcess(): RazorpayEnv {
  return {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
  };
}

export type RzpNotes = Record<string, string>;

export interface RazorpayClient {
  createSubscription(args: {
    planId: string;
    userId: string;
    totalCount?: number;
    notes: RzpNotes;
  }): Promise<{ id: string; status: string; short_url?: string }>;
  createOrder(args: {
    amount: number;
    currency: string;
    notes: RzpNotes;
  }): Promise<{ id: string; status: string; amount: number; currency: string }>;
  fetchSubscription(id: string): Promise<Record<string, unknown>>;
  fetchPayment(id: string): Promise<Record<string, unknown>>;
  fetchOrder(id: string): Promise<Record<string, unknown>>;
  cancelSubscription(
    id: string,
    opts?: { cancelAtCycleEnd?: boolean },
  ): Promise<Record<string, unknown>>;
}

/** Build the HTTP Basic auth header from the key id + secret. */
function basicAuth(env: RazorpayEnv): string {
  const raw = `${env.keyId}:${env.keySecret}`;
  // btoa is available on the Workers runtime and in Node 18+.
  return `Basic ${btoa(raw)}`;
}

/**
 * Create a Razorpay client. `fetchImpl` is injectable for tests; `env` defaults
 * to the process credentials. Throws if the credentials are missing (a checkout
 * must never proceed without server-side keys).
 */
export function createRazorpayClient(
  env: RazorpayEnv = razorpayEnvFromProcess(),
  fetchImpl: typeof fetch = fetch,
): RazorpayClient {
  if (!env.keyId || !env.keySecret) {
    throw new Error("razorpay_unconfigured");
  }
  const headers = {
    Authorization: basicAuth(env),
    "Content-Type": "application/json",
  };

  async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetchImpl(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      const msg =
        (json as { error?: { description?: string } } | null)?.error?.description ??
        `razorpay_http_${res.status}`;
      throw new Error(msg);
    }
    return json as T;
  }

  return {
    createSubscription({ planId, userId, totalCount, notes }) {
      return req("POST", "/subscriptions", {
        plan_id: planId,
        // A long horizon for an open-ended subscription (Razorpay requires a
        // finite total_count). ~10 years of monthly charges.
        total_count: totalCount ?? 120,
        customer_notify: 1,
        notes: { ...notes, userId },
      });
    },
    createOrder({ amount, currency, notes }) {
      return req("POST", "/orders", {
        amount,
        currency,
        payment_capture: 1,
        notes,
      });
    },
    fetchSubscription(id) {
      return req("GET", `/subscriptions/${encodeURIComponent(id)}`);
    },
    fetchPayment(id) {
      return req("GET", `/payments/${encodeURIComponent(id)}`);
    },
    fetchOrder(id) {
      return req("GET", `/orders/${encodeURIComponent(id)}`);
    },
    cancelSubscription(id, opts) {
      return req("POST", `/subscriptions/${encodeURIComponent(id)}/cancel`, {
        cancel_at_cycle_end: opts?.cancelAtCycleEnd ? 1 : 0,
      });
    },
  };
}
