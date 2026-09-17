// AUDIT — ambient declaration for the side-effect-only lazy import in
// lib/pdf/doctor-summary-pdf.ts (Devanagari shaper shim). The package ships no
// types; it is imported only for its `regeneratorRuntime` global side effect.
declare module "regenerator-runtime/runtime.js";
