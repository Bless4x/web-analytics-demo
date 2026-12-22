// Sample data generator for the Duka Bora web analytics demo.
// Every number here is made up. A seeded pseudo-random generator keeps the
// data identical on every page load.

export function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260601);
const jitter = (amp) => 1 + (rand() * 2 - 1) * amp;

export const DAY_MS = 86400000;
const START_MS = Date.UTC(2026, 5, 1); // 1 Jun 2026
export const NUM_DAYS = 183; // 1 Jun – 30 Nov 2026
export const LAST_INDEX = NUM_DAYS - 1;

export const CAMPAIGN = {
  name: '#BoraNaWewe',
  label: '#BoraNaWewe social campaign',
  description:
    'Paid and creator-led campaign on Instagram, TikTok and Facebook, with creators in Nairobi and Mombasa driving traffic to a dedicated deals page.',
  start: 92, // 1 Sep 2026
  end: 152, // 31 Oct 2026
};
export const BLACK_FRIDAY = 179; // 27 Nov 2026

// Fixed comparison windows for the campaign impact panel.
export const IMPACT_BEFORE = [CAMPAIGN.start - 28, CAMPAIGN.start - 1];
export const IMPACT_AFTER = [CAMPAIGN.start, CAMPAIGN.start + 27];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const dateOf = (i) => new Date(START_MS + i * DAY_MS);
export const isoOf = (i) => dateOf(i).toISOString().slice(0, 10);
export const indexOfIso = (iso) => Math.round((Date.parse(iso + 'T00:00:00Z') - START_MS) / DAY_MS);
export const shortDate = (i) => {
  const d = dateOf(i);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};
export const longDate = (i) => `${shortDate(i)} ${dateOf(i).getUTCFullYear()}`;

export const CHANNELS = [
  { key: 'organicSearch', label: 'Organic Search', color: '#1a73e8', base: 690, camp: 50, er: 1.06, tm: 1.05, cr: 1.0 },
  { key: 'direct', label: 'Direct', color: '#12b5cb', base: 430, camp: 110, er: 1.1, tm: 1.12, cr: 1.3 },
  { key: 'organicSocial', label: 'Organic Social', color: '#e52592', base: 250, camp: 310, er: 0.9, tm: 0.9, cr: 0.72 },
  { key: 'paidSocial', label: 'Paid Social', color: '#e8710a', base: 110, camp: 580, er: 0.86, tm: 0.85, cr: 0.82 },
  { key: 'referral', label: 'Referral', color: '#9334e6', base: 180, camp: 0, er: 1.0, tm: 1.0, cr: 0.9 },
  { key: 'email', label: 'Email', color: '#1e8e3e', base: 140, camp: 0, er: 1.18, tm: 1.15, cr: 1.6 },
];

export const PAGES = [
  { path: '/', title: 'Home', pre: 30, camp: 21, er: 0.58, time: 50, cr: 0.014 },
  { path: '/deals/bora-na-wewe', title: 'Bora Na Wewe deals (campaign page)', pre: 0.2, camp: 26, er: 0.72, time: 82, cr: 0.019 },
  { path: '/category/phones-tablets', title: 'Phones & Tablets', pre: 17, camp: 12, er: 0.62, time: 61, cr: 0.022 },
  { path: '/category/fashion', title: 'Fashion', pre: 12, camp: 10, er: 0.57, time: 55, cr: 0.017 },
  { path: '/category/home-kitchen', title: 'Home & Kitchen', pre: 9, camp: 7, er: 0.55, time: 49, cr: 0.016 },
  { path: '/blog/how-to-pay-with-m-pesa', title: 'How to pay with M-Pesa', pre: 8, camp: 5, er: 0.51, time: 88, cr: 0.006 },
  { path: '/product/tecno-spark-20-pro', title: 'Tecno Spark 20 Pro', pre: 7, camp: 6, er: 0.66, time: 68, cr: 0.031 },
  { path: '/flash-sale', title: 'Flash Sale', pre: 6, camp: 5, er: 0.6, time: 46, cr: 0.027 },
  { path: '/category/beauty', title: 'Beauty & Personal Care', pre: 6, camp: 5, er: 0.56, time: 52, cr: 0.018 },
  { path: '/delivery/nairobi-same-day', title: 'Same-day delivery in Nairobi', pre: 5, camp: 3, er: 0.6, time: 38, cr: 0.011 },
];

export const DEVICES = [
  { key: 'mobile', label: 'Mobile', color: '#1a73e8', er: 0.97, tm: 0.92, cr: 0.85 },
  { key: 'desktop', label: 'Desktop', color: '#12b5cb', er: 1.08, tm: 1.2, cr: 1.45 },
  { key: 'tablet', label: 'Tablet', color: '#9334e6', er: 1.0, tm: 1.05, cr: 1.0 },
];

