import { useState } from "react";
import { Sparkle, LockSimple, Check } from "@phosphor-icons/react";
import {
  kana,
  kanaWords,
  katakanaOrigins,
  levelsFor,
  type Level,
  type Script,
} from "../data/kana";
import { dictationWords } from "../data/dictationWords";
import PronunciationButton from "../../../components/PronunciationButton";
import type { QuizResult } from "../../../lib/quiz";
import { useBack } from "../../../lib/back";
import { pressFeedback } from "../../../lib/pressFeedback";
import type { KanaCardTarget } from "../../../data/knowledgeCards";
import KanaDictation from "../components/KanaDictation";
import KanaChart from "../components/KanaChart";
import KanaQuizSession from "../components/KanaQuizSession";
import { generateKanaExercises } from "../domain/KanaExerciseGenerator";
import { wordFitsLevel } from "../domain/kanaLevelContent";
import { isKanaLevelUnlocked } from "../domain/progression";

export default function Kana({
  initialTarget,
  activity,
  results,
  finish,
}: {
  initialTarget?: KanaCardTarget | null;
  activity: () => void;
  results: Record<string, QuizResult>;
  finish: (id: string, result: QuizResult) => void;
}) {
  const [script, setScript] = useState<Script>(
    initialTarget?.script ?? "hiragana",
  );
  const [view, setView] = useState<"path" | "chart">("path");
  const [dictating, setDictating] = useState(false);
  const [selected, setSelected] = useState<Level | null>(() =>
    initialTarget
      ? (levelsFor(initialTarget.script).find(
          (level) => level.id === initialTarget.levelId,
        ) ?? null)
      : null,
  );
  const [started, setStarted] = useState(false);
  const levels = levelsFor(script);
  const completed = levels.filter(
    (level) => results[level.id]?.stars > 0,
  ).length;
  useBack(selected && started ? 3 : selected || dictating ? 2 : 0, () => {
    if (started) setStarted(false);
    else if (dictating) setDictating(false);
    else setSelected(null);
  });
  if (dictating)
    return (
      <KanaDictation
        script={script}
        onComplete={activity}
        onExit={() => setDictating(false)}
      />
    );
  if (selected && started)
    return (
      <KanaQuizSession
        key={selected.id}
        title={selected.title}
        subtitle={script === "hiragana" ? "平假名" : "片假名"}
        rebuild={() => generateKanaExercises(selected)}
        finish={(result) => finish(selected.id, result)}
        exit={() => {
          setSelected(null);
          setStarted(false);
        }}
      />
    );
  if (selected)
    return (
      <section className="quiz-card lesson-intro">
        <button className="link" onClick={() => setSelected(null)}>
          ← 返回地图
        </button>
        <span className="lesson-symbol">
          {script === "hiragana" ? "あ" : "ア"}
        </span>
        <h1>{selected.title}</h1>
        <p className="muted">
          先认识这一关的内容，再完成{selected.kind === "word" ? " 10 " : " 15 "}
          道练习。不同题型会穿插出现。
        </p>
        <div
          className={
            selected.kind === "word"
              ? "word-preview-grid"
              : script === "katakana"
                ? "kana-story-grid"
                : "kana-grid"
          }
        >
          {selected.kind === "word"
            ? kanaWords
                .filter((w) => w.script === script)
                .slice(0, 10)
                .map((w) => (
                  <PronunciationButton
                    className="word-preview"
                    key={w.text}
                    text={w.text}
                  >
                    <ruby lang="ja">
                      {w.text}
                      <rt>{w.romaji}</rt>
                    </ruby>
                    <span>{w.meaning}</span>
                  </PronunciationButton>
                ))
            : kana
                .filter((k) => selected.rows.includes(k.row))
                .map((k) => {
                  const origin =
                    script === "katakana"
                      ? katakanaOrigins[k[script]]
                      : undefined;
                  const preferred = dictationWords[k.hiragana]?.[1][0];
                  const examples = kanaWords.filter(
                    (word) =>
                      word.script === "katakana" &&
                      word.text.includes(k.katakana) &&
                      wordFitsLevel(selected, word.text),
                  );
                  const example =
                    script === "katakana"
                      ? (examples.find((word) => word.text === preferred) ??
                        examples[0])
                      : undefined;
                  return script === "katakana" ? (
                    <div className="kana-story" key={k.hiragana}>
                      <PronunciationButton
                        className="kana-story-glyph"
                        text={k[script]}
                      >
                        {k[script]}
                        <small>{k.reading}</small>
                      </PronunciationButton>
                      <div className="kana-story-body">
                        {origin && (
                          <>
                            <strong>源自「{origin.source}」</strong>
                            <p>{origin.story}</p>
                          </>
                        )}
                        {example && (
                          <PronunciationButton
                            className="kana-story-word"
                            text={example.text}
                          >
                            <span lang="ja">{example.text}</span>{" "}
                            {example.meaning}
                          </PronunciationButton>
                        )}
                      </div>
                    </div>
                  ) : (
                    <PronunciationButton
                      className="kana"
                      key={k.hiragana}
                      text={k[script]}
                    >
                      {k[script]}
                      <small>{k.reading}</small>
                    </PronunciationButton>
                  );
                })}
        </div>
        <p className="notice">
          {selected.kind === "word"
            ? "注音使用罗马音。长音符号 ō / ī 表示多读一拍；外来语常用片假名书写。"
            : script === "katakana"
              ? "练习分为听音辨字、看字辨音、动手书写、配对连线和词语应用。先读一读每个字的起源故事，再开始挑战。"
              : "练习分为听音辨字、看字辨音、动手书写、配对连线和词语应用。点击卡片可听发音。"}
          　答对 {selected.kind === "word" ? "8" : "12"} 题即可过关。
        </p>
        <button
          className="primary"
          onClick={() => {
            setStarted(true);
            activity();
          }}
        >
          准备好了，开始挑战 →
        </button>
      </section>
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">SMALL STEPS, REAL PROGRESS</span>
          <h1>从五十音，开启冒险。</h1>
          <p className="muted">
            认一个音，闯一小关。假名关十五题，词语关十题，慢慢学会。
          </p>
        </div>
        <div className="completion-chip">
          {completed} / {levels.length} 关已完成
        </div>
      </div>
      <div className="toolbar">
        <div className="segmented" aria-label="假名种类">
          <button
            className={script === "hiragana" ? "selected" : ""}
            onClick={() => setScript("hiragana")}
          >
            あ 平假名
          </button>
          <button
            className={script === "katakana" ? "selected" : ""}
            onClick={() => setScript("katakana")}
          >
            ア 片假名
          </button>
        </div>
        <div className="segmented">
          <button
            className={view === "path" ? "selected" : ""}
            onClick={() => setView("path")}
          >
            闯关练习
          </button>
          <button
            className={view === "chart" ? "selected" : ""}
            onClick={() => setView("chart")}
          >
            假名表
          </button>
          <button onClick={() => setDictating(true)}>听音默写</button>
        </div>
      </div>
      {view === "path" ? (
        <>
          <div className="path-summary">
            <span>
              <Sparkle size={22} weight="regular" />
            </span>
            <div>
              <strong>
                {script === "hiragana" ? "平假名" : "片假名"}基础之旅
              </strong>
              <p>
                {levels.length - 1} 关读音练习 + 1 关词语理解 · 80%
                正确率解锁下一关
              </p>
            </div>
          </div>
          <div className="level-grid">
            {levels.map((level, index) => {
              const unlocked = isKanaLevelUnlocked(index, levels, results);
              const result = results[level.id];
              return (
                <button
                  {...pressFeedback}
                  className={`level-card ${result?.stars ? "completed" : unlocked ? "available" : "locked"}`}
                  key={level.id}
                  disabled={!unlocked}
                  onClick={() => setSelected(level)}
                >
                  <div className="level-top">
                    <span className="level-number">
                      {result?.stars ? (
                        <Check size={18} weight="regular" />
                      ) : unlocked ? (
                        String(index + 1).padStart(2, "0")
                      ) : (
                        <LockSimple size={18} weight="regular" />
                      )}
                    </span>
                    <span className="level-state">
                      {result?.stars
                        ? "已通关"
                        : unlocked
                          ? "可以挑战"
                          : "完成上一关解锁"}
                    </span>
                  </div>
                  <h3>{level.title}</h3>
                  <p>{level.subtitle}</p>
                  <div className="level-bottom">
                    <span
                      className="stars"
                      aria-label={`${result?.stars ?? 0}颗星`}
                    >
                      {"★".repeat(result?.stars ?? 0)}
                      {"☆".repeat(3 - (result?.stars ?? 0))}
                    </span>
                    <span>
                      {result
                        ? `${result.correct}/${result.total}`
                        : level.kind === "word"
                          ? "10 题"
                          : "15 题"}
                      　→
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <section className="panel kana-chart-panel">
          <div className="section-head">
            <h2>{script === "hiragana" ? "平假名表" : "片假名表"}</h2>
            <span className="muted">点击听发音</span>
          </div>
          <KanaChart script={script} onPlay={activity} />
          <p className="notice">
            を 作助词通常读 o；ん 是鼻音。じ / ぢ 通常同读 ji，ず / づ 通常同读
            zu。小写 っ / ッ 表示停顿一拍。拗音如 きゃ / キャ 用小写 ゃ / ャ
            组合。本轮闯关覆盖清音、浊音和半浊音。
          </p>
        </section>
      )}
    </>
  );
}
