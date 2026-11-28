import { DAILY_BONUS, dailyDone, emptyProgress, recordDaily } from "../progress";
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
