import { kana } from "../features/kana/data/kana";
import speechFiles from "../data/japaneseAudio.json";

const bundledClips = new Map<string, string>(Object.entries(speechFiles));

const kanaByReading = new Map(
  kana
    .filter(({ hiragana }) => !["を", "ぢ", "づ"].includes(hiragana))
    .map(({ hiragana, reading }) => [reading, hiragana]),
);

const canonicalKana = new Map(
  kana.flatMap(({ hiragana, katakana, reading }) => {
    const canonical =
      kanaByReading.get(reading === "wo" ? "o" : reading) ?? hiragana;
    return [
      [hiragana, canonical],
      [katakana, canonical],
    ] satisfies [string, string][];
  }),
);

export function pronunciationKey(text: string): string {
  const normalized = text.normalize("NFC").trim();
  return canonicalKana.get(normalized) ?? normalized;
}

export function pronunciationClip(text: string): string | undefined {
  return bundledClips.get(pronunciationKey(text));
}

export type PronunciationSources = [string, ...string[]];

export function pronunciationSources(
  target: string | readonly string[],
): PronunciationSources | null {
  const [first, ...rest] = typeof target === "string" ? [target] : target;
  const firstClip = first === undefined ? undefined : pronunciationClip(first);
  if (!firstClip) return null;
  const base = import.meta.env.BASE_URL;
  const sources: PronunciationSources = [`${base}${firstClip}`];
  for (const text of rest) {
    const clip = pronunciationClip(text);
    if (!clip) return null;
    sources.push(`${base}${clip}`);
  }
  return sources;
}

let stopCurrent: (() => void) | undefined;

export function playPronunciation(
  sources: PronunciationSources,
  { onStart, onError }: { onStart: () => void; onError: () => void },
): () => void {
  stopCurrent?.();
  const audio = new Audio();
  const [first, ...rest] = sources;
  let nextIndex = 0;

  function stop() {
    if (stopCurrent !== stop) return;
    stopCurrent = undefined;
    audio.onended = audio.onerror = null;
    audio.pause();
  }

  function fail() {
    if (stopCurrent !== stop) return;
    stop();
    onError();
  }

  function play(source: string, started?: () => void) {
    audio.src = source;
    void audio.play().then(() => {
      if (stopCurrent === stop) started?.();
    }, fail);
  }

  stopCurrent = stop;
  audio.onerror = fail;
  audio.onended = () => {
    const next = rest[nextIndex++];
    if (next) play(next);
    else stop();
  };
  play(first, onStart);
  return stop;
}
