# ScrollWell: what to do instead of scrolling

**Live:** https://brunobauerquero-creator.github.io/ScrollCheck/

ScrollWell starts with the Scroll Check, a 3-minute self-check on how social media treats you. Then it becomes a personal agent: tell it who you want to become, and whenever you reach for your phone it has the next good thing ready. It does not block apps. It gives you something better to do.

**The film:** [3 min 46, with sound](https://brunobauerquero-creator.github.io/ScrollCheck/media/film.mp4). It plays once when the app is opened for the first time, can be skipped, and waits in You. **Trailer:** [35 seconds, no sound](https://brunobauerquero-creator.github.io/ScrollCheck/media/trailer.mp4). **Gallery of every living part:** [/lab/](https://brunobauerquero-creator.github.io/ScrollCheck/lab/).

The first Scroll Check prototype is kept at [`/v1/`](https://brunobauerquero-creator.github.io/ScrollCheck/v1/).

## What's inside

| Part | What it does |
|---|---|
| Your place | One small 3D island that is yours, in your city's real daylight and weather. Every good thing you do puts something lasting on it. It grows with time, not with visits, and nothing on it ever withers |
| Now | The next good thing for this moment: free time, energy, place, weather, daylight, your paths, promises, deadlines and events. "Why this?" shows the reasons. After you finish something, the app rests |
| Ideas | Five cards to swipe through: four that fit this moment, then "nothing at all". Each opens to show what you get and which of your own goals it serves. The deck has an end and does not start over |
| Remembering | Tap any house or boat: when it was, where, a note, your voice, photos. Photos are made smaller, lose the location hidden in the file, and stay on the device |
| Islands and journey | Every goal is an island with a landscape that fits it and a bridge that grows with each step. "Your journey" is one line: what is behind you, today, what is ahead |
| Study | Subjects, exams and topics become one next thing, planned by testing yourself and spreading it out (sources in the app). A quiet screen for focus and breaks. Exams in a calendar file are found by themselves |
| Post office | Everything with a date, also for your own projects. One letter comes when it is time to begin, and a calendar file can knock when the app is closed |
| Travel and money | A trip finds free weeks between your exams and appointments and hands its planning to the post office. The money road shows when it is enough, and what staying with it does over the years. Arithmetic, not advice |
| Speaking | Wherever you write, you can speak: turned into words by the browser, or kept as a recording on this device. It asks first and listens only after a tap |
| Players | "Do it" opens help with the thing itself: breathing with the tide, someone to move with, words out loud, a beat with chord shapes, a sketch pad, a sheet of paper, the first line of a hard call, or phone-down mode where the sun sets over exactly your time |
| Your figure | The person who moves with you can look like you: skin, build, hair, headscarf, beard, glasses, clothes. Optional, in You. The setup never asks, and nothing is guessed from your name, age or city |
| The finish | Press and hold, it lands on your island, the app says goodbye and goes dark |
| Paths | Any goal becomes a path of small steps: 70 ready-made interests across 16 path types, plus anything typed in your own words. "Walk into your future" turns your picture of 5, 10 and 20 years into a landscape you scroll through |
| Day | What is left of your day, in the light of your city, with ideas for the gaps. Exportable to any calendar app |
| Scroll catcher | Opening Instagram or TikTok opens ScrollWell first: the feed slows down, stops, and one good idea is left. The app you opened is always one tap away |
| Scroll Check | 16 questions from our 2026 survey (n = 51), four patterns and a 4-week plan of small actions. Your day is drawn to scale, and so is what one quarter hour of it becomes |
| Good news | Five true, sourced stories a day, then it ends |
| Nights | A lighthouse that breathes with you until the screen is dark, and quiet ideas for people who are awake for a reason |
| The film | Where we come from, what the feed does to an evening, and the companion this is meant to become. Shown once at the first opening, silent until you tap for sound, with captions and a Skip button. Its companion scenes show the goal, not this prototype, and say so |
| Films | Four short explainers drawn in code, with captions, and a twenty second film of your own week |
| You | Weekly life satisfaction, connections, data export and delete |
| Sample people | Five different lives (student, engineer, nurse on shifts, apprentice, parent) to explore without touching your own data |

Every living part can be opened alone, in all its states, in the gallery at [`/lab/`](https://brunobauerquero-creator.github.io/ScrollCheck/lab/). [`/lab/phone/`](https://brunobauerquero-creator.github.io/ScrollCheck/lab/phone/) is a two minute test for a real phone; nothing is sent, you copy the result.

## Real, and simulated

**Real:** the Scroll Check and plan, paths, the suggestion engine, sunrise and sunset for 24 European cities (elsewhere estimated from the time zone), live weather (Open-Meteo, no account), calendar file import (.ics, read on the device), calendar export, the scroll catcher link, everything you do and the island it builds, offline use and installing to the home screen.

**Simulated:** the AI agent is rule-based, and the app connections (Google Calendar, Gmail, Maps, Moodle, Strava and others) use realistic sample data. Each one is modelled as an MCP connector with read-only tools, shown under You, Under the hood.

## Privacy

Everything is stored in the browser on this device (localStorage). No account, no tracking, no server. Fonts and libraries ship with the app, so the only request to anyone else is the weather lookup. Export or delete everything from the You tab.

## Try it in demos

| Link | Opens |
|---|---|
| `?profile=lena` (or jonas, sofia, adam, claire) | A sample profile |
| `?time=07:40` | Pretends it's that time, to show how ideas change through the day |
| `?from=instagram` | The scroll catcher, as if Instagram was just opened |
| `?day=sunday` | Pretends it's the coming Sunday. After 15:00 the week's film is offered on Now |
| `?away=23` | Coming back after 23 days |

## Set up the scroll catcher

- **iPhone:** Shortcuts, Automation, New Automation, App, pick Instagram, Is Opened, Run Immediately, action Open URLs with `https://brunobauerquero-creator.github.io/ScrollCheck/?from=instagram`.
- **Android:** an automation app such as MacroDroid: trigger App launched, action Open website with the same link.

## Files

```
index.html            app shell
app.css               the ScrollWell look (blush, coral, sky, sunshine, ink; Fredoka and Nunito)
css/alive.css         the living layer: place, players, scenes
js/content.js         all content: questions, actions, news, interests, path templates, mentors, cities, connectors, sample people
js/engine.js          storage, scoring, paths, sample data, daylight, weather, calendar files, the agent
js/morph.js           updates the page in place, so living parts are never rebuilt
js/stage.js           the contract every living part follows: start, pause, finish, clean up, reduced motion
js/modules.js         the list of living parts
js/mods/              the living parts, loaded when needed (world.js is the 3D place)
js/place.js           what is on your island and the light it stands in
js/edges.js           gives the iPhone the right colour for its bars
js/pitch.js           what each action gives you, and which goal it serves
js/voice.js           speaking instead of typing
js/shelf.js           recordings and photos, in the browser's database on this device
js/memory.js          your place: what each thing stands for, your islands, the journey
js/study.js           subjects, topics, what comes next, and the studies behind it
js/post.js            letters with a date, and your projects
js/goals.js           trips and money
js/do.js              which player helps with what, the finish, the goodbye
js/opening.js         the film at the first opening
js/ui.js, now.js, setup.js, views.js, boot.js   screens and navigation
lab/                  the gallery
vendor/, fonts/, img/ shipped libraries, fonts and still pictures
media/                the film with its captions, and the trailer (rendered by tools/trailer.mjs)
sw.js                 offline support
tools/                local server, checks, screenshots (not needed by the site)
docs/                 vision, progress, check results
v1/                   the first Scroll Check
```

The site has no build step. For development: `npm install`, then `npm start` (app and gallery on localhost:4173) and `npm run check` (all automated checks, about a minute). Raise `VERSION` in `sw.js` with every release.

## From prototype to product

1. Replace the rule-based agent with an LLM that calls the same tools, with every tool call shown to the user.
2. Swap sample data for real MCP connectors (calendar, mail, maps, learning platforms), read-only and approved one by one.
3. A native app for Screen Time and Digital Wellbeing APIs, reminders and a catcher that lets you through after you choose.
4. Validate with a larger panel and a field test that measures real use and life satisfaction over four weeks.

## Credits

3D: [three.js](https://threejs.org) (MIT). Icons: [Lucide](https://lucide.dev) (ISC). Weather: [Open-Meteo](https://open-meteo.com). Daylight: after SunCalc by Vladimir Agafonkin (BSD). Fonts: Fredoka and Nunito (SIL Open Font License). Good news stories link to their sources. All scenes, figures and sounds in the app are made in code for it.

The film: footage by [Coverr](https://coverr.co); archive film "A Date With Your Family" (1950) and "Radio and Television" (1940) from the Prelinger Archives, public domain; portraits from Wikimedia Commons, public domain and CC0, only of people who are no longer alive; Cueva de las Manos photos by Hiroki Ogawa, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), cropped and colour graded; score composed for the film and played with recordings from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) (CC0); voices, sound effects and parts of the music made with ElevenLabs. The people shown did not take part in the survey and do not endorse the app. Every source is listed in [docs/FILM.md](docs/FILM.md).

Word cards were checked against [Wikivoyage](https://en.wikivoyage.org) phrasebooks and [Tatoeba](https://tatoeba.org) sentences, see `docs/WORDS.md`.
