import { shuffle } from "../../../lib/quiz";
import { dictationWords } from "../data/dictationWords";
import { kana, type Script } from "../data/kana";

export const dictationTargets = kana.flatMap((target) => {
  const words = dictationWords[target.hiragana];
  return words ? [{ ...target, words }] : [];
});

export function buildDictationRound(script: Script, random = Math.random) {
  return shuffle(dictationTargets, random)
    .slice(0, 10)
    .map(({ reading, words, ...target }) => ({
      reading,
      glyph: target[script],
      word: words[script === "hiragana" ? 0 : 1],
    }));
}
