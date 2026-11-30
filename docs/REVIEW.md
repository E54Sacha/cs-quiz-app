# Question review results

Every question in Recall goes through the `question-reviewer` subagent (claude-dev-toolkit) before it reaches the game. The reviewer reads the source (the tutor lesson page, or the Simple English Wikipedia article) and gives each question a verdict: **accept**, **fix** (with the exact correction) or **reject**. It never edits questions itself; the fixes below were applied by hand. Reports: [docs/reviews/](reviews/).

## 1. Does the reviewer catch mistakes? (test set)

[bank/review-test-set.json](../bank/review-test-set.json): 10 questions, **4 deliberately wrong**. The reviewer wasn't told which ones ([expected answers](../bank/review-test-set.expected.json)).

| Planted mistake | Caught as |
|---|---|
| Wrong answer key ("fifth planet from the Sun" → Saturn) | `wrong_key` ✅ |
| Two right answers (Saturn and Jupiter are both gas giants) | `two_right_answers` ✅ |
| False statement marked true ("honey always stays liquid": it crystallises) | `wrong_key` ✅ |
| Joke wrong choices ("a bicycle", "the Moon") | `weak_distractors` ✅ |

**4 / 4 caught, 0 false alarms** (the 6 good questions were all accepted).

## 2. The real questions (2026-11-29/30)

| Set | Reviewed | Accepted | Fixed | Rejected | Flagged |
|---|---|---|---|---|---|
| General-knowledge bank (written by `generate-questions` from 73 Wikipedia articles) | 75 | 71 | 4 | 0 | **5.3 %** |
| 8 new CS lessons (quizzes written by the tutor) | 136 | 132 | 4 | 0 | **2.9 %** |

Examples of what it caught:
- **A false "fact" copied from the source:** "Who discovered Jupiter in 1610?" (Jupiter was known in ancient times; Galileo discovered its four largest moons). The Wikipedia page itself makes the mistake; the question now asks about the moons.
- **Ambiguous rule:** "Which football player is the only one allowed to touch the ball with their hands?" (everyone does at throw-ins) → "…may handle the ball during play, inside their own penalty area?"
- **Answer given away:** "A chessboard has eight squares in each row and column. How many squares is that?" → "How many squares are there on a chessboard?"
- **A too-generous accepted answer:** "address" was accepted for "IP address" → removed.
- **An absolute that isn't always true:** "the DNS lookup *always* comes first" → "usually (unless the address is cached or typed in)".

Note: the review was run by general-purpose agents following [question-reviewer.md](https://github.com/E54Sacha/claude-dev-toolkit/blob/main/agents/question-reviewer.md) word for word, because a new subagent only becomes available in a new Claude Code session.
