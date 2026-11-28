// The "Discover" feed: short facts to scroll through, from the lessons and from Wikipedia.
import { shuffle } from "./session";
import type { Question } from "./types";

export type FeedCard =
  | { kind: "lesson"; id: string; subject: string; topic: string; title: string; fact: string; figure?: string; source?: string }
  | { kind: "wiki"; id: string; label: string; title: string; text: string; image?: string; url: string };

/** "Did you know?" cards: the explanations of the lesson questions are short, true facts. One per explanation. */
export function lessonFacts(questions: Question[], random = Math.random): FeedCard[] {
  const seen = new Set<string>();
  const cards: FeedCard[] = [];
  for (const q of questions) {
    const fact = q.explanation.trim();
    if (fact.length < 60 || seen.has(fact)) continue;
    seen.add(fact);
    cards.push({ kind: "lesson", id: `lesson:${q.id}`, subject: q.subject, topic: q.topic, title: q.lessonTitle, fact, figure: q.figure, source: q.source });
  }
  return shuffle(cards, random);
}

/** Two lesson facts, then one Wikipedia card, and so on (whatever is left goes at the end). */
export function interleave(lessons: FeedCard[], wiki: FeedCard[]): FeedCard[] {
  const out: FeedCard[] = [];
  let l = 0;
  let w = 0;
  while (l < lessons.length || w < wiki.length) {
    for (let i = 0; i < 2 && l < lessons.length; i++) out.push(lessons[l++]);
    if (w < wiki.length) out.push(wiki[w++]);
  }
  return out;
}

type WikiPage = {
  titles?: { normalized?: string };
  title?: string;
  extract?: string;
  thumbnail?: { source: string };
  content_urls?: { mobile?: { page?: string }; desktop?: { page?: string } };
  type?: string;
};
type Featured = {
  tfa?: WikiPage;
  image?: { title?: string; description?: { text?: string }; thumbnail?: { source: string }; file_page?: string };
  onthisday?: { text: string; year: number; pages?: WikiPage[] }[];
};

const pageUrl = (p: WikiPage) => p.content_urls?.mobile?.page ?? p.content_urls?.desktop?.page;
const pageTitle = (p: WikiPage) => p.titles?.normalized ?? p.title?.replace(/_/g, " ") ?? "";
/** Wikipedia gives ~320 px thumbnails; ask for a bigger version of the same image so it stays sharp full-screen. */
export const sharper = (url: string, width = 960) => url.replace(/\/(\d+)px-([^/]+)$/, (m, px, name) => (Number(px) < width ? `/${width}px-${name}` : m));
const stripHtml = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/** Turns one day of Wikipedia's featured feed into cards (only the ones with a picture and a link). */
export function wikiCardsFromFeatured(feed: Featured, day: string): FeedCard[] {
  const cards: FeedCard[] = [];
  const tfa = feed.tfa;
  if (tfa?.extract && tfa.thumbnail && pageUrl(tfa)) {
    cards.push({ kind: "wiki", id: `wiki:${day}:tfa`, label: "Today's featured article", title: pageTitle(tfa), text: tfa.extract, image: sharper(tfa.thumbnail.source), url: pageUrl(tfa)! });
  }
  const img = feed.image;
  if (img?.thumbnail && img.description?.text && img.file_page) {
    cards.push({ kind: "wiki", id: `wiki:${day}:image`, label: "Picture of the day", title: (img.title ?? "").replace(/^File:/, "").replace(/\.[a-z]+$/i, "").replace(/_/g, " "), text: stripHtml(img.description.text), image: sharper(img.thumbnail.source), url: img.file_page });
  }
  for (const [i, event] of (feed.onthisday ?? []).entries()) {
    const page = event.pages?.find((p) => p.thumbnail && pageUrl(p) && p.type !== "disambiguation");
    if (!page) continue;
    cards.push({ kind: "wiki", id: `wiki:${day}:otd:${i}`, label: `On this day in ${event.year}`, title: pageTitle(page), text: stripHtml(event.text), image: sharper(page.thumbnail!.source), url: pageUrl(page)! });
  }
  return cards;
}

/**
 * One day of Wikipedia's featured feed (free, no key, readable from any site).
 * `daysAgo` lets the feed go back in time as you scroll.
 */
export async function fetchWikiDay(daysAgo: number, now = new Date(), random = Math.random): Promise<FeedCard[]> {
  const d = new Date(now);
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const response = await fetch(`https://en.wikipedia.org/api/rest_v1/feed/featured/${y}/${m}/${day}`, {
    // Wikipedia asks apps to say who they are (browsers can't set User-Agent, so this header is used).
    headers: { "Api-User-Agent": "Recall/1.0 (student revision game)" },
  });
  if (!response.ok) throw new Error(`Wikipedia: ${response.status}`);
  return shuffle(wikiCardsFromFeatured((await response.json()) as Featured, `${y}-${m}-${day}`), random).slice(0, 8);
}
