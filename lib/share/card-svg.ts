/**
 * lib/share/card-svg.ts — Dec 2026. Draws the 1080×1350 summary card as one SVG.
 *
 * WHY the text is drawn as paths: next/og (Satori) does not shape Indic scripts
 * or join Arabic letters. Here every string is shaped by fontkit (the same
 * shaper the doctor PDF uses) and emitted as glyph outlines, so the renderer
 * never has to lay out text. Arabic is ordered right-to-left word by word, with
 * Latin words and numbers kept left-to-right.
 */
import { nullAnchorSafeFontkit } from "@/lib/pdf/fontkit-safe";
import { brand } from "@/lib/brand";
import type { CardData, CardLabels } from "@/lib/share/card-data";
import type { CardFontBytes } from "@/lib/share/card-fonts";

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
const MAX_ROWS = 7;

const C = {
  paper: "#faf7f2",
  surface: "#ffffff",
  hairline: "#e8e0d6",
  ink: "#1c2b3a",
  muted: "#5c6673",
  brand: "#1f6b4a",
  onBrand: "#ffffff",
  good: "#2e7d52",
  goodWash: "#edf6f0",
  warn: "#b45309",
  warnWash: "#fbf0e1",
};

interface Glyph {
  id: number;
  path: { toSVG(): string };
}
interface ShapingFont {
  getGlyph(id: number): Glyph;
  unitsPerEm: number;
  hasGlyphForCodePoint(cp: number): boolean;
  layout(text: string): {
    glyphs: Glyph[];
    positions: { xAdvance: number; xOffset: number; yOffset: number }[];
  };
}
/**
 * Two instances of the same file: one only shapes, one only draws outlines.
 * fontkit caches glyph objects, and decoding a composite outline caches its parts
 * with no character attached; a later shape() on that instance then mis-reads
 * them (a Devanagari anusvara became "◌ं" on a dotted circle).
 */
interface CardFont extends ShapingFont {
  outlines: ShapingFont;
}
interface Weights {
  regular: CardFont;
  bold: CardFont;
}

const RTL_CHAR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const LATIN_OR_DIGIT = /[A-Za-z0-9\u00C0-\u024F]/;
/** Arabic letters and marks | a number | any other single character. */
const RTL_PIECES = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+|[0-9]+|./gu;
/** Printable ASCII, Latin-1 and general punctuation are drawn with the Latin font. */
const LATIN_RANGE = /[\u0020-\u007E\u00A0-\u024F\u2010-\u2027]/;

export interface TextOptions {
  x: number;
  y: number;
  size: number;
  color: string;
  bold?: boolean;
  anchor?: "start" | "middle" | "end";
}

