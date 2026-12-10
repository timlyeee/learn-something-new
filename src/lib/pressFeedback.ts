import type { PointerEvent } from "react";

function release(event: PointerEvent<HTMLButtonElement>): void {
  const { dataset } = event.currentTarget;
  if (dataset.pressed === String(event.pointerId)) delete dataset.pressed;
}

export const pressFeedback = {
  onPointerDown(event: PointerEvent<HTMLButtonElement>): void {
    if (event.isPrimary && event.button === 0)
      event.currentTarget.dataset.pressed = String(event.pointerId);
  },
  onPointerUp: release,
  onPointerLeave: release,
  onPointerCancel: release,
  onLostPointerCapture: release,
};
