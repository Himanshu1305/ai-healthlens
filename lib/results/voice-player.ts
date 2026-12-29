/**
 * lib/results/voice-player.ts — Dec 2026. Reads a list of sentences aloud with
 * the browser's Web Speech API. No server, no key. Framework-free so it can be
 * tested with a fake synthesiser.
 *
 * Android Chrome shapes the design:
 *  - long utterances get cut off → one short chunk at a time, chained on "end";
 *  - pause()/resume() are unreliable → never used to pause. Pause cancels and
 *    remembers the chunk; resume speaks that sentence again from its start;
 *  - cancel() fires late "end"/"error" events → each run has a number and
 *    events from an older run are ignored;
 *  - voices arrive late and may be listed as "hi_IN" → see pickVoice.
 */
export type PlayerState = "idle" | "playing" | "paused";

/** Preferred voice tags per page language, best first. */
export const VOICE_TAGS: Record<string, readonly string[]> = {
  en: ["en-IN", "en-US", "en-GB"],
  hi: ["hi-IN"],
  bn: ["bn-IN", "bn-BD"],
  ta: ["ta-IN"],
  te: ["te-IN"],
  kn: ["kn-IN"],
  ml: ["ml-IN"],
  es: ["es-ES", "es-US", "es-MX"],
  pt: ["pt-BR", "pt-PT"],
  ar: ["ar-SA"],
};

export interface VoiceLike {
  lang: string;
}

export interface VoiceChoice<V extends VoiceLike> {
  voice: V | null;
  lang: string;
  /** True when this device has voices, but none for the page language. */
  fallback: boolean;
}

const normal = (tag: string) => tag.replace(/_/g, "-").toLowerCase();

function findVoice<V extends VoiceLike>(voices: readonly V[], locale: string): V | null {
  for (const tag of VOICE_TAGS[locale] ?? []) {
    const hit = voices.find((v) => normal(v.lang) === normal(tag));
    if (hit) return hit;
  }
  return voices.find((v) => normal(v.lang).split("-")[0] === locale) ?? null;
}

export function englishChoice<V extends VoiceLike>(voices: readonly V[]): VoiceChoice<V> {
  const voice = findVoice(voices, "en");
  return { voice, lang: voice ? voice.lang.replace(/_/g, "-") : "en-US", fallback: true };
}

export function pickVoice<V extends VoiceLike>(voices: readonly V[], locale: string): VoiceChoice<V> {
  const tags = VOICE_TAGS[locale] ?? VOICE_TAGS.en;
  const voice = findVoice(voices, locale);
  if (voice) return { voice, lang: voice.lang.replace(/_/g, "-"), fallback: false };
  // An empty list means "not loaded / not listed", not "no voice": name the
  // language and let the engine choose.
  if (voices.length === 0 || locale === "en") return { voice: null, lang: tags[0], fallback: false };
  return englishChoice(voices);
}

export const MAX_CHUNK = 160;

/** Keep each sentence whole; break only an over-long one, at a comma, else a space. */
export function chunkSentences(sentences: readonly string[], max: number = MAX_CHUNK): string[] {
  const out: string[] = [];
  for (const sentence of sentences) {
    let rest = sentence.replace(/\s+/g, " ").trim();
    while (rest.length > max) {
      const head = rest.slice(0, max + 1);
      let cut = Math.max(head.lastIndexOf(", "), head.lastIndexOf("، "), head.lastIndexOf("; ")) + 1;
      if (cut <= 0) cut = head.lastIndexOf(" ");
      if (cut <= 0) cut = max;
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) out.push(rest);
  }
  return out;
}

/** The parts of SpeechSynthesisUtterance and speechSynthesis the player uses. */
export interface UtteranceLike {
  text: string;
  lang: string;
  voice: unknown;
  onend: ((event?: unknown) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
}

export interface SynthLike {
  speak(utterance: UtteranceLike): void;
  cancel(): void;
  resume(): void;
}

export interface Script {
  chunks: string[];
  lang: string;
  voice: unknown;
}

export interface PlayerEvents {
  onState: (state: PlayerState) => void;
  /** Speech failed; `error` is the Web Speech error code. */
  onError: (error: string) => void;
}

export function createVoicePlayer(
  synth: SynthLike,
  makeUtterance: (text: string) => UtteranceLike,
  events: PlayerEvents,
) {
  let run = 0;
  let index = 0;
  let script: Script | null = null;
  let state: PlayerState = "idle";
  // Chrome can garbage-collect a queued utterance and never fire "end".
  let current: UtteranceLike | null = null;

  const set = (next: PlayerState) => {
    state = next;
    events.onState(next);
  };

  const halt = () => {
    run += 1;
    current = null;
    synth.cancel();
  };

  const speakFrom = (mine: number) => {
    if (mine !== run || !script) return;
    if (index >= script.chunks.length) {
      index = 0;
      current = null;
      set("idle");
      return;
    }
    const u = makeUtterance(script.chunks[index]);
    u.lang = script.lang;
    if (script.voice) u.voice = script.voice;
    u.onend = () => {
      if (mine !== run) return;
      index += 1;
      speakFrom(mine);
    };
    u.onerror = (event) => {
      if (mine !== run) return;
      halt();
      index = 0;
      set("idle");
      events.onError(event?.error ?? "unknown");
    };
    current = u;
    synth.speak(u);
  };

  const start = () => {
    halt();
    // Clears a synthesiser left in the paused state by another page.
    synth.resume();
    set("playing");
    speakFrom(run);
  };

  return {
    state: () => state,
    speaking: () => current,
    play(next: Script) {
      script = next;
      index = 0;
      start();
    },
    pause() {
      if (state !== "playing") return;
      halt();
      set("paused");
    },
    resume() {
      if (state !== "paused") return;
      start();
    },
    /** Silence and reset. Safe to call at any time (also on unmount). */
    stop() {
      const wasActive = state !== "idle";
      halt();
      index = 0;
      if (wasActive) set("idle");
    },
  };
}
