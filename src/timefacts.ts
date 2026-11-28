/**
 * Live time-zone facts computed in code (Intl / IANA tz data), so posts never contain
 * a wrong offset, time difference or DST date. Fed to the model as the only allowed source of numbers.
 */

export const ZONES: { id: string; label: string }[] = [
  { id: 'UTC', label: 'UTC' },
  { id: 'Asia/Kolkata', label: 'India (IST)' },
  { id: 'America/New_York', label: 'US Eastern (New York)' },
  { id: 'America/Chicago', label: 'US Central (Chicago)' },
  { id: 'America/Denver', label: 'US Mountain (Denver)' },
  { id: 'America/Los_Angeles', label: 'US Pacific (Los Angeles)' },
  { id: 'Europe/London', label: 'UK (London)' },
  { id: 'Europe/Berlin', label: 'Central Europe (Berlin)' },
  { id: 'Asia/Dubai', label: 'UAE (Dubai)' },
  { id: 'Asia/Karachi', label: 'Pakistan (Karachi)' },
  { id: 'Asia/Singapore', label: 'Singapore' },
  { id: 'Asia/Tokyo', label: 'Japan (Tokyo)' },
  { id: 'Australia/Sydney', label: 'Australia (Sydney)' },
  { id: 'America/Sao_Paulo', label: 'Brazil (Sao Paulo)' },
];

/** Offset from UTC in minutes for a zone at an instant. */
export function offsetMinutes(zone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(at);
  const g = (t: string) => Number(parts.find(p => p.type === t)?.value);
  const asUtc = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second'));
  return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}

const fmtOffset = (m: number) => {
  const s = m < 0 ? '-' : '+'; const a = Math.abs(m);
  return `UTC${s}${Math.floor(a / 60)}${a % 60 ? ':' + String(a % 60).padStart(2, '0') : ''}`;
};
const fmtDiff = (m: number) => {
  const a = Math.abs(m); const hrs = Math.floor(a / 60), min = a % 60;
  return `${hrs}h${min ? ` ${min}m` : ''}`;
};

function abbr(zone: string, at: Date): string {
  const special: Record<string, string> = { 'Asia/Kolkata': 'IST', 'Asia/Karachi': 'PKT', 'Asia/Dubai': 'GST', 'Asia/Singapore': 'SGT', 'Asia/Tokyo': 'JST', 'America/Sao_Paulo': 'BRT', UTC: 'UTC' };
  if (special[zone]) return special[zone];
  const n = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'short' }).formatToParts(at).find(p => p.type === 'timeZoneName')?.value ?? '';
  if (zone === 'Europe/London') return offsetMinutes(zone, at) ? 'BST' : 'GMT';
  if (zone === 'Europe/Berlin') return offsetMinutes(zone, at) === 120 ? 'CEST' : 'CET';
  if (zone === 'Australia/Sydney') return offsetMinutes(zone, at) === 660 ? 'AEDT' : 'AEST';
  return /GMT/.test(n) ? fmtOffset(offsetMinutes(zone, at)) : n;
}

/** Wall-clock time in `to` for a given HH:MM in `from` on the given date. */
function convert(fromZone: string, toZone: string, date: string, hh: number, mm: number) {
  // first guess using the offset at noon UTC, then correct once
  let t = Date.parse(`${date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00Z`);
  t -= offsetMinutes(fromZone, new Date(t)) * 60000;
  t = Date.parse(`${date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00Z`) - offsetMinutes(fromZone, new Date(t)) * 60000;
  const out = new Intl.DateTimeFormat('en-US', { timeZone: toZone, hour: 'numeric', minute: '2-digit', weekday: 'short' }).format(new Date(t));
  return out;
}

/** Offset changes (DST starts/ends) in the next `days` days. */
export function upcomingTransitions(from: Date, days = 150) {
  const out: { zone: string; label: string; date: string; from: string; to: string }[] = [];
  for (const z of ZONES) {
    let prev = offsetMinutes(z.id, from);
    for (let hr = 1; hr <= days * 24; hr++) {
      const at = new Date(from.getTime() + hr * 3600_000);
      const cur = offsetMinutes(z.id, at);
      if (cur !== prev) {
        const local = new Intl.DateTimeFormat('en-CA', { timeZone: z.id, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
        out.push({ zone: z.id, label: z.label, date: local, from: fmtOffset(prev), to: fmtOffset(cur) });
        prev = cur;
      }
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Text block with today's verified numbers for the prompt. */
export function timeFacts(date: string): string {
  const at = new Date(`${date}T12:00:00Z`);
  const ist = offsetMinutes('Asia/Kolkata', at);
  const rows = ZONES.map(z => {
    const o = offsetMinutes(z.id, at);
    const d = o - ist;
    return `- ${z.label}: ${abbr(z.id, at)} = ${fmtOffset(o)}; vs India ${d === 0 ? 'same time' : `${fmtDiff(d)} ${d < 0 ? 'behind' : 'ahead of'} IST`}`;
  }).join('\n');

  const samples = [
    ['America/New_York', 'Asia/Kolkata', 9, 0], ['America/New_York', 'Asia/Kolkata', 21, 30], ['Asia/Kolkata', 'America/New_York', 9, 30],
    ['Asia/Kolkata', 'America/Los_Angeles', 19, 0], ['Europe/London', 'Asia/Kolkata', 14, 0], ['America/New_York', 'Europe/London', 10, 0],
    ['Asia/Kolkata', 'Asia/Dubai', 10, 0], ['America/Los_Angeles', 'Europe/Berlin', 8, 0], ['Australia/Sydney', 'America/New_York', 9, 0],
  ] as const;
  const conv = samples.map(([f, t, hh, mm]) => {
    const from = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, 0, 1, hh, mm)));
    return `- ${from} ${abbr(f, at)} (${f}) = ${convert(f, t, date, hh, mm)} ${abbr(t, at)} (${t})`;
  }).join('\n');

  const tr = upcomingTransitions(at).map(x => `- ${x.date}: ${x.label} changes ${x.from} → ${x.to}`).join('\n') || '- none in the next 150 days for these zones';

  return `VERIFIED TIME FACTS for ${date} (computed from the IANA time zone database; the ONLY allowed source for offsets, differences, conversions and DST dates):
Current offsets:
${rows}
Example conversions on ${date} (weekday shows when the date changes):
${conv}
Upcoming clock changes (next ~5 months, local dates):
${tr}
Zones without DST: India, Pakistan, UAE, Singapore, Japan (and UTC).`;
}
