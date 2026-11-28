/**
 * WordTimezone content guide (word-timezone.com), encoded for the agent.
 * Edit this file to change categories, CTAs, the weekly calendar, formats or rules.
 */

export interface Category {
  id: string;
  name: string;
  goal: string;
  audience: string;
  ideas: string[];
  cta: string;
  rules?: string[];
  /** Needs fresh, verifiable information (web research) before writing. */
  research?: boolean;
  /** Research question for this category (used when research = true). */
  researchPrompt?: (date: string, month: string) => string;
  /** Landing page for this category's link (defaults to the site home). */
  url?: string;
  /** Search keyword clusters; one cluster per post, rotated. */
  keywordClusters?: string[][];
}

const SITE = 'https://word-timezone.com';

/** Tools that exist on the live site (checked Nov 2026). Only these may be described. */
export const SITE_FEATURES = `word-timezone.com tools (free, in the browser):
- Time zone converter / world clock: ${SITE}/
- Meeting Planner (find a time that works across cities): ${SITE}/planner
- Time Difference calculator: ${SITE}/calculator
- IST to EST converter: ${SITE}/ist-to-est (also /est-to-ist, /ist-to-pst, /pst-to-ist, /ist-to-utc, /ist-to-edt)
- Live World Map with day/night: ${SITE}/world-map
- Live analog World Clocks: ${SITE}/clocks
- DST Tracker (daylight saving dates): ${SITE}/dst
- Time zones with offsets and DST dates by country: ${SITE}/timezone
- Public holiday calendars for 195 countries: ${SITE}/holidays
- What's my time zone?: ${SITE}/current-timezone
- IANA time zone list: ${SITE}/iana-timezones
- Free embeddable world clock widget for websites: ${SITE}/embed
- Blog with guides: ${SITE}/blog`;

export const CATEGORIES: Category[] = [
  {
    id: 'india-us',
    name: 'India–US time conversion',
    goal: 'Help people working between India and the US convert IST, EST/EDT and PST correctly.',
    audience: 'Indian IT professionals, freelancers, remote teams and families with relatives in the US',
    ideas: [
      'IST to EST right now: the exact difference this season and why it changes',
      'EST vs EDT explained simply (and which one applies today)',
      'Best overlap hours for India–US calls',
      'Converting a 9:30 PM IST call to EST/PST without mistakes',
      'Why your India–US meeting moved by an hour (DST)',
      'IST to PST for West Coast clients',
    ],
    cta: 'Convert IST to EST instantly at word-timezone.com',
    url: `${SITE}/ist-to-est`,
    keywordClusters: [
      ['ist to est', 'india time to est', 'ist to est converter'],
      ['est to ist', 'est to ist converter', 'eastern time to india time'],
      ['ist to pst', 'pst to ist', 'india time to pacific time'],
      ['est vs edt', 'what is edt', 'est time now'],
    ],
  },
  {
    id: 'meeting-planner',
    name: 'Meeting Planner',
    goal: 'Teach people to schedule calls across time zones without confusion and show the Meeting Planner.',
    audience: 'Remote teams, managers, freelancers, recruiters, students with international classes',
    ideas: [
      'How to find a meeting time for 3 cities in 3 continents',
      'The fair rotation trick for global teams (nobody always takes the late call)',
      'Writing meeting invites that show both time zones',
      'Golden overlap hours: US + Europe, Europe + India, India + Australia',
      'Checklist before sending a cross-time-zone invite',
    ],
    cta: 'Plan your next global meeting free at word-timezone.com/planner',
    url: `${SITE}/planner`,
    keywordClusters: [['meeting planner time zones', 'time zone meeting planner', 'world meeting planner']],
  },
  {
    id: 'time-difference',
    name: 'Time difference & world clock',
    goal: 'Answer "what time is it there?" questions and promote the converter and time difference calculator.',
    audience: 'Travellers, families abroad, freelancers, online shoppers, gamers',
    ideas: [
      'Time difference between two popular cities (use the verified facts)',
      'Half-hour and 45-minute time zones (India, Nepal, parts of Australia)',
      'Countries with many time zones vs one time zone',
      'How to read UTC offsets like UTC+5:30',
      'Crossing the date line: when it is already tomorrow there',
    ],
    cta: 'Check any time difference at word-timezone.com',
    url: `${SITE}/calculator`,
    keywordClusters: [['time difference calculator', 'time zone converter', 'world clock']],
  },
  {
    id: 'dst',
    name: 'Daylight saving time',
    goal: 'Explain DST clearly and warn about upcoming clock changes using only verified dates.',
    audience: 'Anyone with contacts in the US, UK, Europe or Australia',
    ideas: [
      'Next clock change: who changes, when, and what it does to your calls',
      'Which countries do and don’t use DST',
      'Why the India–US gap is different in summer and winter',
      'DST myths vs facts',
      'DST checklist for remote workers (calendar, recurring meetings, alarms)',
    ],
    cta: 'Track every clock change at word-timezone.com/dst',
    url: `${SITE}/dst`,
    rules: ['Use DST dates ONLY from the VERIFIED TIME FACTS block. If no change is coming soon, write an evergreen explainer and say when the next listed change is.'],
    keywordClusters: [['daylight saving time 2026', 'when does daylight saving time end', 'dst dates']],
  },
  {
    id: 'holidays',
    name: 'Upcoming public holidays',
    goal: 'Help people plan work and travel around public holidays in other countries.',
    audience: 'Remote teams, outsourcing clients, travellers, online sellers',
    ideas: [
      'Public holidays in the next two weeks in big markets (US, UK, India, UAE, Pakistan, Germany)',
      'Plan deadlines around holidays in your client’s country',
      'Holiday seasons that slow down global business',
    ],
    cta: 'See holiday calendars for 195 countries at word-timezone.com/holidays',
    url: `${SITE}/holidays`,
    research: true,
    researchPrompt: (date, month) =>
      `Today is ${date}. List national public holidays and major observances falling in the next 14 days (${month}) in the United States, United Kingdom, India, UAE, Pakistan, Germany, Canada and Australia. ` +
      'For each give: country, holiday name, exact date, whether it is a public (day-off) holiday, and the source. Only include items supported by official or reliable sources; mark dates that depend on moon sighting as approximate.',
    rules: [
      'Only mention holidays and dates that appear in the RESEARCH NOTES. Mark moon-sighting dates as approximate.',
      'If research notes are missing, write an evergreen "plan around holidays in other countries" tip with NO specific dates.',
    ],
  },
  {
    id: 'fun-facts',
    name: 'Time zone fun facts',
    goal: 'Share surprising, true facts about time zones that people like and share, then point to the world map/clocks.',
    audience: 'General audience, students, travellers, geography fans',
    ideas: [
      'Places with unusual offsets (UTC+5:45, UTC+8:45, UTC+13/+14)',
      'Why China uses one time zone',
      'The first and last places to see the new day',
      'How time zones started (railways, Greenwich)',
      'What GMT, UTC and Zulu time mean',
      'Day and night right now around the world',
    ],
    cta: 'See live day and night on the world map at word-timezone.com',
    url: `${SITE}/world-map`,
    rules: ['Only well-established facts; no invented records or numbers. If unsure about a fact, leave it out.'],
  },
  {
    id: 'remote-work',
    name: 'Remote work & tools',
    goal: 'Practical productivity tips for people working across time zones, with a natural mention of a matching tool (planner, world clocks, embed widget, what’s my time zone).',
    audience: 'Remote workers, freelancers, website owners, team leads',
    ideas: [
      'Async communication habits for teams spread across time zones',
      'Show clients your local time: add a free world clock widget to your website',
      'Setting “working hours” so colleagues see when you are online',
      'Freelancer tip: always quote deadlines with a time zone',
      'How to find your own time zone and IANA name (for developers and calendars)',
    ],
    cta: 'Free time zone tools at word-timezone.com',
  },
];

