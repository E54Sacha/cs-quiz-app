// Checking typed answers (fill in the blank) without being picky about capitals, accents or articles.

/** "  The Électron! " → "electron" */
export function normalizeAnswer(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // accents: é → e
    .toLowerCase()
    .replace(/[“”"'’`.,;:!?()[\]{}]/g, " ") // punctuation and quotes
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(the|a|an|le|la|les|l|un|une|des) /, ""); // a leading article doesn't count
}

/** Right if the typed text matches the answer or one of the accepted spellings. */
export function checkFillBlank(input: string, answer: string, accept: string[] = []): boolean {
  const typed = normalizeAnswer(input);
  if (!typed) return false;
  return [answer, ...accept].some((expected) => normalizeAnswer(expected) === typed);
}
