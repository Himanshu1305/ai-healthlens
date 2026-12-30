/**
 * lib/results/localize-client.ts — browser side of "write my report in my
 * language": ask, then check again every few seconds, and always finish. A long
 * first request is not aborted (the server keeps writing and saves it); we just
 * stop waiting for it.
 */
export const LOCALIZE_POLL_MS = 4000;
// 31 Dec 2026 — 4 minutes (was 90 s): a big report takes ~2 minutes to write,
// and at 90 s the page said "couldn't write it" just before it finished. Matches
// the server's stale-job window (STALE_MS in the localize route).
export const LOCALIZE_DEADLINE_MS = 240_000;

export type LocalizeOutcome = "ready" | "failed";

export function localizeUrl(reportId: string): string {
  return `/api/reports/${reportId}/localize`;
}

export function requestLocalize(reportId: string, lang: string, fetcher: typeof fetch = fetch): Promise<Response> {
  return fetcher(localizeUrl(reportId), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ lang }),
  });
}

export async function waitForLocalization(
  reportId: string,
  lang: string,
  opts: { fetcher?: typeof fetch; signal?: { aborted: boolean } } = {},
): Promise<LocalizeOutcome> {
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<LocalizeOutcome>((resolve) => {
    timer = setTimeout(() => {
      timedOut = true;
      resolve("failed");
    }, LOCALIZE_DEADLINE_MS);
  });

  const poll = async (): Promise<LocalizeOutcome> => {
    while (!timedOut && !opts.signal?.aborted) {
      try {
        const res = await requestLocalize(reportId, lang, opts.fetcher);
        // 202 = someone is writing it; 429 = try again soon; 5xx = transient.
        if (res.status !== 202 && res.status !== 429 && res.status < 500) {
          const data = (await res.json()) as { status?: string };
          return data.status === "ready" ? "ready" : "failed";
        }
      } catch {
        /* network blip — try again */
      }
      await new Promise((r) => setTimeout(r, LOCALIZE_POLL_MS));
    }
    return "failed";
  };

  try {
    return await Promise.race([poll(), deadline]);
  } finally {
    clearTimeout(timer);
  }
}
