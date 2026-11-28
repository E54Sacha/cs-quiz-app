import type { FeedCard } from "../feed";
import { guessQuestion, maskTitle, topicName } from "../gk";
import { seededRandom } from "../random";
import { isRight } from "../session";

const card = (title: string, text: string, slug = title.replace(/ /g, "_"), label = "Space"): Extract<FeedCard, { kind: "wiki" }> => ({
  kind: "wiki",
  id: `wiki:${title}`,
  label,
  title,
  text,
  url: `https://simple.m.wikipedia.org/wiki/${slug}`,
  slug,
});

describe("hiding the name", () => {
  it("hides the full title and its words, plurals and possessives too, whatever the case", () => {
    expect(maskTitle("A black hole is a place where gravity is strong. Black holes form from stars.", "Black hole")).toBe(
      "A ____ is a place where gravity is strong. ____ form from stars.",
    );
    expect(maskTitle("Saturn's rings are made of ice. Saturn is big.", "Saturn")).toBe("____ rings are made of ice. ____ is big.");
    expect(maskTitle("Penguins cannot fly.", "Penguin")).toBe("____ cannot fly.");
  });

  it("doesn't touch words that only contain the name", () => {
    expect(maskTitle("Antarctica is cold. An ant is small.", "Ant")).toBe("Antarctica is cold. An ____ is small.");
  });
});

describe("guess-what-it-is questions", () => {
  it("offers the right topic among 3 others of the same theme", () => {
    const q = guessQuestion(card("Black hole", "A black hole is a place in space where gravity is so strong that nothing can escape."), seededRandom(3));
    expect(q).not.toBeNull();
    if (q?.type !== "multiple_choice") throw new Error("expected a multiple choice question");
    expect(q.question.startsWith("A ____ is a place")).toBe(true);
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options).size).toBe(4);
    expect(q.options[q.answer]).toBe("Black hole");
    expect(isRight(q, q.answer)).toBe(true);
    expect(q.subject).toBe("general-knowledge");
    expect(q.topic).toBe("Space");
    expect(q.source).toContain("Black_hole");
  });

  it("skips a card whose text never names the topic (nothing to guess)", () => {
    expect(guessQuestion(card("Killer whale", "Orcas live in pods.", "Orca", "Ocean life"))).toBeNull();
  });

  it("never offers the same topic twice under its page name", () => {
    const q = guessQuestion(card("Killer whale", "Killer whales are the largest dolphins.", "Orca", "Ocean life"), seededRandom(1));
    if (q?.type !== "multiple_choice") throw new Error("expected a multiple choice question");
    expect(q.options).not.toContain("Orca");
    expect(topicName("Blue_whale")).toBe("Blue whale");
  });
});
