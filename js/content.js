/* ScrollWell content: everything the app knows, kept apart from the logic so it can be edited without touching code.
   Voice: talk to one person as "you", warm and plain, never shaming. No emoji, no long dashes. */

/* ============================================================ SCROLL CHECK (from the survey questionnaire) */
const BLOCKS = [{ id:"habits", label:"Habits" }, { id:"pull", label:"Pull" }, { id:"comp", label:"Comparison" }, { id:"you", label:"You" }];
const FREQ = ["Never","Rarely","Sometimes","Often","Very often"];
const AGREE = ["Strongly disagree","Disagree","Neither agree nor disagree","Agree","Strongly agree"];
const APPS = ["Instagram","TikTok","YouTube","WhatsApp","Snapchat","X","BeReal","Pinterest","Reddit","LinkedIn","Facebook"];
const s5 = (labels) => labels.map((l, i) => ({ v:i + 1, l }));

const QUESTIONS = [
  { id:"TIME", b:"habits", type:"time", ic:"clock", text:"On a typical day, roughly how much time do you spend on social media?", hint:"Your best estimate is fine." },
  { id:"APPS", b:"habits", type:"multi", ic:"smartphone", text:"Which of these apps do you open every day?", hint:"Select all that apply." },
  { id:"PASSIVE", b:"habits", type:"single", ic:"message-circle", text:"When you are on social media, what do you mostly do?",
    opts:s5(["Mostly scroll and watch","More scrolling than chatting","About half and half","More chatting and posting","Mostly chat, post or create"]) },
  { id:"BED", b:"habits", type:"single", ic:"moon", text:"In a typical week, on how many nights do you use social media in the last 30 minutes before falling asleep?",
    opts:[{v:0,l:"0 nights"},{v:1.5,l:"1 to 2 nights"},{v:3.5,l:"3 to 4 nights"},{v:5.5,l:"5 to 6 nights"},{v:7,l:"Every night"}] },
  { id:"MORNING", b:"habits", type:"single", ic:"sunrise", text:"On a typical day, do you check social media within 10 minutes of waking up?",
    opts:[{v:1,l:"Yes, usually"},{v:0,l:"No, usually not"}] },
  { id:"TRIGGER", b:"habits", type:"single", ic:"circle-help", text:"What most often makes you open a social media app?",
    opts:[{v:"boredom",l:"Boredom"},{v:"habit",l:"Pure habit, I don't really decide"},{v:"lonely",l:"Feeling lonely"},{v:"stress",l:"Stress, or avoiding something"},{v:"fomo",l:"Fear of missing out"},{v:"info",l:"Looking for information or ideas"}] },
  ...["stay on social media longer than you planned?","use social media to escape bad moods or problems?","try to use social media less, without success?","lose sleep, study or work time because of social media?"]
    .map((t, i) => ({ id:`PULL${i + 1}`, b:"pull", type:"single", ic:"smartphone", stem:"In a typical week, how often do you…", text:t, opts:s5(FREQ) })),
  ...["When I scroll, I compare my life with the lives I see.","Other people's posts make my own life feel less exciting.","I compare my looks with people I see on social media.","After scrolling, I feel worse about what I've achieved."]
    .map((t, i) => ({ id:`COMP${i + 1}`, b:"comp", type:"single", ic:"users", stem:"How much do you agree?", text:t, opts:s5(AGREE) })),
  { id:"LS", b:"you", type:"scale11", ic:"heart", text:"Overall, how satisfied are you with your life these days?" },
  { id:"GOAL", b:"you", type:"single", ic:"target", text:"If you could change one thing about how you use social media, what would it be?",
    opts:[{v:"time",l:"Spend less time on it overall"},{v:"bed",l:"Use it less in bed before sleeping"},{v:"focus",l:"Get distracted by it less while studying or working"},{v:"comp",l:"Compare myself less with what I see on it"},{v:"habit",l:"Check it less often out of habit"},{v:"none",l:"Nothing, I'm happy with how I use it"}] },
];
const TRIGGER_LABEL = { boredom:"Boredom", habit:"Pure habit", lonely:"Feeling lonely", stress:"Stress", fomo:"Fear of missing out", info:"Looking for ideas" };

const EXAMPLE_CHECK = { TIME:195, APPS:["Instagram","TikTok","WhatsApp","YouTube"], PASSIVE:2, BED:5.5, MORNING:1, TRIGGER:"boredom",
  PULL1:4, PULL2:3, PULL3:3, PULL4:3, COMP1:4, COMP2:4, COMP3:3, COMP4:4, LS:6, GOAL:"bed" };

const PROFILES = {
  intentional:{ name:"The Intentional User", short:"Intentional", tone:"t-sky", bg:"var(--sky-soft)", ic:"sun",
    lede:"You mostly use social media on your own terms. Your plan protects what already works and adds a few extra wins.",
    agent:"You already use your phone on purpose, so I'll mostly help you grow: bigger steps on your paths, fewer nudges." },
  autopilot:{ name:"The Autopilot", short:"Autopilot", tone:"t-sun", bg:"var(--sun-soft)", ic:"smartphone",
    lede:"Comparing is not your main thing. The pull is: apps open out of habit or boredom. Your plan adds a little friction and gives you back your defaults.",
    agent:"Your apps open on autopilot, so I'll give you a better default for those moments: short, easy and ready before you reach for the feed." },
  comparer:{ name:"The Comparer", short:"Comparer", tone:"t-coral", bg:"var(--coral-soft)", ic:"users",
    lede:"You don't feel hooked, but what you see sticks with you. Your plan reshapes your feed so it lifts you up instead of leaving you behind.",
    agent:"What you see online sticks with you, so I'll keep everything about your own progress. No rankings, no other people's highlights." },
  overloaded:{ name:"The Overloaded", short:"Overloaded", tone:"t-coral", bg:"var(--coral-soft)", ic:"heart",
    lede:"A strong pull and a lot of comparing at the same time. That is a lot to carry. Your plan starts small on both and builds up week by week.",
    agent:"A strong pull and a lot of comparing is a lot to carry. I'll start small, show up at your scroll moments and keep things gentle." },
};

const CATS = { time:"Time and habits", feed:"Your feed", offline:"Offline life", mind:"Mindset" };
/* M01 to M10 are the actions rated in Q25 of the questionnaire; yes = share answering "Yes" (n = 51, Oct to Nov 2026).
   w = fit with [pull, comparison, low life satisfaction] */
const ACTIONS = [
  { id:"M01", yes:73, cat:"time", e:1, w:[.9,.2,0], goal:["focus","habit"], ic:"bell-off", title:"Turn off non-human notifications", how:"Turn off notifications for likes and suggestions. Keep messages from friends." },
  { id:"M02", yes:60, cat:"time", e:2, w:[1,0,0], goal:["time"], ic:"timer", title:"Set a daily time limit", how:"Put a daily limit on your most-used app in Screen Time or Digital Wellbeing." },
  { id:"M05", yes:43, cat:"time", e:1, w:[.7,0,0], goal:["habit","focus"], ic:"smartphone", title:"Move social apps off your home screen", how:"Put them in a folder on the last page. Out of sight, out of thumb." },
  { id:"M08", yes:43, cat:"time", e:1, w:[.6,0,0], goal:["bed"], ic:"moon", title:"Black and white after 21:00", how:"Schedule grayscale in your accessibility settings. Grey feeds are far less sticky at night." },
  { id:"M03", yes:37, cat:"time", e:2, w:[.8,0,.4], goal:["bed"], ic:"battery-charging", title:"Charge your phone outside the bedroom", how:"Your phone sleeps in another room. A cheap alarm clock wakes you up." },
  { id:"M06", yes:67, cat:"time", e:2, w:[.7,0,.3], goal:["habit","focus"], ic:"sunrise", title:"No social media in the first 30 minutes", how:"No feeds until you have showered and had breakfast." },
  { id:"M09", yes:47, cat:"offline", e:2, w:[.4,0,.8], goal:["time"], ic:"footprints", title:"Swap one scroll for a walk or workout", how:"Three times a week, replace one scrolling session with a walk, a run or the gym." },
  { id:"M04", yes:54, cat:"feed", e:1, w:[0,1,.3], goal:["comp"], ic:"eye-off", title:"Unfollow or mute 10 accounts", how:"Mute anyone who leaves you feeling behind rather than inspired." },
  { id:"M07", yes:49, cat:"offline", e:3, w:[.8,.2,.4], goal:["time"], ic:"leaf", title:"Take one offline half-day a week", how:"Pick a fixed slot, for example Sunday morning, and log out of every social app." },
  { id:"M10", yes:18, cat:"time", e:3, w:[1,.4,0], goal:["time","habit"], ic:"trash-2", title:"Delete your most-used app for 7 days", how:"Reinstall it after a week only if you truly missed it." },
  { id:"A01", cat:"mind", e:1, w:[.6,0,0], goal:["habit"], ic:"circle-help", title:"Ask: why am I opening this?", how:"Name the reason before each unlock. Bored? Open ScrollWell instead and take the next good thing." },
  { id:"A02", cat:"feed", e:1, w:[.3,.6,0], goal:["comp"], ic:"users", title:"Switch to the Following feed", how:"Use Following instead of For You, so you see people you chose." },
  { id:"A03", cat:"feed", e:1, w:[0,.7,0], goal:["comp"], ic:"eye-off", title:"Hide like counts", how:"Instagram lets you hide likes on other people's posts. Numbers invite ranking." },
  { id:"A04", cat:"mind", e:1, w:[0,.4,.9], goal:["comp","none"], ic:"notebook-pen", title:"Three good things", how:"Every evening, note three things that went well in your own day." },
  { id:"A05", cat:"offline", e:2, w:[0,.3,.8], goal:["none"], ic:"users", title:"See a friend, not a story", how:"Once a week, meet someone you would otherwise only watch online." },
  { id:"A06", cat:"offline", e:2, w:[0,0,1], goal:[], ic:"hand-heart", title:"Talk it through", how:"If you have felt low for a while, talk to someone you trust or a support service near you." },
  { id:"A07", cat:"mind", e:1, w:[.6,.4,.3], goal:["habit","comp"], ic:"newspaper", title:"Good news first", how:"In the morning, read today's five good-news stories here instead of opening a feed. Then put the phone away.", link:"news" },
  { id:"A08", cat:"mind", e:1, w:[.8,.3,.2], goal:["habit","time"], ic:"zap", title:"Set up the scroll catcher", how:"When you open your most-used app, ScrollWell shows you something better to do first. Takes 2 minutes.", link:"catcher" },
];
const WEEKS = [
  { name:"Easy starts", sub:"small switches" },
  { name:"Add friction", sub:"make scrolling harder" },
  { name:"Go deeper", sub:"change what you see" },
  { name:"Stretch", sub:"show you're in charge" },
];

/* Good news: real, sourced stories. Collective wins, nature, animals and science that helps many.
   No prizes, rankings, ages, rich lists or individual high achievers, so there is no one to measure yourself against. */
const NEWS_CATS = { nature:{ l:"Nature", ic:"leaf", t:"t-sky" }, animals:{ l:"Animals", ic:"paw-print", t:"t-sun" }, ocean:{ l:"Ocean", ic:"waves", t:"t-sky" },
  planet:{ l:"Planet", ic:"globe", t:"t-sun" }, health:{ l:"Health", ic:"heart", t:"t-coral" }, community:{ l:"Community", ic:"users", t:"t-coral" } };
