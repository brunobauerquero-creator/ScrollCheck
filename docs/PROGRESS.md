# Progress

## Where things stand
All three rounds are live, the newest as version 4.3.0. Everything in `docs/VISION.md` is live. What is left is listed under "Still weak" below.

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

## Fresh-eyes review 2 (blind pairs, old against new)
The new version won on five of seven moments and overall. The old one won on plain information: goals in words, a scale you can tap, a clear sentence in the catcher.

| Finding | What happened |
|---|---|
| "You'll make it if you leave now" is false urgency, "You're out" is puzzling | The sunset says when to leave and lasts until the sun is down. The catcher says what happened: "You opened Instagram. How about this first?" |
| The check story opens with a yearly total, which shames | It now starts with one quarter hour. The year is behind a link for people who want it. The "Overloaded" label is gone from the screen |
| Five seconds of fake feed every time is blocking by another name | The full scene runs once, ever. After that about one second. Ideas under five minutes come first |
| Letting a worry go had a second ending and made a keepsake of it | Ends with the boat, then goodbye. A check makes sure the words are not stored |
| Goals hidden behind a picture, "Raise the sun" unclear | The words stand under the picture, and numbers from 0 to 10 can be tapped |
| An electrician's future showed a gazebo | Places of work by field, real words on the signposts, the next steps of the path stand along the way |
| Stretching changes sides too fast, no time left shown | Twelve second swings, minutes left in words |
| 02:30 assumes bed | "I'm awake for a reason" gives quiet ideas for five hours |
| No cue when the phone is locked | Said plainly before the start: "If the phone locks, I can't ring" |

## Fresh-eyes review 3
Asked what the app is, from pictures alone, the reviewer wrote: "A gentle companion that meets you when you open Instagram, offers one small real thing instead, and keeps what you did on an island that never punishes you."

| Finding | What happened |
|---|---|
| Six minutes of questions before any value | "Give me one good thing now" on the welcome. No questions, small ideas first, and the setup waits on Now |
| Nobody says that the catcher needs a phone automation | Said at the end of the setup, with the way to do it |
| One and a half hours were drawn as two full dots | Dots can be parts of an hour |
| "That was your week" on a Wednesday | "The last seven days", except on Sunday and Monday |
| The week's film drops back into "Do it" | Ends with goodbye and dark, then Now rests |
| Boats changed colour as they grew | A real bug: the colour came from the growth. It now comes from the thing itself |
| Nothing visibly grows after three weeks | Growth stretched over months, and houses gain a floor. The return plays it back |
| Check is flat and long | Four steps instead of five, and the last one is the person's own island |
| Catcher too slow the first time, "Stopped." sounds like blocking | About three seconds, two short lines |
| "Keep it" cut off, lamp posts in front of signs, bright sheet at night, squats too fast | Fixed |
| No London, long city list | London and Edinburgh added, "Somewhere else" comes first and uses the phone's time zone for the light |
| "It would put a kite here" makes collecting the reason | Removed from the setup |

## Tried and dropped
- Paper folding with a stretched 3D sheet: looked broken. Replaced by three drawn folds.
- A worry kept as a paper boat on the island: turned relief into a keepsake.
- The yearly total as the opening of the check: honest but shaming.
- A five second catcher every time: blocking by another name.
- Bars for calendar events in the day's light: nobody could read them.
- Badges, trophy count, levels, the row of day ticks, "last week" next to this week.
- A picture of an island made of dots as the end of the check: the real one says more.

## After the three rounds: phone, figure, words (4.3.0)
- No iOS Simulator on this machine (Xcode is missing), so nothing here replaces a real phone. `/lab/phone/` measures speed, vibration, sound, voices, turning the phone over, leaving and coming back, and press and hold, and gives a text to copy.
- Hardened for phones: graphics that the system takes away in the background come back, a device that can't keep up gets fewer pixels instead of fewer things.
- A real bug found on the way: with reduced motion the clock of slow loops ran two to five times too slowly. Fixed, with a check.
- The figure and the tide are now 3D and happen on the person's own island. The drawn versions remain for browsers without 3D.
- All 272 phrases were looked up: 24 were replaced or got a note, among them Swedish "Snälla" (not how you order), a French card that existed twice, and forms that differ for men and women. Sources in `docs/WORDS.md`.

