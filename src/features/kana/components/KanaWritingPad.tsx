import { useRef, type PointerEvent } from "react";

const size = 840;
const lineWidth = 16;

function point(event: PointerEvent<HTMLCanvasElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * size,
    y: ((event.clientY - rect.top) / rect.height) * size,
  };
}

export default function KanaWritingPad({
  label,
  disabled,
  onInk,
}: {
  label: string;
  disabled: boolean;
  onInk: () => void;
}) {
  const stroke = useRef<
    (ReturnType<typeof point> & { pointerId: number }) | null
  >(null);

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (disabled || stroke.current || event.button !== 0) return;
    const canvas = event.currentTarget;
    const context = canvas.getContext("2d");
    if (!context) return;

    const { x, y } = point(event);
    canvas.setPointerCapture(event.pointerId);
    stroke.current = { x, y, pointerId: event.pointerId };
    context.fillStyle = getComputedStyle(canvas).color;
    context.strokeStyle = context.fillStyle;
    context.lineCap = "round";
    context.lineWidth = lineWidth;
    context.beginPath();
    context.arc(x, y, lineWidth / 2, 0, 2 * Math.PI);
    context.fill();
    onInk();
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const last = stroke.current;
    if (disabled || last?.pointerId !== event.pointerId) return;
    const context = event.currentTarget.getContext("2d");
    if (!context) return;

    const { x, y } = point(event);
    context.beginPath();
    context.moveTo(last.x, last.y);
    context.lineTo(x, y);
    context.stroke();
    stroke.current = { x, y, pointerId: event.pointerId };
  }

  function stop(event: PointerEvent<HTMLCanvasElement>) {
    if (stroke.current?.pointerId === event.pointerId) stroke.current = null;
  }

  return (
    <div className="kana-writing-pad">
      <canvas
        width={size}
        height={size}
        aria-label={label}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
      />
    </div>
  );
}
