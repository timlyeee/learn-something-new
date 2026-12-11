import { useEffect, useRef, useState } from "react";
import { Eraser, X } from "@phosphor-icons/react";
import PronunciationButton from "../../../components/PronunciationButton";
import type { Script } from "../data/kana";
import {
  buildDictationRound,
  dictationRoundSizes,
  type DictationQuestion,
  type DictationRecord,
  type DictationRoundSize,
} from "../domain/dictation";
import KanaInkCanvas from "./KanaInkCanvas";
import KanaDictationReview, {
  DictationSelfAssessment,
} from "./KanaDictationReview";

export default function KanaDictation({
  script,
  onComplete,
  onExit,
}: {
  script: Script;
  onComplete: () => void;
  onExit: () => void;
}) {
  const [size, setSize] = useState<DictationRoundSize>(10);
  const [round, setRound] = useState<DictationRecord[] | null>(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const playButton = useRef<HTMLButtonElement>(null);
  const scriptName = script === "hiragana" ? "平假名" : "片假名";
  const roundStarted = round !== null;

  useEffect(() => {
    if (roundStarted) playButton.current?.focus();
  }, [index, roundStarted]);

  function start() {
    setRound(
      buildDictationRound(script, Math.random, size).map((question) => ({
        question,
        ink: [],
        assessment: null,
      })),
    );
    setIndex(0);
    setRevealed(false);
  }

  function updateRecord(
    at: number,
    update: (entry: DictationRecord) => DictationRecord,
  ) {
    setRound(
      (previous) =>
        previous?.map((entry, item) => (item === at ? update(entry) : entry)) ??
        null,
    );
  }

  function next() {
    if (!round || index >= round.length) return;
    setRevealed(false);
    setIndex(index + 1);
    if (index + 1 === round.length) onComplete();
  }

  if (!round)
    return (
      <section className="quiz-card result-card">
        <h1>{scriptName}听音默写</h1>
        <p className="muted">
          听读音自由书写，随时对照答案。整轮完成后可逐题自评。
        </p>
        <label className="kana-dictation-size">
          本轮题数
          <select
            value={size}
            onChange={(event) => setSize(event.target.value === "20" ? 20 : 10)}
          >
            {dictationRoundSizes.map((count) => (
              <option key={count} value={count}>
                {count} 题
              </option>
            ))}
          </select>
        </label>
        <div className="actions">
          <button type="button" className="secondary" onClick={onExit}>
            返回五十音
          </button>
          <button type="button" className="primary" onClick={start}>
            开始默写
          </button>
        </div>
      </section>
    );

  const entry = round[index];
  if (!entry)
    return (
      <KanaDictationReview
        records={round}
        onAssess={(at, assessment) =>
          updateRecord(at, (record) => ({ ...record, assessment }))
        }
        onRestart={() => {
          setIndex(0);
          setRound(null);
        }}
        onExit={onExit}
      />
    );
  const { question, ink, assessment } = entry;

  return (
    <section className="quiz-card exercise-screen kana-dictation">
      <div className="quiz-top">
        <button
          type="button"
          className="link"
          onClick={onExit}
          aria-label="返回五十音"
        >
          <X size={20} aria-hidden="true" />
        </button>
        <h1>{scriptName}听音默写</h1>
        <span aria-label={`第 ${index + 1} 题，共 ${round.length} 题`}>
          {index + 1} / {round.length}
        </span>
      </div>
      <div className="exercise-body">
        <PronunciationButton
          ref={playButton}
          text={question.glyph}
          label="播放读音"
          replayLabel="重听读音"
        />

        <div className="kana-dictation-workspace" data-revealed={revealed}>
          <div className="kana-writing-field">
            <KanaInkCanvas
              key={question.glyph}
              label={revealed ? "我的原笔迹" : "默写方格"}
              ink={ink}
              onStroke={
                revealed
                  ? undefined
                  : (stroke) =>
                      updateRecord(index, (record) => ({
                        ...record,
                        ink: [...record.ink, stroke],
                      }))
              }
            />
          </div>
          {revealed && (
            <div className="kana-dictation-feedback" role="status">
              <DictationAnswer question={question} script={script} />
            </div>
          )}
        </div>
      </div>

      <div className="exercise-footer kana-dictation-controls">
        <div className="kana-writing-controls">
          {revealed ? (
            <DictationSelfAssessment
              assessment={assessment}
              label="本题自评"
              onChange={(value) =>
                updateRecord(index, (record) => ({
                  ...record,
                  assessment: value,
                }))
              }
            />
          ) : (
            <>
              <button
                type="button"
                className="secondary"
                disabled={!ink.length}
                onClick={() =>
                  updateRecord(index, (record) => ({ ...record, ink: [] }))
                }
              >
                <Eraser size={18} aria-hidden="true" /> 清空
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setRevealed(true)}
              >
                对照答案
              </button>
            </>
          )}
          <button type="button" className="primary" onClick={next}>
            {index + 1 === round.length ? "查看整轮对照" : "下一题"}
          </button>
        </div>
      </div>
    </section>
  );
}

function DictationAnswer({
  question: {
    glyph,
    reading,
    word: [word, meaning],
  },
  script,
}: {
  question: DictationQuestion;
  script: Script;
}) {
  const part = word.indexOf(glyph);
  return (
    <div className="kana-dictation-answer">
      <h2>标准字形</h2>
      <div className="kana-dictation-glyph">
        <strong lang="ja">{glyph}</strong>
        <span>{reading}</span>
      </div>
      <h3>联想词</h3>
      <p className="kana-dictation-word">
        <strong lang="ja">
          {word.slice(0, part)}
          <mark>{glyph}</mark>
          {word.slice(part + glyph.length)}
        </strong>
        <span>{meaning}</span>
      </p>
      {reading === "o" && (
        <p className="muted">
          <span lang="ja">{script === "hiragana" ? "を" : "ヲ"}</span>
          {" 也读 o。助词通常写作 "}
          <span lang="ja">を</span>
          {"，例："}
          <span lang="ja">みずを のむ</span>
          {"（喝水）。"}
        </p>
      )}
    </div>
  );
}