const NEWS = [
  { id:"N1", cat:"nature", place:"Spain and Portugal", when:"June 2026", title:"The Iberian lynx sets a new record",
    body:"In 2002, fewer than 100 Iberian lynx were left. The 2025 census counted 2,663, the most since joint monitoring began, with 952 cubs born in a single year. Protection, breeding and reintroduction in both countries made it possible.",
    win:"Patience and protection pay off", src:"Spanish Ministry for the Ecological Transition", url:"https://www.miteco.gob.es/es/prensa/ultimas-noticias/2026/junio/la-poblacion-de-lince-iberico-alcanzo-los-2-663-ejemplares-en-20.html" },
  { id:"N2", cat:"animals", place:"Dallas Zoo, USA", when:"July 2026", title:"A baby elephant joins his herd",
    body:"After a pregnancy of about 22 months, the elephant Mlilo gave birth to a 104 kg calf. Within an hour he was standing and drinking, while the rest of the herd helped him up and kept watch.",
    win:"The herd looks after its youngest", src:"KERA News", url:"https://www.keranews.org/news/2026-08-05/dallas-zoo-baby-elephant" },
  { id:"N3", cat:"ocean", place:"US Atlantic coast", when:"May 2026", title:"Most right whale calves since 2009",
    body:"Researchers counted 23 North Atlantic right whale calves this calving season, the highest number since 2009. Survey teams logged around 500 sightings of 129 different whales.",
    win:"Slow recoveries are still recoveries", src:"NOAA Fisheries", url:"https://www.fisheries.noaa.gov/feature-story/good-news-stories-endangered-species-day-2026" },
  { id:"N4", cat:"planet", place:"Antarctica", when:"December 2025", title:"The ozone hole keeps shrinking",
    body:"The 2025 ozone hole was one of the smallest since 1992 and closed on 1 December, the earliest since 2019. Thanks to the Montreal Protocol, agreed by every country in the world, the ozone layer is on track to heal by mid-century.",
    win:"When the world agrees, it works", src:"World Meteorological Organization", url:"https://wmo.int/node/38096" },
  { id:"N5", cat:"health", place:"Timor-Leste", when:"May 2026", title:"A whole country free of malaria",
    body:"Timor-Leste received the World Health Organization's malaria-free certificate in May 2026. More than twenty years of work by health workers, communities and families who took up prevention ended local transmission.",
    win:"Prevention, one family at a time", src:"Tatoli", url:"https://en.tatoli.tl/2026/05/26/timor-leste-formally-receives-who-malaria-free-certification-at-world-health-assembly/15/" },
  { id:"N6", cat:"nature", place:"Europe", when:"April 2026", title:"Europe's bison are back",
    body:"After the last wild bison was shot in 1927, fewer than 60 were left in zoos. Today about 7,000 roam free from Poland to Romania. In the Netherlands, songbirds even line their nests with shed bison hair.",
    win:"Nature returns when given room", src:"Euronews", url:"https://euronews.com/2026/04/08/from-biodiversity-to-carbon-capture-saving-bison-from-extinction-has-brought-big-benefits-" },
  { id:"N7", cat:"ocean", place:"Hawaiʻi, USA", when:"May 2026", title:"Fewer seals caught in old nets",
    body:"Teams cleared old fishing gear and marine debris from remote Hawaiian islands. Entanglements of endangered Hawaiian monk seals fell by up to 70 percent on some islands.",
    win:"Cleaning up makes a real difference", src:"NOAA Fisheries", url:"https://www.fisheries.noaa.gov/feature-story/good-news-stories-endangered-species-day-2026" },
  { id:"N8", cat:"animals", place:"Kei Islands, Indonesia", when:"May 2026", title:"Leatherback turtles get a safer beach",
    body:"Since 2017, a partnership with WWF Indonesia has worked to protect leatherback turtles on the Kei Islands. The number of turtles and nests taken for food has fallen by 85 percent.",
    win:"Local care protects a global species", src:"NOAA Fisheries", url:"https://www.fisheries.noaa.gov/feature-story/good-news-stories-endangered-species-day-2026" },
  { id:"N9", cat:"community", place:"Plovdiv, Bulgaria", when:"July 2026", title:"A year for volunteers",
    body:"The UN made 2026 the International Volunteer Year. In Plovdiv, about 20 young people are building a volunteer network and small campaigns for their community, ending with a photo exhibition on 5 December, International Volunteer Day.",
    win:"Small local actions add up", src:"UN Volunteers", url:"https://knowledge.unv.org/ivy/events/a-new-initiative-marks-the-international-volunteer-year-2026-in-plovdiv-bulgaria" },
];
const NEWS_PER_DAY = 5;

/* ============================================================ WHO YOU ARE */
const AGES = ["18 to 24","25 to 29","30 to 39","40 or older"];
const LIFE_STAGES = [
  { id:"study", label:"Studying", ic:"graduation-cap", sub:"Lectures, exams, a student budget" },
  { id:"work", label:"Working", ic:"briefcase", sub:"A job with fairly fixed hours" },
  { id:"studywork", label:"Studying and working", ic:"book-open", sub:"Two calendars in one week" },
  { id:"apprentice", label:"Apprenticeship or training", ic:"wrench", sub:"Learning a trade on the job" },
  { id:"shifts", label:"Shift work", ic:"clock", sub:"Early, late or night shifts" },
  { id:"parent", label:"Parent or carer", ic:"baby", sub:"Someone depends on your time" },
  { id:"between", label:"Between things", ic:"compass", sub:"Looking for the next step" },
];

/* Cities: coordinates for real sunrise, sunset and weather; a few public places for walks. */
const CITIES = {
  lisbon:{ name:"Lisbon", tz:"Europe/Lisbon", lat:38.72, lon:-9.14, lang:"Portuguese", hood:"Bairro Alto", places:[
    { n:"Jardim da Estrela", k:"park", walk:12 }, { n:"Miradouro da Senhora do Monte", k:"view", walk:18 }, { n:"Ribeira das Naus", k:"water", walk:15 }, { n:"Biblioteca Palácio Galveias", k:"library", walk:20 }] },
  porto:{ name:"Porto", tz:"Europe/Lisbon", lat:41.15, lon:-8.61, lang:"Portuguese", hood:"Ribeira", places:[
    { n:"Jardins do Palácio de Cristal", k:"park", walk:14 }, { n:"Jardim do Morro", k:"view", walk:16 }, { n:"The Douro riverside", k:"water", walk:10 }, { n:"Biblioteca Municipal Almeida Garrett", k:"library", walk:14 }] },
  madrid:{ name:"Madrid", tz:"Europe/Madrid", lat:40.42, lon:-3.70, lang:"Spanish", hood:"Malasaña", places:[
    { n:"Parque del Retiro", k:"park", walk:15 }, { n:"Templo de Debod", k:"view", walk:18 }, { n:"Madrid Río", k:"water", walk:16 }, { n:"Biblioteca Nacional", k:"library", walk:20 }] },
  barcelona:{ name:"Barcelona", tz:"Europe/Madrid", lat:41.39, lon:2.17, lang:"Spanish", hood:"Gràcia", places:[
    { n:"Parc de la Ciutadella", k:"park", walk:12 }, { n:"Bunkers del Carmel", k:"view", walk:25 }, { n:"The Barceloneta promenade", k:"water", walk:18 }, { n:"Biblioteca de Catalunya", k:"library", walk:14 }] },
  munich:{ name:"Munich", tz:"Europe/Berlin", lat:48.14, lon:11.58, lang:"German", hood:"Glockenbachviertel", places:[
    { n:"Englischer Garten", k:"park", walk:12 }, { n:"Olympiaberg", k:"view", walk:20 }, { n:"The Isar at Flaucher", k:"water", walk:15 }, { n:"Bayerische Staatsbibliothek", k:"library", walk:14 }] },
  berlin:{ name:"Berlin", tz:"Europe/Berlin", lat:52.52, lon:13.40, lang:"German", hood:"Kreuzberg", places:[
    { n:"Tempelhofer Feld", k:"park", walk:15 }, { n:"Viktoriapark", k:"view", walk:14 }, { n:"The Landwehrkanal", k:"water", walk:8 }, { n:"Staatsbibliothek", k:"library", walk:20 }] },
  hamburg:{ name:"Hamburg", tz:"Europe/Berlin", lat:53.55, lon:9.99, lang:"German", hood:"Sternschanze", places:[
    { n:"Planten un Blomen", k:"park", walk:10 }, { n:"Stintfang", k:"view", walk:16 }, { n:"The Alster lake", k:"water", walk:15 }, { n:"Zentralbibliothek", k:"library", walk:15 }] },
  vienna:{ name:"Vienna", tz:"Europe/Vienna", lat:48.21, lon:16.37, lang:"German", hood:"Neubau", places:[
    { n:"Augarten", k:"park", walk:15 }, { n:"Kahlenberg", k:"view", walk:40 }, { n:"Donauinsel", k:"water", walk:25 }, { n:"Austrian National Library", k:"library", walk:15 }] },
  zurich:{ name:"Zurich", tz:"Europe/Zurich", lat:47.37, lon:8.54, lang:"German", hood:"Kreis 4", places:[
    { n:"Lindenhof", k:"view", walk:10 }, { n:"Platzspitz park", k:"park", walk:10 }, { n:"The lake promenade", k:"water", walk:15 }, { n:"Zentralbibliothek Zürich", k:"library", walk:12 }] },
  paris:{ name:"Paris", tz:"Europe/Paris", lat:48.86, lon:2.35, lang:"French", hood:"the 11th", places:[
    { n:"Jardin du Luxembourg", k:"park", walk:18 }, { n:"Parc des Buttes-Chaumont", k:"view", walk:20 }, { n:"Canal Saint-Martin", k:"water", walk:10 }, { n:"BnF François-Mitterrand", k:"library", walk:25 }] },
  lyon:{ name:"Lyon", tz:"Europe/Paris", lat:45.76, lon:4.84, lang:"French", hood:"Croix-Rousse", places:[
    { n:"Parc de la Tête d'Or", k:"park", walk:15 }, { n:"Fourvière hill", k:"view", walk:20 }, { n:"Berges du Rhône", k:"water", walk:10 }, { n:"Bibliothèque de la Part-Dieu", k:"library", walk:18 }] },
  brussels:{ name:"Brussels", tz:"Europe/Brussels", lat:50.85, lon:4.35, lang:"French", hood:"Ixelles", places:[
    { n:"Parc du Cinquantenaire", k:"park", walk:15 }, { n:"Mont des Arts", k:"view", walk:12 }, { n:"Étangs d'Ixelles", k:"water", walk:10 }, { n:"KBR Royal Library", k:"library", walk:12 }] },
  amsterdam:{ name:"Amsterdam", tz:"Europe/Amsterdam", lat:52.37, lon:4.90, lang:"Dutch", hood:"De Pijp", places:[
    { n:"Vondelpark", k:"park", walk:12 }, { n:"Westerpark", k:"park", walk:20 }, { n:"The IJ waterfront", k:"water", walk:18 }, { n:"OBA Oosterdok", k:"library", walk:18 }] },
  milan:{ name:"Milan", tz:"Europe/Rome", lat:45.46, lon:9.19, lang:"Italian", hood:"Navigli", places:[
    { n:"Parco Sempione", k:"park", walk:18 }, { n:"Biblioteca degli Alberi", k:"park", walk:15 }, { n:"Naviglio Grande", k:"water", walk:8 }, { n:"Biblioteca Sormani", k:"library", walk:15 }] },
  rome:{ name:"Rome", tz:"Europe/Rome", lat:41.90, lon:12.50, lang:"Italian", hood:"Trastevere", places:[
    { n:"Villa Borghese", k:"park", walk:20 }, { n:"Gianicolo", k:"view", walk:15 }, { n:"The Tiber embankment", k:"water", walk:8 }, { n:"Biblioteca Angelica", k:"library", walk:18 }] },
  budapest:{ name:"Budapest", tz:"Europe/Budapest", lat:47.50, lon:19.04, lang:"Hungarian", hood:"District VII", places:[
    { n:"Margaret Island", k:"park", walk:20 }, { n:"Gellért Hill", k:"view", walk:25 }, { n:"The Danube promenade", k:"water", walk:12 }, { n:"Szabó Ervin Library", k:"library", walk:15 }] },
  prague:{ name:"Prague", tz:"Europe/Prague", lat:50.08, lon:14.44, lang:"Czech", hood:"Vinohrady", places:[
    { n:"Letná Park", k:"park", walk:20 }, { n:"Petřín hill", k:"view", walk:25 }, { n:"The Vltava embankment", k:"water", walk:12 }, { n:"Municipal Library of Prague", k:"library", walk:15 }] },
  warsaw:{ name:"Warsaw", tz:"Europe/Warsaw", lat:52.23, lon:21.01, lang:"Polish", hood:"Powiśle", places:[
    { n:"Łazienki Park", k:"park", walk:20 }, { n:"The University Library roof garden", k:"view", walk:10 }, { n:"The Vistula boulevards", k:"water", walk:8 }, { n:"University of Warsaw Library", k:"library", walk:10 }] },
  copenhagen:{ name:"Copenhagen", tz:"Europe/Copenhagen", lat:55.68, lon:12.57, lang:"Danish", hood:"Nørrebro", places:[
    { n:"Kongens Have", k:"park", walk:15 }, { n:"The Round Tower", k:"view", walk:15 }, { n:"The Lakes", k:"water", walk:5 }, { n:"The Black Diamond library", k:"library", walk:20 }] },
  stockholm:{ name:"Stockholm", tz:"Europe/Stockholm", lat:59.33, lon:18.07, lang:"Swedish", hood:"Södermalm", places:[
    { n:"Djurgården", k:"park", walk:25 }, { n:"Monteliusvägen", k:"view", walk:10 }, { n:"Norr Mälarstrand", k:"water", walk:20 }, { n:"Stockholm Public Library", k:"library", walk:20 }] },
  dublin:{ name:"Dublin", tz:"Europe/Dublin", lat:53.35, lon:-6.26, lang:"English", hood:"Portobello", places:[
    { n:"St Stephen's Green", k:"park", walk:12 }, { n:"Phoenix Park", k:"park", walk:35 }, { n:"The Grand Canal", k:"water", walk:5 }, { n:"Central Library", k:"library", walk:18 }] },
  athens:{ name:"Athens", tz:"Europe/Athens", lat:37.98, lon:23.73, lang:"Greek", hood:"Exarchia", places:[
    { n:"The National Garden", k:"park", walk:15 }, { n:"Lycabettus Hill", k:"view", walk:25 }, { n:"Philopappos Hill", k:"view", walk:25 }, { n:"National Library of Greece", k:"library", walk:10 }] },
  london:{ name:"London", tz:"Europe/London", lat:51.51, lon:-0.13, lang:"English", hood:"Camden", places:[
    { n:"Hampstead Heath", k:"park", walk:18 }, { n:"Primrose Hill", k:"view", walk:15 }, { n:"Regent's Canal", k:"water", walk:10 }, { n:"The British Library", k:"library", walk:16 }] },
  edinburgh:{ name:"Edinburgh", tz:"Europe/London", lat:55.95, lon:-3.19, lang:"English", hood:"Leith", places:[
    { n:"The Meadows", k:"park", walk:12 }, { n:"Calton Hill", k:"view", walk:15 }, { n:"The Water of Leith", k:"water", walk:12 }, { n:"The Central Library", k:"library", walk:14 }] },
  // anywhere else: the sun comes from the phone's own time zone, close enough for the light, and nothing is asked
  other:{ name:"Another city", lat:48.5, lon:-Math.max(new Date(2026, 0, 1).getTimezoneOffset(), new Date(2026, 6, 1).getTimezoneOffset()) / 4, lang:"", hood:"your area", places:[
    { n:"the nearest park", k:"park", walk:10 }, { n:"a high spot with a view", k:"view", walk:20 }, { n:"the riverside or a lake", k:"water", walk:15 }, { n:"the city library", k:"library", walk:15 }] },
};

