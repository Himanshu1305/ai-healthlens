import type { PDFDocument } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

/**
 * NIGHT6 Task 3 — @pdf-lib/fontkit 1.1.1 throws `Cannot read properties of null
 * (reading 'xCoordinate')` when a MarkBase/MarkLig/MarkMark lookup hits a NULL
 * anchor — legal OpenType meaning "this mark class does not attach here". Every
 * Noto Sans Telugu build has such anchors (46 of 311 te.json strings crashed), so
 * the Telugu PDF threw. This fontkit wrapper (pdf-lib only needs `create`) patches
 * the GPOS processor's `applyAnchor` ONCE to skip a NULL anchor, per the spec.
 * It changes behaviour only where fontkit would otherwise throw. Used only on the
 * te/ta/kn path; the English and Hindi paths register plain fontkit as before.
 */
type FontkitLike = Parameters<PDFDocument["registerFontkit"]>[0];
let anchorGuardInstalled = false;
export const nullAnchorSafeFontkit: FontkitLike = {
  create(buffer: Uint8Array, postscriptName?: string) {
    const font = fontkit.create(buffer, postscriptName);
    if (!anchorGuardInstalled) {
      const gpos = (font as unknown as { _layoutEngine?: { engine?: { GPOSProcessor?: object | null } } })
        ._layoutEngine?.engine?.GPOSProcessor;
      const proto = gpos ? (Object.getPrototypeOf(gpos) as Record<string, unknown>) : null;
      const original = proto?.applyAnchor as ((...args: unknown[]) => unknown) | undefined;
      if (proto && original) {
        proto.applyAnchor = function (this: unknown, markRecord: unknown, baseAnchor: unknown, ...rest: unknown[]) {
          const mark = markRecord as { markAnchor?: unknown } | null;
          if (!baseAnchor || !mark || !mark.markAnchor) return; // NULL anchor → no attachment
          return original.call(this, markRecord, baseAnchor, ...rest);
        };
        anchorGuardInstalled = true;
      }
    }
    return font;
  },
};