/** Weekly calendar (0 = Sunday, PKT). Days with two categories rotate between them. */
export const WEEKDAY_CATEGORIES: Record<number, string[]> = {
  1: ['india-us'],
  2: ['meeting-planner'],
  3: ['time-difference', 'fun-facts'],
  4: ['dst', 'india-us'],
  5: ['holidays'],
  6: ['fun-facts', 'remote-work'],
  0: ['remote-work', 'meeting-planner'],
};

export interface Format { id: string; name: string; how: string }

export const FORMATS: Format[] = [
  { id: 'educational-tip', name: 'Educational tip', how: 'One clear, practical tip with why it works and how to apply it.' },
  { id: 'step-by-step', name: 'Step-by-step', how: '3 short ordered steps the reader can follow today.' },
  { id: 'quick-convert', name: 'Quick conversion card', how: '3 handy conversions or differences the reader can save (numbers ONLY from the verified facts).' },
  { id: 'myth-vs-fact', name: 'Myth vs fact', how: 'State a common myth, then the accurate fact and what to do instead.' },
  { id: 'mistakes', name: 'Mistakes to avoid', how: '3 common time-zone mistakes, each with the fix.' },
  { id: 'checklist', name: 'Checklist', how: 'A short checklist the reader can save and reuse.' },
  { id: 'did-you-know', name: 'Did you know?', how: 'One surprising true fact explained in 3 short points.' },
  { id: 'question', name: 'Question for the audience', how: 'A fun or useful question that invites comments (e.g. “What time is it where you are?”), with one helpful tip.' },
  { id: 'tool-demo', name: 'Tool demo', how: 'Walk through using the matching word-timezone.com tool for one concrete example (generic steps, no invented UI details).' },
];

export const BRAND_RULES = `Brand voice: friendly, clear and practical; helpful for everyday people and professionals; a little fun with time-zone facts. Educate first, promote second.
Hard rules:
- Clear, natural English for an international audience (many readers in India, Pakistan, the US, UK and Gulf).
- Every offset, time difference, conversion and DST date MUST come from the VERIFIED TIME FACTS block. Never compute or guess times yourself beyond it. Always say which season/date a difference applies to when DST affects it.
- No invented statistics, studies, records or holiday dates.
- Only describe tools listed in the site features.
- No unrelated trending hashtags, no keyword stuffing.
- Don't repeat a topic, hook or angle used in the last 30 days.`;

export const pickById = (id: string) => CATEGORIES.find(c => c.id === id)!;