const VALUES = [
  { id:"friends", label:"Time with friends", why:"more time with friends", ic:"users", cats:["social"] },
  { id:"family", label:"Family", why:"more family time", ic:"house", cats:["social"] },
  { id:"outside", label:"Being outside", why:"more time outside", ic:"trees", cats:["outside"] },
  { id:"sleep", label:"Sleep", why:"more sleep", ic:"bed", cats:["rest"] },
  { id:"sport", label:"Sport and movement", why:"more movement", ic:"activity", cats:["move"] },
  { id:"making", label:"Making things", why:"to make more things", ic:"scissors", cats:["create"] },
  { id:"calm", label:"Calm", why:"more calm", ic:"leaf", cats:["calm"] },
  { id:"learning", label:"Learning", why:"to learn more", ic:"lightbulb", cats:["learn"] },
  { id:"adventure", label:"Adventure", why:"more adventure", ic:"compass", cats:["outside","culture"] },
  { id:"culture", label:"Culture", why:"more culture", ic:"drama", cats:["culture"] },
  { id:"helping", label:"Helping others", why:"to help others more", ic:"hand-heart", cats:["social"] },
  { id:"focus", label:"Deep focus", why:"more deep focus", ic:"target", cats:["focus"] },
];
const MOMENTS = [
  { id:"wake", label:"Right after waking", ic:"sunrise" },
  { id:"bed", label:"In bed at night", ic:"moon" },
  { id:"commute", label:"On the way somewhere", ic:"train-front" },
  { id:"breaks", label:"Between classes or meetings", ic:"coffee" },
  { id:"bored", label:"When I'm bored", ic:"hourglass" },
  { id:"avoid", label:"When I'm avoiding something", ic:"flag" },
  { id:"meals", label:"While eating", ic:"utensils" },
  { id:"waiting", label:"While waiting", ic:"clock" },
];

const FUTURE_IDEAS = {
  y5:["Finish my degree and start a job I like","Live in another country for a while","Speak another language well","Switch to work I care about","Fit, healthy and sleeping well","A small circle of close friends"],
  y10:["Lead a team or run my own project","My own business","A home with space for friends","Work four days a week","Known for being good at what I do","Kids, or a life that has room for them"],
  y20:["A calm family life, still travelling","Still curious, still learning","Financially relaxed","Helping younger people get started","A house by the sea or in the mountains","Proud of how I treated people"],
};

