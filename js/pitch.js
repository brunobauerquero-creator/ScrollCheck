/* Why a thing is worth doing, in plain words: what you get, and which of your own goals it serves.
   Only what is true the moment you have done it. No promises about health, no numbers nobody can check. */
const GAINS = {
  g_franklin_am:["You start with one thing you chose yourself", "Two minutes, and the phone can stay down"],
  g_franklin_pm:["Your day ends on something that went right", "One honest line is enough"],
  g_aurelius:["What went well doesn't just slip away", "What bothered you is on paper, not in bed with you"],
  g_darwin:["Room to think one thought to the end", "You come back having been out"],
  g_davinci:["Your own questions instead of someone else's posts", "One thing you understand by the end"],
  g_tharp:["The first minutes of the day belong to you", "Small enough for bad mornings too"],
  g_angelou:["One thing moved forward, properly", "No switching back and forth for 25 minutes"],
  g_call:["You hear how they really are", "Someone will be glad you thought of them"],
  g_thanks:["Someone reads something kind from you today", "Two sentences, and it's said"],
  g_plan_we:["Something to look forward to", "It has a day and a time, so it can really happen"],
  g_cook:["A warm meal you made yourself", "One more dish you know how to cook"],
  g_stretch:["A break from sitting", "You're shown every move, so there's nothing to figure out"],
  g_walk:["Fresh air, and something other than a screen", "No plan needed, you can leave right now"],
  g_workout:["A full round of movement in seven minutes", "No equipment, no trip, no cost"],
  g_read:["Ten pages closer to the end of your book", "One story, and nobody interrupts it"],
  g_tidy:["One spot you like looking at again", "You see the result right away"],
  g_breathe:["Two minutes in which nobody wants anything from you", "You can do it right where you are"],
  g_mind:["It's written down, so you don't have to hold it", "You see what is urgent, and what isn't"],
  g_sketch:["You look at one thing properly", "A drawing that is yours, however it turns out"],
  g_city:["You'll see a familiar street differently", "A small story you can tell someone"],
  g_week:["You know what matters before the week decides for you", "Fewer things to keep in your head"],
  g_prep:["Tomorrow starts without searching for anything", "You can let go of today"],
  g_water:["A real pause in two minutes", "You get up from the screen"],
  g_nap:["Twenty minutes that belong to nobody else", "An alarm gets you up again"],
  g_dishes:["A clean kitchen and a new idea in your head", "The dull part passes with a good voice in your ear"],
  g_game:["Everyone at one table, doing the same thing", "It has an end, unlike a feed"],
  g_volunteer:["You're useful to someone near you", "You meet people who care about the same thing"],
  g_museum:["One room only, so it stays light", "You take one picture home in your head"],
  g_sunlight:["Daylight before the first screen", "You've been outside, whatever the day brings"],
  g_coffee:["Five minutes with nothing to react to", "The coffee while it's still hot"],
  g_letter:["Someone finds something real in their letterbox", "Your time goes to one person, not to everyone at once"],
  g_grat:["The day ends on something good", "Two minutes, and it's kept"],
  g_avoid:["The worst part, starting, is behind you", "You may stop after 15 minutes. That's the deal"],
  g_dance:["Three minutes that are nothing like sitting", "Nobody is watching"],
  g_trick:["Something to show at the next dinner", "Your hands are busy, so the phone isn't in them"],
  g_focusplace:["One hour for one thing", "A place where others are working too"],
  g_goodnews:["Five true stories, then it ends", "You know something good to tell someone"],
  "rest:off":["Nothing to finish and nothing to prove", "You're allowed to be bored", "It ends by itself"],
};
const ARCH_GAIN = { language:"One more thing you can say to a real person", instrument:"You make music instead of only hearing it", endurance:"You've been out, and you know you can do it", body:"You've used your body for something other than sitting", craft:"Something made with your own hands", creative:"Something exists that wasn't there before",
  habit:"It gets a fixed place in your day", skill:"A little more practice than yesterday", tech:"You build something instead of only using it", study:"Less waiting for you later", job:"One step closer to work you want", business:"Your idea leaves your head", money:"You know where you stand", travel:"The trip becomes a little more real", social:"Someone hears from you", community:"You're part of something near you" };
const PLAN_GAIN = { time:"The feed gets a little less of your day", feed:"What you do see is what you chose", offline:"Time that belongs to you", mind:"You notice what scrolling does with you" };
const FUTURE_ARCH = ["language", "job", "tech", "travel", "study", "business"]; // paths that lead towards the five-year picture

