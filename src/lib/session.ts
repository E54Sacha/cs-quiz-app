import { checkFillBlank } from "./answers";
import { dueQuestions, type Progress } from "./progress";
import type { Question } from "./types";

export const SESSION_SIZE = 10;
export const REVIEW_SIZE = 20;

/**
 * What the player gave: true/false → boolean, 4 choices → option index, fill in the blank → the typed text,
 * flashcard (open question) → true if they say they knew it.
 */
export type Answer = boolean | number | string;

/** Fisher–Yates shuffle, with an injectable random function so tests are repeatable. */
export function shuffle<T>(items: T[], random = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Up to SESSION_SIZE questions of one topic: the ones due for review first, then new ones,
 * then the rest, each group in random order.
 */
export function buildSession(questions: Question[], subject: string, topic: string, progress: Progress, today: string, random = Math.random): Question[] {
  const pool = questions.filter((q) => q.subject === subject && q.topic === topic);
  const due = new Set(dueQuestions(pool, progress, today).map((q) => q.id));
  const groups = [
    pool.filter((q) => due.has(q.id)),
    pool.filter((q) => !progress.cards[q.id]),
    pool.filter((q) => progress.cards[q.id] && !due.has(q.id)),
  ];
  return groups.flatMap((g) => shuffle(g, random)).slice(0, SESSION_SIZE);
}

/** Today's review: every question due, from all subjects, in random order (up to REVIEW_SIZE). */
export function buildReview(questions: Question[], progress: Progress, today: string, random = Math.random): Question[] {
  return shuffle(dueQuestions(questions, progress, today), random).slice(0, REVIEW_SIZE);
}

export function isRight(question: Question, answer: Answer): boolean {
  switch (question.type) {
    case "true_false":
    case "multiple_choice":
      return question.answer === answer;
    case "fill_blank":
      return typeof answer === "string" && checkFillBlank(answer, question.answer, question.accept);
    case "open":
      return answer === true;
  }
}