### Fresh-eyes review 4 (with a movement teacher's eye)
| Finding | What happened |
|---|---|
| Cobra without hands on the floor, a rest pose that hovers, locked knees under "knees soft" | Every pose worked out again so that hands, knees and toes touch the mat, and the body does what the words say |
| "Round and arch" (found while checking) bent the wrong way for each cue | Turned around |
| Neck stretch rocks instead of resting | Ten seconds a side, staying at each end |
| Evening shallows look like sand | They take their colour from the deep water |
| Water starts after the word, eye splits between text and edge | It sets off with the word, and the words stand on the water |
| "5 minutes in all" counts down | "5 minutes left" |
| Moves that face the floor need a sound | Offered at the start, off until turned on |

## A figure that can look like you (4.4.0)
- The blue figure became a person: real proportions, arms and legs that bend as one surface, a face, hands with fingers, hair and clothes. Shapes stay soft and simple, so it is still a figure and not a portrait. The same person appears in the films, the drawn fallback and the round picture in You.
- Natural skin tones replace the blue. Eight tones from light to dark, all equal in the list. The start look is a middle tone that nobody has to keep.
- The look is optional. It lives in You, and the end of the setup has one quiet link to it. No setup step asks, and nothing is guessed from name, age or city. "Start again" takes everything back.
- No unlocking, no collecting, no new items over time: every choice is there from the first day.
- The editor always shows daylight, because at dusk a chosen skin tone looked like a different one.
- A real bug found on the way, also in 4.3.0: when the weather arrived, repainting the page removed the classes a living part had set on its host. It could break the feed in the catcher and the story in the check. Fixed in `js/morph.js`, with a check.
- On a slow connection the walk into the future was empty until its 3D code had loaded. Its first words are now there at once.
- Reviewed by its maker only: every pose and ten looks from several sides. No fresh-eyes review this time.

## Small phones and phones held sideways (4.4.1)
Walked through every screen and activity in WebKit at the sizes Safari really leaves free: 375 x 553, 440 x 800, 734 x 340, and a desktop.
| Finding | What happened |
|---|---|
| On a small iPhone the panel hid the legs in every exercise, sideways it hid the whole figure | The figure has its own space above the panel, or beside it when the phone lies on its side |
| Sideways there was no sheet to draw on, and "Done" covered the choices in the look editor | Two columns when the phone lies on its side |
| The top of the chord screen could not be reached when it was taller than the space | Centred only when it fits |
| Without 3D the figure never got the chosen look, and in 4.4.0 its head was drawn dark | Both fixed, with a check |
| Speech card stuck to the left edge on wide screens, tempo buttons off centre | Centred |
| Turning the phone in the middle of an exercise, a drawing, a note or the look editor | Nothing is lost, nothing restarts |

## On a simulated iPhone (4.4.2)
Xcode 27.3, iPhone 18 Pro with iOS 27.3, in the real Safari and as a home screen app: every screen, all eleven activities, finger drawing, press and hold, swiping, the phone keyboard, dark mode, turning the phone, leaving and coming back, locking, no connection, a dead connection.
| Finding | What happened |
|---|---|
| Safari's forced dark mode reversed the row of skin tones, so a dark tone looked light and the other way round | The page says it is made for light only, and Safari respects that |
| The bars above and below the page kept a random colour from loading, bright blue on pale pages, still lit while the goodbye goes dark | `js/edges.js`: two thin edges carry the colour that is really there and are renewed when it changes |
| With Safari's tab bar only 292 px are left sideways: buttons lay on each other, the camera covered the drawing sheet | Laid out for that height, clear of the camera |
| "Return" on the keyboard did nothing and left it over the button | It puts the keyboard away |
| Connected, but nothing arrives, as on a train: 10.5 seconds until the island was there | 4.3 seconds. After one request has waited in vain, the stored copy answers at once |
| The iPhone keeps the home screen app apart from Safari, so a finished setup was gone | The app's welcome screen can bring it over from an export |
Worked as it should: 30 pictures a second in the exercises, exercises wait while you're away, phone-down mode counts through the lock, everything works without a connection, VoiceOver gets headings and named buttons.

## Cards to swipe, and speaking (4.5.0)
- Swiping is what feeds are made of, so the deck is the opposite of one: five cards, the last one is "nothing at all", no loop, no reload, no reshuffling while you look. Choosing a later card lets the ones before it step back for today. Choosing rest holds nothing against them.
- "Do it" and "More" stay in place when a card opens. The list "Also fits right now" is gone, the deck replaces it.
- Reasons say only what is plainly true once it is done. No health claims, checked automatically. Goals come only from what the person told the app. If none fits, the card says so.
- In the catcher there is still one choice at a time, now with its reasons, and with rest at the end.
- Speaking: the wish for it is newer than the rule "no requests to anyone but the weather service". The app itself still sends nothing. But a browser may let Apple, Google or Microsoft turn sound into words, so the app says that before the first time, uses recognition on the device where the browser offers it, and has a second way in which the sound never leaves the device.
- Recordings live in the browser's database, up to three minutes each. They travel with export and import, go with "Delete everything", and are deleted when a thought is folded and let go.
- A security review of 4.5.0 found gaps, closed in 4.5.1, each with a check: consent now counts per language and only for who handles the sound, a preference or an imported file is no consent, and calling something off also stops a microphone that was still waiting for permission.
- Found on the way: calling Mum counted as "time with friends". Now family is family.

