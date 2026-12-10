import kanaStrokes from "../data/kanaStrokes.json";

export const strokeBox = 109;
export const strokeSamples = 24;

export type Point = { x: number; y: number };
export type WritingMode = "guided" | "dictation";

const toleranceByMode = {
  guided: { minLength: 0.62, maxLength: 1.45, position: 12, shape: 9 },
  dictation: { minLength: 0.46, maxLength: 1.75, position: 23, shape: 14 },
};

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
  mode: WritingMode,
): boolean {
  if (trace.length < 2) return false;
  const lengths = [0];
  for (let index = 1; index < trace.length; index++) {
    lengths.push(lengths[index - 1] + distance(trace[index - 1], trace[index]));
  }

  const length = lengths[lengths.length - 1];
  const tolerance = toleranceByMode[mode];
  if (
    length < standardLength * tolerance.minLength ||
    length > standardLength * tolerance.maxLength
  )
    return false;

  const samples = resample(trace, lengths, length, standard.length);
  const center = centerOf(samples);
  const targetCenter = centerOf(standard);
  const positionLimit = Math.min(
    tolerance.position,
    tolerance.position / 2 + standardLength / 4,
  );
  if (distance(center, targetCenter) > positionLimit) return false;

  const shapeLimit = Math.min(
    tolerance.shape,
    tolerance.shape / 2 + standardLength / 6,
  );
  const scale = standardLength / length;
  let error = 0;
  let reverseError = 0;
  for (const [index, sample] of samples.entries()) {
    const aligned = {
      x: targetCenter.x + (sample.x - center.x) * scale,
      y: targetCenter.y + (sample.y - center.y) * scale,
    };
    const difference = distance(aligned, standard[index]);
    if (difference > shapeLimit * 1.5) return false;
    error += difference;
    reverseError += distance(aligned, standard[standard.length - 1 - index]);
  }

  return (
    error / standard.length <= shapeLimit * 0.75 && error < reverseError * 0.9
  );
}

function resample(
  trace: readonly Point[],
  lengths: number[],
  length: number,
  count: number,
): Point[] {
  let segment = 1;
  return Array.from({ length: count }, (_, index) => {
    const offset = (length * index) / (count - 1);
    while (segment < lengths.length - 1 && lengths[segment] <= offset)
      segment++;
    const span = lengths[segment] - lengths[segment - 1];
    const fraction = span > 0 ? (offset - lengths[segment - 1]) / span : 0;
    const from = trace[segment - 1];
    const to = trace[segment];
    return {
      x: from.x + (to.x - from.x) * fraction,
      y: from.y + (to.y - from.y) * fraction,
    };
  });
}

function centerOf(points: readonly Point[]): Point {
  const sum = points.reduce(
    (total, point) => ({ x: total.x + point.x, y: total.y + point.y }),
    { x: 0, y: 0 },
  );
  return { x: sum.x / points.length, y: sum.y / points.length };
}
