import { useRef, useState, type PointerEvent } from "react";
import {
  matchesStroke,
  strokeBox,
  strokeSamples,
  strokesFor,
  type Point,
  type WritingMode,
} from "../domain/strokes";

export type WritingProgress = "empty" | "writing" | "complete";

export default function KanaWritingPad({
  glyph,
  mode,
  label,
  disabled,
  onProgress,
}: {
  glyph: string;
  mode: WritingMode;
  label: string;
  disabled: boolean;
  onProgress: (progress: WritingProgress) => void;
}) {
  const paths = strokesFor(glyph);
  const [accepted, setAccepted] = useState(0);
  const [feedback, setFeedback] = useState("");
  const stroke = useRef<{ id: number; points: Point[] } | null>(null);
  const tip = useRef<SVGPolylineElement>(null);
  const expected = useRef<SVGPathElement>(null);
  const locked = disabled || accepted === paths.length;

  function append(event: PointerEvent<SVGSVGElement>, points: Point[]) {
    const rect = event.currentTarget.getBoundingClientRect();
    const native = event.nativeEvent;
    const samples = native.getCoalescedEvents?.() ?? [];
    for (const { clientX, clientY } of samples.length ? samples : [native]) {
      const x = ((clientX - rect.left) / rect.width) * strokeBox;
      const y = ((clientY - rect.top) / rect.height) * strokeBox;
      const previous = points[points.length - 1];
      if (!previous || Math.hypot(previous.x - x, previous.y - y) >= 0.6) {
        points.push({ x, y });
      }
    }
    tip.current?.setAttribute(
      "points",
      points.map(({ x, y }) => [x, y].join(",")).join(" "),
    );
  }

  function start(event: PointerEvent<SVGSVGElement>) {
    if (locked || stroke.current || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const points: Point[] = [];
    stroke.current = { id: event.pointerId, points };
    append(event, points);
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const current = stroke.current;
    if (current?.id === event.pointerId) append(event, current.points);
  }

  function cancel(event: PointerEvent<SVGSVGElement>) {
    if (stroke.current?.id !== event.pointerId) return;
    stroke.current = null;
    tip.current?.removeAttribute("points");
  }

  function finish(event: PointerEvent<SVGSVGElement>) {
    const current = stroke.current;
    const path = expected.current;
    if (!path || current?.id !== event.pointerId) return;

    append(event, current.points);
    cancel(event);
    const length = path.getTotalLength();
    const standard = Array.from({ length: strokeSamples }, (_, index) =>
      path.getPointAtLength((length * index) / (strokeSamples - 1)),
    );
    if (!matchesStroke(current.points, standard, length, mode)) {
      setFeedback(
        mode === "guided"
          ? `沿淡紫色底稿重写第 ${accepted + 1} 笔`
          : "这一笔不匹配，请重写",
      );
      return;
    }

    const next = accepted + 1;
    const complete = next === paths.length;
    setAccepted(next);
    setFeedback(
      complete
        ? "全部笔画已完成"
        : mode === "guided"
          ? `沿底稿写第 ${next + 1} 笔`
          : "这一笔正确，继续写",
    );
    onProgress(complete ? "complete" : "writing");
  }

  return (
    <div className="kana-writing-field">
      <div className="kana-writing-pad">
        <svg
          viewBox={"0 0 " + strokeBox + " " + strokeBox}
          role="img"
          aria-label={label}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          {!locked &&
            mode === "guided" &&
            paths
              .slice(accepted + 1)
              .map((path, index) => (
                <path
                  className="kana-tracing-guide"
                  key={accepted + 1 + index}
                  d={path}
                />
              ))}
          {!locked && (
            <path
              ref={expected}
              className={
                mode === "guided" ? "kana-tracing-guide is-current" : undefined
              }
              d={paths[accepted]}
              visibility={mode === "dictation" ? "hidden" : undefined}
            />
          )}
          {paths.slice(0, accepted).map((path, index) => (
            <path className="kana-accepted-stroke" key={index} d={path} />
          ))}
          <polyline ref={tip} className="kana-live-stroke" />
        </svg>
      </div>
      <p className="kana-writing-feedback" role="status">
        {feedback ||
          (mode === "guided" && !locked ? "沿淡紫色底稿写第 1 笔" : "")}
      </p>
    </div>
  );
}
