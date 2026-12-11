import { kana, type Level } from "../data/kana";

function lastAllowedRow(level: Level): number {
  if (level.kind === "word" || level.rows.some((row) => row >= 13)) return 14;
  return level.rows.some((row) => row >= 10) ? 12 : 9;
}

export function availableKana(level: Level) {
  const lastRow = lastAllowedRow(level);
  return kana.filter(({ row }) => row <= lastRow);
}

export function wordFitsLevel(level: Level, word: string): boolean {
  const lastRow = lastAllowedRow(level);
  const marks = word.normalize("NFD");
  return (
    (lastRow >= 10 || !marks.includes("\u3099")) &&
    (lastRow >= 13 || !marks.includes("\u309A"))
  );
}
