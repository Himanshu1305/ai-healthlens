/**
 * scripts/build-og-image.ts — generate the branded OpenGraph preview.
 *
 * Produces public/og-default.png at exactly 1200×630 (the share-card standard),
 * rasterised with sharp from an SVG source we also keep at public/og-default.svg.
 * The card uses the finalised brand: the mark, the wordmark, the tagline (from
 * lib/brand — single source), the paper background and the botanical-green
 * accent. Several social platforms do not render SVG previews, so the file the
 * metadata references is the PNG (BRANDING Phase 5.3).
 *
 * Font note: Fraunces is not installed for the rasteriser, so the wordmark is
 * set in an editorial serif (Georgia) — the closest system stand-in. The card is
 * rendered once here; crawlers only ever fetch the finished PNG.
 */
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { brand } from "../lib/brand";
import { REPO_ROOT } from "./_env";

const W = 1200;
const H = 630;
const PAPER = "#FAF9F5";
const INK = "#1C2B3A";
const GREEN = "#0F6E56";
const MUTED = "#5B6673";

// The mark, as supplied (public/logo.svg) — paths unchanged, only positioned via
// a nested <svg> viewBox so it scales cleanly (BRANDING B1: do not alter it).
const MARK = `
  <svg x="530" y="96" width="140" height="140" viewBox="0 0 200 200">
    <g fill="${GREEN}" stroke="${GREEN}">
      <path d="M 50 150 L 75 90 L 125 90 L 115 130" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M 125 90 L 175 35" stroke-width="6" stroke-linecap="round" />
      <polygon points="175,35 150,42 168,60" stroke-width="2" stroke-linejoin="round" />
      <circle cx="50" cy="150" r="13" stroke="none" />
      <circle cx="75" cy="90" r="13" stroke="none" />
      <circle cx="125" cy="90" r="13" stroke="none" />
      <circle cx="115" cy="130" r="13" stroke="none" />
      <circle cx="30" cy="100" r="11" stroke="none" />
      <circle cx="50" cy="50" r="11" stroke="none" />
      <circle cx="80" cy="25" r="11" stroke="none" />
      <circle cx="118" cy="45" r="11" stroke="none" />
      <circle cx="170" cy="105" r="11" stroke="none" />
      <circle cx="150" cy="150" r="11" stroke="none" />
      <circle cx="102" cy="180" r="11" stroke="none" />
    </g>
  </svg>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${PAPER}" />
  <rect x="0" y="0" width="${W}" height="10" fill="${GREEN}" />
  ${MARK}
  <text x="${W / 2}" y="330" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="84" font-weight="700" fill="${INK}">${brand.name}</text>
  <text x="${W / 2}" y="410" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="40" font-style="italic" fill="${GREEN}">${brand.tagline}</text>
  <line x1="${W / 2 - 120}" y1="452" x2="${W / 2 + 120}" y2="452" stroke="${GREEN}" stroke-width="3" stroke-linecap="round" />
  <text x="${W / 2}" y="520" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" fill="${MUTED}">Every result explained · Questions for your doctor · Your data stays yours</text>
</svg>`;

async function main() {
  const svgPath = join(REPO_ROOT, "public/og-default.svg");
  const pngPath = join(REPO_ROOT, "public/og-default.png");
  writeFileSync(svgPath, svg + "\n");
  await sharp(Buffer.from(svg))
    .png({ compressionLevel: 9, quality: 90 })
    .resize(W, H)
    .toFile(pngPath);
  const meta = await sharp(pngPath).metadata();
  console.log(`og-default.png written: ${meta.width}×${meta.height}`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
