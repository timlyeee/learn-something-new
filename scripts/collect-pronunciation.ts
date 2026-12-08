import { writeFileSync } from "node:fs";
import { dictationTargets } from "../src/features/kana/domain/dictation";
import { builtInPronunciation } from "../src/lib/builtInPronunciation";
import { pronunciationKey } from "../src/lib/speech";

const output = process.argv[2];
if (!output)
  throw new Error("Usage: tsx scripts/collect-pronunciation.ts <output.json>");

const dictation = Object.fromEntries(
  dictationTargets.map(({ hiragana, reading }) => [
    hiragana,
    `kana-dictation/${reading}.mp3`,
  ]),
);
const text = [...new Set(builtInPronunciation().map(pronunciationKey))].sort();
writeFileSync(
  output,
  JSON.stringify({ dictation, text }, null, 2) + "\n",
  "utf8",
);
