# Progress

## Where things stand
Round 1 is live as version 4.0.0. Round 2 (the pull and the horizon) is next: catcher, future walk, check story, lighthouse, life satisfaction as a sky, welcome back, and the old forms in Paths, Check and You.

## Decisions, one line each
- The tag `before-alive` marks the app before this work.
- 3D with three.js instead of flat illustration: real sun and long shadows make each city and hour look different, and one engine serves the place, the timer, the finish and the future walk. 142 KB compressed, loaded after the first screen.
- The place is one fixed backdrop outside the page content, so navigation never rebuilds it.
- Things grow with their age in days only. Opening the app changes nothing. A check protects this.
- Each kind of good thing always becomes the same kind of object, so there is nothing to guess or win.
- After finishing, Now rests for 45 minutes and offers another idea only when asked.
- Removed: badges, the trophy count, the "Doom-scroller" level, per-day tick marks. They measured the person instead of helping.
- Sample people get about ten weeks of sample history so their places look lived in.
- The timer uses the clock, not frames, and never keeps the screen on, so the phone can sleep.
- Offline: the whole app is stored on the first visit. Network first with a 2.5 second limit, so releases arrive and slow networks don't block.
- Browsers without 3D get a still picture of the place. The layout checks run in that mode, which keeps it tested.

## Learned
- A finish that dims by itself says "done" more clearly than any button.
- Light text on a pink dawn sky is unreadable. The text colour now follows the sky's real brightness.

## Fresh-eyes review 1 (what it said, what I did)
| Finding | What happened |
|---|---|
| The catcher is flat, counts catches and offers grammar homework. Weakest screen | Rebuilt in round 2 |
| The sun never visibly sets in the timer | The disc is now drawn against the visible horizon |
| Goodbye text runs across the scenery, never ends, new thing hidden | Clear sky behind the text, camera walks round to the new thing, dark after about eight seconds, "Stay a moment" fades first |
| "It grows while you're away" pulls people back | Goodbye now says "It stays. You don't have to look after it." The growing is only explained on the welcome and in the place |
| Study tip under a run, event on top of a dinner, vague ritual | Tips only for study, events never overlap the calendar, the ritual names three examples |
| "Still up", "Past your bedtime" scold, wrong for shift workers | "Hello", "Quiet hours", and bedtime moves after a late shift |
| Head of the figure slides instead of tilting, paper fold looks broken | Neck and real tilt, a fold in three steps |
| Paths, Check and You still look like the old form | Round 2 |
| The comparison was not blind: files were identical to the review set and pairs didn't match | Neutral copies with matched pairs next time |
