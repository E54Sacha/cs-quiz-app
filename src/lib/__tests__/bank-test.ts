import { normalize, pretty, questionsFromBank, questionsFromQuiz, topicsOf } from "../bank";
import { emptyProgress, recordAnswer } from "../progress";
import { buildReview, buildSession, isRight, shuffle } from "../session";

const meta = { lessonId: "cs/networking/tcp", subject: "cs", topic: "networking", lessonTitle: "TCP" };
const entry = { id: "cs/networking/tcp", title: "TCP", subject: "cs", topic: "networking", questions: 3, quiz: "cs/networking/tcp.quiz.json", page: "cs/networking/tcp.html" };

describe("normalize", () => {
  it("keeps valid questions of every type, with a unique id", () => {
    expect(normalize({ id: "q1", type: "true_false", question: "Q?", answer: true, explanation: "E" }, meta)).toMatchObject({ id: "cs/networking/tcp#q1", type: "true_false", answer: true });
    expect(normalize({ id: "q2", type: "multiple_choice", question: "Q?", options: ["a", "b", "c", "d"], answer: 2, explanation: "E" }, meta)).toMatchObject({ answer: 2 });
    expect(normalize({ id: "q3", type: "fill_blank", question: "A _____", answer: "x", accept: ["X", 3], explanation: "E" }, meta)).toMatchObject({ accept: ["X"] });
    expect(normalize({ id: "q4", type: "open", question: "Why?", answer: "Because", explanation: "E" }, meta)).toMatchObject({ type: "open" });
  });

  it("skips questions that don't match the format instead of crashing", () => {
    expect(normalize({ id: "q1", type: "true_false", question: "Q?", answer: "yes", explanation: "E" }, meta)).toBeNull();
    expect(normalize({ id: "q2", type: "multiple_choice", question: "Q?", options: ["a", "b"], answer: 5, explanation: "E" }, meta)).toBeNull();
    expect(normalize({ id: "q3", type: "matching", question: "Q?", answer: 1, explanation: "E" }, meta)).toBeNull();
    expect(normalize({ type: "open", question: "Q?", answer: "A", explanation: "E" }, meta)).toBeNull();
  });
});

describe("questionsFromQuiz", () => {
  it("adds subject, topic, lesson title and a link to the lesson", () => {
    const qs = questionsFromQuiz({ questions: [{ id: "q1", type: "true_false", question: "Q?", answer: false, explanation: "E" }, { bad: true }] }, entry);
    expect(qs).toHaveLength(1);
    expect(qs[0]).toMatchObject({ subject: "cs", topic: "networking", lessonTitle: "TCP", source: "https://e54sacha.github.io/lessons/cs/networking/tcp.html" });
  });
});

describe("sessions", () => {
  const qs = questionsFromQuiz(
    {
      questions: [
        ...Array.from({ length: 12 }, (_, i) => ({ id: `q${i + 1}`, type: "true_false", question: `Q${i}`, answer: i % 2 === 0, explanation: "E" })),
        { id: "q20", type: "open", question: "Why?", answer: "A", explanation: "E" },
      ],
    },
    entry,
  );

  const today = "2026-11-28";

  it("takes at most 10 questions of the topic, all different", () => {
    const s = buildSession(qs, "cs", "networking", emptyProgress(), today);
    expect(s).toHaveLength(10);
    expect(new Set(s.map((q) => q.id)).size).toBe(10);
    expect(buildSession(qs, "cs", "databases", emptyProgress(), today)).toEqual([]);
  });

  it("puts questions due for review first, then new ones", () => {
    let p = recordAnswer(emptyProgress(), qs[0].id, false, "2026-11-27"); // missed yesterday: due today
    p = recordAnswer(p, qs[1].id, true, "2026-11-27"); // known: due in 2 days
    const s = buildSession(qs, "cs", "networking", p, today);
    expect(s[0].id).toBe(qs[0].id);
    expect(s.map((q) => q.id)).not.toContain(qs[1].id); // 11 new questions fill the other 9 places first
  });

  it("review takes only the due questions, from every topic", () => {
    const p = recordAnswer(emptyProgress(), qs[3].id, false, "2026-11-27");
    expect(buildReview(qs, p, today).map((q) => q.id)).toEqual([qs[3].id]);
    expect(buildReview(qs, emptyProgress(), today)).toEqual([]);
  });

  it("checks true/false and multiple choice answers", () => {
    expect(isRight(qs[0], true)).toBe(true);
    expect(isRight(qs[0], false)).toBe(false);
  });

  it("shuffles without losing or duplicating items", () => {
    const out = shuffle([1, 2, 3, 4, 5], () => 0.3);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("counts topics and prettifies names", () => {
    expect(topicsOf(qs, "cs")).toEqual([{ topic: "networking", count: 13 }]);
    expect(pretty("web-development")).toBe("Web development");
    expect(pretty("cs")).toBe("CS");
  });
});

describe("bundled bank", () => {
  it("turns bank quizzes into questions linked to their source article", () => {
    const qs = questionsFromBank({
      version: 1,
      quizzes: [
        {
          subject: "general-knowledge",
          topic: "Space",
          title: "Black hole",
          source: "https://simple.wikipedia.org/wiki/Black_hole",
          questions: [
            { id: "q1", type: "true_false", question: "Can light escape a black hole?", answer: false, explanation: "Nothing escapes, not even light." },
            { id: "q2", type: "true_false", question: "Broken", answer: "yes", explanation: "E" },
          ],
        },
      ],
    });
    expect(qs).toHaveLength(1); // the broken one is skipped
    expect(qs[0]).toMatchObject({ id: "bank/general-knowledge/space/black-hole#q1", subject: "general-knowledge", topic: "Space", source: "https://simple.wikipedia.org/wiki/Black_hole" });
  });
});
