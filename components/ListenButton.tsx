"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";
import {
  chunkSentences,
  createVoicePlayer,
  englishChoice,
  pickVoice,
  type PlayerState,
  type SynthLike,
  type UtteranceLike,
  type VoiceChoice,
} from "@/lib/results/voice-player";

/**
 * ListenButton — Dec 2026. Reads the At a glance summary aloud with the
 * browser's own voices. The words are built on the server
 * (lib/results/voice-script.ts) and never leave the device from here.
 */
export interface ListenLabels {
  button: string;
  pause: string;
  resume: string;
  stop: string;
  speaking: string;
  paused: string;
  fallbackNote: string;
  error: string;
}

export interface ListenButtonProps {
  locale: string;
  /** Sentences in the page language. */
  sentences: string[];
  /** The same summary in English, for a device with no voice for the language. */
  englishSentences: string[];
  labels: ListenLabels;
}

export const LISTEN_BUTTON =
  "inline-flex items-center gap-1.5 rounded-md border border-hairline px-3 py-2 text-sm font-medium text-ink hover:bg-paper";

const noSubscribe = () => () => {};
const canSpeak = () => "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function";

type Player = ReturnType<typeof createVoicePlayer>;

export function ListenButton({ locale, sentences, englishSentences, labels }: ListenButtonProps) {
  // False on the server and in browsers without speech (some in-app browsers).
  const supported = useSyncExternalStore(noSubscribe, canSpeak, () => false);
  const [state, setState] = useState<PlayerState>("idle");
  const [fallback, setFallback] = useState(false);
  const [failed, setFailed] = useState(false);
  const player = useRef<Player | null>(null);
  const voices = useRef<SpeechSynthesisVoice[]>([]);
  const mainButton = useRef<HTMLButtonElement>(null);
  const retryInEnglish = useRef<((error: string) => boolean) | null>(null);

  useEffect(() => {
    if (!canSpeak()) return;
    const synth = window.speechSynthesis;
    // Android Chrome returns an empty list first and fills it later.
    const load = () => {
      voices.current = synth.getVoices();
    };
    load();
    synth.addEventListener?.("voiceschanged", load);
    // The browser's types are narrower than the player needs; same objects.
    const p = createVoicePlayer(
      synth as unknown as SynthLike,
      (text) => new SpeechSynthesisUtterance(text) as unknown as UtteranceLike,
      {
        onState: setState,
        onError: (error) => {
          if (!retryInEnglish.current?.(error)) setFailed(true);
        },
      },
    );
    player.current = p;
    // Speech outlives the page unless cancelled: stop on leave and on unmount.
    const stop = () => p.stop();
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      synth.removeEventListener?.("voiceschanged", load);
      p.stop();
      player.current = null;
    };
  }, [locale]);

  if (!supported) return null;

  const speak = (choice: VoiceChoice<SpeechSynthesisVoice>) => {
    setFallback(choice.fallback);
    setFailed(false);
    player.current?.play({
      chunks: chunkSentences(choice.fallback ? englishSentences : sentences),
      lang: choice.lang,
      voice: choice.voice,
    });
  };

  const onMain = () => {
    if (state === "playing") return player.current?.pause();
    if (state === "paused") return player.current?.resume();
    if (voices.current.length === 0) voices.current = window.speechSynthesis.getVoices();
    const choice = pickVoice(voices.current, locale);
    // The engine can still refuse the language once asked (voice list not loaded).
    retryInEnglish.current = (error) => {
      if (choice.fallback || locale === "en") return false;
      if (error !== "language-unavailable" && error !== "voice-unavailable") return false;
      speak(englishChoice(voices.current));
      return true;
    };
    speak(choice);
  };

  const onStop = () => {
    player.current?.stop();
    // The Stop button disappears; keep keyboard focus in the control.
    mainButton.current?.focus();
  };

  const MainIcon = state === "playing" ? Pause : state === "paused" ? Play : Volume2;
  const mainLabel = state === "playing" ? labels.pause : state === "paused" ? labels.resume : labels.button;

  return (
    <>
      <button ref={mainButton} type="button" onClick={onMain} data-testid="listen-main" data-state={state} className={LISTEN_BUTTON}>
        <MainIcon className="size-4 text-brand" aria-hidden />
        {mainLabel}
      </button>
      {state !== "idle" && (
        <button type="button" onClick={onStop} data-testid="listen-stop" className={LISTEN_BUTTON}>
          <Square className="size-4 text-brand" aria-hidden />
          {labels.stop}
        </button>
      )}
      <span role="status" data-testid="listen-status" className="inline-flex items-center gap-1.5 text-sm text-muted empty:hidden">
        {state === "playing" && (
          <>
            <span aria-hidden className="inline-flex h-3 items-end gap-0.5">
              <span className="h-2 w-0.5 rounded-full bg-brand motion-safe:animate-pulse" />
              <span className="h-3 w-0.5 rounded-full bg-brand motion-safe:animate-pulse [animation-delay:200ms]" />
              <span className="h-1.5 w-0.5 rounded-full bg-brand motion-safe:animate-pulse [animation-delay:400ms]" />
            </span>
            {labels.speaking}
          </>
        )}
        {state === "paused" && labels.paused}
      </span>
      {fallback && state !== "idle" && (
        <p data-testid="listen-fallback" className="basis-full text-sm text-muted">
          {labels.fallbackNote}
        </p>
      )}
      {failed && (
        <p role="alert" data-testid="listen-error" className="basis-full text-sm text-status-warn">
          {labels.error}
        </p>
      )}
    </>
  );
}
