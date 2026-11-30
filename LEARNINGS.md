# What I learned building Recall

## 2026-11-30

- **Concept:** Expo / React Native: one codebase runs as a website (static export on Vercel) and on my iPhone (Expo Go); a few things only exist on phones (vibration), so the code checks the platform.
- **Concept:** Leitner boxes (spaced repetition): a missed question goes back to box 1 and returns tomorrow, a known one moves up a box and waits 2, 4, 8, then 16 days; I test it by passing the date in, so a test can "move to tomorrow".
- **Decision:** never trust generated questions without a review step, because the reviewer caught 4/4 planted mistakes and a real error copied from Wikipedia ("Galileo discovered Jupiter in 1610": it was his discovery of its moons).
- **Bug:** tests found every element twice, and the feed crashed after a reload → the app keeps previous screens mounted, and FlatList refuses a callback that changes → look only inside the visible screen, and create the callback once (with `useState`).
