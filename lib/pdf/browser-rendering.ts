/**
 * lib/pdf/browser-rendering.ts — render HTML → PDF via the Cloudflare Browser
 * Rendering REST API.
 *
 *   POST https://api.cloudflare.com/client/v4/accounts/{CF_ACCOUNT_ID}/browser-rendering/pdf
 *   Authorization: Bearer BROWSER_RENDERING_TOKEN
 *
 * IMPROVEMENT ON BORNCLOCK (Session B, Phase 4.1): if rendering fails we do NOT
 * silently return HTML with a 200. We return a clear, typed error the UI can
 * show, and log loudly. Silent degradation hid a real bug in BornClock. We also
 * VERIFY the response body starts with the `%PDF-` magic bytes before treating
 * it as a PDF — an error JSON or an HTML error page would otherwise masquerade.
 */

export type RenderPdfResult =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; error: string };

const PDF_MAGIC = "%PDF-";
const DEFAULT_TIMEOUT_MS = 10_000;

export interface RenderPdfEnv {
  accountId: string | undefined;
  token: string | undefined;
}

/** Read the Browser Rendering credentials from the environment. */
export function renderEnvFromProcess(): RenderPdfEnv {
  return {
    accountId: process.env.CF_ACCOUNT_ID,
    token: process.env.BROWSER_RENDERING_TOKEN,
  };
}

/** Does the buffer start with the PDF magic bytes? */
export function looksLikePdf(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_MAGIC.length) return false;
  for (let i = 0; i < PDF_MAGIC.length; i += 1) {
    if (bytes[i] !== PDF_MAGIC.charCodeAt(i)) return false;
  }
  return true;
}

/**
 * Render `html` to a PDF. `fetchImpl` is injectable for tests. Returns a typed
 * result — never HTML masquerading as a PDF.
 */
export async function renderPdfFromHtml(
  html: string,
  env: RenderPdfEnv,
  opts: { timeoutMs?: number; fetchImpl?: typeof fetch } = {},
): Promise<RenderPdfResult> {
  if (!env.accountId || !env.token) {
    return { ok: false, error: "pdf_service_unconfigured" };
  }

  const doFetch = opts.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  try {
    const res = await doFetch(
      `https://api.cloudflare.com/client/v4/accounts/${env.accountId}/browser-rendering/pdf`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          html,
          pdfOptions: { printBackground: true, format: "A4" },
        }),
        signal: controller.signal,
      },
    );

    if (!res.ok) {
      return { ok: false, error: `pdf_render_http_${res.status}` };
    }

    const buf = new Uint8Array(await res.arrayBuffer());
    if (!looksLikePdf(buf)) {
      // The service returned something that is NOT a PDF (an error JSON / HTML
      // page). Never return it as if it were a PDF.
      return { ok: false, error: "pdf_render_not_a_pdf" };
    }
    return { ok: true, bytes: buf };
  } catch (err) {
    const aborted = (err as Error)?.name === "AbortError";
    return { ok: false, error: aborted ? "pdf_render_timeout" : "pdf_render_failed" };
  } finally {
    clearTimeout(timer);
  }
}
