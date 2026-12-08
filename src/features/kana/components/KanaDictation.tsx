import { useEffect, useRef, useState } from "react";
import { Check, Eraser, SpeakerHigh, X } from "@phosphor-icons/react";
import type { Script } from "../data/kana";
import { buildDictationRound } from "../domain/dictation";
import KanaWritingPad from "./KanaWritingPad";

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
  const [phase, setPhase] = useState<"empty" | "writing" | "revealed">("empty");
  const [padVersion, setPadVersion] = useState(0);
  const [played, setPlayed] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const question = round[index];
  const scriptName = script === "hiragana" ? "平假名" : "片假名";
  const revealed = phase === "revealed";

  useEffect(() => {
    return () => audioRef.current?.pause();
  }, []);

  function next() {
    audioRef.current?.pause();
    setPhase("empty");
    setPlayed(false);
    setAudioError(false);
    setIndex(index + 1);
    if (index + 1 === round.length) onComplete();
    else playButton.current?.focus();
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

  function play(reading: string) {
    const audio = (audioRef.current ??= new Audio());
    const source = `${import.meta.env.BASE_URL}kana-dictation/${reading}.mp3`;
    if (audio.getAttribute("src") !== source || audio.error) audio.src = source;
    else audio.currentTime = 0;
    setAudioError(false);
    void audio.play().then(
      () => setPlayed(true),
      (error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        setAudioError(true);
      },
    );
  }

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
        <button
          ref={playButton}
          type="button"
          className="sound-button"
          onClick={() => play(question.reading)}
        >
          <SpeakerHigh size={20} aria-hidden="true" />
          {played ? "重听读音" : "播放读音"}
        </button>
        {audioError && (
          <p role="alert" className="notice error">
            读音播放失败，请点按钮重试。
          </p>
        )}

        <div className="kana-dictation-workspace" data-revealed={revealed}>
          <KanaWritingPad
            key={`${index}-${padVersion}`}
            label="默写方格"
            disabled={revealed}
            onInk={() => setPhase("writing")}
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
              disabled={phase === "empty"}
              onClick={() => {
                setPadVersion((version) => version + 1);
                setPhase("empty");
              }}
            >
              <Eraser size={18} aria-hidden="true" /> 清空
            </button>
            <button
              type="button"
              className="primary"
              disabled={phase === "empty"}
              onClick={() => setPhase("revealed")}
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
