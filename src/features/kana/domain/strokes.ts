import kanaStrokes from "../data/kanaStrokes.json";
import type { InkStroke, Point } from "./ink";

export const strokeSamples = 24;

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
  rawTrace: InkStroke,
  standard: InkStroke,
  standardLength: number,
): boolean {
  if (rawTrace.length < 2) return false;
  const trace = simplifyTrace(rawTrace, Math.min(4.5, standardLength * 0.12));
  const lengths = [0];
  for (let index = 1; index < trace.length; index++) {
    lengths.push(lengths[index - 1] + distance(trace[index - 1], trace[index]));
  }

  const length = lengths[lengths.length - 1];
  if (length < standardLength * 0.5 || length > standardLength * 1.48)
    return false;

  const samples = resample(trace, lengths, length, standard.length);
  const center = centerOf(samples);
  const targetCenter = centerOf(standard);
  const positionLimit = Math.min(18, 9 + standardLength / 4);
  if (distance(center, targetCenter) > positionLimit) return false;

  const shapeLimit = Math.min(12, 6 + standardLength / 6);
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

function simplifyTrace(trace: InkStroke, tolerance: number): InkStroke {
  const last = trace.length - 1;
  const keep = new Set([0, last]);
  const ranges: [number, number][] = [[0, last]];

  for (let range = ranges.pop(); range; range = ranges.pop()) {
    const [start, end] = range;
    let furthest = start;
    let largestGap = tolerance;
    for (let index = start + 1; index < end; index++) {
      const gap = distanceToSegment(trace[index], trace[start], trace[end]);
      if (gap > largestGap) {
        largestGap = gap;
        furthest = index;
      }
    }
    if (furthest !== start) {
      keep.add(furthest);
      ranges.push([start, furthest], [furthest, end]);
    }
  }

  return trace.filter((_, index) => keep.has(index));
}

function distanceToSegment(point: Point, start: Point, end: Point): number {
  const x = end.x - start.x;
  const y = end.y - start.y;
  const squaredLength = x * x + y * y;
  if (squaredLength === 0) return distance(point, start);
  const projection =
    ((point.x - start.x) * x + (point.y - start.y) * y) / squaredLength;
  const fraction = Math.max(0, Math.min(1, projection));
  return Math.hypot(
    point.x - start.x - x * fraction,
    point.y - start.y - y * fraction,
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
