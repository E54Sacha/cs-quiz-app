# CS revision game: Requirements

> A revision game for web and phone, built once with Expo: quizzes from my tutor lessons plus a CS fundamentals bank, with spaced repetition, XP and streaks, and an AI reviewer that fact-checks the questions before they reach the game.

**Time budget:** 4 days × 6 hours/day = 24 hours total · **Written:** 2026-11-27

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
| | README, demo, deployment debugging (+20%) | 4 h |
| | **Total** | **26 h** / 24 h budget (accepted: the last day may spill over) |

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
- [ ] Install Expo Go on your phone; create the Expo app (TypeScript, Expo Router); run it on the web and on the phone
- [ ] Toolkit: `lessons-sync` also writes `quizzes.json` (the list of all quizzes) when it publishes a lesson
- [ ] Load the quiz list and quiz files from the lessons site, keep them for offline use
- [ ] Subject and topic picker; a quiz screen for true/false and 4 choices, with the explanation after each answer
- **Demo at the end of the day:** on the web and on the phone, pick "Networking" and answer real questions from your lessons.

### Day 2: All modes, spaced repetition, progress
- [x] Fill in the blank (accepted answers, case and accents ignored) and flashcards for open questions
- [x] Leitner boxes and a "Review today" session
- [x] XP, daily streak, mastery per topic, weakest topics; saved on the device
- [x] Unit tests: box moves, review dates, streak across days, answer checking
- **Demo at the end of the day:** answer a session, close the app, reopen it: XP and streak are kept, and the missed questions are in tomorrow's review (shown with a test that moves the date).

### Day 3: The question pipeline
- [ ] Bank format (same schema as the lessons' quizzes) and a validation script: valid JSON, no duplicate IDs, every question has a source; a hook runs it after every change, and CI runs it too
- [ ] `generate-questions` skill; generate ~100 CS fundamentals questions over 8 topics (architecture, algorithms, Big-O, operating systems, networking, databases, security, AI/ML)
- [ ] `question-reviewer` subagent; a test set with planted bad questions; run the reviewer on the bank and record the rejection rate
- **Demo at the end of the day:** the reviewer rejects the planted bad questions, and the reviewed CS bank is playable in the game.

### Day 4: Ship
- [ ] Web version on Vercel; Playwright playtest of every mode in CI
- [ ] Phone version shared through Expo Go (tested from another phone if possible)
- [ ] "Test your CS knowledge" button on the portfolio, and the project card with `add-project-to-portfolio`
- [ ] README with `write-readme` (pipeline diagram: lessons → generation → AI review → validation → game) and a demo GIF
- [ ] Make the repo public with `/claude-dev-toolkit:go-public`
- **Demo at the end of the day:** from the portfolio, open the game, play a review session on the web, then the same app on the phone.

## Definition of done

Every item must be testable by someone else.

- [ ] Anyone can open the web version from the portfolio, pick a topic and play true/false, 4 choices, fill in the blank and flashcards
- [ ] The same app runs on my phone through Expo Go, with progress saved on the phone
- [ ] Publishing a new tutor lesson makes its quiz appear in the game without changing the game's code
- [ ] A missed question comes back in the next day's review (unit test with a moved date)
- [ ] XP, streak and mastery per topic survive closing and reopening the app
- [ ] The reviewer rejects the planted bad questions of the test set (two right answers, wrong answer key), and its rejection rate on the CS bank is written in the README
- [ ] The validation script passes in CI on every push
- [ ] README with a demo GIF, the pipeline diagram and how to run it; repo public; card on the portfolio

## Risks

| Risk | What to do if it happens |
|---|---|
| Expo / React Native is new and slower to learn than planned | Keep the web version as the main target; fix phone-only issues on Day 4 or after |
| Expo Go may only open projects from your own account | Public demo = the web version + a phone-frame video; use Expo Go on your own phone in interviews |
| The lessons' quiz format changes | Validate the lessons' quizzes with the same schema in the game's loader; skip (and log) a quiz that doesn't match instead of crashing |
| The reviewer rejects good questions (or misses bad ones) | Keep its decisions with a reason in a report; check the planted test set; a human makes the final call on borderline cases |
| Day 4 spills over (budget is 26 h for 24 h) | Ship the web version and the portfolio button first; the GIF and the phone test can follow |
