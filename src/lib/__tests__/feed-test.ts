import { interleave, lessonFacts, sharper, wikiCardsFromFeatured, type FeedCard } from "../feed";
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

describe("Wikipedia featured feed", () => {
  it("keeps only items with a picture and a link", () => {
    const page = (title: string, thumb = true) => ({
      titles: { normalized: title },
      extract: `${title} extract`,
      thumbnail: thumb ? { source: `https://img/${title}.jpg` } : undefined,
      content_urls: { mobile: { page: `https://wiki/${title}` } },
    });
    const cards = wikiCardsFromFeatured(
      {
        tfa: page("Featured"),
        image: { title: "File:Nice_view.jpg", description: { text: "A <b>nice</b> view" }, thumbnail: { source: "https://img/view.jpg" }, file_page: "https://wiki/file" },
        onthisday: [
          { text: "Something happened.", year: 1905, pages: [page("No picture", false), page("Event")] },
          { text: "Nothing to show.", year: 1999, pages: [page("Bare", false)] },
        ],
      },
      "2026-11-28",
    );
    expect(cards.map((c) => (c.kind === "wiki" ? c.label : ""))).toEqual(["Today's featured article", "Picture of the day", "On this day in 1905"]);
    expect(cards[1]).toMatchObject({ title: "Nice view", text: "A nice view" });
    expect(cards[2]).toMatchObject({ title: "Event", url: "https://wiki/Event" });
  });
});

describe("sharper", () => {
  it("asks Wikipedia for a bigger thumbnail, never a smaller one", () => {
    expect(sharper("https://upload.wikimedia.org/a/b/320px-Grand_Ole_Opry.jpg")).toBe("https://upload.wikimedia.org/a/b/960px-Grand_Ole_Opry.jpg");
    expect(sharper("https://upload.wikimedia.org/a/b/1200px-X.jpg")).toBe("https://upload.wikimedia.org/a/b/1200px-X.jpg");
    expect(sharper("https://example.com/photo.jpg")).toBe("https://example.com/photo.jpg");
  });
});
