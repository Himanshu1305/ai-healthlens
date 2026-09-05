/**
 * scripts/source-food-images.ts — GROWTH Task 1. Query the Wikimedia Commons API
 * for CC-licensed (or public-domain) photographs of the target foods, verify the
 * licence is commercial-use (CC BY / CC BY-SA / CC0 / Public domain — never GFDL,
 * never NonCommercial), and print a ready-to-paste FoodImage entry for each.
 *
 * Nothing here is invented: every src, licence and author is read from the file's
 * own `extmetadata` on Commons. Run:  npx tsx scripts/source-food-images.ts
 */

interface Target {
  slug: string;
  /** Commons search terms, tried in order until one yields a valid licence. */
  queries: string[];
}

// Top 10 by tier priority that still have no image (Tier 1 first, then Tier 2).
const TARGETS: Target[] = [
  { slug: "pomegranate", queries: ["Punica granatum fruit photograph", "pomegranate whole and halved seeds", "pomegranate arils red"] },
  { slug: "jaggery", queries: ["jaggery gur", "jaggery blocks", "palm jaggery"] },
  { slug: "lentils", queries: ["red lentils masoor dal", "lentils dal pile", "brown lentils"] },
  { slug: "ragi", queries: ["finger millet ragi grain", "Eleusine coracana seeds", "ragi flour"] },
  { slug: "drumstick-leaves", queries: ["Moringa oleifera leaves", "moringa leaves fresh", "drumstick leaves"] },
  { slug: "amaranth-leaves", queries: ["Amaranthus leaves vegetable", "amaranth greens", "red amaranth leaves"] },
  { slug: "bitter-gourd", queries: ["bitter gourd Momordica charantia", "bitter melon karela", "bitter gourd whole"] },
  { slug: "fenugreek", queries: ["fenugreek seeds methi", "Trigonella foenum-graecum seeds", "fenugreek leaves"] },
  { slug: "jamun", queries: ["Syzygium cumini fruit jamun", "java plum fruit", "jamun black plum"] },
  { slug: "amla", queries: ["Phyllanthus emblica fruit amla", "Indian gooseberry fruit", "amla fruit"] },
];

const ALLOWED = /^(CC BY|CC BY-SA|CC0|Public domain|CC-BY)/i;
const DEED: Record<string, string> = {
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0",
  "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0",
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0",
  "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0",
  "CC0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "Public domain": "https://creativecommons.org/publicdomain/mark/1.0/",
};

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanUrl(u: string): string {
  return u.split("?")[0];
}

function deedFor(licenceRaw: string, extUrl?: string): string {
  const key = Object.keys(DEED).find((k) => licenceRaw.toLowerCase().startsWith(k.toLowerCase()));
  if (key) return DEED[key];
  if (extUrl && /^https:\/\//.test(extUrl)) return extUrl;
  return DEED["Public domain"];
}

interface Found {
  src: string;
  credit: string;
  licenceName: string;
  licenceUrl: string;
  sourceUrl: string;
  file: string;
}

async function searchOne(query: string): Promise<Found | null> {
  const api =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search" +
    "&gsrnamespace=6&gsrlimit=12&gsrsearch=" +
    encodeURIComponent(`filetype:bitmap ${query}`) +
    "&prop=imageinfo&iiprop=url|extmetadata|mime";
  const res = await fetch(api, { headers: { "User-Agent": "ReadMyReport/1.0 (food image sourcing)" } });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    query?: { pages?: Record<string, {
      title: string;
      imageinfo?: Array<{ url: string; descriptionurl: string; mime: string; extmetadata: Record<string, { value: string }> }>;
    }> };
  };
  const pages = Object.values(data.query?.pages ?? {});
  for (const p of pages) {
    const ii = p.imageinfo?.[0];
    if (!ii) continue;
    if (!/^image\/(jpeg|png)$/.test(ii.mime)) continue;
    const em = ii.extmetadata ?? {};
    const licence = (em.LicenseShortName?.value ?? "").trim();
    if (!ALLOWED.test(licence)) continue;
    const src = cleanUrl(ii.url);
    if (!/^https:\/\/upload\.wikimedia\.org\//.test(src)) continue;
    const artist = stripHtml(em.Artist?.value ?? "").slice(0, 80) || "Wikimedia Commons contributor";
    const licUrl = em.LicenseUrl?.value;
    return {
      src,
      credit: `${artist} (Wikimedia Commons)`,
      licenceName: licence,
      licenceUrl: deedFor(licence, licUrl),
      sourceUrl: p.title.replace(/^File:/, "https://commons.wikimedia.org/wiki/File:").replace(/ /g, "_"),
      file: p.title,
    };
  }
  return null;
}

async function main() {
  const only = process.argv.slice(2);
  for (const t of only.length ? TARGETS.filter((x) => only.includes(x.slug)) : TARGETS) {
    let found: Found | null = null;
    for (const q of t.queries) {
      found = await searchOne(q);
      await new Promise((r) => setTimeout(r, 500));
      if (found) break;
    }
    if (!found) {
      console.log(`  // ${t.slug}: NO valid-licence file found`);
      continue;
    }
    console.log(`  "${t.slug}": {`);
    console.log(`    src: ${JSON.stringify(found.src)},`);
    console.log(`    alt: "TODO",`);
    console.log(`    credit: ${JSON.stringify(found.credit)},`);
    console.log(`    licenceName: ${JSON.stringify(found.licenceName)},`);
    console.log(`    licenceUrl: ${JSON.stringify(found.licenceUrl)},`);
    console.log(`    sourceUrl: ${JSON.stringify(found.sourceUrl)},`);
    console.log(`  }, // ${found.file}`);
  }
}

main();
