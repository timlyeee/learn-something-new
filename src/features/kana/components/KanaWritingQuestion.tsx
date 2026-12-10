import { useState } from "react";
import { ArrowCounterClockwise, Eraser } from "@phosphor-icons/react";
import { strokeBox, strokesFor } from "../domain/strokes";
import type { KanaWritingQuestion as KanaWritingQuestionData } from "../domain/types";
import KanaWritingPad, { type WritingProgress } from "./KanaWritingPad";

export default function KanaWritingQuestion({
  question,
  disabled,
  onAnswer,
}: {
  question: KanaWritingQuestionData;
  disabled: boolean;
  onAnswer: (correct: boolean) => void;
}) {
  const [padVersion, setPadVersion] = useState(0);
  const [progress, setProgress] = useState<WritingProgress>("empty");
  const [guideReplay, setGuideReplay] = useState(0);

  return (
    <div className="kana-writing-question">
      <div className="kana-writing-reading">
        <span>请写出</span>
        <strong>{question.reading}</strong>
      </div>
      <div className="kana-guided-workspace">
        <div className="kana-stroke-guide">
          <svg
            key={guideReplay}
            viewBox={"0 0 " + strokeBox + " " + strokeBox}
            role="img"
            aria-label={"笔顺示范：" + question.glyph}
          >
            {strokesFor(question.glyph).map((path, index) => (
              <path
                d={path}
                key={index}
                pathLength={100}
                style={{ animationDelay: index * 330 + "ms" }}
              />
            ))}
          </svg>
          <button
            type="button"
            className="secondary"
            onClick={() => setGuideReplay((value) => value + 1)}
          >
            <ArrowCounterClockwise size={16} aria-hidden="true" /> 重播
          </button>
        </div>
        <KanaWritingPad
          key={padVersion}
          glyph={question.glyph}
          mode="guided"
          label={"书写 " + question.reading + " 对应的假名"}
          disabled={disabled}
          onProgress={setProgress}
        />
      </div>
      {!disabled && (
        <div className="kana-writing-controls">
          <button
            type="button"
            className="secondary"
            onClick={() => onAnswer(false)}
          >
            跳过
          </button>
          <button
            type="button"
            className="secondary"
            disabled={progress === "empty"}
            onClick={() => {
              setProgress("empty");
              setPadVersion((value) => value + 1);
            }}
          >
            <Eraser size={18} aria-hidden="true" /> 清空
          </button>
          <button
            type="button"
            className="primary"
            disabled={progress !== "complete"}
            onClick={() => onAnswer(true)}
          >
            确认书写
          </button>
        </div>
      )}
    </div>
  );
}