export function createTypesetter(latin: Weights, script: Weights | null, rtl: boolean) {
  const fontFor = (ch: string, bold: boolean): CardFont => {
    const pick = (w: Weights) => (bold ? w.bold : w.regular);
    if (!script || LATIN_RANGE.test(ch)) return pick(latin);
    const cp = ch.codePointAt(0)!;
    return pick(script).hasGlyphForCodePoint(cp) || cp === 0x200c || cp === 0x200d ? pick(script) : pick(latin);
  };

  /** One left-to-right segment: split by font, shape each run. Width in px. */
  const shape = (text: string, size: number, bold: boolean) => {
    const runs: { font: CardFont; text: string }[] = [];
    for (const ch of text) {
      const font = fontFor(ch, bold);
      const last = runs[runs.length - 1];
      if (last && last.font === font) last.text += ch;
      else runs.push({ font, text: ch });
    }
    let width = 0;
    let paths = "";
    for (const run of runs) {
      const scale = size / run.font.unitsPerEm;
      const { glyphs, positions } = run.font.layout(run.text);
      glyphs.forEach((g, i) => {
        const p = positions[i];
        const d = run.font.outlines.getGlyph(g.id).path.toSVG();
        if (d) {
          const gx = width + p.xOffset * scale;
          const gy = -p.yOffset * scale;
          paths += `<path transform="translate(${gx.toFixed(2)} ${gy.toFixed(2)}) scale(${scale} ${-scale})" d="${d}"/>`;
        }
        width += p.xAdvance * scale;
      });
    }
    return { width, paths };
  };

  /**
   * The pieces of a right-to-left line in reading order. Consecutive Latin/number
   * words stay together (left-to-right). Inside an Arabic word, digits and
   * punctuation are separate pieces, so "و3" and a final "." sit on the right side.
   */
  const segments = (text: string): { text: string; ltr: boolean; gap: boolean }[] => {
    const out: { text: string; ltr: boolean; gap: boolean }[] = [];
    for (const word of text.split(" ").filter(Boolean)) {
      if (RTL_CHAR.test(word)) {
        (word.match(RTL_PIECES) ?? [word]).forEach((piece, i) =>
          out.push({ text: piece, ltr: false, gap: i === 0 }),
        );
        continue;
      }
      const ltr = LATIN_OR_DIGIT.test(word);
      const last = out[out.length - 1];
      if (ltr && last?.ltr) last.text += ` ${word}`;
      else out.push({ text: word, ltr, gap: true });
    }
    return out;
  };

  const line = (text: string, size: number, bold: boolean) => {
    if (!rtl) return shape(text, size, bold);
    const space = shape(" ", size, bold).width;
    const parts = segments(text).map((s, i) => ({ ...shape(s.text, size, bold), space: s.gap && i > 0 ? space : 0 }));
    const width = parts.reduce((w, p) => w + p.width + p.space, 0);
    let right = width;
    let paths = "";
    for (const p of parts) {
      right -= p.space + p.width;
      paths += `<g transform="translate(${right.toFixed(2)} 0)">${p.paths}</g>`;
    }
    return { width, paths };
  };

  const measure = (text: string, size: number, bold = false) => line(text, size, bold).width;

  /** Greedy word wrap to `maxWidth`. */
  const wrap = (text: string, maxWidth: number, size: number, bold = false): string[] => {
    const lines: string[] = [];
    for (const word of text.split(" ").filter(Boolean)) {
      const last = lines[lines.length - 1];
      if (last !== undefined && measure(`${last} ${word}`, size, bold) <= maxWidth) {
        lines[lines.length - 1] = `${last} ${word}`;
      } else lines.push(word);
    }
    return lines;
  };

  /** Largest size (down to `min`) at which `text` fits `maxWidth` on one line. */
  const fit = (text: string, maxWidth: number, size: number, min: number, bold = false) => {
    let s = size;
    while (s > min && measure(text, s, bold) > maxWidth) s -= 1;
    return s;
  };

  return { line, measure, wrap, fit };
}

const parsed = new WeakMap<Uint8Array, CardFont>();
export function cardFont(bytes: Uint8Array): CardFont {
  let f = parsed.get(bytes);
  if (!f) {
    const create = () => nullAnchorSafeFontkit.create(bytes) as unknown as ShapingFont;
    f = Object.assign(create(), { outlines: create() }) as CardFont;
    parsed.set(bytes, f);
  }
  return f;
}

/**
 * Render the card. Returns the SVG and the list of every string drawn on it (so
 * tests can prove nothing private is there).
 */
