// The player's progress: Leitner boxes for spaced repetition, XP, the daily streak and mastery per topic.
// Pure functions: the date is always passed in, so tests can move time.
import { addDays } from "./dates";
import type { Question } from "./types";

/**
 * Leitner boxes: a right answer moves the question up one box, a wrong one sends it back to box 1.
 * The higher the box, the longer before it comes back (in days).
 */
export const BOX_INTERVALS = [1, 2, 4, 8, 16] as const; // box 1 … box 5
export const MAX_BOX = BOX_INTERVALS.length;
export const XP_RIGHT = 10;
export const XP_WRONG = 2; // a little XP for trying

export type Card = { box: number; due: string; seen: number; right: number; lastSeen: string };

export type Progress = {
  version: 1;
  /** One card per question id the player has answered */
  cards: Record<string, Card>;
  xp: number;
  streak: { count: number; lastDay: string | null };
  /** The last daily challenge finished (only one bonus per day) */
  daily?: { day: string; score: number; total: number };
  /** XP earned per day ("YYYY-MM-DD" → XP), for the daily goal; only recent days are kept */
  xpByDay?: Record<string, number>;
};

export const DAILY_BONUS = 20;
/** The daily goal shown as the brain filling up: about 5 right answers. */
export const DAILY_XP_GOAL = 50;
const DAYS_KEPT = 60;

/** Adds XP to a day's total, dropping days older than DAYS_KEPT so the saved data stays small. */
function addDayXp(byDay: Record<string, number> | undefined, day: string, xp: number): Record<string, number> {
  const next = { ...byDay, [day]: (byDay?.[day] ?? 0) + xp };
  const oldest = addDays(day, -DAYS_KEPT);
  for (const d of Object.keys(next)) if (d < oldest) delete next[d];
  return next;
}

/** XP earned on a given day. */
export const xpOn = (progress: Progress, day: string) => progress.xpByDay?.[day] ?? 0;

/** Records a finished daily challenge; the bonus XP is only given the first time each day. */
export function recordDaily(progress: Progress, day: string, score: number, total: number): Progress {
  if (progress.daily?.day === day) return progress;
  return { ...progress, xp: progress.xp + DAILY_BONUS, xpByDay: addDayXp(progress.xpByDay, day, DAILY_BONUS), daily: { day, score, total } };
}

export const dailyDone = (progress: Progress, today: string) => progress.daily?.day === today;

export const emptyProgress = (): Progress => ({ version: 1, cards: {}, xp: 0, streak: { count: 0, lastDay: null } });

/** Records one answer on `today`: moves the card between boxes, adds XP and updates the streak. */
export function recordAnswer(progress: Progress, questionId: string, right: boolean, today: string): Progress {
  const old = progress.cards[questionId];
  const box = right ? Math.min((old?.box ?? 1) + 1, MAX_BOX) : 1;
  // A wrong answer comes back tomorrow; a right one waits as long as its new box says.
  const due = addDays(today, right ? BOX_INTERVALS[box - 1] : 1);
  const card: Card = { box, due, seen: (old?.seen ?? 0) + 1, right: (old?.right ?? 0) + (right ? 1 : 0), lastSeen: today };

  const { count, lastDay } = progress.streak;
  const streak =
    lastDay === today ? progress.streak : { count: lastDay === addDays(today, -1) ? count + 1 : 1, lastDay: today };

  const gained = right ? XP_RIGHT : XP_WRONG;
  return { ...progress, cards: { ...progress.cards, [questionId]: card }, xp: progress.xp + gained, xpByDay: addDayXp(progress.xpByDay, today, gained), streak };
}

/** The streak to show: it's lost once a whole day passes without playing. */
export function currentStreak(progress: Progress, today: string): number {
  const { count, lastDay } = progress.streak;
  return lastDay === today || lastDay === addDays(today, -1) ? count : 0;
}

/** Has the player already played today (so the streak is safe)? */
export const playedToday = (progress: Progress, today: string) => progress.streak.lastDay === today;

/** Questions already seen whose review date has come. */
export function dueQuestions(questions: Question[], progress: Progress, today: string): Question[] {
  return questions.filter((q) => {
    const card = progress.cards[q.id];
    return card !== undefined && card.due <= today;
  });
}

/**
 * Mastery of a group of questions, 0 to 1: unseen questions count as 0, box 5 counts as 1.
 * So answering a topic once doesn't make it "mastered"; coming back over days does.
 */
export function mastery(questions: Question[], progress: Progress): number {
  if (questions.length === 0) return 0;
  const total = questions.reduce((sum, q) => {
    const card = progress.cards[q.id];
    return sum + (card ? card.box / MAX_BOX : 0);
  }, 0);
  return total / questions.length;
}

export type TopicStat = { subject: string; topic: string; mastery: number; seen: number; total: number };

/** Mastery per topic, for every topic with questions. */
export function topicStats(questions: Question[], progress: Progress): TopicStat[] {
  const groups = new Map<string, Question[]>();
  for (const q of questions) {
    const key = `${q.subject}/${q.topic}`;
    groups.set(key, [...(groups.get(key) ?? []), q]);
  }
  return [...groups.values()].map((qs) => ({
    subject: qs[0].subject,
    topic: qs[0].topic,
    mastery: mastery(qs, progress),
    seen: qs.filter((q) => progress.cards[q.id]).length,
    total: qs.length,
  }));
}

/** The weakest topics among the ones already played: lowest share of right answers, then lowest mastery. */
export function weakestTopics(questions: Question[], progress: Progress, limit = 3): (TopicStat & { accuracy: number })[] {
  return topicStats(questions, progress)
    .filter((t) => t.seen > 0)
    .map((t) => {
      const cards = questions.filter((q) => q.subject === t.subject && q.topic === t.topic).map((q) => progress.cards[q.id]).filter(Boolean);
      const seen = cards.reduce((s, c) => s + c.seen, 0);
      const right = cards.reduce((s, c) => s + c.right, 0);
      return { ...t, accuracy: seen ? right / seen : 0 };
    })
    .sort((a, b) => a.accuracy - b.accuracy || a.mastery - b.mastery)
    .slice(0, limit);
}

/** Reads saved progress, falling back to an empty one if it's missing or from an unknown version. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return emptyProgress();
  try {
    const p = JSON.parse(raw) as Progress;
    return p?.version === 1 && p.cards && typeof p.xp === "number" && p.streak ? p : emptyProgress();
  } catch {
    return emptyProgress();
  }
}
