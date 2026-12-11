import { useEffect, useRef } from "react";
import type { DictationAssessment, DictationRecord } from "../domain/dictation";
import KanaInkCanvas from "./KanaInkCanvas";

export function DictationSelfAssessment({
  assessment,
  onChange,
  label,
}: {
  assessment: DictationAssessment;
  onChange: (assessment: DictationAssessment) => void;
  label: string;
}) {
  return (
    <div className="kana-dictation-assessment" role="group" aria-label={label}>
      <button
        type="button"
        className="secondary"
        aria-pressed={assessment === "correct"}
        onClick={() => onChange(assessment === "correct" ? null : "correct")}
      >
        写对了
      </button>
      <button
        type="button"
        className="secondary"
        aria-pressed={assessment === "incorrect"}
        onClick={() =>
          onChange(assessment === "incorrect" ? null : "incorrect")
        }
      >
        写错了
      </button>
    </div>
  );
}

export default function KanaDictationReview({
  records,
  onAssess,
  onRestart,
  onExit,
}: {
  records: readonly DictationRecord[];
  onAssess: (index: number, assessment: DictationAssessment) => void;
  onRestart: () => void;
  onExit: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus();
  }, []);

  return (
    <section className="quiz-card kana-dictation-summary">
      <h1 tabIndex={-1} ref={title}>
        本轮默写对照
      </h1>
      <p className="muted">
        共 {records.length} 题，已自评{" "}
        {records.filter(({ assessment }) => assessment !== null).length} 题。
      </p>
      <ol className="kana-dictation-records">
        {records.map(({ question, ink, assessment }, index) => (
          <li key={question.glyph}>
            <h2>
              第 {index + 1} 题 <span>{question.reading}</span>
            </h2>
            <div className="kana-dictation-original">
              <p>我的笔迹</p>
              {ink.length ? (
                <KanaInkCanvas ink={ink} label={`第 ${index + 1} 题的原笔迹`} />
              ) : (
                <p className="muted">未书写</p>
              )}
            </div>
            <div className="kana-dictation-standard">
              <p>标准字形</p>
              <strong lang="ja">{question.glyph}</strong>
            </div>
            <DictationSelfAssessment
              assessment={assessment}
              label={`第 ${index + 1} 题自评`}
              onChange={(value) => onAssess(index, value)}
            />
          </li>
        ))}
      </ol>
      <div className="actions">
        <button type="button" className="secondary" onClick={onExit}>
          返回五十音
        </button>
        <button type="button" className="primary" onClick={onRestart}>
          再练一轮
        </button>
      </div>
    </section>
  );
}
