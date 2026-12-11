import { shuffle } from "../../../lib/quiz";
import { dictationWords } from "../data/dictationWords";
import { kana, type Script } from "../data/kana";
import type { InkStroke } from "./ink";

export const dictationRoundSizes = [10, 20] as const;
export type DictationRoundSize = (typeof dictationRoundSizes)[number];
export type DictationAssessment = "correct" | "incorrect" | null;

export const dictationTargets = kana.flatMap((target) => {
  const words = dictationWords[target.hiragana];
  return words ? [{ ...target, words }] : [];
});

export function buildDictationRound(
  script: Script,
  random = Math.random,
  size: DictationRoundSize = 10,
) {
  return shuffle(dictationTargets, random)
    .slice(0, size)
    .map(({ reading, words, ...target }) => ({
      reading,
      glyph: target[script],
      word: words[script === "hiragana" ? 0 : 1],
    }));
}

export type DictationQuestion = ReturnType<typeof buildDictationRound>[number];

export type DictationRecord = {
  question: DictationQuestion;
  ink: readonly InkStroke[];
  assessment: DictationAssessment;
};
