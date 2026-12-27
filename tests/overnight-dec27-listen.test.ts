/**
 * Dec 2026 — "Listen to your report": the spoken script (every language) and the
 * playback queue (with a fake speech synthesiser).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createTranslator } from "next-intl";
import { buildGlance, type GlanceParam } from "@/lib/results/glance";
import { buildVoiceScript, type TriageLevel, type VoiceTranslators } from "@/lib/results/voice-script";
import {
  chunkSentences,
  createVoicePlayer,
  pickVoice,
  MAX_CHUNK,
  VOICE_TAGS,
  type UtteranceLike,
} from "@/lib/results/voice-player";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";
import { locales } from "@/lib/i18n";

const messages = (l: string) => JSON.parse(readFileSync(`locales/${l}.json`, "utf8"));

function translators(locale: string): VoiceTranslators {
  const m = messages(locale);
  const ns = (namespace: string) => {
    const t = createTranslator({ locale, messages: m, namespace, onError: (e: Error) => { throw e; } } as never);
    return t as unknown as VoiceTranslators["voice"];
  };
  return { voice: ns("voice"), glance: ns("glance"), results: ns("results"), shareCard: ns("shareCard") };
}

const p = (canonical: string, flag: string): GlanceParam => ({ canonical, flag, hasRange: true });
const CATEGORY: Record<string, string> = { Hemoglobin: "cbc", TSH: "thyroid", "LDL Cholesterol": "lipid", Potassium: "electrolytes" };
const glanceOf = (params: GlanceParam[]) => buildGlance(params, (c) => CATEGORY[c]);
const script = (locale: string, params: GlanceParam[], triage: TriageLevel = "routine") =>
  buildVoiceScript(glanceOf(params), triage, locale, translators(locale));

const MIXED = [p("Hemoglobin", "low"), p("TSH", "normal"), p("LDL Cholesterol", "high"), p("Potassium", "critical_high")];
const ALL_FINE = [p("Hemoglobin", "normal"), p("TSH", "normal")];

/** Words that would turn a description into a diagnosis, in each language. */
const BANNED: Record<string, RegExp> = {
  en: /\b(you have|indicates?|suggests?|means|diagnos\w*|predicts?)\b/i,
  hi: /निदान|संकेत देता|दर्शाता|आपको .{0,20}रोग|बीमारी है/,
  bn: /রোগ নির্ণয়|ইঙ্গিত দেয়|আপনার রোগ/,
  ta: /நோய் கண்டறி|உங்களுக்கு .{0,20}நோய்/,
  te: /నిర్ధారణ|సూచిస్తుంది|మీకు .{0,20}వ్యాధి/,
  kn: /ರೋಗನಿರ್ಣಯ|ಸೂಚಿಸುತ್ತದೆ|ನಿಮಗೆ .{0,20}ರೋಗ/,
  ml: /രോഗനിർണ|സൂചിപ്പിക്കുന്നു|നിങ്ങൾക്ക് .{0,20}രോഗം/,
  es: /\b(tienes|usted tiene|indica|sugiere|significa|diagn[oó]stic\w*)\b/i,
  pt: /\b(você tem|indica|sugere|significa|diagn[oó]stic\w*)\b/i,
  ar: /تشخيص|يشير إلى|يدل على|لديك مرض|مصاب/,
};

