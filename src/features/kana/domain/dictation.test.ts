import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { kana } from "../data/kana";
import { buildDictationRound, dictationTargets } from "./dictation";

describe("听音默写", () => {
  it("覆盖 45 个不同的基础读音，每个读音配有音频和两种假名的联想词", () => {
    const readings = dictationTargets.map(({ reading }) => reading);
    expect(readings).toEqual(
      kana
        .filter(({ row, reading }) => row < 10 && reading !== "wo")
        .map(({ reading }) => reading),
    );
    expect(new Set(readings).size).toBe(45);
    for (const { reading, hiragana, katakana, words } of dictationTargets) {
      expect(words[0][0]).toContain(hiragana);
      expect(words[1][0]).toContain(katakana);
      expect(words.every(([, meaning]) => meaning.length > 0)).toBe(true);
      expect(
        existsSync(
          new URL(
            `../../../../public/kana-dictation/${reading}.mp3`,
            import.meta.url,
          ),
        ),
      ).toBe(true);
    }
  });

  it("每轮生成 10 个不同的读音，并使用所选假名和对应的联想词", () => {
    const random = () => 0.42;
    for (const script of ["hiragana", "katakana"] as const) {
      const round = buildDictationRound(script, random);
      expect(round).toEqual(buildDictationRound(script, random));
      expect(round).toHaveLength(10);
      expect(new Set(round.map(({ reading }) => reading)).size).toBe(10);
      for (const { glyph, reading, word } of round) {
        expect(glyph).toBe(
          kana.find((target) => target.reading === reading)?.[script],
        );
        expect(word[0]).toContain(glyph);
      }
    }
  });
});
