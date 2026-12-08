import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { generateKanaExercises } from "../features/kana/domain/KanaExerciseGenerator";
import { buildDictationRound } from "../features/kana/domain/dictation";
import { levelsFor } from "../features/kana/data/kana";
import { builtInPronunciation } from "./builtInPronunciation";
import { courseDialogueSpeech } from "./courses";
import {
  playPronunciation,
  pronunciationClip,
  pronunciationSources,
} from "./speech";

afterEach(() => vi.unstubAllGlobals());

it("bundles an MP3 for every built-in learning-card, course and vocabulary pronunciation", () => {
  const missing: string[] = [];
  const checked = new Set<string>();
  for (const text of builtInPronunciation()) {
    const clip = pronunciationClip(text);
    if (!clip) {
      missing.push(text);
      continue;
    }
    if (checked.has(clip)) continue;
    checked.add(clip);
    try {
      const audio = readFileSync(
        new URL(`../../public/${clip}`, import.meta.url),
      );
      const signature = audio.subarray(0, 3).toString();
      if (
        signature !== "ID3" &&
        !(audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0)
      ) {
        missing.push(`${text} (${clip} is not an MP3)`);
      }
    } catch {
      missing.push(`${text} (${clip} is missing)`);
    }
  }
  expect(missing).toEqual([]);
});

it("shares the learning-card recordings with both dictation modes and all kana exercises", () => {
  for (const script of ["hiragana", "katakana"] as const) {
    for (const { glyph, reading } of buildDictationRound(script, () => 0)) {
      expect(pronunciationClip(glyph)).toBe(`kana-dictation/${reading}.mp3`);
    }
    for (const level of levelsFor(script)) {
      for (const { questions } of generateKanaExercises(level, () => 0)
        .sections) {
        for (const question of questions) {
          expect(
            pronunciationSources(question.speak),
            question.id,
          ).not.toBeNull();
        }
      }
    }
  }
  expect(pronunciationClip("か\u3099")).toBe(pronunciationClip("ガ"));
  expect(pronunciationClip("ぢ")).toBe(pronunciationClip("ジ"));
  expect(pronunciationClip("ヲ")).toBe(pronunciationClip("お"));
});

it("keeps Japanese dialogue order without sending speaker labels or translations to the player", () => {
  expect(
    courseDialogueSpeech("A：ご注文は？\n您点什么？\nB: コーヒー。\n咖啡。"),
  ).toEqual(["ご注文は？", "コーヒー。"]);
  expect(pronunciationSources("教材に未収録のカード")).toBeNull();
  expect(pronunciationSources(["あ", "未収録の語"])).toBeNull();
});

it("plays a kana learning card without system speech and sequences bundled clips", async () => {
  const played: string[] = [];
  let finish = () => {};
  const pause = vi.fn();
  class TestAudio {
    src = "";
    onended: (() => void) | null = null;
    pause = pause;
    play() {
      played.push(this.src);
      finish = () => this.onended?.();
      return Promise.resolve();
    }
  }
  vi.stubGlobal("Audio", TestAudio);
  const sources = pronunciationSources(["あ", "ア", "イ"]);
  if (!sources) throw new Error("Missing the basic kana recordings");
  const onStart = vi.fn();
  const onError = vi.fn();
  const stop = playPronunciation(sources, { onStart, onError });
  await Promise.resolve();
  expect(onStart).toHaveBeenCalledOnce();
  finish();
  expect(played).toEqual(["/kana-dictation/a.mp3", "/kana-dictation/a.mp3"]);
  stop();
  finish();
  expect(played).toHaveLength(2);
  expect(pause).toHaveBeenCalledOnce();
  expect(onError).not.toHaveBeenCalled();
});
