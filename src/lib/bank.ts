// Loads every question: the quizzes the tutor publishes on the lessons site, plus the bank bundled with the app.
// The lessons are kept on the device, so the game still works offline after the first load.
import AsyncStorage from "@react-native-async-storage/async-storage";

import generalKnowledge from "../../bank/general-knowledge.json";
import type { Manifest, ManifestEntry, Question } from "./types";

export const LESSONS_URL = "https://e54sacha.github.io/lessons/";
const CACHE_KEY = "recall/lessons-cache/v1";

export type Bank = {
  questions: Question[];
  /** Subject id → description, from the lessons site */
  subjects: Record<string, string>;
  /** Where the lesson questions came from this time */
  from: "network" | "cache" | "none";
};

type Raw = Record<string, unknown>;

const isString = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

/** Turns one raw quiz question into a Question, or null if it doesn't match the format (it's skipped, not fatal). */
export function normalize(raw: Raw, meta: { lessonId: string; subject: string; topic: string; lessonTitle: string; source?: string }): Question | null {
  if (!isString(raw.id) || !isString(raw.question) || !isString(raw.explanation)) return null;
  const base = {
    id: `${meta.lessonId}#${raw.id}`,
    question: raw.question,
    explanation: raw.explanation,
    figure: isString(raw.figure) ? raw.figure : undefined,
    subject: meta.subject,
    topic: meta.topic,
    lessonTitle: meta.lessonTitle,
    source: meta.source,
  };
  switch (raw.type) {
    case "true_false":
      return typeof raw.answer === "boolean" ? { ...base, type: "true_false", answer: raw.answer } : null;
    case "multiple_choice": {
      const options = raw.options;
      const ok = Array.isArray(options) && options.length >= 2 && options.every(isString) && Number.isInteger(raw.answer) && (raw.answer as number) >= 0 && (raw.answer as number) < options.length;
      return ok ? { ...base, type: "multiple_choice", options: options as string[], answer: raw.answer as number } : null;
    }
    case "fill_blank":
      return isString(raw.answer)
        ? { ...base, type: "fill_blank", answer: raw.answer, accept: Array.isArray(raw.accept) ? raw.accept.filter(isString) : [] }
        : null;
    case "open":
      return isString(raw.answer) ? { ...base, type: "open", answer: raw.answer } : null;
    default:
      return null;
  }
}

/** All questions of one quiz file. */
export function questionsFromQuiz(quiz: Raw, entry: ManifestEntry): Question[] {
  const list = Array.isArray(quiz.questions) ? (quiz.questions as Raw[]) : [];
  const meta = { lessonId: entry.id, subject: entry.subject, topic: entry.topic, lessonTitle: entry.title, source: LESSONS_URL + entry.page };
  return list.map((q) => normalize(q, meta)).filter((q): q is Question => q !== null);
}

type BankFile = { version: number; quizzes: { subject: string; topic: string; title: string; source: string; questions: Raw[] }[] };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * The questions bundled with the app (bank/*.json): written by the generate-questions skill and checked by the
 * question-reviewer subagent. Each one links to its source article, like lesson questions link to their lesson.
 */
export function questionsFromBank(bank: BankFile): Question[] {
  return bank.quizzes.flatMap((quiz) =>
    quiz.questions
      .map((q) =>
        normalize(q, {
          lessonId: `bank/${slug(quiz.subject)}/${slug(quiz.topic)}/${slug(quiz.title)}`,
          subject: quiz.subject,
          topic: quiz.topic,
          lessonTitle: `${quiz.title} (Simple English Wikipedia)`,
          source: quiz.source,
        }),
      )
      .filter((q): q is Question => q !== null),
  );
}

export const BUNDLED_SUBJECTS: Record<string, string> = {
  "general-knowledge": "General knowledge: science, nature, people and places",
};

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.json()) as T;
}

async function fromNetwork(): Promise<{ questions: Question[]; subjects: Record<string, string> }> {
  const manifest = await fetchJson<Manifest>(LESSONS_URL + "quizzes.json");
  // One broken quiz file shouldn't hide all the others.
  const results = await Promise.allSettled(manifest.quizzes.map(async (entry) => questionsFromQuiz(await fetchJson<Raw>(LESSONS_URL + entry.quiz), entry)));
  const questions = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return { questions, subjects: manifest.subjects };
}

/** Lessons from the site (saved for next time) or the saved copy when offline, plus the bundled bank (always there). */
export async function loadLessons(): Promise<Bank> {
  const bundled = questionsFromBank(generalKnowledge as BankFile);
  const lessons = await loadLessonQuestions();
  // The game's own description of its bank wins over the lessons site's one.
  return { ...lessons, questions: [...lessons.questions, ...bundled], subjects: { ...lessons.subjects, ...BUNDLED_SUBJECTS } };
}

async function loadLessonQuestions(): Promise<Bank> {
  try {
    const fresh = await fromNetwork();
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify(fresh)).catch(() => {});
    return { ...fresh, from: "network" };
  } catch {
    try {
      const saved = await AsyncStorage.getItem(CACHE_KEY);
      if (saved) return { ...(JSON.parse(saved) as Omit<Bank, "from">), from: "cache" };
    } catch {
      // storage not available: fall through
    }
    return { questions: [], subjects: {}, from: "none" };
  }
}

/** Topics of a subject with their question counts, sorted by name. */
export function topicsOf(questions: Question[], subject: string): { topic: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const q of questions) if (q.subject === subject) counts.set(q.topic, (counts.get(q.topic) ?? 0) + 1);
  return [...counts].map(([topic, count]) => ({ topic, count })).sort((a, b) => a.topic.localeCompare(b.topic));
}

/** "web-development" → "Web development", "cs" → "CS" */
export function pretty(slug: string): string {
  const special: Record<string, string> = { cs: "CS", "ai-ml": "AI and ML", "claude-code": "Claude Code", devops: "DevOps" };
  return special[slug] ?? slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
}
