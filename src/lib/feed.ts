// The "Discover" feed: short facts to scroll through, from the lessons and from Simple English Wikipedia.
import { shuffle } from "./session";
import type { Question } from "./types";

export type FeedCard =
  | { kind: "lesson"; id: string; subject: string; topic: string; title: string; fact: string; figure?: string; source?: string }
  | { kind: "wiki"; id: string; label: string; title: string; text: string; image?: string; url: string; slug?: string };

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

/** Two lesson facts, then one general-knowledge card, and so on (whatever is left goes at the end). */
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

/**
 * General-knowledge topics, picked by hand so the feed covers science, nature and everyday things (not mostly history).
 * Each one has a Simple English Wikipedia article (written in easy English) with a photo and a summary long enough
 * to read on the card; all checked on 2026-11-28 (the ones too short or without a photo were left out).
 */
export const TOPICS: Record<string, string[]> = {
  Space: ["Black_hole", "Saturn", "Sun", "Meteor", "Moon", "Neutron_star", "Jupiter", "Mars", "Venus", "International_Space_Station", "Comet", "Solar_eclipse", "Aurora"],
  Animals: ["Octopus", "Tardigrade", "Ant", "Giraffe", "Elephant", "Axolotl", "Blue_whale", "Bat", "Jellyfish", "Platypus", "Dolphin", "Penguin", "Honey_bee", "Owl", "Chameleon", "Triceratops", "Tyrannosaurus", "Archaeopteryx", "Woolly_mammoth"],
  "Ocean life": ["Manta_ray", "Sea_turtle", "Squid", "Orca", "Clownfish", "Seahorse", "Sea_otter", "Coral_reef", "Great_Barrier_Reef"],
  "Human body": ["Heart", "Skin", "Lung", "Eye", "Immune_system", "Blood", "Brain", "DNA"],
  "Earth and weather": ["Rainbow", "Volcano", "Snow", "Glacier", "Tide", "Geyser", "Lightning", "Tornado", "Cloud"],
  "Science around you": ["Ice", "Rust", "Fire", "Electricity", "Friction", "Gravity", "Water", "Atom", "Magnet", "Light", "Prime_number", "Infinity", "Fibonacci_number"],
  Scientists: ["Albert_Einstein", "Nikola_Tesla", "Ada_Lovelace", "Dmitri_Mendeleev", "Stephen_Hawking", "Marie_Curie", "Rosalind_Franklin", "Galileo_Galilei", "Charles_Darwin", "Isaac_Newton", "Alan_Turing", "Louis_Pasteur"],
  Inventions: ["Penicillin", "Telephone", "Internet", "Bicycle", "Printing_press", "Compass", "Wheel", "Light_bulb", "Refrigerator", "Paper", "Vaccine", "Camera"],
  Technology: ["Laser", "Smartphone", "Battery", "Microwave_oven", "Global_Positioning_System", "Computer"],
  Food: ["Honey", "Chocolate", "Banana", "Rice", "Cheese", "Bread", "Popcorn", "Coffee", "Salt", "Yogurt"],
  Plants: ["Seed", "Photosynthesis", "Cactus", "Mushroom", "Bamboo", "Venus_flytrap", "Sunflower"],
  Places: ["Pacific_Ocean", "Antarctica", "Sahara", "Dead_Sea", "Iceland", "Mount_Everest", "Grand_Canyon", "Amazon_River"],
  Sport: ["Association_football", "Skiing", "Basketball", "Olympic_Games", "Swimming", "Tennis", "Judo", "Volleyball", "Marathon", "Cycling", "Table_tennis"],
  Music: ["Piano", "Guitar", "Violin", "Opera", "Ludwig_van_Beethoven", "Jazz", "The_Beatles", "Drum", "Wolfgang_Amadeus_Mozart", "Orchestra"],
  "Art and games": ["Mona_Lisa", "Origami", "Chess"],
};

/** Every topic with its theme, in a random order (a new order each time the feed opens). */
export function topicQueue(random = Math.random): { theme: string; title: string }[] {
  return shuffle(
    Object.entries(TOPICS).flatMap(([theme, titles]) => titles.map((title) => ({ theme, title }))),
    random,
  );
}

type Summary = {
  type?: string;
  title?: string;
  titles?: { normalized?: string };
  extract?: string;
  thumbnail?: { source: string };
  content_urls?: { mobile?: { page?: string }; desktop?: { page?: string } };
};

/** Wikipedia gives ~320 px thumbnails; ask for a bigger version of the same image so it stays sharp full-screen. */
export const sharper = (url: string, width = 960) => url.replace(/\/(\d+)px-([^/]+)$/, (m, px, name) => (Number(px) < width ? `/${width}px-${name}` : m));

/** The first few whole sentences, up to about `max` characters: enough to explain, short enough to read on one card. */
export function shorten(text: string, max = 290): string {
  const sentences = text.match(/[^.!?]+[.!?]+(\s+|$)/g) ?? [text];
  let out = "";
  for (const s of sentences) {
    if (out && (out + s).length > max) break;
    out += s;
  }
  return out.trim();
}

/** One summary → one card, or null if it has no photo or too little text to explain anything. */
export function cardFromSummary(summary: Summary, theme: string, slug?: string): FeedCard | null {
  const url = summary.content_urls?.mobile?.page ?? summary.content_urls?.desktop?.page;
  const text = (summary.extract ?? "").trim();
  if (summary.type !== "standard" || !summary.thumbnail || !url || text.length < 120) return null;
  const title = summary.titles?.normalized ?? summary.title ?? "";
  return { kind: "wiki", id: `wiki:${title}`, label: theme, title, text: shorten(text), image: sharper(summary.thumbnail.source), url, slug };
}

/** The cards for a few topics, fetched in parallel; a topic that fails is just skipped. */
export async function fetchTopicCards(topics: { theme: string; title: string }[]): Promise<FeedCard[]> {
  const results = await Promise.allSettled(
    topics.map(async ({ theme, title }) => {
      const response = await fetch(`https://simple.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, {
        // Wikipedia asks apps to say who they are (browsers can't set User-Agent, so this header is used).
        headers: { "Api-User-Agent": "Recall/1.0 (student revision game)" },
      });
      if (!response.ok) throw new Error(`${title}: ${response.status}`);
      return cardFromSummary((await response.json()) as Summary, theme, title);
    }),
  );
  return results.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
}
