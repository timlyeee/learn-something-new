import { allCourseCards, courses, words } from "../data/content";
import { kana, kanaWords } from "../features/kana/data/kana";
import { courseCardSpeech, courseDialogueSpeech } from "./courses";
import { questionsFromCards } from "./quiz";

export function builtInPronunciation(): string[] {
  const courseClips = courses.flatMap((course) => [
    ...courseDialogueSpeech(course.dialogue),
    ...course.cards.map(courseCardSpeech),
    ...questionsFromCards(course.cards, allCourseCards, () => 0).map(
      (question) => question.speak,
    ),
  ]);
  return [
    ...new Set([
      ...kana.flatMap(({ hiragana, katakana }) => [hiragana, katakana]),
      ...kanaWords.map((word) => word.text),
      ...words.map((word) => word.text),
      ...courseClips,
    ]),
  ];
}