/* ============================================================ WHAT YOU WANT TO LEARN OR DO: open-ended paths */
const ICATS = [
  { id:"lang", label:"Languages", ic:"languages" }, { id:"music", label:"Music", ic:"music" }, { id:"body", label:"Sport and body", ic:"dumbbell" },
  { id:"make", label:"Making", ic:"scissors" }, { id:"create", label:"Creative", ic:"palette" }, { id:"mind", label:"Mind and habits", ic:"sprout" },
  { id:"career", label:"Career and skills", ic:"briefcase" }, { id:"people", label:"People", ic:"users" }, { id:"money", label:"Money", ic:"piggy-bank" },
  { id:"adventure", label:"Adventure", ic:"mountain" },
];
/* Each interest names an archetype (the shape of its path) and fills its blanks: x = subject, m1..m4 = milestones, goal = the outcome. */
const L = (id, label) => ({ id, label, cat:"lang", ic:"languages", arch:"language", x:label, goal:`Speak ${label} with confidence` });
const INTERESTS = [
  L("pt","Portuguese"), L("es","Spanish"), L("fr","French"), L("it","Italian"), L("de","German"), L("en","English"), L("ja","Japanese"),
  L("ko","Korean"), L("zh","Mandarin"), L("ar","Arabic"), L("nl","Dutch"), L("sv","Swedish"), L("pl","Polish"), L("hu","Hungarian"),
  { id:"guitar", label:"Guitar", cat:"music", ic:"guitar", arch:"instrument", x:"guitar", goal:"Play guitar for people I like", m1:"the chords G, C and D", m2:"strumming patterns", m3:"barre chords", m4:"a jam session" },
  { id:"piano", label:"Piano", cat:"music", ic:"piano", arch:"instrument", x:"piano", goal:"Play piano with both hands", m1:"C major with both hands", m2:"reading simple sheet music", m3:"a piece with chords in the left hand", m4:"a duet with someone" },
  { id:"singing", label:"Singing", cat:"music", ic:"mic", arch:"instrument", x:"singing", goal:"Sing without holding back", m1:"breathing and a five note scale", m2:"staying in tune with a recording", m3:"singing harmony", m4:"a choir or an open mic" },
  { id:"ukulele", label:"Ukulele", cat:"music", ic:"guitar", arch:"instrument", x:"ukulele", goal:"Play songs on the ukulele", m1:"the chords C, F, G and Am", m2:"a reggae strum", m3:"fingerpicking", m4:"a ukulele group" },
  { id:"drums", label:"Drums", cat:"music", ic:"music", arch:"instrument", x:"drums", goal:"Keep a steady beat in a band", m1:"a basic rock beat", m2:"fills between bars", m3:"playing to a click", m4:"a band rehearsal" },
  { id:"dj", label:"DJ-ing", cat:"music", ic:"headphones", arch:"instrument", x:"DJ-ing", goal:"Play a set people dance to", m1:"beatmatching two tracks", m2:"phrasing and transitions", m3:"a 30 minute mix", m4:"an open decks night" },
  { id:"musicprod", label:"Music production", cat:"music", ic:"headphones", arch:"creative", x:"music production", goal:"Release my own tracks", m1:"one loop a day", m2:"a finished track", m3:"three tracks that fit together", m4:"a release on a platform" },
  { id:"running", label:"Running", cat:"body", ic:"footprints", arch:"endurance", x:"running", unit:"run", goal:"Run a half marathon", m1:"5 km without stopping", m2:"10 km", m3:"15 km", m4:"a half marathon" },
  { id:"cycling", label:"Cycling", cat:"body", ic:"bike", arch:"endurance", x:"cycling", unit:"ride", goal:"Ride 100 km in a day", m1:"a 20 km ride", m2:"a 50 km ride", m3:"a hilly 70 km ride", m4:"100 km in a day" },
  { id:"swimming", label:"Swimming", cat:"body", ic:"waves", arch:"endurance", x:"swimming", unit:"swim", goal:"Swim 2 km without stopping", m1:"200 m without stopping", m2:"500 m", m3:"1 km", m4:"2 km in open water" },
  { id:"hiking", label:"Hiking", cat:"body", ic:"mountain", arch:"endurance", x:"hiking", unit:"hike", goal:"A multi-day hut trip", m1:"a 10 km walk", m2:"a 15 km hike with hills", m3:"a full-day mountain hike", m4:"a multi-day hut trip" },
  { id:"gym", label:"Gym and strength", cat:"body", ic:"dumbbell", arch:"body", x:"strength training", goal:"Strong and fit, 10 pull-ups", m1:"good form on 5 basic exercises", m2:"your first unassisted pull-up", m4:"10 pull-ups" },
  { id:"yoga", label:"Yoga", cat:"body", ic:"activity", arch:"body", x:"yoga", goal:"A calm, flexible body", m1:"a 20 minute flow from memory", m2:"a full class without breaks", m4:"a steady morning practice" },
  { id:"climbing", label:"Climbing", cat:"body", ic:"mountain", arch:"body", x:"climbing", goal:"Climb a grade harder than today", m1:"safe falling and footwork", m2:"a route you couldn't finish last month", m4:"a weekend climbing trip" },
  { id:"dancing", label:"Dancing", cat:"body", ic:"music", arch:"body", x:"dancing", goal:"Dance without thinking about it", m1:"the basic steps", m2:"a short routine from memory", m4:"a full choreography with others" },
  { id:"martial", label:"Martial arts", cat:"body", ic:"activity", arch:"body", x:"martial arts", goal:"Calm, strong and confident", m1:"the basic stances and falls", m2:"a full sparring round", m4:"your first grading" },
  { id:"football", label:"Football", cat:"body", ic:"volleyball", arch:"body", x:"football", goal:"Play in a weekly team", m1:"passing and first touch", m2:"a full match without stopping", m4:"a team in a local league" },
  { id:"tennis", label:"Tennis", cat:"body", ic:"volleyball", arch:"body", x:"tennis", goal:"Rally for real with friends", m1:"forehand and backhand basics", m2:"a 20 shot rally", m4:"a club match" },
  { id:"cooking", label:"Cooking", cat:"make", ic:"chef-hat", arch:"craft", x:"cooking", goal:"Cook for the people I love", m1:"one dish you love, cooked three times", m2:"ten weekday basics", m3:"a dinner for four", m4:"your own signature dish" },
  { id:"baking", label:"Baking", cat:"make", ic:"chef-hat", arch:"craft", x:"baking", goal:"Bake bread I'm proud of", m1:"a banana bread", m2:"bread basics", m3:"a sourdough loaf", m4:"a cake for someone's birthday" },
  { id:"origami", label:"Origami", cat:"make", ic:"origami", arch:"craft", x:"origami", goal:"Fold beautiful things by hand", m1:"a paper crane", m2:"ten classic models", m3:"a modular kusudama ball", m4:"a model you design yourself" },
  { id:"drawing", label:"Drawing", cat:"make", ic:"pencil", arch:"craft", x:"drawing", goal:"Draw what I see", m1:"one sketch a day for a week", m2:"light, shade and perspective", m3:"a sketchbook of your street", m4:"your own style" },
  { id:"painting", label:"Painting", cat:"make", ic:"brush", arch:"craft", x:"painting", goal:"Paint something for my wall", m1:"a small watercolour", m2:"colour mixing basics", m3:"a series of five", m4:"a painting for your wall" },
  { id:"knitting", label:"Knitting", cat:"make", ic:"scissors", arch:"craft", x:"knitting", goal:"Knit something I wear", m1:"a scarf", m2:"the basic stitches", m3:"a hat", m4:"a jumper" },
  { id:"pottery", label:"Pottery", cat:"make", ic:"palette", arch:"craft", x:"pottery", goal:"Make my own cups and bowls", m1:"a pinch pot", m2:"centering on the wheel", m3:"a set of mugs", m4:"a glazed bowl for someone" },
  { id:"woodwork", label:"Woodwork", cat:"make", ic:"hammer", arch:"craft", x:"woodwork", goal:"Build furniture I use", m1:"a cutting board", m2:"safe tool basics", m3:"a small shelf", m4:"a piece of furniture" },
  { id:"sewing", label:"Sewing", cat:"make", ic:"scissors", arch:"craft", x:"sewing", goal:"Make and fix my own clothes", m1:"a tote bag", m2:"sewing machine basics", m3:"a shirt", m4:"something you design" },
  { id:"gardening", label:"Gardening", cat:"make", ic:"sprout", arch:"craft", x:"gardening", goal:"Eat something I grew", m1:"herbs on the windowsill", m2:"what grows on your balcony", m3:"a vegetable box", m4:"a dinner from your own harvest" },
  { id:"writing", label:"Writing", cat:"create", ic:"feather", arch:"creative", x:"writing", goal:"Finish and share my stories", m1:"200 words a day", m2:"a finished short story", m3:"five stories", m4:"publish one" },
  { id:"photo", label:"Photography", cat:"create", ic:"camera", arch:"creative", x:"photography", goal:"Photos I'm proud to show", m1:"one photo a day", m2:"a set of 10 with one theme", m3:"a series of 20", m4:"a small exhibition or a zine" },
  { id:"film", label:"Film and video", cat:"create", ic:"camera", arch:"creative", x:"filmmaking", goal:"Make short films people watch", m1:"a 1 minute film", m2:"a 3 minute short", m3:"a 5 minute short with friends", m4:"a screening for friends" },
  { id:"design", label:"Graphic design", cat:"create", ic:"pen-tool", arch:"creative", x:"design", goal:"Design things people use", m1:"one small design a day", m2:"a poster for a real event", m3:"a brand for a friend", m4:"a portfolio of ten" },
  { id:"meditation", label:"Meditation", cat:"mind", ic:"leaf", arch:"habit", x:"meditation", goal:"A calmer mind", m1:"2 minutes a day", m2:"10 minutes a day", m3:"a 4-week course", m4:"a calm morning routine" },
  { id:"reading", label:"Reading more", cat:"mind", ic:"book-open", arch:"habit", x:"reading", goal:"Read 20 books this year", m1:"10 pages a day", m2:"one book a month", m3:"a book club", m4:"20 books this year" },
  { id:"sleep", label:"Better sleep", cat:"mind", ic:"bed", arch:"habit", x:"sleep", goal:"Wake up rested", m1:"the same wake-up time every day", m2:"the phone out of the bedroom", m3:"a 20 minute wind-down", m4:"waking up rested most days" },
  { id:"journaling", label:"Journaling", cat:"mind", ic:"notebook-pen", arch:"habit", x:"journaling", goal:"Know what I think and feel", m1:"3 lines each evening", m2:"a weekly review", m3:"a full month of entries", m4:"a habit you keep" },
  { id:"chess", label:"Chess", cat:"mind", ic:"gamepad-2", arch:"skill", x:"chess", goal:"Play strong, calm chess", m1:"openings and basic tactics", m2:"a win against a stronger player", m4:"a club tournament" },
  { id:"coding", label:"Coding", cat:"career", ic:"code", arch:"tech", x:"coding", goal:"Build things with code", m1:"the basics of one language", m2:"a tiny project of your own", m3:"a real project for someone", m4:"a job or freelance work with code" },
  { id:"data", label:"Data and AI", cat:"career", ic:"trending-up", arch:"tech", x:"data analysis", goal:"Work with data and AI", m1:"spreadsheets and SQL basics", m2:"a small analysis of data you care about", m3:"a dashboard someone uses", m4:"a data role" },
  { id:"ux", label:"UX design", cat:"career", ic:"pen-tool", arch:"tech", x:"UX design", goal:"Work as a UX designer", m1:"a beginner UX course", m2:"a redesign of an app you use", m3:"a case study with real users", m4:"a UX job" },
  { id:"speaking", label:"Public speaking", cat:"career", ic:"mic", arch:"skill", x:"public speaking", goal:"Speak calmly in front of people", m1:"a 2 minute talk to a mirror", m2:"a 5 minute talk to friends", m4:"a talk at a meetup" },
  { id:"newjob", label:"A new job", cat:"career", ic:"briefcase", arch:"job", x:"a new job", goal:"A job I'm excited about" },
  { id:"business", label:"My own business", cat:"career", ic:"store", arch:"business", x:"your business", goal:"Start my own business" },
  { id:"exams", label:"Exams or a degree", cat:"career", ic:"graduation-cap", arch:"study", x:"your exams", goal:"Pass my exams with less stress" },
  { id:"cert", label:"A certificate", cat:"career", ic:"award", arch:"study", x:"your certificate", goal:"Earn the certificate I need" },
  { id:"friends", label:"More time with friends", cat:"people", ic:"users", arch:"social", x:"friends", goal:"Close friends I see often", m1:"a list of 5 people you miss", m2:"a fixed weekly plan with one of them", m3:"a small dinner at your place", m4:"a circle you see every month" },
  { id:"family", label:"Family time", cat:"people", ic:"house", arch:"social", x:"family", goal:"Be close to my family", m1:"a weekly call", m2:"a meal without phones", m3:"a day out together", m4:"a family tradition of your own" },
  { id:"newcity", label:"New friends in a new city", cat:"people", ic:"map-pin", arch:"social", x:"new friends", goal:"Feel at home in my city", m1:"one new place a week", m2:"a group around something you like", m3:"a regular meetup", m4:"friends you can call at short notice" },
  { id:"volunteer", label:"Volunteering", cat:"people", ic:"hand-heart", arch:"community", x:"volunteering", goal:"Help where I live" },
  { id:"save", label:"Save for something", cat:"money", ic:"piggy-bank", arch:"money", x:"saving", goal:"Save for something that matters", m3:"a savings pot with a name", m4:"the money for your goal" },
  { id:"budget", label:"A budget that works", cat:"money", ic:"wallet", arch:"money", x:"budgeting", goal:"Money stress off my mind", m3:"a monthly money check", m4:"three months without overspending" },
  { id:"investing", label:"Understand investing", cat:"money", ic:"coins", arch:"money", x:"investing", goal:"Understand investing before I invest", m3:"the basics of fees and risk from a neutral source", m4:"a written plan you understand" },
  { id:"trip", label:"A big trip", cat:"adventure", ic:"plane", arch:"travel", x:"your trip", goal:"Take the big trip I keep talking about" },
  { id:"camping", label:"Camping", cat:"adventure", ic:"tent", arch:"skill", x:"camping", goal:"A week in the wild", m1:"a night at a campsite", m2:"a weekend trip with your own gear", m4:"a week in the mountains" },
  { id:"sailing", label:"Sailing", cat:"adventure", ic:"sailboat", arch:"skill", x:"sailing", goal:"Skipper a small boat", m1:"a taster sail", m2:"a beginner course", m4:"skipper a small boat" },
  { id:"surfing", label:"Surfing", cat:"adventure", ic:"waves", arch:"skill", x:"surfing", goal:"Catch green waves", m1:"a beginner lesson", m2:"ten sessions in the water", m4:"a surf trip" },
];
/* Free text goals land on the closest archetype. Order matters: first match wins. */
const CLASSIFY = [
  [/\b(portugu|spanish|french|italian|german|english|japanese|korean|mandarin|chinese|arabic|dutch|swedish|polish|hungarian|greek|russian|turkish|danish|norwegian|finnish|czech|language)/i, "language"],
  [/(\bjob\b|career|promotion|internship|interview|\bcv\b|resume|apply for)/i, "job"],
  [/(business|startup|start-up|\bcompany\b|\bshop\b|\bbrand\b|freelanc|side project)/i, "business"],
  [/(\bexam|degree|thesis|master|bachelor|certif|\bstudy\b|\bcourse\b|university)/i, "study"],
  [/(guitar|piano|\bsing|ukulele|drum|violin|cello|saxophone|flute|\bbass\b|trumpet|instrument|\bdj\b)/i, "instrument"],
  [/(marathon|\brun\b|\brunning|5k|10k|cycl|\bbike|\bswim|\bhike|hiking|triathlon)/i, "endurance"],
  [/(\bgym\b|pull-?up|push-?up|strength|yoga|climb|boulder|danc|boxing|martial|karate|judo|football|soccer|tennis|basketball|volleyball|padel|\bfit)/i, "body"],
  [/(cook|bake|bread|pasta|pizza|recipe|sourdough|cuisine|ferment|knit|sew|pottery|ceramic|\bwood|garden|plant|origami|\bdraw|paint|sketch|craft|crochet|calligraph)/i, "craft"],
  [/(\bwrit|novel|poem|poetry|photo|\bfilm|video|youtube|podcast|design|\bmusic|\bsong|\bart\b)/i, "creative"],
  [/(\bcode|coding|program|python|javascript|\bdata\b|\bsql\b|\bux\b|\bui\b|developer|machine learning|\bai\b|\bapps?\b|website|\bweb\b)/i, "tech"],
  [/(\bsail|\bsurf|\bcamp|chess|\bski\b|skiing|snowboard|kite|\bdive|diving|skate)/i, "skill"],
  [/(friend|family|people|social|\bdate\b|dating|partner|community|lonely)/i, "social"],
  [/(volunteer|charity|help others|helping)/i, "community"],
  [/(\bsave|saving|money|budget|debt|invest)/i, "money"],
  [/(travel|\btrip|visit|journey|backpack|the world)/i, "travel"],
  [/(sleep|meditat|\bread|journal|habit|calm|stress|routine|smok|drink|phone less)/i, "habit"],
];