/* two or three things you get */
function gainsOf(c, ctx) {
  const st = APP.state, out = [...(GAINS[c.id] || [])], at = ctx?.at || now();
  if (!out.length) switch (c.kind) {
    case "path": { const p = st.paths.find(x => x.id === c.path), s = p?.steps[p.cur], n = p ? microDoneCount(p) : 0; out.push(ARCH_GAIN[p?.arch] || "A small step you can finish today"); if (s) out.push(p.log[c.id] ? "You've done it before, so it's easy to start" : `${n + 1} of ${s.micro.length} tasks done on "${s.t}"`); break; }
    case "place": out.push(...(c.golden ? ["The best light of the day, and it won't wait", "Something you saw yourself, not on a screen"] : c.cat === "focus" ? ["One hour for one thing", "A place where others are working too"] : ["You'll have been somewhere today", `About ${c.place.walk} minutes away, so nothing to plan`])); break;
    case "mail": out.push(c.cat === "social" ? "A promise kept" : "Off your mind in ten minutes", c.cat === "social" ? "You hear how they really are" : "Nobody has to ask you twice"); break;
    case "friend": out.push("They know you thought of them", "One line is enough to start again"); break;
    case "event": out.push("People who like the same thing", "It's today, so no long planning"); break;
    case "study": out.push("25 minutes less for the last evening", "You know what is still left to do"); break;
    case "task": out.push("One thing less on your list", "Small enough for right now"); break;
    case "revise": out.push(c.t.startsWith("List") ? "You see everything on one page" : "You find out what already sits", "One topic less for the last evening"); break;
    case "lecture": out.push("Five minutes now instead of an hour later", "You notice what you didn't understand"); break;
    case "letter": out.push("It's begun, and beginning is the hard part", "It stops knocking at the back of your mind"); break;
    case "project": out.push("Your project has a next step again", "I'll bring it back in time"); break;
    case "plan": out.push(PLAN_GAIN[ACT[c.planId]?.cat] || "Time that belongs to you", "You chose it for your 4-week plan"); break;
    case "health": out.push(...(c.cat === "rest" ? ["Twenty minutes that belong to nobody else", "You don't have to push through today"] : ["You get up and out", "Short enough to fit in now"])); break;
    case "sleep": out.push("Nothing more to do today", "Tomorrow's first good thing is already waiting"); break;
    default: out.push("Something that is really yours", "It has an end");
  }
  if (c.kind !== "event" && c.kind !== "sleep" && c.min <= 45 && out.length < 3) out.push(`Done by ${hm(new Date(+at + c.min * 6e4))}`);
  return out.slice(0, 3);
}

/* which of the person's own goals this serves. Rest is a reason too, and "no goal" is said openly */
function servesOf(c) {
  const st = APP.state, u = st.user, out = [], p = st.paths.find(x => x.id === (c.path || c.ev?.fits));
  if (p) { out.push({ ic:p.ic, t:p.label, d:p.goal }); if (u.future.y5 && FUTURE_ARCH.includes(p.arch)) out.push({ ic:"compass", t:"Your 5-year picture", d:u.future.y5 }); }
  const own = c.kind === "friend" ? ["friends"] : c.v || [], fits = VALUES.filter(v => u.more.includes(v.id) && (own.length ? own.includes(v.id) : v.cats.includes(c.cat)));
  fits.slice(0, c.cat === "social" ? 1 : 2).forEach(v => out.push({ ic:v.ic, t:v.label, d:`You want ${v.why}` }));
  const s = c.subj && Study.find(c.subj); if (s) out.unshift({ ic:"graduation-cap", t:s.name, d:s.exam ? `The exam is ${inDays(Study.left(s))}` : "Your subject" });
  const pr = st.projects.find(x => x.id === (c.project || Post.all().find(l => l.id === c.letter)?.from)); if (pr) out.unshift({ ic:"briefcase", t:pr.name, d:"Your project" }); else if (c.kind === "letter") out.push({ ic:"mail", t:"A free head", d:"Done is off your mind" });
  if (c.kind === "plan") out.push({ ic:"heart-pulse", t:"Your 4-week plan", d:`Week ${planWeek() + 1}: a little less scrolling` });
  if (["calm", "rest"].includes(c.cat)) out.push({ ic:"moon", t:"Switching off", d:"Rest counts. It doesn't need another reason." });
  if (!out.length && c.cat === "social") out.push({ ic:"users", t:"Someone who matters", d:"Not one of your goals, and still worth it." });
  if (!out.length) out.push({ ic:"check", t:"Just a good moment", d:"Not one of your goals, and that's fine." });
  return out.slice(0, 3);
}

/* the last card of every deck: nothing at all is a good choice too */
const offCard = (ctx) => ({ id:"rest:off", kind:"off", cat:"rest", min:10, e:1, where:"any", ic:"moon", v:[], src:[], tools:[], why:["Doing nothing is always an option"],
  ...(["evening", "late"].includes(ctx.T) ? { t:"Call it a day", d:"Enough for today. Put the phone down, look out of the window or lie on the floor. Ten minutes, or as long as you like." } : { t:"Nothing at all", d:"Put the phone down and do nothing. Look out of the window, lie on the floor, stare at the ceiling. Ten minutes, or as long as you like." }) });
