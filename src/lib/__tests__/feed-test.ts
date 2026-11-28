import { cardFromSummary, interleave, lessonFacts, sharper, shorten, topicQueue, TOPICS, type FeedCard } from "../feed";
import type { Question } from "../types";

const q = (id: string, explanation: string): Question => ({ id, type: "true_false", answer: true, question: "Q?", explanation, subject: "cs", topic: "t", lessonTitle: "Lesson", source: "https://x/lesson.html" });
const long = (s: string) => `${s} is a fact that is long enough to be worth a whole card in the feed.`;

describe("lesson facts", () => {
  it("keeps one card per explanation, skips the very short ones", () => {
    const cards = lessonFacts([q("a", long("A")), q("b", long("A")), q("c", "Too short."), q("d", long("D"))]);
    expect(cards).toHaveLength(2);
    expect(cards.every((c) => c.kind === "lesson" && c.source === "https://x/lesson.html")).toBe(true);
  });
});

describe("interleave", () => {
  it("puts one Wikipedia card after every two lesson facts", () => {
    const L = (n: number): FeedCard[] => Array.from({ length: n }, (_, i) => ({ kind: "lesson", id: `l${i}`, subject: "cs", topic: "t", title: "T", fact: "F" }));
    const W = (n: number): FeedCard[] => Array.from({ length: n }, (_, i) => ({ kind: "wiki", id: `w${i}`, label: "L", title: "T", text: "X", url: "u" }));
    expect(interleave(L(5), W(2)).map((c) => c.id)).toEqual(["l0", "l1", "w0", "l2", "l3", "w1", "l4"]);
    expect(interleave(L(1), W(3)).map((c) => c.id)).toEqual(["l0", "w0", "w1", "w2"]);
  });
});

describe("general-knowledge topics", () => {
  it("covers many themes, each topic once, in a random order", () => {
    const queue = topicQueue();
    const total = Object.values(TOPICS).flat().length;
    expect(Object.keys(TOPICS).length).toBeGreaterThanOrEqual(10);
    expect(queue).toHaveLength(total);
    expect(new Set(queue.map((t) => t.title)).size).toBe(total);
  });

  it("makes a card only from a real article with a photo and enough text", () => {
    const summary = {
      type: "standard",
      titles: { normalized: "Black hole" },
      extract: "A black hole is a place in space where gravity is so strong that nothing can escape from it, even light. It forms when a big star collapses.",
      thumbnail: { source: "https://upload.wikimedia.org/x/320px-Black_hole.jpg" },
      content_urls: { mobile: { page: "https://simple.m.wikipedia.org/wiki/Black_hole" } },
    };
    expect(cardFromSummary(summary, "Space")).toMatchObject({ kind: "wiki", label: "Space", title: "Black hole", image: "https://upload.wikimedia.org/x/960px-Black_hole.jpg" });
    expect(cardFromSummary({ ...summary, thumbnail: undefined }, "Space")).toBeNull();
    expect(cardFromSummary({ ...summary, type: "disambiguation" }, "Space")).toBeNull();
    expect(cardFromSummary({ ...summary, extract: "Too short." }, "Space")).toBeNull();
  });

  it("keeps whole sentences, up to about one card of text", () => {
    const long = "First sentence here. " + "Another quite long sentence that keeps going for a while. ".repeat(12);
    const short = shorten(long, 120);
    expect(short.startsWith("First sentence here.")).toBe(true);
    expect(short.endsWith(".")).toBe(true);
    expect(short.length).toBeLessThanOrEqual(120);
    expect(shorten("One sentence without an end")).toBe("One sentence without an end");
  });
});

describe("sharper", () => {
  it("asks Wikipedia for a bigger thumbnail, never a smaller one", () => {
    expect(sharper("https://upload.wikimedia.org/a/b/320px-Grand_Ole_Opry.jpg")).toBe("https://upload.wikimedia.org/a/b/960px-Grand_Ole_Opry.jpg");
    expect(sharper("https://upload.wikimedia.org/a/b/1200px-X.jpg")).toBe("https://upload.wikimedia.org/a/b/1200px-X.jpg");
    expect(sharper("https://example.com/photo.jpg")).toBe("https://example.com/photo.jpg");
  });
});
