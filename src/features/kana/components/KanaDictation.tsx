import { useEffect, useRef, useState } from "react";
import { Check, Eraser, X } from "@phosphor-icons/react";
import PronunciationButton from "../../../components/PronunciationButton";
import type { Script } from "../data/kana";
import { buildDictationRound } from "../domain/dictation";
import KanaWritingPad, { type WritingProgress } from "./KanaWritingPad";

export default function KanaDictation({
  script,
  onComplete,
  onExit,
}: {
  script: Script;
  onComplete: () => void;
  onExit: () => void;
}) {
  const [round, setRound] = useState(() => buildDictationRound(script));
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState<WritingProgress>("empty");
  const [revealed, setRevealed] = useState(false);
  const [padVersion, setPadVersion] = useState(0);
  const playButton = useRef<HTMLButtonElement>(null);
  const question = round[index];
  const scriptName = script === "hiragana" ? "平假名" : "片假名";

  useEffect(() => {
    if (index > 0) playButton.current?.focus();
  }, [index]);

  function next() {
    setProgress("empty");
    setRevealed(false);
    setIndex(index + 1);
    if (index + 1 === round.length) onComplete();
  }

  if (!question)
    return (
      <section className="quiz-card result-card">
        <div className="result-icon">
          <Check size={32} aria-hidden="true" />
        </div>
        <h1>默写完成</h1>
        <p className="muted">
          你完成了 {round.length} 道{scriptName}听音默写。
        </p>
        <div className="actions">
          <button type="button" className="secondary" onClick={onExit}>
            返回五十音
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => {
              setRound(buildDictationRound(script));
              setIndex(0);
            }}
          >
            再练一轮
          </button>
        </div>
      </section>
    );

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
          <KanaWritingPad
            key={`${index}-${padVersion}`}
            glyph={question.glyph}
            mode="dictation"
            label="默写方格"
            disabled={revealed}
            onProgress={setProgress}
          />
          <div className="kana-dictation-feedback" role="status">
            {revealed && (
              <DictationAnswer question={question} script={script} />
            )}
          </div>
        </div>
      </div>

      <div className="exercise-footer kana-writing-controls">
        {revealed ? (
          <button type="button" className="primary" onClick={next}>
            {index + 1 === round.length ? "完成本轮" : "下一题"}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="secondary"
              disabled={progress === "empty"}
              onClick={() => {
                setPadVersion((version) => version + 1);
                setProgress("empty");
              }}
            >
              <Eraser size={18} aria-hidden="true" /> 清空
            </button>
            <button
              type="button"
              className="primary"
              disabled={progress !== "complete"}
              onClick={() => setRevealed(true)}
            >
              对照答案
            </button>
          </>
        )}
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
  question: ReturnType<typeof buildDictationRound>[number];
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
