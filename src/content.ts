import { config } from './config.js';
import { complete, research, type Source } from './llm.js';
import type { HistoryEntry } from './history.js';
import { BRAND_RULES, CATEGORIES, FORMATS, SITE_FEATURES, WEEKDAY_CATEGORIES, pickById, type Category, type Format } from './guide.js';
import { timeFacts } from './timefacts.js';

export type PostType = 'photo' | 'reel';

export interface Plan { category: Category; format: Format; keywords?: string[] }

export interface Post {
  pillar: string;        // category id (kept as "pillar" for history compatibility)
  format: string;
  idea: string;
  topic: string;
  headline: string;      // big text on image / reel hook
  subline: string;
  bullets: string[];     // 3 short points on image
  details: string[];     // one supporting line per bullet (reel tip scenes)
  cta: string;           // category CTA (reel end card)
  caption: string;       // FB post body (no URL, no hashtags)
  hashtags: string[];    // without '#'
  pinTitle: string;      // Pinterest title (≤100)
  igCaption: string;     // Instagram caption (no URL; 'link in bio')
  link: string;          // landing page for this post
  keywords: string[];    // target search keywords used
  pinDescription: string; // Pinterest description (≤500, keyword-rich, no URL)
  imagePrompt: string;   // used only in IMAGE_MODE=gemini
  sources?: Source[];    // research sources (trending category)
}

const TZ = process.env.CONTENT_TZ || 'Asia/Karachi';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function localDay(now = new Date()): number {
  return DAYS.indexOf(new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(now));
}

function lastUsedIndex(history: HistoryEntry[], key: (h: HistoryEntry) => string | undefined) {
  const m = new Map<string, number>();
  history.forEach((h, i) => { const k = key(h); if (k) m.set(k, i); });
  return m;
}

const leastRecent = <T extends { id: string }>(items: T[], used: Map<string, number>) =>
  [...items]
    .map(x => ({ x, score: used.get(x.id) ?? -1, r: Math.random() }))
    .sort((a, b) => a.score - b.score || a.r - b.r)[0].x;

/** Category from the weekly calendar (CATEGORY env overrides), format = least recently used. */
export function planContent(history: HistoryEntry[], now = new Date()): Plan {
  const forced = process.env.CATEGORY?.trim();
  const ids = forced && CATEGORIES.some(c => c.id === forced) ? [forced] : WEEKDAY_CATEGORIES[localDay(now)];
  const category = leastRecent(ids.map(pickById), lastUsedIndex(history, h => h.pillar));
  let keywords: string[] | undefined;
  if (category.keywordClusters?.length) {
    const n = history.filter(h => h.keywords?.length).length; // rotate clusters across keyword posts
    const cluster = category.keywordClusters[n % category.keywordClusters.length];
    const k = Math.floor(Math.random() * cluster.length);
    keywords = [cluster[k], ...cluster.filter((_, i) => i !== k)].slice(0, 3);
  }
  const lastFormat = history.at(-1)?.format;
  const format = leastRecent(FORMATS.filter(f => f.id !== lastFormat), lastUsedIndex(history, h => h.format));
  return { category, format, keywords };
}

const SYSTEM = `You are the social media content lead for ${config.brandName} (${config.siteUrl}), a free world clock, time zone converter and meeting planner website.
You write Facebook Page content.
${SITE_FEATURES}
${BRAND_RULES}
Output ONLY a JSON object, no markdown fences.`;

