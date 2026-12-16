# ScrollWell: what to do instead of scrolling

**Live:** https://brunobauerquero-creator.github.io/scrollcheck/

ScrollWell starts with the Scroll Check, a 3-minute self-check on how social media treats you. Then it becomes a personal agent: tell it who you want to become, and whenever you reach for your phone it has the next good thing ready. It does not block apps. It gives you something better to do.

The first Scroll Check prototype is kept at [`/v1/`](https://brunobauerquero-creator.github.io/scrollcheck/v1/).

## What's inside

| Part | What it does |
|---|---|
| Onboarding | Five short chapters: you, your scrolling (the Scroll Check), your future (5, 10 and 20 years, things to learn, people you admire), your week (what you want more of, your rhythm, your scroll moments), your apps |
| Scroll Check | 16 questions from our 2026 survey (n = 51), four profiles (Overloaded, Autopilot, Comparer, Intentional) and a 4-week plan of small actions |
| Now | The agent picks the next good thing for this moment: free time, energy, place, weather, daylight, your paths, promises, deadlines and events. "Why this?" shows its reasons and the tool calls behind them |
| Ask | Plain words in, ideas out: "I'm tired and have 20 minutes", "something social" |
| Paths | Any goal becomes a path of small steps: 70 ready-made interests across 16 path types, plus anything typed in your own words |
| Day | Your calendar with the gaps filled, exportable to any calendar app |
| Scroll catcher | Opening Instagram or TikTok opens ScrollWell first, with three better ideas for the next 15 minutes |
| Good news | Five true, sourced stories a day, then the feed ends |
| You | Weekly life satisfaction (the number we work on, not screen time), what you did instead of scrolling, badges, connections, data export and delete |
| Sample profiles | Five different lives (student, engineer, nurse on shifts, apprentice, parent) to explore without touching your own data |

## Real, and simulated

**Real:** the Scroll Check and plan, paths, the suggestion engine, sunrise and sunset for 22 European cities, live weather (Open-Meteo, no account), calendar file import (.ics, read on the device), calendar export, the scroll catcher link, everything you log, offline use and installing to the home screen.

**Simulated:** the AI agent is rule-based, and the app connections (Google Calendar, Gmail, Maps, Moodle, Strava and others) use realistic sample data. Each one is modelled as an MCP connector with read-only tools, shown under You, Under the hood.

## Privacy

Everything is stored in the browser on this device (localStorage). No account, no tracking, no server. Export or delete everything from the You tab.

## Try it in demos

| Link | Opens |
|---|---|
| `?profile=lena` (or jonas, sofia, adam, claire) | A sample profile |
| `?time=07:40` | Pretends it's that time, to show how ideas change through the day |
| `?from=instagram` | The scroll catcher, as if Instagram was just opened |

## Set up the scroll catcher

- **iPhone:** Shortcuts, Automation, New Automation, App, pick Instagram, Is Opened, Run Immediately, action Open URLs with `https://brunobauerquero-creator.github.io/scrollcheck/?from=instagram`.
- **Android:** an automation app such as MacroDroid: trigger App launched, action Open website with the same link.

## Files

```
index.html            app shell
app.css               the ScrollWell look (blush, coral, sky, sunshine, ink; Fredoka and Nunito)
js/icons.js           Lucide icon subset
js/content.js         all content: questions, actions, news, interests, path templates, mentors, cities, connectors, sample profiles
js/engine.js          storage, scoring, paths, sample data, daylight, weather, calendar files, the agent
js/ui.js              navigation, sheets, toasts, events
js/setup.js           welcome, onboarding, Scroll Check quiz
js/now.js             Now, timer, ask, scroll catcher
js/views.js           Paths, Day, Check, You
sw.js                 offline support
manifest.webmanifest  install as an app
v1/                   the first Scroll Check
```

No build step. Any static host works: push to GitHub Pages, or drag the folder onto Netlify Drop. When you change files, bump `VERSION` in `sw.js`.

## From prototype to product

1. Replace the rule-based agent with an LLM that calls the same tools, with every tool call shown to the user.
2. Swap sample data for real MCP connectors (calendar, mail, maps, learning platforms), read-only and approved one by one.
3. A native app for Screen Time and Digital Wellbeing APIs, reminders and a catcher that lets you through after you choose.
4. Validate with a larger panel and a field test that measures real use and life satisfaction over four weeks.

## Credits

Icons: [Lucide](https://lucide.dev) (ISC). Weather: [Open-Meteo](https://open-meteo.com). Daylight: after SunCalc by Vladimir Agafonkin (BSD). Fonts: Fredoka and Nunito (SIL Open Font License). Good news stories link to their sources.
