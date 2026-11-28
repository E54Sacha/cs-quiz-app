import { addDays } from "../dates";
import { BOX_INTERVALS, currentStreak, dueQuestions, emptyProgress, mastery, parseProgress, playedToday, recordAnswer, weakestTopics, XP_RIGHT, XP_WRONG } from "../progress";
import type { Question } from "../types";

const q = (id: string, topic = "networking"): Question => ({ id, type: "true_false", answer: true, question: "Q?", explanation: "E", subject: "cs", topic, lessonTitle: "L" });
const DAY = "2026-11-28";

describe("Leitner boxes", () => {
  it("a missed question comes back the next day", () => {
    const p = recordAnswer(emptyProgress(), "a", false, DAY);
    expect(p.cards.a).toMatchObject({ box: 1, due: "2026-11-29" });
    expect(dueQuestions([q("a")], p, DAY)).toEqual([]); // not today
    expect(dueQuestions([q("a")], p, addDays(DAY, 1)).map((x) => x.id)).toEqual(["a"]); // tomorrow: in the review
  });

  it("a known question moves up a box and waits longer each time", () => {
    let p = recordAnswer(emptyProgress(), "a", true, DAY);
    expect(p.cards.a).toMatchObject({ box: 2, due: addDays(DAY, BOX_INTERVALS[1]) });
    p = recordAnswer(p, "a", true, p.cards.a.due);
    expect(p.cards.a.box).toBe(3);
    expect(p.cards.a.due).toBe(addDays(addDays(DAY, 2), BOX_INTERVALS[2]));
  });

  it("caps at the last box, and a miss sends it back to box 1", () => {
    let p = emptyProgress();
    for (let i = 0; i < 8; i++) p = recordAnswer(p, "a", true, addDays(DAY, i * 20));
    expect(p.cards.a.box).toBe(5);
    p = recordAnswer(p, "a", false, addDays(DAY, 200));
    expect(p.cards.a).toMatchObject({ box: 1, seen: 9, right: 8 });
  });
});

describe("XP and streak", () => {
  it("gives XP for right answers and a little for trying", () => {
    let p = recordAnswer(emptyProgress(), "a", true, DAY);
    p = recordAnswer(p, "b", false, DAY);
    expect(p.xp).toBe(XP_RIGHT + XP_WRONG);
  });

  it("counts days in a row, once per day", () => {
    let p = recordAnswer(emptyProgress(), "a", true, DAY);
    p = recordAnswer(p, "b", true, DAY); // same day: still 1
    expect(currentStreak(p, DAY)).toBe(1);
    p = recordAnswer(p, "c", true, addDays(DAY, 1));
    p = recordAnswer(p, "d", true, addDays(DAY, 2));
    expect(currentStreak(p, addDays(DAY, 2))).toBe(3);
    expect(playedToday(p, addDays(DAY, 2))).toBe(true);
  });

  it("keeps the streak until a whole day is missed, then starts again", () => {
    let p = recordAnswer(emptyProgress(), "a", true, DAY);
    p = recordAnswer(p, "b", true, addDays(DAY, 1));
    expect(currentStreak(p, addDays(DAY, 2))).toBe(2); // not played yet today: still alive
    expect(playedToday(p, addDays(DAY, 2))).toBe(false);
    expect(currentStreak(p, addDays(DAY, 3))).toBe(0); // a whole day missed
    p = recordAnswer(p, "c", true, addDays(DAY, 3));
    expect(currentStreak(p, addDays(DAY, 3))).toBe(1);
  });
});

describe("mastery and weakest topics", () => {
  const qs = [q("n1"), q("n2"), q("d1", "databases"), q("d2", "databases")];

  it("counts unseen questions as 0 and box 5 as 1", () => {
    expect(mastery(qs, emptyProgress())).toBe(0);
    let p = emptyProgress();
    for (let i = 0; i < 6; i++) p = recordAnswer(p, "n1", true, addDays(DAY, i * 20));
    expect(mastery([q("n1"), q("n2")], p)).toBeCloseTo(0.5);
  });

  it("lists played topics, worst accuracy first", () => {
    let p = recordAnswer(emptyProgress(), "n1", true, DAY);
    p = recordAnswer(p, "d1", false, DAY);
    p = recordAnswer(p, "d2", true, DAY);
    const weak = weakestTopics(qs, p);
    expect(weak.map((t) => t.topic)).toEqual(["databases", "networking"]);
    expect(weak[0].accuracy).toBeCloseTo(0.5);
  });
});

describe("saved progress", () => {
  it("survives a save and reload, and ignores broken data", () => {
    const p = recordAnswer(emptyProgress(), "a", true, DAY);
    expect(parseProgress(JSON.stringify(p))).toEqual(p);
    expect(parseProgress(null)).toEqual(emptyProgress());
    expect(parseProgress("{not json")).toEqual(emptyProgress());
    expect(parseProgress(JSON.stringify({ version: 9 }))).toEqual(emptyProgress());
  });
});
