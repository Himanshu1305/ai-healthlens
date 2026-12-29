/**
 * lib/share/card-fonts.ts — Dec 2026. Fonts for the summary card, served as static
 * assets from public/fonts/card/ (OFL Noto Sans). No file-system reads: on
 * Cloudflare the bytes come from the ASSETS binding; in `next dev` / `next start`
 * (no binding) they are fetched over HTTP from the same origin.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Message locale → the font file family that covers its script. */
export const CARD_SCRIPT_FAMILY: Record<string, string> = {
  hi: "devanagari",
  bn: "bengali",
  ta: "tamil",
  te: "telugu",
  kn: "kannada",
  ml: "malayalam",
  ar: "arabic",
};

export interface CardFontBytes {
  latin: { regular: Uint8Array; bold: Uint8Array };
  script: { regular: Uint8Array; bold: Uint8Array } | null;
}

const cache = new Map<string, Promise<Uint8Array>>();

async function fetchAsset(path: string, origin: string): Promise<Uint8Array> {
  const url = new URL(path, origin);
  let assets: { fetch: (u: URL) => Promise<Response> } | undefined;
  try {
    assets = (getCloudflareContext().env as unknown as { ASSETS?: typeof assets }).ASSETS;
  } catch {
    assets = undefined; // not running inside the Worker
  }
  const res = assets ? await assets.fetch(url) : await fetch(url);
  if (!res.ok) throw new Error(`card font ${path}: ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

function load(name: string, origin: string): Promise<Uint8Array> {
  let p = cache.get(name);
  if (!p) {
    p = fetchAsset(`/fonts/card/${name}.ttf`, origin);
    cache.set(name, p);
    p.catch(() => cache.delete(name));
  }
  return p;
}

export async function loadCardFonts(locale: string, origin: string): Promise<CardFontBytes> {
  const family = CARD_SCRIPT_FAMILY[locale];
  const pair = async (f: string) => {
    const [regular, bold] = await Promise.all([load(`${f}-400`, origin), load(`${f}-700`, origin)]);
    return { regular, bold };
  };
  const [latin, script] = await Promise.all([pair("latin"), family ? pair(family) : Promise.resolve(null)]);
  return { latin, script };
}
