// scripts/patch-next-font.mjs — Dec 2026. next/font/google derives the emitted file
// extension from the Google Fonts file URL with `/\.(woff2|…)$/.exec(url)[1]`. On
// 27 Dec 2026 Google started serving some font files from URLs without an
// extension, so that returns null and the whole production build crashes
// ("Cannot read properties of null (reading '1')"). Default the extension to
// woff2 (what Google serves to modern UAs). Idempotent; a no-op if Next changes.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const file = "node_modules/next/dist/compiled/@next/font/dist/google/loader.js";
if (existsSync(file)) {
  const src = readFileSync(file, "utf8");
  const from = "/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1]";
  const to = '(/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl) || [, "woff2"])[1]';
  if (src.includes(from)) {
    writeFileSync(file, src.replace(from, to));
    console.log("[patch-next-font] patched font extension fallback");
  }
}
