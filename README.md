# cs-quiz-app

> **Recall**, a revision game for web and phone built once with Expo: quizzes from my tutor lessons and a general-knowledge bank, spaced repetition, a daily challenge and a TikTok-style facts feed, with every question fact-checked by an AI reviewer before it reaches the game.

**Play it:** https://cs-quiz-app-delta.vercel.app (works on a phone browser too)

<img src="docs/demo.gif" alt="Recall on a phone: today's brain charge, a daily challenge question with feedback, the facts feed and the progress tab" width="300">

[![CI](https://github.com/E54Sacha/cs-quiz-app/actions/workflows/ci.yml/badge.svg)](https://github.com/E54Sacha/cs-quiz-app/actions/workflows/ci.yml)
![Expo](https://img.shields.io/badge/Expo-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?logo=playwright&logoColor=white)
![Claude Code](https://img.shields.io/badge/Claude_Code-D97757?logo=anthropic&logoColor=white)

## Features

- **Revise any subject:** CS, maths, physics, chemistry and general knowledge, 369 questions in true/false, 4 choices, fill in the blank (capitals and accents don't count) and flashcards for open questions.
- **Remember for good:** "Review today" brings back what you missed the next day and what you knew after 2, 4, 8 and 16 days (Leitner boxes).
- **Come back every day:** a daily challenge (the same 10 questions all day, bonus XP), a streak, and a brain that fills up with the day's XP.
- **Scroll to learn:** a full-screen feed of "Did you know?" cards from my lessons and from Simple English Wikipedia (15 themes), each with a "Quiz me on this".
- **See your progress:** mastery bars per subject and topic, your weakest topics, all saved on the device; it works offline once loaded.

## How the questions are made

```mermaid
flowchart LR
  T["tutor subagent<br/>writes a lesson + quiz"] --> L["Lessons site<br/>(GitHub Pages, quizzes.json)"]
  W["Simple English Wikipedia"] --> G["generate-questions skill"]
  G --> R["question-reviewer subagent<br/>fact-checks every question"]
  L --> R
  R -->|"accepted / fixed"| B["bank/*.json<br/>validated in CI"]
  L -->|"fetched at runtime"| A["Recall (Expo)<br/>web · iOS · Android"]
  B -->|"bundled"| A
```

The questions come from two places: the quizzes my tutor writes with every lesson (published on the lessons site with a `quizzes.json` list, so a new lesson shows up in the game with no code change), and a general-knowledge bank written from Simple English Wikipedia by the `generate-questions` skill. **Nothing reaches the game without the `question-reviewer` subagent**, which checks each question against its source (right answer key, exactly one right answer, plausible wrong choices).

**Does the reviewer work?** On a test set with 4 planted mistakes (wrong key, two right answers, a false statement marked true, joke options), it caught **4 / 4 with no false alarms**. On the real questions it flagged **5.3 %** of the 75 general-knowledge questions and **2.9 %** of 136 CS lesson questions, all fixed; for example "Who discovered Jupiter in 1610?" (it was known since antiquity; Galileo found its moons), a mistake copied from the source article. Details: [docs/REVIEW.md](docs/REVIEW.md).

The game itself never calls an AI: it only reads JSON, so it has no running cost.

## Run it locally

**Requirements:** Node.js 22+, and [Expo Go](https://expo.dev/go) on your phone to try the phone version.

```bash
git clone https://github.com/E54Sacha/cs-quiz-app.git
cd cs-quiz-app
npm install
npx expo start          # press w for the web version, or scan the QR code with Expo Go
```

**Checks** (all run in GitHub Actions on every push):

```bash
npm run validate-bank   # the question bank: format, ids, 4 options, a source on every quiz
npx tsc --noEmit        # types
npx expo lint           # lint
npm test                # 39 unit tests: spaced repetition, streaks, daily challenge, answer checking, feed
npx expo export --platform web && npm run e2e   # Playwright playtest of every mode on a phone-sized screen
```

## Project structure

```
src/app/(tabs)/        the four tabs: Today, Subjects, Discover (feed), Progress
src/app/play.tsx       a quiz session: every question type, animations, lesson link
src/lib/bank.ts        loads the lessons' quizzes (+ offline copy) and the bundled bank
src/lib/progress.ts    Leitner boxes, XP, streak, daily goal, mastery (pure functions, tested)
src/lib/session.ts     topic rounds, review, daily challenge (seeded by the date), shuffle
src/lib/feed.ts        the Discover feed: lesson facts + 140 hand-picked Wikipedia topics
src/lib/gk.ts          "Guess what it is": an automatic quiz from any feed card
bank/                  the reviewed general-knowledge bank, and the reviewer's test set
scripts/validate-bank.mjs   bank validation (CI, and a Claude Code hook on every edit)
e2e/                   Playwright playtest
docs/REVIEW.md         what the reviewer caught
```

## What I learned

- **One codebase, two platforms:** with Expo / React Native the same code runs as a website (static export on Vercel) and on my iPhone (Expo Go); a few things only exist on phones (vibration), so the code checks the platform.
- **Spaced repetition:** with Leitner boxes, a missed question goes back to box 1 and returns tomorrow, a known one moves up and waits 2, 4, 8, then 16 days. I test it by passing the date in, so a test can "move to tomorrow".
- **Never trust generated content without a check:** the reviewer caught 4/4 planted mistakes, and a real error copied from Wikipedia ("Galileo discovered Jupiter in 1610": it was his discovery of its moons).
- **Screens stay mounted:** tests found every element twice and the feed crashed after a reload, because the app keeps previous screens alive and FlatList refuses a callback that changes. The fixes: look only inside the visible screen, and create the callback once.

More in [LEARNINGS.md](LEARNINGS.md).

## What I'd do differently

- **Sync progress across devices** through an account (the habit-tracker API could hold it); progress lives on one device for now.
- **More general-knowledge questions** (5 per theme today) and the stretch modes (Blitz, Guess the Big-O, Spot the bug).
- **Publish the phone version** with EAS Update so anyone can open it in Expo Go, not only me.