export async function renderCardSvg(
  data: CardData,
  labels: CardLabels,
  fonts: CardFontBytes,
  locale: string,
): Promise<{ svg: string; texts: string[] }> {
  // fontkit's Indic shaper needs this global (same shim as the doctor PDF).
  await import("regenerator-runtime/runtime.js");
  const weights = (w: { regular: Uint8Array; bold: Uint8Array }): Weights => ({
    regular: cardFont(w.regular),
    bold: cardFont(w.bold),
  });
  const rtl = locale === "ar";
  const type = createTypesetter(weights(fonts.latin), fonts.script ? weights(fonts.script) : null, rtl);

  const texts: string[] = [];
  const parts: string[] = [];
  const text = (value: string, o: TextOptions) => {
    texts.push(value);
    const bold = o.bold ?? false;
    const { width, paths } = type.line(value, o.size, bold);
    let anchor = o.anchor ?? "start";
    if (rtl && anchor !== "middle") anchor = anchor === "start" ? "end" : "start";
    const x = anchor === "middle" ? o.x - width / 2 : anchor === "end" ? o.x - width : o.x;
    parts.push(`<g transform="translate(${x.toFixed(2)} ${o.y})" fill="${o.color}">${paths}</g>`);
  };
  const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) =>
    parts.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="2"` : ""}/>`,
    );
  /** Mirror an x coordinate for right-to-left layouts. */
  const mx = (x: number) => (rtl ? CARD_WIDTH - x : x);
  const centre = CARD_WIDTH / 2;

  rect(0, 0, CARD_WIDTH, CARD_HEIGHT, 0, C.paper);
  rect(0, 0, CARD_WIDTH, 16, 0, C.brand);
  text(brand.name, { x: centre, y: 100, size: 52, color: C.brand, bold: true, anchor: "middle" });
  text(labels.title, {
    x: centre,
    y: 168,
    size: type.fit(labels.title, 960, 42, 28),
    color: C.ink,
    anchor: "middle",
  });

  // Score ring
  const cy = 330;
  const radius = 108;
  const circumference = 2 * Math.PI * radius;
  const score = data.score;
  const tone = score === null ? C.muted : score >= 85 ? C.good : C.warn;
  parts.push(`<circle cx="${centre}" cy="${cy}" r="${radius}" fill="${C.surface}" stroke="${C.hairline}" stroke-width="22"/>`);
  if (score !== null && score > 0) {
    parts.push(
      `<circle cx="${centre}" cy="${cy}" r="${radius}" fill="none" stroke="${tone}" stroke-width="22" stroke-dasharray="${((circumference * score) / 100).toFixed(1)} ${circumference.toFixed(1)}" transform="rotate(-90 ${centre} ${cy})"/>`,
    );
  }
  text(score === null ? "—" : String(score), { x: centre, y: cy + 30, size: 88, color: C.ink, bold: true, anchor: "middle" });
  const caption = score === null ? labels.noScore : labels.scoreLabel;
  text(caption, { x: centre, y: 505, size: type.fit(caption, 960, 34, 22, true), color: C.ink, bold: true, anchor: "middle" });

  // Body systems
  let y = 540;
  if (data.systems.length > 0) {
    text(labels.systemsHeading, { x: mx(72), y: y + 30, size: 28, color: C.muted, bold: true });
    y += 50;
    const shown = data.systems.length > MAX_ROWS ? data.systems.slice(0, MAX_ROWS - 1) : data.systems;
    for (const s of shown) {
      const toneColour = s.attention ? C.warn : C.good;
      rect(60, y, 960, 64, 32, s.attention ? C.warnWash : C.goodWash);
      parts.push(`<circle cx="${mx(100)}" cy="${y + 32}" r="11" fill="${toneColour}"/>`);
      const status = s.attention ? labels.attention : labels.good;
      const statusSize = type.fit(status, 340, 28, 20, true);
      const statusWidth = type.measure(status, statusSize, true);
      const name = labels.systemName(s.slug);
      text(name, { x: mx(130), y: y + 43, size: type.fit(name, 960 - 130 - statusWidth, 32, 20), color: C.ink });
      text(status, { x: mx(988), y: y + 43, size: statusSize, color: toneColour, bold: true, anchor: "end" });
      y += 72;
    }
    const hidden = data.systems.length - shown.length;
    if (hidden > 0) {
      text(labels.more(hidden), { x: centre, y: y + 34, size: 28, color: C.muted, anchor: "middle" });
      y += 54;
    }
  }

  // Next step
  const stepTop = Math.min(y + 12, 1090);
  rect(60, stepTop, 960, 122, 24, C.surface, C.hairline);
  text(labels.nextStep, { x: mx(96), y: stepTop + 46, size: 27, color: C.muted, bold: true });
  text(labels.urgency, {
    x: mx(96),
    y: stepTop + 94,
    size: type.fit(labels.urgency, 888, 38, 22, true),
    color: C.ink,
    bold: true,
  });

  // Footer
  rect(0, 1230, CARD_WIDTH, 120, 0, C.brand);
  let size = 34;
  let lines = type.wrap(labels.footer, 980, size, true);
  while (lines.length > 2 && size > 22) lines = type.wrap(labels.footer, 980, (size -= 2), true);
  const first = lines.length > 1 ? 1278 : 1302;
  lines.forEach((l, i) => text(l, { x: centre, y: first + i * 46, size, color: C.onBrand, bold: true, anchor: "middle" }));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">${parts.join("")}</svg>`;
  return { svg, texts };
}