describe("voice script — every language", () => {
  it.each(locales)("%s: greeting, score, systems with test names, next step, recheck, doctor", (locale) => {
    const m = messages(locale);
    const s = script(locale, MIXED, "timely");
    const all = s.join(" ");
    expect(s[0]).toBe(m.voice.greeting);
    expect(s).toContain(m.voice.urgentIntro);
    expect(s).toContain(m.voice.attentionIntro);
    expect(s).toContain(m.results.triageTimely);
    expect(s.at(-1)).toBe(m.voice.discuss);
    for (const name of ["Hemoglobin", "LDL Cholesterol", "Potassium"]) expect(all).toContain(name);
    expect(all).not.toContain("TSH"); // in range: not named
    expect(all).toContain(m.shareCard["system_kidney"]);
    expect(all).toContain(m.shareCard["system_heart-cholesterol"]);
    expect(all).toContain("25"); // the in-range score: 1 of 4
    // The recheck line names the system in this language, not in English.
    expect(all).toContain(m.glance.retestTextSystem.split("{system}")[1].split("{weeks}")[0].trim());
    if (locale !== "en") {
      for (const english of ["Kidney", "Heart & cholesterol", "Thyroid"]) expect(all).not.toContain(english);
    }
    expect(all).not.toMatch(/[{}]/);
  });

  it.each(locales)("%s: T2 — no inference, prediction or diagnosis wording", (locale) => {
    for (const params of [MIXED, ALL_FINE, [] as GlanceParam[]]) {
      for (const triage of ["all-clear", "routine", "timely"] as const) {
        const all = script(locale, params, triage).join(" ");
        expect(diagnosticInferenceViolations(all)).toEqual([]);
        expect(predictionViolations(all)).toEqual([]);
        expect(all).not.toMatch(BANNED[locale]);
      }
    }
    for (const v of Object.values(messages(locale).voice as Record<string, string>)) expect(v).not.toMatch(BANNED[locale]);
  });

  it("speaks no value, unit or range — the glance carries none", () => {
    const withValues = MIXED.map((x, i) => ({ ...x, value: 111.11 + i, unit: "zz/dL", refLow: 7.7, refHigh: 8.8 }));
    const all = script("en", withValues).join(" ");
    for (const secret of ["111.11", "112.11", "zz/dL", "7.7", "8.8"]) expect(all).not.toContain(secret);
  });

  it("all in range, and nothing comparable", () => {
    const fine = script("en", ALL_FINE, "all-clear");
    expect(fine).toContain("No body system on this report needs attention.");
    expect(fine).toContain(messages("en").glance.retestTextRoutine);
    const none = script("en", [{ canonical: "X", flag: "unknown", hasRange: false }], "all-clear");
    expect(none).toContain(messages("en").glance.noScore);
    // Never claims "everything is in range" when nothing could be compared.
    expect(none).not.toContain(messages("en").glance.retestTextRoutine);
    expect(none).not.toContain("No body system on this report needs attention.");
  });

  it("caps a long list of names and counts the rest", () => {
    const many = Array.from({ length: 8 }, (_, i) => p(`Test ${"ABCDEFGH"[i]}`, "high"));
    const line = script("en", many).find((s) => s.startsWith("Other tests:"));
    expect(line).toBe("Other tests: Test A, Test B, Test C, Test D, Test E, and 3 more.");
  });

  it("the results page passes both the page-language and the English script", () => {
    const page = readFileSync("app/(app)/results/[id]/page.tsx", "utf8");
    expect(page).toContain("sentences: spoken,");
    expect(page).toContain("englishSentences: spokenEnglish,");
  });
});

describe("voice choice", () => {
  const voices = [{ lang: "en_US" }, { lang: "en_IN" }, { lang: "hi_IN" }, { lang: "pt-PT" }];
  it("matches the page language, preferring the Indian / regional tag (Android writes hi_IN)", () => {
    expect(pickVoice(voices, "hi")).toEqual({ voice: voices[2], lang: "hi-IN", fallback: false });
    expect(pickVoice(voices, "en").voice).toBe(voices[1]);
    expect(pickVoice(voices, "pt").voice).toBe(voices[3]);
  });
  it("falls back to English only when the device lists voices and none match", () => {
    expect(pickVoice(voices, "ta")).toEqual({ voice: voices[1], lang: "en-IN", fallback: true });
    expect(pickVoice([], "ta")).toEqual({ voice: null, lang: "ta-IN", fallback: false });
  });
  it("has a tag for every language", () => {
    expect(Object.keys(VOICE_TAGS).sort()).toEqual([...locales].sort());
  });
});

