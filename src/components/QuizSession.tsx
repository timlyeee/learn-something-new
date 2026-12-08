import { X, SpeakerHigh, Trophy, Plant } from "@phosphor-icons/react";
import { useExerciseSession } from "../features/exercises/useExerciseSession";
import SoundEffectsToggle from "../features/exercises/components/SoundEffectsToggle";
import type { Question, QuizResult } from "../lib/quiz";
import { speak } from "../lib/speech";

export default function QuizSession({
  title,
  subtitle,
  rebuild,
  finish,
  exit,
}: {
  title: string;
  subtitle: string;
  rebuild: () => Question[];
  finish: (result: QuizResult) => void;
  exit: () => void;
}) {
  const {
    questions,
    index,
    current: question,
    submission,
    score,
    mistakes,
    done,
    practice,
    result,
    soundEffectsEnabled,
    toggleSoundEffects,
    answer: submitAnswer,
    next,
    restart,
  } = useExerciseSession<Question, string>(rebuild, finish);
  const selected = submission?.response ?? null;
  const correct = submission?.correct ?? false;

  function answer(value: string): void {
    submitAnswer({ correct: value === question.answer, response: value });
  }
  if (done)
    return (
      <section className="quiz-card result-card">
        <div className="result-icon">
          {result.stars ? (
            <Trophy size={48} weight="regular" />
          ) : (
            <Plant size={48} weight="regular" />
          )}
        </div>
        <span className="eyebrow">
          {practice ? "MISTAKE PRACTICE" : "LESSON COMPLETE"}
        </span>
        <h1>
          {practice
            ? "错题复习完成"
            : result.stars
              ? "又向前走了一小步！"
              : "慢慢来，再练一次。"}
        </h1>
        <div className="stars" aria-label={`${result.stars}颗星`}>
          {"★".repeat(result.stars)}
          {"☆".repeat(3 - result.stars)}
        </div>
        <p>
          答对{" "}
          <strong>
            {score} / {questions.length}
          </strong>{" "}
          题 · 正确率 {Math.round((score / questions.length) * 100)}%
        </p>
        <p className="muted">
          {practice
            ? "复习不会改变本关成绩，再挑战一次来点亮星星。"
            : result.stars
              ? "成绩已保存，下一关已解锁。"
              : "达到 80% 正确率就能解锁下一关，没有次数限制。"}
        </p>
        {mistakes.length > 0 && (
          <div className="mistake-list">
            <h3>把这些再记一记</h3>
            {mistakes.map((q) => (
              <div key={q.id}>
                <strong>{q.prompt}</strong>
                <span>{q.explanation}</span>
              </div>
            ))}
          </div>
        )}
        <div className="actions">
          {mistakes.length > 0 && (
            <button className="secondary" onClick={() => restart(true)}>
              练习错题
            </button>
          )}
          <button className="secondary" onClick={() => restart(false)}>
            再挑战一次
          </button>
          <button className="primary" onClick={exit}>
            返回闯关地图 →
          </button>
        </div>
      </section>
    );
  return (
    <section className="quiz-card exercise-screen">
      <div className="quiz-top">
        <button
          className="link"
          onClick={() => {
            if (confirm("退出会放弃本轮未完成的答题，已完成的关卡不受影响。"))
              exit();
          }}
          aria-label="退出本轮练习"
        >
          <X size={20} weight="regular" />
        </button>
        <div className="progress">
          <span style={{ width: `${(index / questions.length) * 100}%` }} />
        </div>
        <span>
          {index + 1} / {questions.length}
        </span>
        <SoundEffectsToggle
          enabled={soundEffectsEnabled}
          onToggle={toggleSoundEffects}
        />
      </div>
      <div className="exercise-body" key={question.id}>
        <span className="eyebrow">
          {practice ? "错题巩固" : title} · {subtitle}
        </span>
        <div className="exercise-question-heading">
          <h2 className="question-title">{question.hint}</h2>
          <button
            className="sound-button"
            onClick={() => speak(question.speak)}
          >
            <SpeakerHigh size={16} weight="regular" /> 听一听
          </button>
        </div>
        <div className="question-prompt" lang="ja">
          {question.prompt}
        </div>
        <div className="answer-grid">
          {question.options.map((option, optionIndex) => (
            <button
              key={option}
              disabled={selected !== null}
              className={`answer-option ${selected !== null && option === question.answer ? "is-correct" : selected === option ? "is-wrong" : ""}`}
              onClick={() => answer(option)}
            >
              <span className="option-number">{optionIndex + 1}</span>
              {option}
            </button>
          ))}
        </div>
      </div>
      <div className="exercise-footer">
        {selected !== null && (
          <div
            className={`answer-feedback ${correct ? "good" : "retry"}`}
            role="status"
          >
            <strong>
              {correct ? "✓ 答对了！" : `再记一次：${question.answer}`}
            </strong>
            <p>{question.explanation}</p>
          </div>
        )}
        <button className="primary" disabled={selected === null} onClick={next}>
          {index + 1 === questions.length ? "查看成绩" : "继续 →"}
        </button>
      </div>
    </section>
  );
}
