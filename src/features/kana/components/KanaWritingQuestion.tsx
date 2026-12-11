import { useState } from "react";
import { ArrowCounterClockwise, Eraser } from "@phosphor-icons/react";
import PronunciationButton from "../../../components/PronunciationButton";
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
      <div className="kana-writing-heading">
        <h3 className="kana-writing-reading">
          <span>写出</span>
          <strong>{question.reading}</strong>
        </h3>
        <PronunciationButton text={question.speak} label="听读音" />
      </div>
      <div className="kana-guided-workspace">
        <KanaWritingPad
          key={padVersion}
          glyph={question.glyph}
          label={"书写 " + question.reading + " 对应的假名"}
          guideReplay={guideReplay}
          disabled={disabled}
          onProgress={setProgress}
        >
          <button
            type="button"
            className="link kana-writing-replay"
            onClick={() => setGuideReplay((value) => value + 1)}
          >
            <ArrowCounterClockwise size={16} aria-hidden="true" /> 重播笔顺
          </button>
        </KanaWritingPad>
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
              setGuideReplay(0);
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