## Islands, study, letters, long goals (4.6.0)
The yardstick for all of it was the owner's sentence: the app should never lose its calm. So every new picture moves once and then rests (checked), Now did not get a single new block, and each new screen begins with one thing.
- **Landscapes.** Ten kinds of land for the kinds of goals: mountain, staircase with a library, terraces, harbour, village, town, stage, workshop, lanterns, grove. What is done is built, what is ahead is only marked out. Nothing ever breaks or sinks.
- **Study.** Read before building: Dunlosky 2013, Roediger and Karpicke 2006, Cepeda 2008, Biwer 2023, Smits 2025, Albulescu 2022, as abstracts from Europe PMC. Testing yourself and spreading it out are well supported, so the plan is built on them. A best rhythm for breaks is not: one study found fixed breaks helped mood and concentration, another found no overall difference. So 25 and 5 is offered as a start, and the app says so. The gap between two tests goes from 30 percent of the time left at one week to 7.5 percent at one year, inside the ranges Cepeda measured.
- **Letters.** One at a time, never a count in red, no word of reproach when a date has passed. The app cannot remind anyone while it is closed and says so; the calendar file has alarms.
- **Money.** What is left each month, goals one after the other, and what interest would add at a rate the person chooses. No products, no tips. It says that rates change and that whatever promises more can lose value.
- **Photos** were turned down once, because they become a feed of yourself. Now they belong to one thing on the island and are seen only there. They are drawn anew, which removes the place hidden in the file.
- Notes apps, bank and booking are listed as connections and shown with sample data, labelled as such. What works for real today: pasting a table of contents, and calendar files, including exams entered as whole days.
- A security review of 4.6.0 found that a manipulated import file could put its own attributes on a button in the trip screen. Closed in 4.6.1 at both ends: attributes are no longer written by text replacement, and the id of a path is only accepted if it is plain. A check tries five such files.
- Bugs found on the way: a comment had swallowed the line that dims the glitter of the sea at night, and house, lighthouse and jetty never answered a tap.

## The film (4.7.0)
- It plays once, for everyone who has not seen it yet, also for people who already use the app. Then never again by itself. It waits in You and on the welcome screen.
- It starts silent with captions, because sound is off until someone turns it on, and browsers allow nothing else. Whoever taps for sound in the first 20 seconds hears it from the beginning.
- Never in the way: not when the feed was just opened, not in a sample profile, not without a connection. With reduced motion or data saving it waits for a tap. If it can't be played, the app opens as if there were none, and it doesn't count as seen.
- The app behind it rests and is drawn only when the film is about to end.
- The film is not stored for offline use: 27 MB would be too much to keep without asking.
- Its companion scenes show the goal. The film says so on screen, and "About ScrollWell" says it too.
- Found on the simulated iPhone: Safari laid its own captions over ours, and the first tap on Skip was lost when it also brought the controls back. Both fixed.
- Portraits only of people who are no longer alive. Living celebrities would look like supporters of the app.

## Still weak
- 4.7.1, a new score. One theme of five notes starts at the fire, breaks off when everyone has their own light, comes back with the companion and is only finished at the last fire. The low notes play in less than half of the film and enter on the lines that matter. The music sits as far behind the voice as in the film it was measured against, and a speech test understands as many words as before. Picture, voices and captions are unchanged.
- The companion the film promises does not exist yet. It needs an AI service, real connections and a server. Until then the film is ahead of the app.
- Subjects, bank and bookings need real connections, which need accounts and a server. That is a decision for the owner.
- Speaking was tested with a stand-in for the browser's recognition and with a generated tone, not with a real voice. On the simulated iPhone only up to the choice, because the next step would open the Mac's own microphone.
- A simulator runs on a Mac. Speed, warmth, battery, vibration and turning the phone over still need a real phone.
- No native speaker has judged tone or region of the word cards. `docs/WORDS.md` is laid out for that.
- The films are still flat drawings. They are explainers, so this is a style, not a gap, but it shows.
- An island with one kind of activity gets crowded with one kind of thing (Claire's windmills).
- Voices still wait for the first result from a real phone.