function userPrompt(plan: Plan, type: PostType, history: HistoryEntry[], date: string, notes?: string): string {
  const { category: c, format: f } = plan;
  const cutoff = new Date(Date.parse(date) - 30 * 86400_000).toISOString().slice(0, 10);
  const recent = history.filter(h => h.date >= cutoff)
    .map(h => `- [${h.pillar}${h.format ? '/' + h.format : ''}] ${h.headline} — ${h.topic}`).join('\n') || '(none)';

  const typeGuide = type === 'reel'
    ? `This is a 20-second vertical REEL (on-screen text scenes, no voice-over): hook scene, then one scene per bullet with its detail line, then a CTA end card. "headline" is the scroll-stopping HOOK shown first: name the viewer's problem or promise one specific payoff. Each bullet is one self-contained on-screen point. Keep the whole reel focused on ONE useful idea. Caption is shorter: 50-110 words.`
    : `This is an IMAGE post (one branded card). Caption: 70-150 words.`;

  return `Today: ${date}. Platform: Facebook Page.
${typeGuide}

CATEGORY: ${c.name}
Goal: ${c.goal}
Audience: ${c.audience}
Content ideas to choose from (pick one, or a specific angle of one; make it concrete, e.g. name the niche):
${c.ideas.map(i => `- ${i}`).join('\n')}
${c.rules?.length ? `Category rules:\n${c.rules.map(r => `- ${r}`).join('\n')}\n` : ''}${plan.keywords?.length ? `TARGET SEARCH KEYWORDS: "${plan.keywords.join('", "')}". Use the first one naturally (exact wording) in pinTitle and in pinDescription, and use one of them once in the caption or subline. No keyword stuffing.\n` : ''}
FORMAT: ${f.name}: ${f.how}

${timeFacts(date)}
${notes ? `\nRESEARCH NOTES (from web search today; the only allowed source for holiday names and dates):\n${notes}\n` : c.research ? '\nNo research available today: write an evergreen tip with no specific holiday dates.\n' : ''}
Already published in the last 30 days (do NOT reuse these topics, hooks or angles):
${recent}

Caption rules: first sentence is an attention-grabbing hook; explain the value; practical and specific; a few line breaks and at most 3 emojis; mention ${config.brandName} at most once; end with this CTA (wording may be lightly adapted): "${c.cta}". No URLs or hashtags inside the caption.

Return JSON with exactly these keys:
{
  "idea": "which content idea you chose",
  "topic": "one-line internal summary of the specific angle",
  "headline": "max 48 characters",
  "subline": "max 90 characters, supports the headline",
  "bullets": ["exactly 3 items, each max 48 characters"],
  "details": ["exactly 3 items, each max 85 characters: one concrete supporting sentence for the matching bullet"],
  "caption": "the Facebook caption",
  "hashtags": ["3-7 highly relevant hashtags without #, no unrelated trending tags"],
  "pinTitle": "Pinterest Pin title, max 90 characters, search-friendly (what people would type into Pinterest search), not identical to headline",
  "igCaption": "Instagram caption, 60-130 words, different wording from the Facebook caption: punchy first line, short lines with line breaks, max 4 emojis, ends with the CTA rewritten as 'Free tool — link in bio (word-timezone.com)'; no URL, no hashtags",
  "pinDescription": "Pinterest description, 200-450 characters: different wording from the Facebook caption, natural keywords, what the reader will learn, ends with the CTA; no URL, no emojis, at most 3 hashtags at the end",
  "imagePrompt": "clean modern background illustration for this topic (globe, clocks, city skylines, day/night), NO text, NO numbers, NO logos"
}`;
}

function extractJson(text: string): any {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('No JSON object in model output');
  return JSON.parse(text.slice(start, end + 1));
}

const clamp = (s: unknown, n: number) => {
  const t = String(s ?? '').trim();
  return t.length <= n ? t : t.slice(0, n - 1).trimEnd() + '…';
};

const BANNED = /\b(guarantee[ds]?|go(?:es)? viral (?:overnight|instantly)|100% (?:rank|growth))\b/i;

