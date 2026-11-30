## Retro 2026-11-30: Recall (cs-quiz-app)

### What happened
- **Polish after the phone test wasn't planned.** Once the app ran on the iPhone, six rounds of changes followed: equal subject cards, daily challenge + animations + feed (1114302), tabs (3b04830), the brain (6faa071), then the Discover cards three times: too much history (6e3bcf4), not matching the other cards (355fb45), no quiz (33828e7). A 5th day had to be added to the plan.
- **Code edits through shell scripts broke five times.** Editing TypeScript/JavaScript with `node -e` / heredoc scripts mangled escapes: a `"\n"` turned into a real newline (lessons-lib), regexes lost their backslashes (feed `sharper`, test-gate), and an added comment swallowed a closing brace (bank.ts). Each needed a second fix with the Edit tool.
- **Generated questions in the wrong format reached the merge.** Two of three generator agents stored multiple-choice answers as text instead of an index (20 answers); the validator skips draft files, so it was caught by a reviewer and while merging. One reviewer also pointed at entry 21 instead of 22 (Chess), because questions were named by position.
- **Too many subagents at once.** 8 tutors, 3 generators and 5 reviewers in parallel hit the 5-hour usage limit; the reviewers had to be resumed.
- **Dev server and test flakiness** (not chosen as a change this time): Expo started with `CI=1` doesn't watch files, stale bundles gave 500 errors, the generated route types file got corrupted, and Playwright found elements twice because screens stay mounted (same trap as in habit-tracker).
- **What went well:** the reviewer caught 4/4 planted mistakes with no false alarm, and 8 tutor runs in parallel pushed to the lessons repo without a single git conflict.

### Toolkit changes
- [ ] `scope-project`: a "try it on a real phone" checkpoint at the end of Day 1 and a polish/feedback slot (~15 % of the budget) before shipping, for every app (`skills/scope-project/SKILL.md` + `template.md` · S · patch)
- [ ] Edit-guard hook: block shell commands that rewrite source files (.ts/.tsx/.js/.mjs/.py…) through `node -e`, heredoc scripts or `sed -i`, and tell Claude to use Edit/Write; data files (JSON, Markdown) stay allowed (`hooks/edit-guard.mjs` + `hooks.json` · M · minor)
- [ ] Question pipeline: `generate-questions` validates the draft before the review and runs at most 3 agents at once; `question-reviewer` names questions by title (`Chess:q1`) instead of position (`skills/generate-questions/SKILL.md` + `agents/question-reviewer.md` · S · patch)

### Ideas not chosen (for a later retro)
- `record-demo` skill: the Playwright frame recipe and the phone-frame GIF script in the toolkit (M · minor).
- Notes on Expo dev server pitfalls and the Playwright "hidden screens" trap.
