import { describe, expect, it } from "vitest";
import { kana } from "../data/kana";
import { matchesStroke, strokesFor } from "./strokes";

const first = [
  { x: 25, y: 20 },
  { x: 35, y: 20 },
  { x: 45, y: 20 },
  { x: 55, y: 20 },
  { x: 65, y: 20 },
];
const length = 40;

describe("假名逐笔判定", () => {
  it("教材中的两种假名及浊点和半浊点都有笔顺数据", () => {
    for (const { hiragana, katakana } of kana) {
      expect(strokesFor(hiragana).every((path) => path.startsWith("M"))).toBe(
        true,
      );
      expect(strokesFor(katakana).every((path) => path.startsWith("M"))).toBe(
        true,
      );
    }
    expect(strokesFor("あ")).toHaveLength(3);
    expect(strokesFor("ぱ")).toHaveLength(strokesFor("は").length + 1);
    expect(strokesFor("ガ")).toHaveLength(strokesFor("カ").length + 2);
  });

  it("允许握笔偏差和不均匀采样，拒绝点按、反向、错位和拐向其它笔画", () => {
    expect(
      matchesStroke(
        [
          { x: 26, y: 22 },
          { x: 27, y: 21 },
          { x: 65, y: 23 },
        ],
        first,
        length,
        "guided",
      ),
    ).toBe(true);
    expect(matchesStroke([first[0]], first, length, "guided")).toBe(false);
    expect(matchesStroke([...first].reverse(), first, length, "guided")).toBe(
      false,
    );
    expect(
      matchesStroke(
        first.map(({ x, y }) => ({ x, y: y + 20 })),
        first,
        length,
        "guided",
      ),
    ).toBe(false);
    expect(
      matchesStroke(
        [first[0], { x: 45, y: 42 }, first[4]],
        first,
        length,
        "guided",
      ),
    ).toBe(false);
  });

  it("短笔画也必须沿着正确方向写", () => {
    const dash = [
      { x: 25, y: 20 },
      { x: 28, y: 21 },
      { x: 31, y: 22 },
    ];
    for (const mode of ["guided", "dictation"] as const) {
      expect(matchesStroke(dash, dash, Math.hypot(6, 2), mode)).toBe(true);
      expect(
        matchesStroke([...dash].reverse(), dash, Math.hypot(6, 2), mode),
      ).toBe(false);
    }
  });

  it("默写接受偏移、缩短和轻微抖动的同一笔，临摹仍按底稿位置判定", () => {
    const smaller = first.map(({ x, y }, index) => ({
      x: 45 + (x - 45) * 0.55,
      y: y + 16 + (index % 2) * 3,
    }));
    expect(matchesStroke(smaller, first, length, "dictation")).toBe(true);
    expect(matchesStroke(smaller, first, length, "guided")).toBe(false);
    expect(
      matchesStroke([...smaller].reverse(), first, length, "dictation"),
    ).toBe(false);
  });

  it("默写仍会拒绝点按、错位过远、方向错误和用直线代替明显拐弯", () => {
    const corner = [
      { x: 20, y: 20 },
      { x: 40, y: 20 },
      { x: 60, y: 20 },
      { x: 60, y: 40 },
      { x: 60, y: 60 },
    ];
    expect(matchesStroke([first[0]], first, length, "dictation")).toBe(false);
    const farAway = first.map(({ x, y }) => ({ x, y: y + 30 }));
    expect(matchesStroke(farAway, first, length, "dictation")).toBe(false);
    const vertical = first.map(({ x }) => ({ x: 45, y: x - 10 }));
    expect(matchesStroke(vertical, first, length, "dictation")).toBe(false);
    expect(matchesStroke([corner[0], corner[4]], corner, 80, "dictation")).toBe(
      false,
    );
  });
});