/* Path archetypes. Each step: t = title, d = short line, micro = [task, minutes, energy 1 to 3, where]. Blanks: {x} {m1}..{m4} {city} {unit} {goal}. */
const ARCHETYPES = {
  language:{ cat:"learn", steps:[
    { t:"Sounds and your first 100 words", d:"10 minutes a day for about two weeks.", micro:[["Learn 10 everyday words in {x}",10,1,"any"],["Listen to a 5 minute beginner podcast in {x}",10,1,"any"],["Introduce yourself out loud in {x}",5,1,"home"]] },
    { t:"Survival phrases", d:"Ordering, asking the way, small talk.", micro:[["Practise ordering food in {x}",10,1,"any"],["Write 5 sentences about your day in {x}",10,1,"any"],["Shadow a short dialogue in {x}, out loud",10,2,"home"]] },
    { t:"500 words and the basic grammar", d:"A grammar point a week, flashcards every day.", micro:[["One grammar point, then 5 example sentences",15,2,"any"],["15 minutes of {x} flashcards",15,1,"any"],["Read a short story for beginners in {x}",20,2,"any"]] },
    { t:"Your first real conversation", d:"Half an hour with a real person.", micro:[["Find a language exchange partner for {x}",15,1,"any"],["Prepare 5 questions to ask in {x}",10,1,"any"],["Have a 20 minute call in {x}",20,3,"any"]] },
    { t:"A weekly exchange", d:"Same time every week.", micro:[["Meet your exchange partner",45,2,"out"],["Watch an episode in {x} with {x} subtitles",30,1,"home"],["Text a friend in {x}",5,1,"any"]] },
    { t:"{useit}", d:"{useitd}", micro:[["Order your next coffee in {x}",10,1,"out"],["Ask someone one question in {x}",5,2,"out"],["Read the news in {x} for 10 minutes",10,1,"any"]] },
    { t:"Independent in everyday life", d:"About level B1. An exam is optional.", micro:[["One practice test section",30,2,"home"],["Write a 150 word email in {x}",20,2,"any"],["Talk for 10 minutes in {x} without switching",10,3,"any"]] },
  ]},
  instrument:{ cat:"create", steps:[
    { t:"Set up and the first sounds", d:"Start with {m1}.", micro:[["Learn {m1}",15,1,"home"],["Watch one beginner lesson for {x}",15,1,"home"],["Practise slowly for 10 minutes",10,1,"home"]] },
    { t:"Your first full song", d:"Pick one you love that uses the basics.", micro:[["Choose your first song and learn its first part",20,2,"home"],["Play along with the recording, slowly",15,2,"home"],["Record yourself once",5,1,"home"]] },
    { t:"15 minutes, every day", d:"Same time each day beats long weekend sessions.", micro:[["15 minutes of {x} before dinner",15,1,"home"],["A warm-up you can do from memory",10,1,"home"],["Work on {m2}",20,2,"home"]] },
    { t:"Play for a friend", d:"One song, one listener.", micro:[["Invite one friend to listen to one song",5,1,"any"],["Play your song start to finish twice",15,2,"home"],["Ask what they liked most",5,1,"any"]] },
    { t:"A real step up: {m3}", d:"The thing that unlocks the next songs.", micro:[["Work on {m3} for 20 minutes",20,2,"home"],["Learn a song by ear",20,3,"home"],["Slow practice of the hardest part",10,2,"home"]] },
    { t:"Play with others", d:"Your goal: {m4}.", micro:[["Find {m4} near you",15,1,"any"],["Learn a song your friends know",20,2,"home"],["Go once, and just listen if you like",60,2,"out"]] },
  ]},
  endurance:{ cat:"move", steps:[
    { t:"Easy sessions, three times a week", d:"Slow enough to talk.", micro:[["An easy 20 minute {unit}",20,2,"out"],["10 minutes of mobility",10,1,"home"],["Plan this week's three sessions",5,1,"any"]] },
    { t:"{m1}", d:"About four to six weeks.", micro:[["3 x 8 minutes easy {unit}, 2 minutes walking between",30,2,"out"],["An easy {unit}, a little longer than last time",30,2,"out"],["Stretch and roll out your legs",10,1,"home"]] },
    { t:"{m2}", d:"One longer session each week.", micro:[["A long, easy {unit}",50,2,"out"],["A short {unit} with 4 short speed-ups",25,2,"out"],["Rest day: a walk and an early night",20,1,"out"]] },
    { t:"{m3}", d:"Build the long session slowly.", micro:[["Long {unit}, 10 percent longer than last week",70,3,"out"],["15 minutes at a comfortably hard pace",35,3,"out"],["An easy recovery {unit}",25,1,"out"]] },
    { t:"Pick your event", d:"A date makes it real.", micro:[["Choose an event and put it in your calendar",10,1,"any"],["Find a training buddy or a club",10,1,"any"],["Plan your last 8 weeks",15,1,"any"]] },
    { t:"{m4}", d:"Your goal.", micro:[["A {unit} at goal pace",40,3,"out"],["Practise your event-day breakfast",10,1,"home"],["Last week: short and easy",20,1,"out"]] },
  ]},
  body:{ cat:"move", steps:[
    { t:"Learn the basics", d:"{m1}, with a coach or a good video.", micro:[["A 20 minute beginner session of {x}",20,2,"any"],["Watch one technique video and copy it slowly",10,1,"home"],["10 minutes of mobility",10,1,"home"]] },
    { t:"Three times a week", d:"Fixed days, short sessions.", micro:[["Put 3 sessions of {x} in your calendar",5,1,"any"],["A 30 minute session of {x}",30,2,"out"],["Pack your bag for the next session",5,1,"home"]] },
    { t:"Add a little each week", d:"Write down what you did. Add a little.", micro:[["Log today's session in 2 lines",3,1,"any"],["A session one notch harder than last week",40,3,"out"],["Rest day: a gentle walk",20,1,"out"]] },
    { t:"First milestone: {m2}", d:"Something you couldn't do at the start.", micro:[["Try it: {m2}",30,3,"out"],["Practise the hardest part for 15 minutes",15,3,"any"],["Ask someone better for one tip",5,1,"any"]] },
    { t:"Join a class, club or group", d:"Training with others keeps you coming back.", micro:[["Find a {x} group near you",10,1,"any"],["Try one class",60,2,"out"],["Ask a friend to join you next time",3,1,"any"]] },
    { t:"{m4}", d:"Your goal.", micro:[["A session aimed at {m4}",45,3,"out"],["Sleep 8 hours tonight",5,1,"home"],["Plan the day you go for it",10,1,"any"]] },
  ]},
  craft:{ cat:"create", steps:[
    { t:"First project: {m1}", d:"Start small and finish it.", micro:[["Get what you need for {m1}",15,1,"any"],["Make {m1}, slowly, with a guide",30,2,"home"],["Take a photo of the result for yourself",2,1,"home"]] },
    { t:"{m2}", d:"One new basic each time.", micro:[["Learn one new basic of {x}",20,2,"home"],["Repeat yesterday's basic from memory",15,1,"home"],["Watch someone skilled and note 3 tricks",10,1,"any"]] },
    { t:"From instructions alone", d:"No video. Read, try, fix.", micro:[["Make one thing from written instructions",30,2,"home"],["Fix one mistake from last time",15,2,"home"],["Tidy your workspace for next time",10,1,"home"]] },
    { t:"A bigger project: {m3}", d:"Split it into small sessions.", micro:[["Plan {m3} in 3 parts",10,1,"any"],["Work on part one for 30 minutes",30,2,"home"],["Get the one thing you're missing",20,1,"out"]] },
    { t:"Make one for someone", d:"Giving it away makes it count.", micro:[["Pick who it's for",3,1,"any"],["Work on the gift for 30 minutes",30,2,"home"],["Give it, with a short note",10,1,"out"]] },
    { t:"{m4}", d:"Something nobody showed you.", micro:[["Sketch three ideas of your own",15,2,"any"],["Try the best idea",40,2,"home"],["Show it to one person",5,1,"any"]] },
  ]},
  creative:{ cat:"create", steps:[
    { t:"A small daily practice: {m1}", d:"Little and often.", micro:[["{m1cap}, today",20,2,"any"],["Collect 3 examples you love",10,1,"any"],["Note one idea, then put the phone away",3,1,"any"]] },
    { t:"Finish something small: {m2}", d:"Finished beats perfect.", micro:[["Work on your small piece for 25 minutes",25,2,"any"],["Stop while you still know what comes next",2,1,"any"],["Finish it, even if it isn't perfect",30,3,"any"]] },
    { t:"Learn from work you admire", d:"Copying is how everyone starts.", micro:[["Study one piece you love for 15 minutes",15,1,"any"],["Copy one technique from it",20,2,"any"],["Write down what you'd do differently",10,1,"any"]] },
    { t:"Share it for feedback", d:"One person is enough.", micro:[["Show one piece to one person",5,1,"any"],["Ask: what would you change?",3,1,"any"],["Find a class or group for {x}",10,1,"any"]] },
    { t:"{m3}", d:"A body of work.", micro:[["Plan it on one page",10,1,"any"],["Make the next piece",30,2,"any"],["Look at all pieces side by side",10,1,"any"]] },
    { t:"{m4}", d:"Your goal.", micro:[["Choose where to show it",10,1,"any"],["Prepare the final version",40,3,"any"],["Tell three friends the date",5,1,"any"]] },
  ]},
  habit:{ cat:"calm", steps:[
    { t:"Start tiny: {m1}", d:"So small it's hard to skip.", micro:[["Today: {m1}",10,1,"any"],["Pick a fixed time and a cue for it",3,1,"any"],["Tick it off right after",1,1,"any"]] },
    { t:"{m2cap}", d:"The next level, still small.", micro:[["Today: {m2}",15,1,"any"],["Remove one thing that gets in the way",10,1,"home"],["Tell someone what you're doing",3,1,"any"]] },
    { t:"{m3cap}", d:"Give it a shape.", micro:[["Today: {m3}",20,1,"any"],["Plan the hard days in advance",5,1,"any"],["Look back at the last week for 5 minutes",5,1,"any"]] },
    { t:"Keep it three weeks", d:"Missing a day is fine. Missing two starts a new habit.", micro:[["Do the small version today",10,1,"any"],["Write one line about how it feels",3,1,"any"],["Plan tomorrow's moment for it",2,1,"any"]] },
    { t:"{m4cap}", d:"Your goal.", micro:[["Today: the full version",20,2,"any"],["Notice what changed since you started",5,1,"any"],["Decide the next small step",5,1,"any"]] },
  ]},
  skill:{ cat:"learn", steps:[
    { t:"The basics: {m1}", d:"One lesson, then practice.", micro:[["One lesson or video on {m1}",20,2,"any"],["Practise for 15 minutes",15,2,"any"],["Write down one question you have",3,1,"any"]] },
    { t:"15 minutes a day", d:"Little and often.", micro:[["15 minutes of {x}",15,2,"any"],["Repeat yesterday's exercise",10,1,"any"],["Track it in one line",2,1,"any"]] },
    { t:"Learn from someone better", d:"Watch, ask, copy.", micro:[["Watch or read one expert for 15 minutes",15,1,"any"],["Ask someone better for one tip",5,1,"any"],["Copy one thing they do",15,2,"any"]] },
    { t:"With others", d:"A club, a class or a friend.", micro:[["Find a club or group for {x}",10,1,"any"],["Go once",60,2,"out"],["Practise with a friend",30,2,"any"]] },
    { t:"{m2cap}", d:"A real milestone.", micro:[["Work towards {m2} for 20 minutes",20,2,"any"],["Fix your most common mistake",15,2,"any"],["Plan the attempt",5,1,"any"]] },
    { t:"{m4cap}", d:"Your goal.", micro:[["Prepare for {m4}",30,2,"any"],["Do it",60,3,"out"],["Note what you learned",5,1,"any"]] },
  ]},
  tech:{ cat:"focus", steps:[
    { t:"One beginner course", d:"Start with {m1}.", micro:[["20 minutes of your course",20,2,"any"],["Write down 3 things you learned",5,1,"any"],["Do one exercise without looking",15,2,"any"]] },
    { t:"20 minutes a day", d:"Phone in another room.", micro:[["20 focused minutes, phone in another room",20,2,"home"],["Redo yesterday's exercise from memory",15,2,"any"],["Explain one concept out loud",5,1,"any"]] },
    { t:"{m2cap}", d:"Small, but yours.", micro:[["Write your tiny project in 3 lines",10,1,"any"],["Build the smallest version that works",40,3,"home"],["Fix one rough edge",20,2,"home"]] },
    { t:"{m3cap}", d:"Real people, real feedback.", micro:[["Ask a friend or a club what they need",10,1,"any"],["Work on the real project for 40 minutes",40,3,"home"],["Show it and ask for feedback",10,1,"any"]] },
    { t:"A portfolio", d:"Two or three good pieces are enough.", micro:[["Write a short case study",30,2,"any"],["Put your best work online",30,2,"home"],["Ask someone in the field to look at it",5,1,"any"]] },
    { t:"{m4cap}", d:"Your goal.", micro:[["Find 5 openings or gigs",20,1,"any"],["Apply to one",30,2,"any"],["Message one person who does this work",10,2,"any"]] },
  ]},
  job:{ cat:"focus", steps:[
    { t:"What you want, on one page", d:"More of, less of, must-haves.", micro:[["Write what you want more and less of at work",15,1,"any"],["List your 5 strongest skills",10,1,"any"],["Name 3 jobs that would fit",10,1,"any"]] },
    { t:"Research ten places", d:"Where would you love to work?", micro:[["Find 3 places you'd love to work",20,1,"any"],["Read about one of them for 15 minutes",15,1,"any"],["Save 2 openings",10,1,"any"]] },
    { t:"Three conversations", d:"People inside know more than job ads.", micro:[["Message one person who works there",10,2,"any"],["Prepare 5 questions",10,1,"any"],["Have a 20 minute call",20,2,"any"]] },
    { t:"CV and portfolio", d:"Results with numbers.", micro:[["Update one section of your CV",20,2,"any"],["Ask a friend to read it",5,1,"any"],["Add one recent result with a number",10,1,"any"]] },
    { t:"Apply to five", d:"Tailored beats many.", micro:[["Write one tailored application",45,3,"any"],["Follow up on one application",5,1,"any"],["Track applications in one list",10,1,"any"]] },
    { t:"Interviews", d:"Practise out loud.", micro:[["Practise one answer out loud",10,2,"home"],["Prepare 3 stories from your work",20,2,"any"],["A mock interview with a friend",30,2,"any"]] },
  ]},
  business:{ cat:"focus", steps:[
    { t:"The idea in one sentence", d:"Who it's for and what it solves.", micro:[["Write who it's for and what problem it solves",10,1,"any"],["List 3 things people use today instead",10,1,"any"],["Tell one friend and just listen",10,1,"any"]] },
    { t:"Talk to ten possible customers", d:"Their words, not your pitch.", micro:[["Message 2 people who have the problem",10,1,"any"],["Hold one 15 minute interview",15,2,"any"],["Write down their exact words",10,1,"any"]] },
    { t:"A tiny test", d:"A page, a flyer or a pre-order.", micro:[["Make a one-page site or a flyer",40,3,"home"],["Ask 5 people to sign up or pre-order",15,2,"any"],["Count what happened",5,1,"any"]] },
    { t:"Your first paying customer", d:"One is the hardest.", micro:[["Make one offer to one person",15,2,"any"],["Deliver it really well",60,3,"any"],["Ask what would make it a yes for others",5,1,"any"]] },
    { t:"A plan for six months", d:"One page, three numbers.", micro:[["Write your 6 month plan on one page",30,2,"any"],["Pick the 3 numbers you'll watch",10,1,"any"],["Find one mentor or founder group",15,1,"any"]] },
  ]},
  study:{ cat:"focus", steps:[
    { t:"All topics on one page", d:"Know what's in front of you.", micro:[["List every topic of one subject",15,1,"any"],["Mark each one: know it, half, not yet",10,1,"any"],["Pick the 3 most important",5,1,"any"]] },
    { t:"A plan backwards from the exam", d:"Fixed slots in your calendar.", micro:[["Put the dates in your calendar",10,1,"any"],["Block 3 study slots this week",10,1,"any"],["Find your best quiet place",5,1,"any"]] },
    { t:"One topic a day", d:"25 minutes, phone in another room.", micro:[["25 minutes on one topic, phone away",25,2,"any"],["Explain the topic in simple words",10,2,"any"],["A 5 minute review of yesterday",5,1,"any"]] },
    { t:"Practice exams", d:"Under real conditions.", micro:[["One old exam question, timed",30,3,"any"],["Check it and note your mistakes",15,2,"any"],["Ask one question in a study group",5,1,"any"]] },
    { t:"Fix the weak spots", d:"Your mistakes are the syllabus now.", micro:[["Redo the question you got wrong",20,2,"any"],["Teach a weak topic to a friend",20,2,"any"],["One flashcard set for the hard bits",15,1,"any"]] },
    { t:"Exam day routine", d:"Sleep, bag, route, breakfast.", micro:[["Plan the night before: sleep, bag, route",10,1,"any"],["A full practice exam",90,3,"any"],["A walk to clear your head",20,1,"out"]] },
  ]},
  social:{ cat:"social", steps:[
    { t:"{m1cap}", d:"Who do you want more of?", micro:[["Write down {m1}",5,1,"any"],["Message one of them today",3,1,"any"],["Send one of them an old photo of you two",5,1,"any"]] },
    { t:"{m2cap}", d:"Fixed plans beat \"we should meet\".", micro:[["Suggest a fixed weekly plan to one person",5,1,"any"],["Call instead of texting once",15,1,"any"],["Put the next meetup in your calendar",3,1,"any"]] },
    { t:"{m3cap}", d:"Simple is fine.", micro:[["Pick a date and invite 3 people",10,1,"any"],["Plan something simple",15,1,"any"],["Do it",120,2,"any"]] },
    { t:"A group around something you like", d:"Shared interests make it easy.", micro:[["Find 2 groups near you",10,1,"any"],["Go once",90,2,"out"],["Talk to one new person",10,2,"out"]] },
    { t:"{m4cap}", d:"Your goal.", micro:[["Plan the next get-together",10,1,"any"],["Check in on someone who's been quiet",5,1,"any"],["Say thank you to one friend",3,1,"any"]] },
  ]},
  community:{ cat:"social", steps:[
    { t:"Pick a cause", d:"What would you like to help with?", micro:[["Write 3 causes you care about",10,1,"any"],["Pick one",3,1,"any"],["Ask a friend if they'd join",3,1,"any"]] },
    { t:"Find two organisations near you", d:"Small and local is great.", micro:[["Look up 2 organisations in {city}",15,1,"any"],["Read what volunteers do there",10,1,"any"],["Write to one of them",10,1,"any"]] },
    { t:"Try one shift", d:"Just once, no promises.", micro:[["Book a first shift",5,1,"any"],["Go",120,2,"out"],["Note how it felt",5,1,"any"]] },
    { t:"A monthly commitment", d:"Regular beats heroic.", micro:[["Put a monthly slot in your calendar",5,1,"any"],["Go to your monthly shift",120,2,"out"],["Learn one new task there",30,2,"out"]] },
    { t:"Bring someone along", d:"Helping is better together.", micro:[["Invite one friend to your next shift",5,1,"any"],["Share one story from it",5,1,"any"],["Plan something together afterwards",10,1,"any"]] },
  ]},
  money:{ cat:"practical", steps:[
    { t:"Track spending for two weeks", d:"Just notice, no judging.", micro:[["Write down today's spending",5,1,"any"],["Look through your bank app for 10 minutes",10,1,"any"],["Sort last week into needs and wants",15,1,"any"]] },
    { t:"A simple budget", d:"Three limits, not thirty.", micro:[["Set 3 monthly limits",15,1,"any"],["Cancel one subscription you don't use",10,1,"any"],["Plan a cheap, fun weekend",10,1,"any"]] },
    { t:"Save automatically", d:"Pay yourself first.", micro:[["Set up an automatic transfer on payday",10,1,"any"],["Give your savings pot a name",3,1,"any"],["Decide what happens with unexpected money",5,1,"any"]] },
    { t:"{m3cap}", d:"Make it concrete.", micro:[["Work on: {m3}",15,1,"any"],["Write the number you're aiming for",5,1,"any"],["Check your progress",5,1,"any"]] },
    { t:"{m4cap}", d:"Your goal. This is not financial advice.", micro:[["A 15 minute money check",15,1,"any"],["Adjust one limit",5,1,"any"],["Celebrate a small win, cheaply",10,1,"any"]] },
  ]},
  travel:{ cat:"outside", steps:[
    { t:"Pick the place and the season", d:"Dreams need a date.", micro:[["List 3 places and the best month for each",15,1,"any"],["Ask one person who has been there",5,1,"any"],["Decide",5,1,"any"]] },
    { t:"A budget and a savings pot", d:"Know the number.", micro:[["Estimate travel, beds and food",20,1,"any"],["Set up a savings pot for the trip",10,1,"any"],["Find one way to save a little this month",10,1,"any"]] },
    { t:"The route", d:"Fewer places, more time.", micro:[["Sketch the route on a map",20,1,"any"],["Pick one thing you must not miss",10,1,"any"],["Ask a friend if they want to come",5,1,"any"]] },
    { t:"Book the travel", d:"The moment it becomes real.", micro:[["Compare 3 ways to get there",20,1,"any"],["Book it",15,2,"any"],["Put it in your calendar",3,1,"any"]] },
    { t:"Learn 20 words of the language", d:"Hello, thank you, sorry, how much.", micro:[["Learn 5 words for your trip",10,1,"any"],["Say them out loud",5,1,"any"],["Write them on a card",5,1,"any"]] },
    { t:"Go", d:"Your goal.", micro:[["Pack the night before",30,1,"home"],["Download offline maps",10,1,"any"],["Tell someone your plan",5,1,"any"]] },
  ]},
  generic:{ cat:"learn", steps:[
    { t:"Define what done looks like", d:"One sentence.", micro:[["Write in one sentence what done means for: {x}",5,1,"any"],["Write why it matters to you",5,1,"any"],["Pick a date to check in with yourself",3,1,"any"]] },
    { t:"Find a guide", d:"A course, a book or a person.", micro:[["Find a course, a book or a person for {x}",15,1,"any"],["Ask someone who has done it",10,2,"any"],["Save the best resource",3,1,"any"]] },
    { t:"15 minutes a day", d:"Little and often.", micro:[["15 minutes on {x}",15,2,"any"],["Repeat yesterday's step",10,1,"any"],["Write one line about progress",2,1,"any"]] },
    { t:"A first small result", d:"Something you can show.", micro:[["Work for 30 minutes towards a first result",30,2,"any"],["Fix one thing that isn't working",15,2,"any"],["Show it to one person",5,1,"any"]] },
    { t:"The next level", d:"Your goal.", micro:[["Pick the next small step",5,1,"any"],["Do it",30,2,"any"],["Plan the week ahead",10,1,"any"]] },
  ]},
};

