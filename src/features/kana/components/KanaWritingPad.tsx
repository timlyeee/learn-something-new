import { useRef, useState, type ReactNode } from "react";
import type { InkStroke } from "../domain/ink";
import { matchesStroke, strokeSamples, strokesFor } from "../domain/strokes";
import KanaInkCanvas from "./KanaInkCanvas";

export type WritingProgress = "empty" | "writing" | "complete";

export default function KanaWritingPad({
  glyph,
  label,
  guideReplay,
  disabled,
  onProgress,
  children,
}: {
  glyph: string;
  label: string;
  guideReplay: number;
  disabled: boolean;
  onProgress: (progress: WritingProgress) => void;
  children: ReactNode;
}) {
  const paths = strokesFor(glyph);
  const [accepted, setAccepted] = useState(0);
  const [retry, setRetry] = useState(false);
  const expected = useRef<SVGPathElement>(null);
  const complete = accepted === paths.length;

  function check(points: InkStroke) {
    const path = expected.current;
    if (!path) return;
    const length = path.getTotalLength();
    const standard = Array.from({ length: strokeSamples }, (_, index) =>
      path.getPointAtLength((length * index) / (strokeSamples - 1)),
    );
    if (!matchesStroke(points, standard, length)) {
      setRetry(true);
      return;
    }
    const next = accepted + 1;
    setAccepted(next);
    setRetry(false);
    onProgress(next === paths.length ? "complete" : "writing");
  }

  return (
    <div className="kana-writing-field">
      <KanaInkCanvas
        label={label}
        onStroke={disabled || complete ? undefined : check}
      >
        {!complete &&
          paths
            .slice(accepted + 1)
            .map((path, index) => (
              <path
                className="kana-tracing-guide"
                key={accepted + 1 + index}
                d={path}
              />
            ))}
        {!complete && (
          <path
            ref={expected}
            className="kana-tracing-guide is-current"
            d={paths[accepted]}
          />
        )}
        {paths.slice(0, accepted).map((path, index) => (
          <path className="kana-accepted-stroke" key={index} d={path} />
        ))}
        {guideReplay > 0 && (
          <g
            className="kana-stroke-guide"
            key={guideReplay}
            aria-hidden="true"
            style={{ animationDelay: `${paths.length * 330 + 300}ms` }}
          >
            {paths.map((path, index) => (
              <path
                key={index}
                d={path}
                pathLength={100}
                style={{ animationDelay: `${index * 330}ms` }}
              />
            ))}
          </g>
        )}
      </KanaInkCanvas>
      <div className="kana-writing-tools">
        <p className="kana-writing-feedback" role="status">
          {complete
            ? "全部笔画已完成"
            : `${retry ? "重写" : "沿底稿写"}第 ${accepted + 1} 笔`}
        </p>
        {children}
      </div>
    </div>
  );
}
