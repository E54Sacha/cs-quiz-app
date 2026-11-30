# CS revision game: Requirements

> A revision game for web and phone, built once with Expo: quizzes from my tutor lessons plus a CS fundamentals bank, with spaced repetition, XP and streaks, and an AI reviewer that fact-checks the questions before they reach the game.

**Time budget:** 5 days × 6 hours/day = 30 hours total (a 5th day added on 2026-11-28 for the upgrades) · **Written:** 2026-11-27

## Goal and audience

- **Problem:** I learn something new in every project and with every tutor lesson, then forget it; I need short, regular revision that brings back what I get wrong.
- **For whom:** me first (daily revision), and recruiters, who can play the web version from the portfolio.
- **Why build it:** portfolio piece (cross-platform mobile with React Native) and learning goal (Expo, spaced repetition, game state, a content pipeline with an AI verification step).

## Must-have (v1)

| # | Feature | Estimate |
|---|---|---|
| 1 | A player can pick a subject and a topic and answer questions in 3 modes: true/false, 4 choices, fill in the blank (checked against accepted answers); open questions are shown as flashcards ("show the answer", then "I knew it" / "I didn't") | 4 h |
| 2 | Questions come from two sources: every quiz the tutor publishes on the lessons site (a new lesson shows up with no change to the game) and a CS fundamentals bank written for the game; they stay available offline once loaded | 2.5 h |
| 3 | A player can do a "Review today" session: Leitner boxes bring missed questions back the next day and known ones after longer | 2 h |
| 4 | A player earns XP, keeps a daily streak, and sees a mastery bar per topic and their weakest topics; progress is saved on the device | 2.5 h |
| 5 | Generated questions are fact-checked by a `question-reviewer` subagent (one right answer, correct answer key, plausible wrong choices) before they enter the bank | 1.5 h |
| | Expo setup and learning, navigation, web export | 3 h |
| | `generate-questions` skill + CS fundamentals bank (~100 questions, 8 topics) + validation script, hook and CI | 3 h |
| | Tests: spaced repetition, scoring and answer checking (unit), a Playwright playtest of the web version | 2 h |
| | Web deploy on Vercel, phone version through Expo Go, "Test your CS knowledge" button on the portfolio | 1.5 h |
| 6 | A player can take a daily challenge (the same 10 random questions all day, bonus XP once a day) or a shuffle (a new random mix of 10 each time) | 1.5 h |
| 7 | Quizzes feel alive: the question slides in and the answers pop in, a burst on a right answer and a shake on a wrong one, slow floating shapes themed by subject | 2.5 h |
| 8 | Every question has a "Read the lesson" button that opens its tutor lesson (the tutor writes the lessons before their questions enter the bank) | 2 h |
| 9 | A player can scroll a full-screen feed of facts, TikTok-style: "Did you know?" cards from the lessons and general-knowledge cards from Wikipedia with photos, each animated | 4 h |
| | README, demo, deployment debugging (+20%) | 4 h |
| | **Total** | **36 h** / 30 h budget (the upgrades were added after scoping; accepted) |

## Nice-to-have (v1.1+)

- Stretch modes: Blitz (60 seconds), Guess the Big-O, Spot the bug, Put in order: replay value once the core works.
- Sync progress across devices through the habit-tracker backend (accounts + API).
- An MCP server for the game (`quiz_me(topic)`, `record_answer`, `weakest_topics`) to revise inside a chat with Claude.
- Own domain (`quiz.yourname.dev`), shared with the other projects.
- A demo video of the phone version in a phone frame, for the portfolio.

## Out of scope

Things you'll be tempted to add, but won't in this version:

- App Store / Play Store releases: paid developer accounts; Expo Go and the web version are enough.
- Multiplayer and leaderboards: needs a server and accounts; a separate project.
- An in-app question editor: questions come from the tutor and the `generate-questions` skill, checked by the reviewer.
- Calling an AI API from the game: questions are generated inside Claude Code, so the game has no running cost.

## Tech stack

| Part | Choice | Why |
|---|---|---|
| App | Expo (React Native + TypeScript), Expo Router | One codebase for web, iOS and Android; the main thing to learn here |
| Storage | AsyncStorage (on the device / in the browser) | Progress stays local: no accounts, no server |
| Questions | Lessons site (`quizzes.json` list + `.quiz.json` files on GitHub Pages) + a JSON bank in this repo | The tutor's quizzes flow in automatically; GitHub Pages allows reading them from any site |
| Question pipeline | `generate-questions` skill, `question-reviewer` subagent, validation script (same JSON schema as the lessons) | Never trust generated content without a verification step |
| Testing | Jest (logic), Playwright (web playtest) | Spaced repetition and scoring must be right; the web version is tested like a player |
| Hosting | Vercel (web export), Expo Go (phones) | 0 € |
| CI | GitHub Actions: validation, tests, web build | Same checks on every push |

## Day-by-day plan

Each day ends on something you can demo.