describe("chunks", () => {
  it("keeps short sentences whole and breaks long ones without losing words", () => {
    expect(chunkSentences(["Hello.", "  ", "Vitamin D is 1.5 times."])).toEqual(["Hello.", "Vitamin D is 1.5 times."]);
    const long = Array.from({ length: 60 }, (_, i) => `word${i}`).join(" ") + ".";
    const parts = chunkSentences([long]);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((c) => c.length <= MAX_CHUNK)).toBe(true);
    expect(parts.join(" ")).toBe(long);
  });
  it("every chunk of every language's script is short enough", () => {
    for (const l of locales) {
      for (const c of chunkSentences(script(l, MIXED, "timely"))) expect(c.length, l).toBeLessThanOrEqual(MAX_CHUNK);
    }
  });
});

function fakeSynth() {
  const spoken: UtteranceLike[] = [];
  const calls: string[] = [];
  const states: string[] = [];
  const errors: string[] = [];
  const player = createVoicePlayer(
    {
      speak: (u) => {
        calls.push("speak");
        spoken.push(u);
      },
      cancel: () => calls.push("cancel"),
      resume: () => calls.push("resume"),
    },
    (text) => ({ text, lang: "", voice: null, onend: null, onerror: null }),
    { onState: (s) => states.push(s), onError: (e) => errors.push(e) },
  );
  const script = { chunks: ["one", "two", "three"], lang: "hi-IN", voice: null };
  return { player, spoken, calls, states, errors, script, last: () => spoken.at(-1)! };
}

describe("playback queue", () => {
  it("speaks one chunk at a time, in order, then goes idle", () => {
    const f = fakeSynth();
    f.player.play(f.script);
    expect(f.spoken.map((u) => u.text)).toEqual(["one"]);
    expect(f.last().lang).toBe("hi-IN");
    f.last().onend!();
    f.last().onend!();
    f.last().onend!();
    expect(f.spoken.map((u) => u.text)).toEqual(["one", "two", "three"]);
    expect(f.states).toEqual(["playing", "idle"]);
  });

  it("pause cancels (never synth.pause) and resume repeats the current sentence", () => {
    const f = fakeSynth();
    f.player.play(f.script);
    f.last().onend!();
    const interrupted = f.last();
    f.player.pause();
    expect(f.calls.at(-1)).toBe("cancel");
    // The late events a cancel fires must not advance or fail the queue.
    interrupted.onend!();
    interrupted.onerror!({ error: "interrupted" });
    expect(f.spoken).toHaveLength(2);
    expect(f.errors).toEqual([]);
    f.player.resume();
    expect(f.last().text).toBe("two");
    expect(f.states).toEqual(["playing", "paused", "playing"]);
  });

  it("stop silences, resets, and ignores the old utterance", () => {
    const f = fakeSynth();
    f.player.play(f.script);
    const old = f.last();
    f.player.stop();
    old.onend!();
    expect(f.spoken).toHaveLength(1);
    expect(f.calls.at(-1)).toBe("cancel");
    expect(f.player.state()).toBe("idle");
    f.player.resume(); // nothing to resume
    expect(f.spoken).toHaveLength(1);
  });

  it("a real speech error stops and is reported", () => {
    const f = fakeSynth();
    f.player.play(f.script);
    f.last().onerror!({ error: "language-unavailable" });
    expect(f.errors).toEqual(["language-unavailable"]);
    expect(f.player.state()).toBe("idle");
  });

  it("the button cancels speech on unmount and on leaving the page", () => {
    const src = readFileSync("components/ListenButton.tsx", "utf8");
    expect(src).toContain('addEventListener("pagehide", stop)');
    expect(src).toMatch(/return \(\) => \{[\s\S]*p\.stop\(\);[\s\S]*\}, \[locale\]\);/);
    expect(src).toContain('"voiceschanged"');
  });
});
