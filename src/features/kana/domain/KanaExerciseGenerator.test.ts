import { describe, expect, it } from "vitest";
import { resultFor } from "../../../lib/quiz";
import { kana, kanaWords, levelsFor } from "../data/kana";
import { generateKanaExercises } from "./KanaExerciseGenerator";
import { isKanaLevelUnlocked } from "./progression";

function fixedRandom(): number {
  return 0.42;
}

describe("假名脚本习题生成器", () => {
  it("学到浊音和半浊音前，字形、读音与词语选项只使用允许的音", () => {
    for (const script of ["hiragana", "katakana"] as const) {
      for (const level of levelsFor(script).filter(
        ({ rows }) => rows.length && Math.max(...rows) < 13,
      )) {
        const forbidden = kana.filter(
          ({ row }) => row >= (Math.max(...level.rows) < 10 ? 10 : 13),
        );
        for (const random of [() => 0, fixedRandom, () => 0.99]) {
          for (const question of generateKanaExercises(level, random)
            .questions) {
            if (!("options" in question)) continue;
            for (const option of question.options) {
              if (question.kind === "kana-to-sound") {
                expect(
                  forbidden.some(({ reading }) => reading === option),
                ).toBe(false);
              } else {
                const glyphs =
                  question.kind === "word-kana-to-reading"
                    ? kanaWords.find(
                        (word) =>
                          word.script === script && word.romaji === option,
                      )?.text
                    : option;
                expect(glyphs).toBeDefined();
                expect(
                  forbidden.some((item) => glyphs?.includes(item[script])),
                ).toBe(false);
              }
            }
          }
        }
      }
    }
  });
  it("各关交错安排题型，同类型配对题轮换字形组合", () => {
    for (const script of ["hiragana", "katakana"] as const) {
      for (const level of levelsFor(script)) {
        const exerciseSet = generateKanaExercises(level, fixedRandom);
        const questions = exerciseSet.questions;
        expect(questions).toHaveLength(exerciseSet.totalQuestions);
        expect(new Set(questions.map(({ id }) => id)).size).toBe(
          questions.length,
        );
        expect(
          questions.every(
            (question, index) =>
              question.sectionId !== questions[index - 1]?.sectionId,
          ),
        ).toBe(true);
        const cycle = level.kind === "word" ? 2 : 5;
        for (let index = 0; index < questions.length; index += cycle) {
          expect(
            new Set(
              questions
                .slice(index, index + cycle)
                .map(({ sectionId }) => sectionId),
            ).size,
          ).toBe(cycle);
        }
        const pairings = questions.flatMap((question) =>
          question.kind === "kana-matching"
            ? [
                question.pairs
                  .map(({ glyph }) => glyph)
                  .sort()
                  .join(""),
              ]
            : [],
        );
        expect(new Set(pairings).size).toBe(pairings.length);
      }
    }
  });
  it("普通假名关按五部分生成15题", () => {
    for (const script of ["hiragana", "katakana"] as const) {
      const level = levelsFor(script)[0];
      const exerciseSet = generateKanaExercises(level, fixedRandom);
      expect(exerciseSet.sections.map((section) => section.id)).toEqual([
        "sound-to-kana",
        "kana-to-sound",
        "kana-writing",
        "kana-matching",
        "word-practice",
      ]);
      expect(
        exerciseSet.sections.every((section) => section.questions.length === 3),
      ).toBe(true);
      expect(exerciseSet.totalQuestions).toBe(15);
    }
  });

  it("词语专项按两个部分生成10题并包含日常写法", () => {
    const level = levelsFor("hiragana").at(-1)!;
    const exerciseSet = generateKanaExercises(level, fixedRandom);
    expect(exerciseSet.sections.map((section) => section.id)).toEqual([
      "word-reading-to-kana",
      "word-kana-to-reading",
    ]);
    expect(exerciseSet.totalQuestions).toBe(10);
    expect(
      exerciseSet.sections
        .flatMap((section) => section.questions)
        .every((question) => question.revealText?.startsWith("日常写法：")),
    ).toBe(true);
  });

  it("所有选择题都有四个唯一选项和唯一答案", () => {
    for (const script of ["hiragana", "katakana"] as const) {
      for (const level of levelsFor(script)) {
        const questions = generateKanaExercises(
          level,
          fixedRandom,
        ).sections.flatMap((section) => section.questions);
        for (const question of questions) {
          if (!("options" in question)) continue;
          expect(question.options).toHaveLength(4);
          expect(new Set(question.options).size).toBe(4);
          expect(
            question.options.filter((option) => option === question.answer),
          ).toHaveLength(1);
        }
      }
    }
  });

  it("片假名各关的正确词例与干扰词都含当关假名，每轮三题各用一个词", () => {
    const vocabulary = kanaWords.filter(({ script }) => script === "katakana");
    const levels = levelsFor("katakana").filter(({ kind }) => kind === "kana");
    const firstWords = new Set<string>();
    for (const level of levels) {
      const glyphs = kana
        .filter(({ row }) => level.rows.includes(row))
        .map(({ katakana }) => katakana);
      for (const random of [() => 0, fixedRandom, () => 0.99]) {
        const questions =
          generateKanaExercises(level, random).sections.find(
            ({ id }) => id === "word-practice",
          )?.questions ?? [];
        expect(questions).toHaveLength(3);
        expect(new Set(questions.map(({ speak }) => speak)).size).toBe(3);
        for (const question of questions) {
          if (!("options" in question)) throw new Error("词语应用必须提供选项");
          expect(question.explanation).toContain("本关假名");
          for (const option of question.options) {
            const word = vocabulary.find(
              (word) =>
                (question.kind === "word-reading-to-kana"
                  ? word.text
                  : word.romaji) === option,
            );
            expect(glyphs.some((glyph) => word?.text.includes(glyph))).toBe(
              true,
            );
          }
        }
        firstWords.add(String(questions[0].speak));
      }
    }
    expect(firstWords.size).toBeGreaterThan(levels.length);
  });

  it("同一输入与随机源会生成稳定且不重复的题目 ID", () => {
    const level = levelsFor("hiragana")[0];
    const first = generateKanaExercises(level, fixedRandom).sections.flatMap(
      (section) => section.questions.map((question) => question.id),
    );
    const second = generateKanaExercises(level, fixedRandom).sections.flatMap(
      (section) => section.questions.map((question) => question.id),
    );
    expect(first).toEqual(second);
    expect(new Set(first).size).toBe(first.length);
  });

  it("读音选假名不会放入另一个同音正确项", () => {
    for (const script of ["hiragana", "katakana"] as const) {
      for (const level of levelsFor(script).filter(
        (item) => item.kind === "kana",
      )) {
        const questions = generateKanaExercises(level, fixedRandom).sections[0]
          .questions;
        for (const question of questions) {
          if (question.kind !== "sound-to-kana") continue;
          const validGlyphs = kana
            .filter((item) => item.reading === question.prompt)
            .map((item) => item[script]);
          expect(
            question.options.filter((option) => validGlyphs.includes(option)),
          ).toHaveLength(1);
        }
      }
    }
  });

  it("只在达到80%时解锁下一关，两个路线分别记录", () => {
    const levels = levelsFor("hiragana");
    expect(isKanaLevelUnlocked(0, levels, {})).toBe(true);
    expect(
      isKanaLevelUnlocked(1, levels, {
        [levels[0].id]: resultFor(11, 15),
      }),
    ).toBe(false);
    expect(
      isKanaLevelUnlocked(1, levels, {
        [levels[0].id]: resultFor(12, 15),
      }),
    ).toBe(true);
    expect(
      isKanaLevelUnlocked(1, levelsFor("katakana"), {
        [levels[0].id]: resultFor(15, 15),
      }),
    ).toBe(false);
    expect([12, 14, 15].map((count) => resultFor(count, 15).stars)).toEqual([
      1, 2, 3,
    ]);
  });
});
