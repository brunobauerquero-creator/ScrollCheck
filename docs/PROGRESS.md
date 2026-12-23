# Progress

## Where things stand
Round 1 is built and passing its checks. Next: fresh-eyes review, fixes, release.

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
