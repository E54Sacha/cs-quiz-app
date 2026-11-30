# Interview practice: Recall

10 questions an interviewer could ask about this project, from easier to harder (intern / junior level). Answer out loud first, then open the answer to check. Written 2026-11-30.

**How to use it:** read the question, answer in 30 to 60 seconds as if someone were listening, then click "Answer". If you missed it, reread the file named in the answer.

---

## 1. Where do the questions come from? (how it works)

Where do Recall's questions come from? When the tutor writes a new lesson, how does its quiz end up in the game without changing Recall's code?

<details><summary>Answer</summary>

Two sources. First, the quizzes the tutor writes with every lesson: the toolkit's `lessons-sync` hook publishes them on my lessons site (GitHub Pages) and keeps a `quizzes.json` list of every quiz. When Recall starts, it downloads that list, then each quiz file, and saves a copy on the device for offline use. So a new lesson is just a new entry in the list: the game picks it up on its own. Second, a general-knowledge bank (`bank/general-knowledge.json`) bundled with the app.

Files: `src/lib/bank.ts` (`loadLessons`, `questionsFromQuiz`, `questionsFromBank`).
</details>

## 2. Spaced repetition (how it works)

What happens to a question when you get it right, and when you get it wrong?

<details><summary>Answer</summary>

Each question sits in one of 5 Leitner boxes. A wrong answer sends it back to box 1 and it comes back tomorrow. A right answer moves it up one box, and the higher the box, the longer it waits before coming back: 2, 4, 8, then 16 days. "Review today" shows every question whose date has come. That way I spend time on what I don't know yet, and still check what I know before I forget it.

Files: `src/lib/progress.ts` (`recordAnswer`, `dueQuestions`, `BOX_INTERVALS`).
</details>

## 3. The daily challenge (how it works)

How does the daily challenge show the same 10 questions all day, even after closing the app, without a server?

<details><summary>Answer</summary>

It uses a random generator that can be seeded: same seed, same sequence of "random" numbers. The seed is the date (`daily:2026-11-30`), so everyone gets the same shuffle all day, and a new one tomorrow. I also sort the questions by id before shuffling, so the result doesn't depend on the order they were downloaded in. The bonus XP is given once: the progress remembers the day of the last daily challenge.

Files: `src/lib/random.ts` (`seededRandom`), `src/lib/session.ts` (`buildDaily`), `src/lib/progress.ts` (`recordDaily`).
</details>

## 4. Progress on the device (why this choice)

Why is the progress stored on the phone (AsyncStorage) and not on a server with accounts?

<details><summary>Answer</summary>

For v1 it keeps everything free and simple: no accounts, no server to host or secure, no personal data, and it works offline. It's enough because one person plays on one device. The trade-off is that progress doesn't follow you from your phone to your computer, and clearing the app data loses it. I listed sync as the next improvement.

Files: `src/lib/ProgressContext.tsx`.
</details>

## 5. The AI reviewer (why this choice)

Why does every question go through a `question-reviewer` subagent, and how do you know the reviewer itself works?

<details><summary>Answer</summary>

Generated questions often look right and are subtly wrong: a wrong answer key, two answers that are both right, a fact the source doesn't support. A student would learn the mistake. So nothing reaches the game without a review against its source. To check the reviewer, I made a test set of 10 questions with 4 planted mistakes, without telling it which ones: it caught all 4 with no false alarm. On the real questions it flagged 5.3 % (general knowledge) and 2.9 % (CS lessons), including an error copied from Wikipedia itself.

Files: `docs/REVIEW.md`, `bank/review-test-set.json`.
</details>

## 6. Expo (why this choice)

Why Expo / React Native instead of a normal web app, like the Next.js you used for the portfolio?

<details><summary>Answer</summary>

I wanted a real phone app and a website from one codebase: Expo exports the web version (hosted on Vercel) and the same code runs on my iPhone through Expo Go. It was also a learning goal: cross-platform mobile is a skill my other projects don't show. The cost was learning a new framework and some platform differences: vibration only on phones, pages prerendered at build time, a list component with strict rules.

Files: `app.json`, `src/app/` (Expo Router screens).
</details>

## 7. Offline (what would break if…)

What happens if the lessons site is down, or the phone has no connection?

<details><summary>Answer</summary>

The lesson questions come from the copy saved on the device the last time they loaded, and the home screen says "Offline: playing with the questions saved on this device". The general-knowledge bank is bundled in the app, so it always works. Progress is local anyway. What stops working: the Wikipedia cards of the Discover feed and the automatic "Guess what it is" quiz, which are fetched live; the lesson facts in the feed still show. The very first launch without any connection only has the bundled bank.

Files: `src/lib/bank.ts` (`loadLessonQuestions`, `CACHE_KEY`).
</details>

## 8. A broken question (what would break if…)

What would happen if a question in the bank had its answer written as text ("Jupiter") instead of the option's index?

<details><summary>Answer</summary>

Three safety nets. CI runs `validate-bank.mjs`, which fails because a multiple-choice answer must be an index from 0 to 3, so it can't be merged unnoticed. Since the retro, the `generate-questions` skill also validates the draft before the review. And if it still reached the game, `normalize()` would skip that question instead of crashing, so players would never see a question with no right answer. It really happened during the project: 20 answers were written as text by two generator agents, and they were converted while merging.

Files: `scripts/validate-bank.mjs`, `src/lib/bank.ts` (`normalize`).
</details>

## 9. Sync across devices (how to improve)

How would you let someone keep their progress on both their phone and their computer?

<details><summary>Answer</summary>

Add accounts and a small API: my habit-tracker already has FastAPI, login with an httpOnly cookie and PostgreSQL, so it could store each player's cards (box, due date, counts), XP and streak. The app would keep working offline and send its changes when it's online. The tricky part is merging two devices that both played offline: for each question I'd keep the most recent answer (or the one with the latest `lastSeen`), and add up XP per day. The progress functions are already pure, which makes the merge easy to test.

Files to reuse: `src/lib/progress.ts`; habit-tracker's `api/`.
</details>

## 10. Thousands of questions (how to scale)

The general-knowledge bank has 75 questions. How would you grow it to thousands without losing quality?

<details><summary>Answer</summary>

Keep the same pipeline, in batches: `generate-questions` writes from a source article, the draft is validated, the reviewer checks facts, and only accepted or fixed questions are merged, with CI validating everything. I'd run at most 3 agents at a time (the usage limit stopped 16 in parallel), track the rejection rate per batch to spot a bad prompt, check a random sample by hand, and remove near-duplicates. In the app, I'd split the bank per theme and load it when needed instead of bundling one big file.

Files: claude-dev-toolkit `skills/generate-questions/SKILL.md`, `agents/question-reviewer.md`.
</details>
