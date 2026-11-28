import type { Question, QuestionType } from "./types";

/** The question types playable today (fill in the blank and flashcards arrive on Day 2). */
export const PLAYABLE: QuestionType[] = ["true_false", "multiple_choice"];
export const SESSION_SIZE = 10;

/** Fisher–Yates shuffle, with an injectable random function so tests are repeatable. */
export function shuffle<T>(items: T[], random = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Up to SESSION_SIZE playable questions of one topic, in random order. */
export function buildSession(questions: Question[], subject: string, topic: string, random = Math.random): Question[] {
  const pool = questions.filter((q) => q.subject === subject && q.topic === topic && PLAYABLE.includes(q.type));
  return shuffle(pool, random).slice(0, SESSION_SIZE);
}

/** Is this answer right? (true/false: the boolean; multiple choice: the option index) */
export function isRight(question: Question, answer: boolean | number): boolean {
  if (question.type === "true_false" || question.type === "multiple_choice") return question.answer === answer;
  return false;
}