/* People you admire: the app borrows their methods, it never ranks you against them. Methods are well documented. */
const MENTORS = [
  { id:"franklin", name:"Benjamin Franklin", who:"Writer, scientist and statesman", method:"Started each day asking: what good shall I do this day? And ended it asking what good he had done.",
    tip:"Franklin's question: what good shall I do this day? Let this step be your answer." },
  { id:"feynman", name:"Richard Feynman", who:"Physicist and teacher", method:"Learned by explaining things in plain words. Where he got stuck showed him what to study.",
    tip:"Feynman's trick: explain it out loud in plain words. Where you stumble is what to repeat." },
  { id:"murakami", name:"Haruki Murakami", who:"Novelist and runner", method:"Keeps the same routine every day: writing in the morning, running or swimming in the afternoon.",
    tip:"Murakami's rule: same time, every day. Small and daily beats big and once." },
  { id:"davinci", name:"Leonardo da Vinci", who:"Painter, engineer and inventor", method:"Filled notebooks with questions, lists and sketches of whatever made him curious.",
    tip:"Da Vinci's notebook: write down one question this step raises, and look it up properly." },
  { id:"darwin", name:"Charles Darwin", who:"Naturalist", method:"Walked the same path near his house every day to think.",
    tip:"Darwin's thinking path: take this question on a walk, phone in your pocket." },
  { id:"aurelius", name:"Marcus Aurelius", who:"Roman emperor and philosopher", method:"Wrote short notes to himself to stay calm, fair and clear about what matters.",
    tip:"Marcus Aurelius: focus on what is in your control today. This step is." },
  { id:"angelou", name:"Maya Angelou", who:"Poet and writer", method:"Wrote in a quiet room she kept only for working, away from home.",
    tip:"Maya Angelou's room: do this in one place kept just for focus." },
  { id:"hemingway", name:"Ernest Hemingway", who:"Novelist", method:"Stopped working while he still knew what came next, so it was easy to start again the next day.",
    tip:"Hemingway's trick: stop while you still know what comes next. Tomorrow starts easy." },
  { id:"tharp", name:"Twyla Tharp", who:"Choreographer", method:"Began every day with the same small ritual, so starting took no willpower.",
    tip:"Twyla Tharp's ritual: start with the same small action every time, and the rest follows." },
];
const QUALITIES = ["Discipline","Curiosity","Kindness","Courage","Calm","Creativity","Humour","Patience","Focus","Generosity"];

/* Things that are good to do instead of scrolling. cat: learn move outside social create calm rest practical culture focus.
   tod: early morning midday afternoon evening late night. e: energy 1 to 3. v: values it serves. m: mentor it comes from. */
