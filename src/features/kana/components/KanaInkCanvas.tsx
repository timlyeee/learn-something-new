import { useRef, type PointerEvent, type ReactNode } from "react";
import { strokeBox, type InkStroke, type Point } from "../domain/ink";

function svgPoints(points: InkStroke): string {
  return points.map(({ x, y }) => `${x},${y}`).join(" ");
}

export default function KanaInkCanvas({
  label,
  ink = [],
  onStroke,
  children,
}: {
  label: string;
  ink?: readonly InkStroke[];
  onStroke?: (stroke: InkStroke) => void;
  children?: ReactNode;
}) {
  const stroke = useRef<{ id: number; points: Point[] } | null>(null);
  const tip = useRef<SVGPolylineElement>(null);
  const dot = useRef<SVGCircleElement>(null);

  function append(event: PointerEvent<SVGSVGElement>, points: Point[]) {
    const rect = event.currentTarget.getBoundingClientRect();
    const native = event.nativeEvent;
    const samples = native.getCoalescedEvents?.() ?? [];
    for (const { clientX, clientY } of samples.length ? samples : [native]) {
      const x = ((clientX - rect.left) / rect.width) * strokeBox;
      const y = ((clientY - rect.top) / rect.height) * strokeBox;
      const last = points[points.length - 1];
      if (last?.x !== x || last.y !== y) points.push({ x, y });
    }
    tip.current?.setAttribute("points", svgPoints(points));
    const first = points[0];
    if (points.length === 1 && first) {
      dot.current?.setAttribute("cx", String(first.x));
      dot.current?.setAttribute("cy", String(first.y));
    }
    dot.current?.setAttribute(
      "visibility",
      points.length === 1 ? "visible" : "hidden",
    );
  }

  function start(event: PointerEvent<SVGSVGElement>) {
    if (
      !onStroke ||
      event.button !== 0 ||
      (stroke.current && stroke.current.id !== event.pointerId)
    )
      return;
    event.preventDefault();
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
    dot.current?.setAttribute("visibility", "hidden");
  }

  function finish(event: PointerEvent<SVGSVGElement>) {
    const current = stroke.current;
    if (current?.id !== event.pointerId) return;
    append(event, current.points);
    cancel(event);
    onStroke?.(current.points);
  }

  return (
    <div className="kana-writing-pad" data-editable={Boolean(onStroke)}>
      <svg
        viewBox={`0 0 ${strokeBox} ${strokeBox}`}
        role="img"
        aria-label={label}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={cancel}
        onLostPointerCapture={(event) => {
          if (event.pointerType !== "mouse" || event.buttons === 0)
            cancel(event);
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        {children}
        {ink.map((points, index) =>
          points.length === 1 ? (
            <circle
              key={index}
              className="kana-original-dot"
              cx={points[0].x}
              cy={points[0].y}
              r={1.5}
            />
          ) : (
            <polyline
              key={index}
              className="kana-original-stroke"
              points={svgPoints(points)}
            />
          ),
        )}
        {onStroke && (
          <>
            <polyline ref={tip} className="kana-live-stroke" />
            <circle
              ref={dot}
              className="kana-live-dot"
              r={1.5}
              visibility="hidden"
            />
          </>
        )}
      </svg>
    </div>
  );
}
