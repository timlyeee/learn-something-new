import { Plant, Trophy, X } from "@phosphor-icons/react";
import { useExerciseSession } from "../../exercises/useExerciseSession";
import SoundEffectsToggle from "../../exercises/components/SoundEffectsToggle";
import type { QuizResult } from "../../../lib/quiz";
import PronunciationButton from "../../../components/PronunciationButton";
import type { KanaExerciseSet, KanaQuestion } from "../domain/types";
import KanaChoiceQuestion from "./KanaChoiceQuestion";
import KanaMatchingQuestion from "./KanaMatchingQuestion";
import KanaWritingQuestion from "./KanaWritingQuestion";

interface SessionQuestion {
  question: KanaQuestion;
  sectionTitle: string;
  sectionDescription: string;
}

function buildSessionQuestions(
  exerciseSet: KanaExerciseSet,
): SessionQuestion[] {
  const sections = new Map(
    exerciseSet.sections.map((section) => [section.id, section]),
  );
  return exerciseSet.questions.map((question) => {
    const section = sections.get(question.sectionId);
    if (!section) throw new Error(`未知题型 ${question.sectionId}`);
    return {
      question,
      sectionTitle: section.title,
      sectionDescription: section.description,
    };
  });
}

function promptFor(question: KanaQuestion): string {
  if (question.kind === "kana-writing") return question.reading;
  if (question.kind === "kana-matching") return "假名与读音配对";
  return question.prompt;
}

export default function KanaQuizSession({
  title,
  subtitle,
  rebuild,
  finish,
  exit,
}: {
  title: string;
  subtitle: string;
  rebuild: () => KanaExerciseSet;
  finish: (result: QuizResult) => void;
  exit: () => void;
}) {
  const {
    questions,
    index,
    current,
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
  } = useExerciseSession<SessionQuestion, string | null>(
    () => buildSessionQuestions(rebuild()),
    finish,
  );
  const question = current.question;
  const selected = submission?.response ?? null;
  const answered = submission !== null;
  const correct = submission?.correct ?? false;
  const sectionTitle = practice ? "错题巩固" : current.sectionTitle;
  const sectionDescription = practice
    ? "只复习刚才没有掌握的题目"
    : current.sectionDescription;
  const sectionTitles = practice
    ? ["错题巩固"]
    : [...new Set(questions.map((item) => item.sectionTitle))];
  const upcomingSections = new Set(
    questions.slice(index + 1).map((item) => item.sectionTitle),
  );

  function answer(value: string): void {
    submitAnswer({ correct: value === question.answer, response: value });
  }

  function answerExercise(isCorrect: boolean): void {
    submitAnswer({ correct: isCorrect, response: null });
  }

  if (done)
    return (
      <section className="quiz-card result-card kana-result-card">
        <div className="result-icon">
          {result.stars ? (
            <Trophy size={48} weight="regular" />
          ) : (
            <Plant size={48} weight="regular" />
          )}
        </div>
        <span className="eyebrow">
          {practice ? "MISTAKE PRACTICE" : "KANA PRACTICE COMPLETE"}
        </span>
        <h1>
          {practice
            ? "错题复习完成"
            : result.stars
              ? "本轮练习完成！"
              : "已经走完整轮，再巩固一次。"}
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
        <p className="muted">跳过书写或配对出错的题目可在错题中再练。</p>
        {mistakes.length > 0 && (
          <div className="mistake-list">
            <h3>把这些再记一记</h3>
            {mistakes.map(({ question: item }) => (
              <div key={item.id}>
                <strong>{promptFor(item)}</strong>
                <span>{item.explanation}</span>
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
    <section
      className="quiz-card exercise-screen kana-quiz-card"
      data-writing={question.kind === "kana-writing"}
      data-submitted={answered}
    >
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
        <div className="kana-section-steps" aria-label="练习题型">
          {sectionTitles.map((name, sectionIndex) => (
            <span
              key={name}
              className={
                name === sectionTitle
                  ? "is-current"
                  : !upcomingSections.has(name)
                    ? "is-complete"
                    : ""
              }
              aria-current={name === sectionTitle ? "true" : undefined}
            >
              <i>{sectionIndex + 1}</i>
              {name}
            </span>
          ))}
        </div>

        <span className="eyebrow">
          {practice ? "错题巩固" : title} · {subtitle}
        </span>
        <div className="kana-section-heading">
          <h2>{sectionTitle}</h2>
          <p>{sectionDescription}</p>
        </div>
        {question.kind !== "kana-writing" && (
          <div className="exercise-question-heading">
            <h3 className="question-title">{question.hint}</h3>
            <PronunciationButton text={question.speak} />
          </div>
        )}

        {question.kind === "kana-writing" ? (
          <KanaWritingQuestion
            key={question.id}
            question={question}
            disabled={answered}
            onAnswer={answerExercise}
          />
        ) : question.kind === "kana-matching" ? (
          <KanaMatchingQuestion
            key={question.id}
            question={question}
            disabled={answered}
            onAnswer={answerExercise}
          />
        ) : (
          <KanaChoiceQuestion
            question={question}
            selected={selected}
            onSelect={answer}
          />
        )}
      </div>

      {(answered || question.kind !== "kana-writing") && (
        <div className="exercise-footer">
          {answered && (
            <div
              className={`answer-feedback ${correct ? "good" : "retry"}`}
              role="status"
            >
              <strong>
                {correct ? "✓ 完成了！" : `再记一次：${question.answer}`}
              </strong>
              <p>{question.explanation}</p>
              {question.revealText && (
                <p className="kana-word-reveal">{question.revealText}</p>
              )}
            </div>
          )}
          <button className="primary" disabled={!answered} onClick={next}>
            {index + 1 === questions.length ? "查看成绩" : "继续 →"}
          </button>
        </div>
      )}
    </section>
  );
}