const ACTIVITIES = [
  { id:"g_franklin_am", t:"Franklin's morning question", d:"Ask yourself: what good shall I do this day? Write one line, then put the phone down.", cat:"calm", min:2, e:1, where:"any", tod:["early","morning"], m:"franklin" },
  { id:"g_franklin_pm", t:"Franklin's evening question", d:"What good have I done today? One honest line, then lights low.", cat:"calm", min:2, e:1, where:"any", tod:["evening","late"], m:"franklin" },
  { id:"g_aurelius", t:"Three lines to yourself", d:"Like Marcus Aurelius: what went well, what you'd change, what you're grateful for.", cat:"calm", min:5, e:1, where:"any", tod:["evening","late"], m:"aurelius", v:["calm"] },
  { id:"g_darwin", t:"A thinking walk", d:"Walk one loop like Darwin did, phone in your pocket. Take one question with you.", cat:"outside", min:20, e:2, where:"out", tod:["morning","midday","afternoon"], m:"darwin", v:["outside","calm"] },
  { id:"g_davinci", t:"A curiosity list", d:"Write three things you want to understand, like da Vinci's notebooks. Look one up properly.", cat:"learn", min:10, e:1, where:"any", tod:["morning","midday","afternoon","evening"], m:"davinci", v:["learning"] },
  { id:"g_tharp", t:"Your start ritual", d:"One small thing you do every morning before any screen. Open the window, make the bed or put the kettle on. Pick one, do it now.", cat:"calm", min:5, e:1, where:"any", tod:["early"], m:"tharp" },
  { id:"g_angelou", t:"Focus in your one place", d:"Go to the spot you keep for deep work, like Maya Angelou's writing room. 25 minutes, phone in another room.", cat:"focus", min:25, e:2, where:"any", tod:["morning","afternoon"], m:"angelou", v:["focus"] },
  { id:"g_call", t:"Call someone you miss", d:"A real voice beats ten stories. Ten minutes is enough.", cat:"social", min:15, e:2, where:"any", tod:["midday","afternoon","evening"], v:["friends","family"] },
  { id:"g_thanks", t:"Send a thank-you message", d:"To someone who helped you lately. Two sentences.", cat:"social", min:3, e:1, where:"any", tod:["morning","midday","afternoon","evening"], v:["friends","family","helping"] },
  { id:"g_plan_we", t:"Make a weekend plan with a friend", d:"A day, a time and a place, so it really happens.", cat:"social", min:5, e:1, where:"any", tod:["midday","afternoon","evening"], v:["friends"] },
  { id:"g_cook", t:"Cook something new", d:"A recipe you've never made. Simple is fine.", cat:"create", min:45, e:2, where:"home", tod:["evening"], v:["making","family"] },
  { id:"g_stretch", t:"Stretch for 5 minutes", d:"Neck, back, hips. Slowly, with someone who shows you how.", cat:"move", min:5, e:1, where:"home", tod:["early","morning","afternoon","evening"], v:["sport","calm"] },
  { id:"g_walk", t:"A 20 minute walk, phone in your pocket", d:"No destination needed. Look up instead of down.", cat:"outside", min:20, e:1, where:"out", tod:["morning","midday","afternoon","evening"], v:["outside","calm","sport"] },
  { id:"g_workout", t:"A short bodyweight workout", d:"Squats, push-ups, plank. Three rounds, seven minutes.", cat:"move", min:7, e:3, where:"home", tod:["morning","afternoon","evening"], v:["sport"] },
  { id:"g_read", t:"Read 10 pages", d:"A real book. Paper if you have one.", cat:"learn", min:15, e:1, where:"any", tod:["midday","evening","late"], v:["learning","calm"] },
  { id:"g_tidy", t:"Tidy one small space", d:"One drawer, one shelf or your desk. Done in 10 minutes.", cat:"practical", min:10, e:1, where:"home", tod:["morning","afternoon","evening"], v:["calm"] },
  { id:"g_breathe", t:"Breathe slowly for 2 minutes", d:"In for four, out for six. Shoulders down.", cat:"calm", min:2, e:1, where:"any", tod:["early","morning","midday","afternoon","evening","late"], v:["calm"] },
  { id:"g_mind", t:"Write down what's on your mind", d:"Everything, for five minutes. Then close the notebook.", cat:"calm", min:5, e:1, where:"any", tod:["evening","late","afternoon"], v:["calm"] },
  { id:"g_sketch", t:"Sketch what's in front of you", d:"A cup, a plant, your hand. Ten minutes, no erasing.", cat:"create", min:10, e:1, where:"any", tod:["morning","midday","afternoon","evening"], v:["making"] },
  { id:"g_city", t:"Learn one thing about {city}", d:"Pick a street, a building or a word and find its story.", cat:"culture", min:15, e:1, where:"any", tod:["morning","midday","afternoon","evening"], v:["culture","learning"] },
  { id:"g_week", t:"Plan your week in 10 minutes", d:"Three things that matter, and when you'll do them.", cat:"practical", min:10, e:1, where:"any", tod:["morning","evening"], v:["focus"], days:[0,1] },
  { id:"g_prep", t:"Get tomorrow ready", d:"Bag, clothes and the first task of the day. Mornings get easier.", cat:"practical", min:5, e:1, where:"home", tod:["evening","late"], v:["calm","sleep"] },
  { id:"g_water", t:"Water and fresh air", d:"A glass of water and the window open for two minutes.", cat:"rest", min:2, e:1, where:"home", tod:["early","morning","midday","afternoon","evening"], v:["calm"] },
  { id:"g_nap", t:"A 20 minute nap", d:"Set an alarm. Lie down, phone across the room.", cat:"rest", min:20, e:1, where:"home", tod:["midday","afternoon"], v:["sleep"] },
  { id:"g_dishes", t:"Dishes with a podcast", d:"Something you're curious about. Done before you know it.", cat:"practical", min:15, e:1, where:"home", tod:["evening","midday"], v:["learning"] },
  { id:"g_game", t:"A board or card game", d:"With whoever is around. One round.", cat:"social", min:30, e:2, where:"home", tod:["evening"], v:["friends","family"] },
  { id:"g_volunteer", t:"Find one volunteering shift", d:"Something small near you, this month.", cat:"social", min:15, e:1, where:"any", tod:["morning","afternoon","evening"], v:["helping"] },
  { id:"g_museum", t:"A museum or a gallery", d:"Just one room. Look at one thing for five minutes.", cat:"culture", min:90, e:2, where:"out", tod:["afternoon"], v:["culture","adventure"] },
  { id:"g_sunlight", t:"Ten minutes of daylight", d:"Outside before screens. Your body clock will thank you.", cat:"outside", min:10, e:1, where:"out", tod:["early","morning"], dayOnly:true, v:["outside","sleep"] },
  { id:"g_coffee", t:"A coffee and five minutes of nothing", d:"No phone. Just the cup and the window.", cat:"calm", min:5, e:1, where:"home", tod:["early","morning","afternoon"], v:["calm"] },
  { id:"g_letter", t:"Write a postcard or a letter", d:"To someone who would smile getting it.", cat:"social", min:15, e:1, where:"home", tod:["afternoon","evening"], v:["friends","family","making"] },
  { id:"g_grat", t:"One line of thanks", d:"One thing from today you're glad about.", cat:"calm", min:2, e:1, where:"any", tod:["evening","late"], v:["calm"] },
  { id:"g_avoid", t:"15 minutes on the thing you're avoiding", d:"Not the whole thing. Just start, then stop if you like.", cat:"focus", min:15, e:2, where:"any", tod:["morning","midday","afternoon"], v:["focus"], trig:"stress" },
  { id:"g_dance", t:"One song, dance it out", d:"Loud music, closed door, three minutes.", cat:"move", min:3, e:2, where:"home", tod:["morning","midday","afternoon","evening"], v:["sport"] },
  { id:"g_trick", t:"Learn a card trick or a knot", d:"Ten minutes, then show someone.", cat:"create", min:10, e:1, where:"any", tod:["midday","afternoon","evening"], v:["making","learning"] },
  { id:"g_focusplace", t:"A library or café session", d:"Go somewhere to focus for an hour. The trip is part of the reset.", cat:"focus", min:60, e:2, where:"out", tod:["morning","afternoon"], v:["focus"] },
  { id:"g_goodnews", t:"Today's five good things", d:"Five short, true stories, then done. Instead of your first feed.", cat:"calm", min:5, e:1, where:"any", tod:["early","morning","midday"], v:["calm"], link:"news" },
];

/* ============================================================ CONNECTIONS (simulated MCP connectors and plugins) */
const CONNECTORS = [
  { id:"gcal", name:"Google Calendar", group:"Your time", kind:"calendar", ic:"calendar-days", reads:["Your events for the next 7 days"], never:["Create, change or share events"],
    gives:"Finds your free time and fits ideas around your day.", mcp:{ server:"google-calendar", tools:["list_events","find_free_time"] } },
  { id:"outlook", name:"Outlook (calendar and mail)", group:"Your time", kind:"calendar mail", ic:"calendar", reads:["Your events for the next 7 days","Mail from the last 14 days"], never:["Send, delete or change anything"],
    gives:"Free time from your work calendar, and promises from your mail.", mcp:{ server:"microsoft-365", tools:["list_events","search_mail"] } },
  { id:"ics", name:"Calendar file (.ics)", group:"Your time", kind:"calendar", ic:"upload", real:true, reads:["A calendar file you choose, read on this device"], never:["Upload it anywhere"],
    gives:"Your real events, without an account. Export a .ics file from any calendar app." },
  { id:"gmail", name:"Gmail", group:"People", kind:"mail", ic:"mail", reads:["Messages from the last 14 days, read on your phone"], never:["Send, delete or forward mail"],
    gives:"Spots promises like \"I'll call you back\" and replies you owe.", mcp:{ server:"gmail", tools:["search_threads","get_thread"] } },
  { id:"contacts", name:"Contacts", group:"People", kind:"contacts", ic:"users", reads:["Names, and when you last called or texted"], never:["Message anyone for you"],
    gives:"Reminds you of friends you haven't talked to in a while.", mcp:{ server:"contacts", tools:["recent_contacts"] } },
  { id:"gmaps", name:"Google Maps", group:"Places and events", kind:"places", ic:"map-pin", reads:["Your rough area","Places you saved"], never:["Track where you go"],
    gives:"Parks, viewpoints, cafés and walks near you.", mcp:{ server:"google-maps", tools:["places_nearby","walking_time"] } },
  { id:"events", name:"Local events", group:"Places and events", kind:"events", ic:"ticket", reads:["Public events in your city"], never:["Buy tickets for you"],
    gives:"Concerts, talks, meetups and classes that fit your paths.", mcp:{ server:"events", tools:["search_events"] } },
  { id:"weather", name:"Weather and daylight", group:"Places and events", kind:"weather", ic:"cloud-sun", real:true, reads:["Your city"], never:["Your exact location"],
    gives:"Real sunrise and sunset times and live weather (Open-Meteo, no account)." },
  { id:"lms", name:"Moodle or Canvas", group:"Study and work", kind:"study", ic:"graduation-cap", reads:["Your courses, deadlines and unread material"], never:["Submit anything"],
    gives:"Knows which subject needs you next.", mcp:{ server:"lms", tools:["list_deadlines","unread_material"] } },
  { id:"notion", name:"Notion", group:"Study and work", kind:"notes tasks", ic:"notebook-pen", reads:["Pages and to-dos you share with ScrollWell"], never:["Edit your pages"],
    gives:"Picks up to-dos and notes for your paths.", mcp:{ server:"notion", tools:["search","query_database"] } },
  { id:"goodnotes", name:"GoodNotes", group:"Study and work", kind:"studynotes", ic:"book-open", reads:["The titles and headings of your notebooks"], never:["Read or change what you wrote by hand"],
    gives:"Turns the headings of your notes into the topics of each subject.", mcp:{ server:"goodnotes", tools:["list_notebooks","outline"] } },
  { id:"bank", name:"Your bank", group:"Study and work", kind:"money", ic:"piggy-bank", reads:["What comes in and goes out each month, as two sums"], never:["Move money","See or store your login"],
    gives:"Fills in your money road, so you don't have to type.", mcp:{ server:"bank-read-only", tools:["monthly_summary"] } },
  { id:"booking", name:"Travel booking", group:"Places and events", kind:"travel", ic:"plane", reads:["Trips you already booked"], never:["Book or pay for anything"],
    gives:"Puts booked trips on your journey.", mcp:{ server:"travel", tools:["list_bookings"] } },
  { id:"todoist", name:"Todoist", group:"Study and work", kind:"tasks", ic:"list-todo", reads:["Your open tasks"], never:["Complete or delete tasks"],
    gives:"Fits small to-dos into small gaps.", mcp:{ server:"todoist", tools:["get_tasks"] } },
  { id:"strava", name:"Strava", group:"Body", kind:"sport", ic:"activity", reads:["Your runs, rides and swims"], never:["Post anything"],
    gives:"Plans sessions around what you already trained.", mcp:{ server:"strava", tools:["recent_activities"] } },
  { id:"health", name:"Apple Health or Health Connect", group:"Body", kind:"health", ic:"heart-pulse", reads:["Sleep and steps"], never:["Share health data"],
    gives:"Suggests rest after a short night and a walk on slow days.", mcp:{ server:"health", tools:["sleep_summary","steps_today"] } },
  { id:"spotify", name:"Spotify", group:"Body", kind:"music", ic:"headphones", reads:["Your playlists"], never:["Play or follow anything for you"],
    gives:"Music for walks, focus and winding down.", mcp:{ server:"spotify", tools:["list_playlists"] } },
];
const CONN_GROUPS = ["Your time","People","Places and events","Study and work","Body"];