function validate(raw: any, plan: Plan, sources?: Source[]): Post {
  const unnumber = (x: unknown) => String(x ?? '').replace(/^\s*(?:\d+[.):]\s+|\d+\s+-\s+|[-•*✅]\s+|(?:step|tip)\s*\d+\s*[:.-]\s*)/i, '');
  const bullets = Array.isArray(raw.bullets) ? raw.bullets.slice(0, 3).map((b: unknown) => clamp(unnumber(b), 52)) : [];
  const hashtags: string[] = (Array.isArray(raw.hashtags) ? raw.hashtags : [])
    .map((h: unknown) => String(h).replace(/^#/, '').replace(/[^\p{L}\p{N}_]/gu, ''))
    .filter(Boolean)
    .filter((h: string) => h.toLowerCase() !== 'wordtimezone');

  const post: Post = {
    pillar: plan.category.id,
    format: plan.format.id,
    idea: clamp(raw.idea, 140),
    topic: clamp(raw.topic, 160),
    headline: clamp(raw.headline, 56),
    subline: clamp(raw.subline, 100),
    bullets,
    details: Array.isArray(raw.details) ? raw.details.slice(0, 3).map((d: unknown) => clamp(d, 95)) : [],
    cta: plan.category.cta,
    caption: String(raw.caption ?? '').replace(/https?:\/\/\S+/g, '').replace(/(^|\s)#[\p{L}\p{N}_]+/gu, '$1').trim(),
    hashtags: ['WordTimezone', ...new Set(hashtags)].slice(0, 8),
    pinTitle: clamp(raw.pinTitle || raw.headline, 100),
    igCaption: String(raw.igCaption || raw.caption || '').replace(/https?:\/\/\S+/g, '').replace(/(^|\s)#[\p{L}\p{N}_]+/gu, '$1').trim(),
    link: plan.category.url ?? config.siteUrl,
    keywords: plan.keywords ?? [],
    pinDescription: clamp(String(raw.pinDescription || raw.subline || '').replace(/https?:\/\/\S+/g, '').trim(), 500),
    imagePrompt: String(raw.imagePrompt ?? ''),
    ...(sources?.length ? { sources: sources.slice(0, 5) } : {}),
  };
  if (!post.headline || !post.caption || post.bullets.length < 3) throw new Error('Model output missing required fields');
  if (BANNED.test(post.caption) && !/no(t| one can)? guarantee/i.test(post.caption)) {
    throw new Error('Caption makes a guarantee claim; regenerating');
  }
  return post;
}

export async function generatePost(plan: Plan, type: PostType, history: HistoryEntry[], date: string): Promise<Post> {
  if (config.mockLlm) return validate(MOCK, plan);

  let notes: string | undefined;
  let sources: Source[] | undefined;
  if (plan.category.research) {
    const month = new Date(date).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const r = plan.category.researchPrompt ? await research(plan.category.researchPrompt(date, month)) : undefined;
    if (r) { notes = r.notes.slice(0, 4000); sources = r.sources; console.log(`Research: ${sources.length} sources`); }
    else console.warn('No research available; writing evergreen content');
  }

  let lastErr: unknown;
  for (let attempt = 1; attempt <= 5; attempt++) {
    if (attempt > 1) await new Promise(r => setTimeout(r, Math.min(60, 10 * 2 ** (attempt - 2)) * 1000)); // 10s, 20s, 40s, 60s
    try {
      return validate(extractJson(await complete(SYSTEM, userPrompt(plan, type, history, date, notes))), plan, sources);
    } catch (e) {
      lastErr = e;
      console.warn(`Generation attempt ${attempt} failed: ${(e as Error).message}`);
    }
  }
  throw lastErr;
}

/** Final Facebook message: caption + tracked link + hashtags. */
export function trackedUrl(post: Post, date: string, type: PostType, source: 'facebook' | 'pinterest' | 'instagram', medium = 'social'): string {
  const url = new URL(post.link || config.siteUrl);
  url.searchParams.set('utm_source', source);
  url.searchParams.set('utm_medium', medium);
  url.searchParams.set('utm_campaign', `autopost_${post.pillar}`);
  url.searchParams.set('utm_content', `${type}_${post.format}_${date}`);
  return url.toString();
}

export function buildIgCaption(post: Post): string {
  return `${post.igCaption}\n\n${post.hashtags.map(h => '#' + h).join(' ')}`.slice(0, 2200);
}

export function buildMessage(post: Post, date: string, type: PostType = 'photo'): string {
  const url = new URL(post.link || config.siteUrl);
  url.searchParams.set('utm_source', 'facebook');
  url.searchParams.set('utm_medium', 'social');
  url.searchParams.set('utm_campaign', `autopost_${post.pillar}`);
  url.searchParams.set('utm_content', `${type}_${post.format}_${date}`);
  return `${post.caption}\n\n🔗 ${url.toString()}\n\n${post.hashtags.map(h => '#' + h).join(' ')}`;
}

const MOCK = {
  idea: 'IST to EST right now: the exact difference this season and why it changes',
  topic: 'India is 10h 30m ahead of New York in winter (EST) vs 9h 30m in summer (EDT)',
  headline: 'IST to EST: 10h 30m This Winter',
  subline: 'US clocks went back in November, so India–US calls shifted by an hour.',
  bullets: ['9:00 AM EST = 7:30 PM IST', '9:30 AM IST = 11:00 PM EST (prev. day)', 'Summer (EDT) gap is 9h 30m'],
  details: ['A morning call in New York lands in the Indian evening.', 'Early India mornings are still the previous night on the US East Coast.', 'From March, when the US moves to EDT, the gap shrinks by one hour.'],
  caption: "Did your India–US meeting suddenly move by an hour? ⏰\n\nThe US switched from EDT to EST in November, so India is now 10 hours 30 minutes ahead of New York.\n\n✅ 9:00 AM EST = 7:30 PM IST\n✅ 9:30 AM IST = 11:00 PM EST (previous day)\n✅ In summer (EDT) the gap is 9h 30m\n\nWhat time do your US calls usually start?\n\nConvert IST to EST instantly at word-timezone.com",
  hashtags: ['ISTtoEST', 'TimeZone', 'RemoteWork', 'WorkFromIndia'],
  pinTitle: 'IST to EST Time Difference This Winter (10h 30m) – Quick Chart',
  igCaption: 'Your US call moved an hour? ⏰\n\nIndia is 10h 30m ahead of New York this winter.\n\n✅ 9 AM EST = 7:30 PM IST\n✅ Summer gap: 9h 30m\n\nFree tool — link in bio (word-timezone.com)',
  pinDescription: 'IST to EST made simple: in winter India is 10 hours 30 minutes ahead of US Eastern Time, and 9 hours 30 minutes in summer (EDT). Save these quick conversions for India–US meetings. Convert IST to EST instantly at word-timezone.com. #ISTtoEST #TimeZone',
  imagePrompt: 'Minimal 3D illustration of two clocks over a globe showing India and the USA, blue and teal gradient, soft lighting',
};

/** Text for the link comment under each Facebook / Instagram post. */
export function linkComment(post: Post, date: string, type: PostType, source: 'facebook' | 'instagram'): string {
  const url = source === 'instagram' ? (post.link || config.siteUrl).replace(/^https?:\/\//, '') : trackedUrl(post, date, type, source, 'social_comment');
  return `🌐 Try it free: ${url}\n⏰ World clock, time zone converter & meeting planner by ${config.brandName}`;
}
