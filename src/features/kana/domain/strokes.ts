import kanaStrokes from "../data/kanaStrokes.json";

export const strokeBox = 109;
export const strokeSamples = 24;

export type Point = { x: number; y: number };

const paths: Readonly<Partial<Record<string, readonly string[]>>> = kanaStrokes;

export function strokesFor(glyph: string): readonly string[] {
  const strokes = paths[glyph];
  if (!strokes?.length) throw new Error(`缺少 ${glyph} 的标准笔画`);
  return strokes;
}

function distance(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

export function matchesStroke(
  trace: readonly Point[],
  standard: readonly Point[],
  standardLength: number,
): boolean {
  const first = trace[0];
  if (!first) return false;
  const lengths = [0];
  for (let index = 1; index < trace.length; index++) {
    lengths.push(lengths[index - 1] + distance(trace[index - 1], trace[index]));
  }

  const length = lengths[lengths.length - 1];
  if (length < standardLength * 0.65 || length > standardLength * 1.45)
    return false;

  const tolerance = Math.min(12, Math.max(5, standardLength * 0.25));
  if (
    distance(first, standard[0]) > tolerance ||
    distance(trace[trace.length - 1], standard[standard.length - 1]) > tolerance
  )
    return false;

  let segment = 1;
  let error = 0;
  let reverseError = 0;
  for (let index = 0; index < standard.length; index++) {
    const offset = (length * index) / (standard.length - 1);
    while (segment < lengths.length - 1 && lengths[segment] <= offset)
      segment++;
    const span = lengths[segment] - lengths[segment - 1];
    const fraction = span > 0 ? (offset - lengths[segment - 1]) / span : 0;
    const from = trace[segment - 1];
    const to = trace[segment];
    const sample = {
      x: from.x + (to.x - from.x) * fraction,
      y: from.y + (to.y - from.y) * fraction,
    };
    const difference = distance(sample, standard[index]);
    if (difference > tolerance * 1.5) return false;
    error += difference;
    reverseError += distance(sample, standard[standard.length - 1 - index]);
  }

  return error / standard.length <= tolerance * 0.75 && error < reverseError;
}
