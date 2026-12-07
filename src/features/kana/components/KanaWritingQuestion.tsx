import { useState } from "react";
import { ArrowCounterClockwise, Eraser, Eye } from "@phosphor-icons/react";
import type { KanaWritingQuestion as KanaWritingQuestionData } from "../domain/types";
import KanaWritingPad from "./KanaWritingPad";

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
  const [hasInk, setHasInk] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [guideReplay, setGuideReplay] = useState(0);

  function clear(): void {
    setPadVersion((value) => value + 1);
    setHasInk(false);
    setReviewing(false);
  }

  return (
    <div className="kana-writing-question">
      <div className="kana-writing-reading">
        <span>请写出</span>
        <strong>{question.reading}</strong>
      </div>
      {showGuide && (
        <div
          className="kana-stroke-guide"
          aria-label={`书写提示：${question.glyph}`}
        >
          <svg key={guideReplay} viewBox="0 0 180 180" role="img">
            <text x="90" y="132" textAnchor="middle">
              {question.glyph}
            </text>
          </svg>
          <span>动画轮廓提示</span>
        </div>
      )}
      <KanaWritingPad
        key={padVersion}
        label={`书写 ${question.reading} 对应的假名`}
        disabled={disabled || reviewing}
        onInk={() => setHasInk(true)}
      />
      <div className="kana-writing-controls">
        <button
          type="button"
          className="secondary"
          onClick={clear}
          disabled={disabled}
        >
          <Eraser size={18} weight="regular" aria-hidden="true" /> 清空
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setShowGuide(true);
            setGuideReplay((value) => value + 1);
          }}
          disabled={disabled}
        >
          <ArrowCounterClockwise
            size={18}
            weight="regular"
            aria-hidden="true"
          />
          重播提示
        </button>
        {!reviewing && (
          <button
            type="button"
            className="primary"
            disabled={!hasInk || disabled}
            onClick={() => {
              setReviewing(true);
              setShowGuide(true);
            }}
          >
            <Eye size={18} weight="regular" aria-hidden="true" /> 对照答案
          </button>
        )}
      </div>
      {reviewing && !disabled && (
        <div className="kana-writing-review" role="group" aria-label="手写自评">
          <p>
            对照 <strong>{question.glyph}</strong>
            ，你的字形和主要笔画方向一致吗？
          </p>
          <button
            type="button"
            className="secondary"
            onClick={() => onAnswer(false)}
          >
            需要再练
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => onAnswer(true)}
          >
            我写对了
          </button>
        </div>
      )}
    </div>
  );
}
