/**
 * scripts/submit-to-search-console.ts — FINAL task-6.3. After the content
 * pipeline deploys new pages, ping the Google Indexing API so they get crawled
 * sooner. Dependency-free: signs the service-account JWT with Node `crypto`
 * (RS256), exchanges it for an access token, and POSTs urlNotifications:publish.
 *
 *   npx tsx scripts/submit-to-search-console.ts [--brief <path>] [--limit 200] [--origin https://readmyreport.com]
 *
 * Reads the newly-suggested page URLs from the content brief's "Suggested URL"
 * column. Requires the GOOGLE_SERVICE_ACCOUNT_KEY secret (the service-account JSON
 * key, with the Indexing API enabled + Search Console owner access). When the key
 * is ABSENT the script is a NO-OP (logs + exits 0) so the workflow never fails
 * before the founder has completed the one-time Google setup.
 *
 * Submits at most 200 URLs per run (Indexing API daily quota). Sends ONLY URLs —
 * never any report content, value, or PII.
 */
import { readFileSync } from "node:fs";
import { createSign } from "node:crypto";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const INDEXING_URL = "https://indexing.googleapis.com/v3/urlNotifications:publish";
const SCOPE = "https://www.googleapis.com/auth/indexing";

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

/** Sign the JWT and exchange it for an OAuth access token. */
async function getAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const signature = b64url(signer.sign(sa.private_key));
  const assertion = `${header}.${claim}.${signature}`;

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!res.ok) throw new Error(`token exchange failed: ${res.status} ${await res.text()}`);
  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error("token exchange returned no access_token");
  return json.access_token;
}

/** Parse the "Suggested URL" column (path) out of the content brief table. */
function parseBriefPaths(briefPath: string): string[] {
  let md = "";
  try {
    md = readFileSync(briefPath, "utf8");
  } catch {
    return [];
  }
  const paths: string[] = [];
  for (const line of md.split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cols = line.split("|").map((c) => c.trim());
    // | # | Keyword | Volume | Competition | Suggested URL | Template |
    const url = cols[5];
    if (url && url.startsWith("/")) paths.push(url);
  }
  return Array.from(new Set(paths));
}

async function main() {
  const briefPath = arg("--brief", "/tmp/content-brief.md");
  const origin = arg("--origin", process.env.NEXT_PUBLIC_APP_URL || "https://readmyreport.com");
  const limit = Math.min(200, parseInt(arg("--limit", "200"), 10) || 200);

  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  if (!raw || !raw.trim()) {
    console.log(
      "[console] GOOGLE_SERVICE_ACCOUNT_KEY not set — skipping Search Console submission (founder one-time setup pending).",
    );
    return; // exit 0 — never fail the workflow before setup is complete
  }

  let sa: ServiceAccount;
  try {
    sa = JSON.parse(raw) as ServiceAccount;
    if (!sa.client_email || !sa.private_key) throw new Error("missing client_email/private_key");
  } catch (e) {
    console.error(`[console] GOOGLE_SERVICE_ACCOUNT_KEY is not valid JSON — skipping. ${(e as Error).message}`);
    return; // don't fail the workflow on a malformed key
  }

  const paths = parseBriefPaths(briefPath).slice(0, limit);
  if (paths.length === 0) {
    console.log("[console] no URLs in the brief — nothing to submit.");
    return;
  }

  let token: string;
  try {
    token = await getAccessToken(sa);
  } catch (e) {
    console.error(`[console] auth failed — skipping submission: ${(e as Error).message}`);
    return;
  }

  let ok = 0;
  for (const path of paths) {
    const url = `${origin.replace(/\/$/, "")}${path}`;
    try {
      const res = await fetch(INDEXING_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ url, type: "URL_UPDATED" }),
      });
      if (res.ok) {
        ok++;
        console.log(`[console] submitted ${path} → ${res.status}`);
      } else if (res.status === 429) {
        console.log(`[console] quota reached at ${path} → 429 — stopping.`);
        break;
      } else {
        console.log(`[console] ${path} → ${res.status} ${(await res.text()).slice(0, 120)}`);
      }
    } catch (e) {
      console.log(`[console] ${path} → error ${(e as Error).message}`);
    }
  }
  console.log(`[console] done — ${ok}/${paths.length} URLs submitted.`);
}

main();
