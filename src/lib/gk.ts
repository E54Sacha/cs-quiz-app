// "Guess what it is": an automatic quiz built from the general-knowledge cards (no AI needed).
// The explanation is shown with the topic's name hidden, and the player picks it among 4 topics of the same theme.
import { fetchTopicCards, TOPICS, type FeedCard } from "./feed";
import { shuffle } from "./session";
import type { Question } from "./types";

export const GK_SUBJECT = "general-knowledge";
const BLANK = "____";

/** "Blue_whale" → "Blue whale" */
export const topicName = (slug: string) => slug.replace(/_/g, " ");

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Hides the topic's name in the text: the full title, then each of its words (3+ letters),
 * with simple plural/possessive endings ("Penguins", "Saturn's"), whatever the case.
 */
export function maskTitle(text: string, title: string): string {
  const words = title.split(/[\s-]+/).filter((w) => w.length >= 3);
  let out = text.replace(new RegExp(`\\b${escape(title)}(e?s|'s)?\\b`, "gi"), BLANK);
  for (const w of words) out = out.replace(new RegExp(`\\b${escape(w)}(e?s|'s)?\\b`, "gi"), BLANK);
  return out.replace(/(____)(\s+____)+/g, BLANK); // "____ ____" → "____"
}

type WikiCard = Extract<FeedCard, { kind: "wiki" }>;

/** One question from one card; null if hiding the name leaves nothing hidden (the text never says it). */
export function guessQuestion(card: WikiCard, random = Math.random): Question | null {
  const masked = maskTitle(card.text, card.title);
  if (!masked.includes(BLANK)) return null;
  const others = (TOPICS[card.label] ?? []).filter((slug) => slug !== card.slug).map(topicName);
  // Distractors come from the same theme, so the choice needs knowledge (not "a planet or a cheese?").
  // A small theme (fewer than 4 topics) borrows the missing choices from the other themes.
  const pool = others.length >= 3 ? others : [...others, ...Object.values(TOPICS).flat().filter((slug) => slug !== card.slug && !others.includes(topicName(slug))).map(topicName)];
  const distractors = shuffle(pool, random)
    .filter((name) => name.toLowerCase() !== card.title.toLowerCase())
    .slice(0, 3);
  if (distractors.length < 3) return null;
  const options = shuffle([card.title, ...distractors], random);
  return {
    id: `${GK_SUBJECT}/${card.slug}#guess`,
    type: "multiple_choice",
    question: masked, // the quiz screen titles it "Guess what it is"
    options,
    answer: options.indexOf(card.title),
    explanation: `It's ${card.title}. ${card.text}`,
    figure: undefined,
    subject: GK_SUBJECT,
    topic: card.label,
    lessonTitle: `${card.title} (Simple English Wikipedia)`,
    source: card.url,
  };
}

/** Up to `count` "Guess what it is" questions for one theme, fetched from Simple English Wikipedia. */
export async function fetchThemeQuiz(theme: string, count = 10, random = Math.random): Promise<Question[]> {
  const slugs = shuffle(TOPICS[theme] ?? [], random);
  const cards = await fetchTopicCards(slugs.map((title) => ({ theme, title })));
  return cards
    .map((card) => (card.kind === "wiki" ? guessQuestion(card, random) : null))
    .filter((q): q is Question => q !== null)
    .slice(0, count);
}