export const CITIES = [
  { city: 'Nairobi', country: 'Kenya', code: 'KE', w: 50, campBoost: 1.05, cr: 1.05 },
  { city: 'Mombasa', country: 'Kenya', code: 'KE', w: 12, campBoost: 1.35, cr: 1.0 },
  { city: 'Kisumu', country: 'Kenya', code: 'KE', w: 7, campBoost: 1.12, cr: 0.95 },
  { city: 'Nakuru', country: 'Kenya', code: 'KE', w: 6, campBoost: 1.05, cr: 0.95 },
  { city: 'Eldoret', country: 'Kenya', code: 'KE', w: 4, campBoost: 1.0, cr: 0.9 },
  { city: 'Thika', country: 'Kenya', code: 'KE', w: 3, campBoost: 1.0, cr: 0.95 },
  { city: 'Machakos', country: 'Kenya', code: 'KE', w: 2, campBoost: 1.0, cr: 0.9 },
  { city: 'Kampala', country: 'Uganda', code: 'UG', w: 6, campBoost: 0.95, cr: 0.55 },
  { city: 'Dar es Salaam', country: 'Tanzania', code: 'TZ', w: 5, campBoost: 0.95, cr: 0.5 },
  { city: 'Arusha', country: 'Tanzania', code: 'TZ', w: 2, campBoost: 0.9, cr: 0.45 },
  { city: 'Kigali', country: 'Rwanda', code: 'RW', w: 2, campBoost: 0.9, cr: 0.5 },
];

// Campaign intensity 0..1 for a given day.
export function liftAt(i) {
  const { start, end } = CAMPAIGN;
  if (i < start) return 0;
  if (i <= end) {
    const ramp = Math.min(1, (i - start + 1) / 4);
    return ramp * (1 - (0.08 * (i - start)) / 60);
  }
  return 0.3 + 0.62 * Math.exp(-(i - end) / 7);
}

const DOW = [0.86, 1.03, 1.05, 1.04, 1.02, 1.04, 0.92]; // Sun..Sat

function alloc(tot, items) {
  const sum = (f) => items.reduce((a, it) => a + f(it), 0);
  const sw = sum((it) => it.w);
  const se = sum((it) => it.w * it.er);
  const st = sum((it) => it.w * it.tm);
  const sc = sum((it) => it.w * it.cr);
  return items.map((it) => ({
    s: (tot.s * it.w) / sw,
    u: (tot.u * it.w) / sw,
    e: (tot.e * it.w * it.er) / se,
    t: (tot.t * it.w * it.tm) / st,
    c: (tot.c * it.w * it.cr) / sc,
  }));
}

function generate() {
  const days = [];
  for (let i = 0; i < NUM_DAYS; i++) {
    const d = dateOf(i);
    const dow = d.getUTCDay();
    const dom = d.getUTCDate();
    const L = liftAt(i);
    const inCampaign = i >= CAMPAIGN.start && i <= CAMPAIGN.end;
    const trend = 1 + 0.0006 * i;
    const payday = dom >= 25 || dom <= 2 ? 1.07 : 1;
    let event = 1;
    if (i === BLACK_FRIDAY) event = 1.45;
    else if (i === BLACK_FRIDAY - 1) event = 1.12;
    else if (i === BLACK_FRIDAY + 1) event = 1.22;
    else if (i === BLACK_FRIDAY + 2) event = 1.1;
    else if (i === BLACK_FRIDAY + 3) event = 1.15;

    // Sessions by channel
    const chS = CHANNELS.map((c) => {
      let base = c.base * trend * DOW[dow] * payday * event;
      if (c.key === 'email' && dow === 2) base *= 1.9; // Tuesday newsletter
      // Paid spend stops when the campaign ends; organic reach lingers.
      const campL = c.key === 'paidSocial' && !inCampaign ? L * 0.35 : L;
      return (base + c.camp * campL) * jitter(0.07);
    });
    const S = chS.reduce((a, b) => a + b, 0);
    const U = S * (0.79 - 0.015 * L) * jitter(0.02);

    // Landing pages are the source of truth for engagement and conversions.
    const pageW = PAGES.map((p) => (p.pre * (1 - L) + p.camp * L) * jitter(0.1));
    const sw = pageW.reduce((a, b) => a + b, 0);
    const crEvent = i === BLACK_FRIDAY ? 1.5 : i > BLACK_FRIDAY ? 1.15 : 1;
    const pg = PAGES.map((p, k) => {
      const s = (S * pageW[k]) / sw;
      return {
        s,
        u: (U * pageW[k]) / sw,
        e: s * Math.min(0.95, p.er * (1 + 0.07 * L) * jitter(0.04)),
        t: s * p.time * (1 + 0.22 * L) * jitter(0.06),
        c: s * p.cr * (1 + 0.04 * L) * crEvent * jitter(0.12),
      };
    });
    const tot = pg.reduce(
      (a, m) => ({ s: a.s + m.s, u: a.u + m.u, e: a.e + m.e, t: a.t + m.t, c: a.c + m.c }),
      { s: 0, u: 0, e: 0, t: 0, c: 0 }
    );

    const ch = alloc(tot, CHANNELS.map((c, k) => ({ w: chS[k], er: c.er, tm: c.tm, cr: c.cr })));

    const mob = (0.66 + 0.1 * L) * jitter(0.03);
    const tab = (0.04 - 0.01 * L) * jitter(0.1);
    const devShares = [mob, 1 - mob - tab, tab];
    const dev = alloc(tot, DEVICES.map((dv, k) => ({ w: devShares[k], er: dv.er, tm: dv.tm, cr: dv.cr })));

    const city = alloc(
      tot,
      CITIES.map((c) => ({ w: c.w * (1 + (c.campBoost - 1) * L) * jitter(0.08), er: 1, tm: 1, cr: c.cr }))
    );

    days.push({ i, iso: isoOf(i), tot, ch, pg, dev, city });
  }
  return days;
}