### Day 1: Expo, real questions, first two modes
- [x] Install Expo Go on your phone; create the Expo app (TypeScript, Expo Router); run it on the web and on the phone
- [x] Toolkit: `lessons-sync` also writes `quizzes.json` (the list of all quizzes) when it publishes a lesson
- [x] Load the quiz list and quiz files from the lessons site, keep them for offline use
- [x] Subject and topic picker; a quiz screen for true/false and 4 choices, with the explanation after each answer
- **Demo at the end of the day:** on the web and on the phone, pick "Networking" and answer real questions from your lessons.

### Day 2: All modes, spaced repetition, progress
- [x] Fill in the blank (accepted answers, case and accents ignored) and flashcards for open questions
- [x] Leitner boxes and a "Review today" session
- [x] XP, daily streak, mastery per topic, weakest topics; saved on the device
- [x] Unit tests: box moves, review dates, streak across days, answer checking
- **Demo at the end of the day:** answer a session, close the app, reopen it: XP and streak are kept, and the missed questions are in tomorrow's review (shown with a test that moves the date).

### Day 3: Upgrades (added after testing on the phone)
- [x] Subject cards all the same size
- [x] Daily challenge and shuffle on the home screen
- [x] Quiz animations: question entrance, right/wrong feedback, subject background (respecting "reduce motion")
- [x] "Read the lesson" button under every question
- [x] The facts feed: lesson cards + Wikipedia cards with photos, full-screen, swipe up
- **Demo at the end of the day:** on the phone, take the daily challenge with the animations, open a lesson from a question, then scroll the facts feed.

### Day 4: The question pipeline
- [x] Bank format (same schema as the lessons' quizzes) and a validation script: valid JSON, no duplicate IDs, every question has a source lesson that exists; a hook runs it after every change, and CI runs it too
- [x] The tutor writes one lesson per CS fundamentals topic (8 topics: architecture, algorithms, Big-O, operating systems, networking, databases, security, AI/ML)
- [x] `generate-questions` skill; generate ~100 questions from those lessons
- [x] A reviewed general-knowledge bank: ~10 questions per Discover theme, written from the Simple English Wikipedia articles (source = the article), playable as a "General knowledge" subject (added 2026-11-28; the automatic "Guess what it is" quiz already exists)
- [x] `question-reviewer` subagent; a test set with planted bad questions; run the reviewer on the bank and record the rejection rate
- **Demo at the end of the day:** the reviewer rejects the planted bad questions, and the reviewed CS bank is playable in the game, each question with its lesson.

### Day 5: Ship
- [x] Web version on Vercel; Playwright playtest of every mode in CI
- [x] ~~Phone version shared through Expo Go~~ decided on 2026-11-30: the public demo is the web version (works in a phone browser) and the phone-frame GIF; Expo Go stays on my own phone
- [x] "Test your CS knowledge" button on the portfolio, and the project card with `add-project-to-portfolio`
- [x] README with `write-readme` (pipeline diagram: lessons → generation → AI review → validation → game) and a demo GIF
- [x] Make the repo public with `/claude-dev-toolkit:go-public`
- **Demo at the end of the day:** from the portfolio, open the game, play a review session on the web, then the same app on the phone.

## Definition of done

Every item must be testable by someone else.

- [x] Anyone can open the web version from the portfolio, pick a topic and play true/false, 4 choices, fill in the blank and flashcards
- [x] The same app runs on my phone through Expo Go, with progress saved on the phone
- [x] Publishing a new tutor lesson makes its quiz appear in the game without changing the game's code
- [x] A missed question comes back in the next day's review (unit test with a moved date)
- [x] XP, streak and mastery per topic survive closing and reopening the app
- [x] The reviewer rejects the planted bad questions of the test set (two right answers, wrong answer key), and its rejection rate on the CS bank is written in the README
- [x] The validation script passes in CI on every push
- [x] The daily challenge shows the same questions all day and gives its bonus once; shuffle gives a new mix
- [x] Every quiz question opens its lesson from "Read the lesson"
- [x] The facts feed scrolls card by card on the phone and on the web, with lesson facts and Wikipedia cards
- [x] README with a demo GIF, the pipeline diagram and how to run it; repo public; card on the portfolio

## Risks

| Risk | What to do if it happens |
|---|---|
| Expo / React Native is new and slower to learn than planned | Keep the web version as the main target; fix phone-only issues on Day 4 or after |
| Expo Go may only open projects from your own account | Public demo = the web version + a phone-frame video; use Expo Go on your own phone in interviews |
| The lessons' quiz format changes | Validate the lessons' quizzes with the same schema in the game's loader; skip (and log) a quiz that doesn't match instead of crashing |
| The reviewer rejects good questions (or misses bad ones) | Keep its decisions with a reason in a report; check the planted test set; a human makes the final call on borderline cases |
| Day 4 spills over (budget is 26 h for 24 h) | Ship the web version and the portfolio button first; the GIF and the phone test can follow |
