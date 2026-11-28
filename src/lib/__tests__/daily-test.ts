import { DAILY_BONUS, DAILY_XP_GOAL, dailyDone, emptyProgress, recordAnswer, recordDaily, XP_RIGHT, XP_WRONG, xpOn } from "../progress";
import { seededRandom } from "../random";
import { buildDaily, buildShuffle } from "../session";
import type { Question } from "../types";

const qs: Question[] = Array.from({ length: 40 }, (_, i) => ({
  id: `cs/x/y#q${i}`,
  type: "true_false",
  answer: true,
  question: `Q${i}`,
  explanation: "E",
  subject: i % 2 ? "cs" : "maths",
  topic: "t",
  lessonTitle: "L",
}));

describe("seeded random", () => {
  it("gives the same sequence for the same seed, a different one otherwise", () => {
    const a = seededRandom("2026-11-28");
    const b = seededRandom("2026-11-28");
    const c = seededRandom("2026-11-29");
    const seqA = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(seqA);
    expect([c(), c(), c()]).not.toEqual(seqA);
    expect(seqA.every((x) => x >= 0 && x < 1)).toBe(true);
  });
});

describe("daily challenge", () => {
  it("is the same 10 questions all day, whatever order they were loaded in", () => {
    const morning = buildDaily(qs, "2026-11-28").map((q) => q.id);
    const evening = buildDaily([...qs].reverse(), "2026-11-28").map((q) => q.id);
    expect(morning).toHaveLength(10);
    expect(evening).toEqual(morning);
    expect(buildDaily(qs, "2026-11-29").map((q) => q.id)).not.toEqual(morning);
  });

  it("gives the bonus once per day", () => {
    let p = recordDaily(emptyProgress(), "2026-11-28", 7, 10);
    expect(p.xp).toBe(DAILY_BONUS);
    expect(dailyDone(p, "2026-11-28")).toBe(true);
    p = recordDaily(p, "2026-11-28", 10, 10); // played again the same day: no second bonus
    expect(p.xp).toBe(DAILY_BONUS);
    expect(dailyDone(p, "2026-11-29")).toBe(false);
    p = recordDaily(p, "2026-11-29", 5, 10);
    expect(p.xp).toBe(2 * DAILY_BONUS);
  });
});

describe("shuffle", () => {
  it("mixes 10 different questions from every subject", () => {
    const s = buildShuffle(qs, seededRandom(1));
    expect(new Set(s.map((q) => q.id)).size).toBe(10);
    expect(new Set(s.map((q) => q.subject)).size).toBe(2);
  });
});

describe("daily XP goal", () => {
  it("adds up today's XP from answers and the daily bonus, separately for each day", () => {
    let p = recordAnswer(emptyProgress(), "a", true, "2026-11-28");
    p = recordAnswer(p, "b", false, "2026-11-28");
    p = recordDaily(p, "2026-11-28", 1, 2);
    expect(xpOn(p, "2026-11-28")).toBe(XP_RIGHT + XP_WRONG + DAILY_BONUS);
    expect(xpOn(p, "2026-11-29")).toBe(0); // a new day starts empty
    p = recordAnswer(p, "c", true, "2026-11-29");
    expect(xpOn(p, "2026-11-29")).toBe(XP_RIGHT);
    expect(DAILY_XP_GOAL).toBeGreaterThan(XP_RIGHT);
  });

  it("only keeps recent days", () => {
    let p = recordAnswer(emptyProgress(), "a", true, "2026-01-01");
    p = recordAnswer(p, "b", true, "2026-11-28");
    expect(Object.keys(p.xpByDay ?? {})).toEqual(["2026-11-28"]);
  });
});