/* ============================================================ SAMPLE PROFILES: five different lives, one app */
const PERSONAS = [
  { id:"lena", name:"Lena", age:"18 to 24", stage:"study", city:"lisbon", tag:"21, psychology student on Erasmus in Lisbon", color:"var(--coral-soft)",
    look:{ skin:4, hair:"curls", hairColor:1, topColor:1, legsColor:3 },
    rhythm:{ wake:"07:30", sleep:"00:00" },
    future:{ y5:"Working as a child psychologist in Lisbon or Berlin", y10:"My own practice and a home with a garden", y20:"A calm family life, still travelling every year" },
    interests:["pt","guitar","yoga"], prog:{ pt:2, guitar:1, yoga:0 }, mentors:["angelou","aurelius"], custom:[],
    more:["friends","outside","calm"], moments:["wake","bed","breaks","bored"],
    conn:["gcal","gmail","contacts","gmaps","events","weather","lms","spotify"],
    check:{ TIME:240, APPS:["Instagram","TikTok","WhatsApp","YouTube"], PASSIVE:2, BED:5.5, MORNING:1, TRIGGER:"boredom", PULL1:4, PULL2:4, PULL3:3, PULL4:4, COMP1:4, COMP2:4, COMP3:3, COMP4:3, LS:6, GOAL:"bed" },
    lsHist:[5,6,5,6,6], done:[["g_walk",2],["pt",1],["g_call",1],["M01",3],["g_read",4]],
    cal:[{ s:"09:30", e:"11:00", t:"Developmental Psychology", w:"Faculty, room 2.14", days:[1,2,3,4,5] }, { s:"14:00", e:"15:30", t:"Statistics II", w:"Lecture hall B", days:[1,3,5] }, { s:"15:00", e:"16:30", t:"Seminar: Child development", w:"Room 1.08", days:[2,4] }, { s:"20:30", e:"22:00", t:"Dinner with flatmates", w:"At home", days:[3] }, { s:"11:00", e:"12:30", t:"Brunch with Sofia", w:"Príncipe Real", days:[6] }],
    mail:[{ k:"call", who:"Mum", quote:"I'll call you on Sunday, promise!", ago:3 }, { k:"reply", who:"Prof. Silva", about:"your seminar paper topic", ago:2 }],
    friends:[{ name:"Marta", weeks:5 }, { name:"Jonas", weeks:3 }],
    study:[{ subject:"Statistics II", task:"Problem set 6", due:2 }, { subject:"Developmental Psychology", task:"Read chapter 7", due:5 }],
    events:[{ t:"Language exchange evening", day:0, at:"20:00", where:"a bar in Cais do Sodré", cat:"social", min:120, fits:"pt" }, { t:"Free yoga in the park", day:2, at:"10:00", where:"Jardim da Estrela", cat:"move", min:60, fits:"yoga" }, { t:"Fado and guitar night", day:1, at:"21:30", where:"Alfama", cat:"culture", min:120, fits:"guitar" }],
    health:{ sleep:"6 h 40 min", steps:4200 }, music:["Morning walk","Deep focus","Wind down"] },
  { id:"jonas", name:"Jonas", age:"25 to 29", stage:"work", city:"munich", tag:"27, software engineer in Munich", color:"var(--sky-soft)",
    look:{ skin:6, hair:"short", hairColor:0, beard:1, glasses:true, topColor:4, legs:"shorts", legsColor:7 },
    rhythm:{ wake:"07:00", sleep:"23:30" },
    future:{ y5:"Lead engineer at a climate tech startup", y10:"Founder of my own company", y20:"Kids, a cabin in the Alps, still building things" },
    interests:["running","es","reading"], prog:{ running:2, es:1, reading:2 }, mentors:["feynman","murakami"], custom:[],
    more:["sport","outside","learning","friends"], moments:["wake","breaks","commute","avoid"],
    conn:["outlook","strava","gmaps","weather","todoist","spotify","events"],
    check:{ TIME:180, APPS:["Instagram","YouTube","LinkedIn","Reddit","WhatsApp"], PASSIVE:1, BED:3.5, MORNING:1, TRIGGER:"habit", PULL1:4, PULL2:3, PULL3:4, PULL4:3, COMP1:2, COMP2:2, COMP3:2, COMP4:3, LS:7, GOAL:"habit" },
    lsHist:[7,6,7,7,7], done:[["running",1],["g_walk",3],["reading",2]],
    cal:[{ s:"09:30", e:"09:45", t:"Stand-up", w:"Video call", days:[1,2,3,4,5] }, { s:"10:00", e:"12:00", t:"Focus time", w:"Office", days:[1,2,3,4,5] }, { s:"12:30", e:"13:15", t:"Team lunch", w:"Canteen", days:[2,4] }, { s:"15:00", e:"16:00", t:"Sprint planning", w:"Room Isar", days:[1] }, { s:"16:00", e:"17:00", t:"1:1 with Anna", w:"Office", days:[3] }, { s:"19:00", e:"21:00", t:"Bouldering with Felix", w:"Boulderwelt", days:[2] }],
    mail:[{ k:"reply", who:"Anna", about:"Saturday's hike", ago:1 }, { k:"send", who:"Lukas", about:"the offsite slides", ago:2 }],
    friends:[{ name:"Felix", weeks:1 }, { name:"Mia", weeks:6 }],
    tasks:["Book the dentist","Renew the bike lock","Buy a birthday gift for Mia"],
    sport:{ week:"2 runs, 14 km", last:"Easy 7 km on Sunday" },
    events:[{ t:"Isar run club", day:1, at:"18:30", where:"Reichenbachbrücke", cat:"move", min:60, fits:"running" }, { t:"Spanish conversation night", day:0, at:"19:30", where:"a café in Maxvorstadt", cat:"social", min:90, fits:"es" }, { t:"Talk: climate tech founders", day:2, at:"19:00", where:"Werksviertel", cat:"culture", min:120, fits:"" }],
    health:{ sleep:"7 h 20 min", steps:6100 }, music:["Easy run","Coding focus"] },
  { id:"sofia", name:"Sofia", age:"18 to 24", stage:"shifts", city:"madrid", tag:"24, nurse on rotating shifts in Madrid", color:"var(--sun-soft)",
    look:{ skin:2, hair:"tail", hairColor:1, topColor:2, legsColor:7 },
    rhythm:{ wake:"08:00", sleep:"23:00" },
    future:{ y5:"A specialist nurse in a children's ward", y10:"Teaching new nurses", y20:"Living by the sea in Valencia" },
    interests:["drawing","trip","sleep"], prog:{ drawing:1, trip:1, sleep:2 }, mentors:["davinci"], custom:[{ name:"Abuela Carmen", qualities:["Calm","Kindness"] }],
    more:["friends","sleep","making","calm"], moments:["bed","bored","waiting"],
    conn:["gcal","contacts","gmaps","health","weather","events"],
    check:{ TIME:150, APPS:["Instagram","WhatsApp","Pinterest","TikTok"], PASSIVE:2, BED:5.5, MORNING:0, TRIGGER:"lonely", PULL1:3, PULL2:3, PULL3:2, PULL4:3, COMP1:4, COMP2:4, COMP3:4, COMP4:4, LS:5, GOAL:"comp" },
    lsHist:[5,4,5,5,5], done:[["drawing",2],["g_call",1]],
    cal:[{ s:"07:00", e:"15:00", t:"Early shift", w:"Hospital, ward 3", days:[1,2] }, { s:"15:00", e:"23:00", t:"Late shift", w:"Hospital, ward 3", days:[4,5] }, { s:"18:00", e:"19:00", t:"Swimming", w:"Municipal pool", days:[3] }],
    mail:[], friends:[{ name:"Lucía", weeks:6 }, { name:"Mum", weeks:1 }],
    events:[{ t:"Sketching meetup", day:2, at:"11:00", where:"Parque del Retiro", cat:"create", min:120, fits:"drawing" }, { t:"Free evening at a museum", day:0, at:"18:00", where:"Paseo del Prado", cat:"culture", min:90, fits:"" }],
    health:{ sleep:"5 h 10 min", steps:9800 } },
  { id:"adam", name:"Ádám", age:"18 to 24", stage:"apprentice", city:"budapest", tag:"19, apprentice electrician in Budapest", color:"var(--coral-soft)",
    look:{ skin:1, hair:"waves", hairColor:3, build:2, top:"tank", topColor:0, legs:"shorts", legsColor:3 },
    rhythm:{ wake:"06:00", sleep:"23:00" },
    future:{ y5:"Master electrician certificate", y10:"My own workshop with two employees", y20:"A family and a house near Lake Balaton" },
    interests:["en","gym","dj"], prog:{ en:2, gym:1, dj:0 }, mentors:["tharp"], custom:[{ name:"Uncle Péter", qualities:["Patience","Discipline"] }],
    more:["sport","friends","making","sleep"], moments:["wake","bed","bored","meals"],
    conn:["gcal","spotify","gmaps","events","weather","contacts"],
    check:{ TIME:300, APPS:["TikTok","Instagram","YouTube","Snapchat","WhatsApp"], PASSIVE:1, BED:7, MORNING:1, TRIGGER:"boredom", PULL1:5, PULL2:4, PULL3:4, PULL4:4, COMP1:3, COMP2:4, COMP3:4, COMP4:3, LS:6, GOAL:"time" },
    lsHist:[6,5,6,6,6], done:[["gym",2],["en",1]],
    cal:[{ s:"07:00", e:"15:30", t:"Workshop", w:"Site in District XIII", days:[1,3,5] }, { s:"08:00", e:"14:00", t:"Vocational school", w:"School, room 12", days:[2,4] }, { s:"17:30", e:"19:00", t:"Gym with Bence", w:"Gym near Nyugati", days:[2,4] }],
    mail:[], friends:[{ name:"Bence", weeks:1 }, { name:"Dóra", weeks:4 }],
    events:[{ t:"Open decks night", day:2, at:"21:00", where:"a bar in District VII", cat:"culture", min:180, fits:"dj" }, { t:"Run around Margaret Island", day:1, at:"18:00", where:"Margaret Island", cat:"move", min:45, fits:"gym" }],
    health:{ sleep:"6 h 05 min", steps:12400 }, music:["Workshop beats","Night set ideas"] },
  { id:"claire", name:"Claire", age:"30 to 39", stage:"parent", city:"lyon", tag:"34, parent and marketing manager in Lyon", color:"var(--sky-soft)",
    look:{ skin:5, hair:"bob", hairColor:0, glasses:true, top:"long", topColor:5, legsColor:7 },
    rhythm:{ wake:"06:45", sleep:"23:00" },
    future:{ y5:"Working as a UX designer", y10:"Leading a design team", y20:"A year sailing the Mediterranean" },
    interests:["ux","running","it"], prog:{ ux:2, running:1, it:0 }, mentors:["tharp","franklin"], custom:[],
    more:["family","calm","making","sport"], moments:["bed","waiting","avoid"],
    conn:["gcal","gmail","notion","gmaps","weather"],
    check:{ TIME:90, APPS:["Instagram","WhatsApp","LinkedIn"], PASSIVE:3, BED:1.5, MORNING:0, TRIGGER:"stress", PULL1:3, PULL2:2, PULL3:2, PULL4:2, COMP1:3, COMP2:2, COMP3:2, COMP4:3, LS:7, GOAL:"focus" },
    lsHist:[7,7,6,7,8], done:[["ux",2],["g_walk",1],["running",1]],
    cal:[{ s:"08:20", e:"08:40", t:"Kindergarten drop-off", w:"École des Tilleuls", days:[1,2,3,4,5] }, { s:"09:00", e:"14:00", t:"Work", w:"Office, Part-Dieu", days:[1,2,4] }, { s:"16:30", e:"16:45", t:"Kindergarten pickup", w:"École des Tilleuls", days:[1,2,3,4,5] }, { s:"19:00", e:"20:00", t:"Family dinner", w:"Home", days:[0,1,2,3,4,5,6] }, { s:"10:00", e:"11:00", t:"Swimming lesson with Léo", w:"Piscine du Rhône", days:[6] }],
    mail:[{ k:"send", who:"Julien", about:"your portfolio draft", ago:4 }, { k:"reply", who:"the kindergarten", about:"the trip on Friday", ago:1 }],
    friends:[{ name:"Camille", weeks:4 }], notes:["UX course: module 4, usability testing","Portfolio: case study 2 outline"],
    events:[{ t:"UX meetup Lyon", day:1, at:"19:00", where:"Confluence", cat:"social", min:120, fits:"ux" }, { t:"Family run in the park", day:2, at:"09:30", where:"Parc de la Tête d'Or", cat:"move", min:60, fits:"running" }],
    health:{ sleep:"6 h 50 min", steps:7300 } },
];