export const DAYS = generate();

const empty = () => ({ s: 0, u: 0, e: 0, t: 0, c: 0 });
const add = (a, b) => {
  a.s += b.s;
  a.u += b.u;
  a.e += b.e;
  a.t += b.t;
  a.c += b.c;
};

// Sum every dimension across an inclusive day range.
export function aggregate(from, to) {
  const tot = empty();
  const ch = CHANNELS.map(empty);
  const pg = PAGES.map(empty);
  const dev = DEVICES.map(empty);
  const city = CITIES.map(empty);
  for (let i = Math.max(0, from); i <= Math.min(LAST_INDEX, to); i++) {
    const d = DAYS[i];
    add(tot, d.tot);
    d.ch.forEach((m, k) => add(ch[k], m));
    d.pg.forEach((m, k) => add(pg[k], m));
    d.dev.forEach((m, k) => add(dev[k], m));
    d.city.forEach((m, k) => add(city[k], m));
  }
  return { from, to, n: to - from + 1, tot, ch, pg, dev, city };
}

// Previous period of equal length, or null when it falls outside the data.
export function previousRange(from, to) {
  const n = to - from + 1;
  if (from - n < 0) return null;
  return [from - n, from - 1];
}

// Report metrics, computed from an aggregate {s,u,e,t,c}.
export const METRICS = [
  { key: 'users', label: 'Users', get: (m) => m.u, fmt: 'int', help: 'People who started at least one session.' },
  { key: 'sessions', label: 'Sessions', get: (m) => m.s, fmt: 'int', help: 'Visits to the site, from any channel.' },
  { key: 'engagementRate', label: 'Engagement rate', get: (m) => (m.s ? m.e / m.s : 0), fmt: 'pct', help: 'Share of sessions that lasted 10s+, viewed 2+ pages or converted.' },
  { key: 'avgTime', label: 'Avg. engagement time', get: (m) => (m.s ? m.t / m.s : 0), fmt: 'dur', help: 'Average time the site was in focus, per session.' },
  { key: 'conversions', label: 'Conversions', get: (m) => m.c, fmt: 'int', help: 'Completed orders (M-Pesa or card checkout).' },
  { key: 'convRate', label: 'Conversion rate', get: (m) => (m.s ? m.c / m.s : 0), fmt: 'pct2', help: 'Conversions divided by sessions.' },
];
export const metricByKey = Object.fromEntries(METRICS.map((m) => [m.key, m]));

const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const compactFmt = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export function formatValue(v, fmt) {
  if (v == null || Number.isNaN(v)) return '–';
  switch (fmt) {
    case 'pct':
      return (v * 100).toFixed(1) + '%';
    case 'pct2':
      return (v * 100).toFixed(2) + '%';
    case 'dur': {
      const total = Math.round(v);
      const m = Math.floor(total / 60);
      const s = total % 60;
      return m ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
    }
    case 'compact':
      return compactFmt.format(v);
    default:
      return intFmt.format(Math.round(v));
  }
}

export function axisFormat(v, fmt) {
  if (fmt === 'pct' || fmt === 'pct2') return Math.round(v * 100) + '%';
  if (fmt === 'dur') return Math.round(v) + 's';
  return compactFmt.format(v);
}

export const pctChange = (cur, prev) => (prev ? (cur - prev) / prev : null);
