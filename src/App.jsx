import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CHANNELS,
  PAGES,
  DAYS,
  CAMPAIGN,
  LAST_INDEX,
  aggregate,
  previousRange,
  isoOf,
  indexOfIso,
  shortDate,
  longDate,
  formatValue,
  pctChange,
} from './data.js';
import { KpiGrid, TrendChart, ChannelSection, LandingPages, DeviceSplit, GeoTable, CampaignImpact, makeBuckets } from './sections.jsx';
import { Segmented } from './components.jsx';

const PORTFOLIO = 'https://blessedmasai.inkristdesigns.tech';

const PRESETS = [
  { value: '28', label: 'Last 28 days', days: 28 },
  { value: '90', label: 'Last 90 days', days: 90 },
  { value: '6m', label: 'Last 6 months', days: LAST_INDEX + 1 },
  { value: 'custom', label: 'Custom' },
];

const NAV = [
  { id: 'overview', label: 'Overview' },
  { id: 'acquisition', label: 'Acquisition' },
  { id: 'engagement', label: 'Engagement' },
  { id: 'audience', label: 'Audience' },
  { id: 'campaign', label: 'Campaign impact' },
];

function presetRange(value) {
  const p = PRESETS.find((x) => x.value === value);
  return [LAST_INDEX - p.days + 1, LAST_INDEX];
}

function readUrlState() {
  const q = new URLSearchParams(window.location.search);
  const preset = q.get('range');
  const cmp = q.get('compare') !== '0';
  if (preset === 'custom') {
    const from = indexOfIso(q.get('from') || '');
    const to = indexOfIso(q.get('to') || '');
    if (Number.isFinite(from) && Number.isFinite(to) && from >= 0 && to <= LAST_INDEX && from <= to) {
      return { preset, range: [from, to], compare: cmp };
    }
  }
  if (PRESETS.some((p) => p.value === preset && p.value !== 'custom')) {
    return { preset, range: presetRange(preset), compare: cmp };
  }
  return { preset: '90', range: presetRange('90'), compare: cmp };
}

const autoGran = (range) => (range[1] - range[0] + 1 > 90 ? 'week' : 'day');

export default function App() {
  const initial = useMemo(readUrlState, []);
  const [preset, setPreset] = useState(initial.preset);
  const [range, setRange] = useState(initial.range);
  const [compare, setCompare] = useState(initial.compare);
  const [draft, setDraft] = useState({ from: isoOf(initial.range[0]), to: isoOf(initial.range[1]) });
  const [draftError, setDraftError] = useState('');
  const [metric, setMetric] = useState('sessions');
  const [gran, setGran] = useState(autoGran(initial.range));
  const [navOpen, setNavOpen] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef();

  const prevRange = compare ? previousRange(range[0], range[1]) : null;
  const cur = useMemo(() => aggregate(range[0], range[1]), [range]);
  const prev = useMemo(() => (prevRange ? aggregate(prevRange[0], prevRange[1]) : null), [prevRange?.[0], prevRange?.[1]]);
  const comparisonUnavailable = compare && !prevRange;

  // Keep the URL in sync so a view can be shared.
  useEffect(() => {
    const q = new URLSearchParams();
    q.set('range', preset);
    if (preset === 'custom') {
      q.set('from', isoOf(range[0]));
      q.set('to', isoOf(range[1]));
    }
    if (!compare) q.set('compare', '0');
    window.history.replaceState(null, '', `${window.location.pathname}?${q.toString()}${window.location.hash}`);
  }, [preset, range, compare]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const notify = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  };

  const applyRange = (r, p) => {
    setRange(r);
    setPreset(p);
    setGran(autoGran(r));
    setDraft({ from: isoOf(r[0]), to: isoOf(r[1]) });
    setDraftError('');
  };

  const choosePreset = (value) => {
    if (value === 'custom') {
      setPreset('custom');
      return;
    }
    applyRange(presetRange(value), value);
  };

  const applyCustom = (e) => {
    e.preventDefault();
    const f = indexOfIso(draft.from);
    const t = indexOfIso(draft.to);
    if (!Number.isFinite(f) || !Number.isFinite(t)) return setDraftError('Pick both a start and an end date.');
    if (f < 0 || t > LAST_INDEX) return setDraftError(`Data is available from ${longDate(0)} to ${longDate(LAST_INDEX)}.`);
    if (f > t) return setDraftError('The start date must be before the end date.');
    applyRange([f, t], 'custom');
    notify(`Showing ${shortDate(f)} – ${longDate(t)}`);
  };

  const viewPeriod = (f, t) => {
    applyRange([f, t], 'custom');
    setCompare(true);
    document.getElementById('overview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    notify('Custom range set to the campaign window');
  };

  const exportCsv = () => {
    const head = ['date', 'users', 'sessions', 'engaged_sessions', 'engagement_rate', 'avg_engagement_time_s', 'conversions', 'conversion_rate', ...CHANNELS.map((c) => `sessions_${c.key}`)];
    const lines = [head.join(',')];
    for (let i = range[0]; i <= range[1]; i++) {
      const d = DAYS[i];
      const t = d.tot;
      lines.push(
        [
          d.iso,
          Math.round(t.u),
          Math.round(t.s),
          Math.round(t.e),
          (t.e / t.s).toFixed(4),
          (t.t / t.s).toFixed(1),
          Math.round(t.c),
          (t.c / t.s).toFixed(4),
          ...d.ch.map((m) => Math.round(m.s)),
        ].join(',')
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `duka-bora-analytics_${isoOf(range[0])}_to_${isoOf(range[1])}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`Exported ${range[1] - range[0] + 1} days as CSV`);
  };

  const copyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      notify('Link to this view copied');
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      input.remove();
      notify(ok ? 'Link to this view copied' : 'Copy failed: use the address bar URL');
    }
  };

  const sparkBuckets = useMemo(() => makeBuckets(range[0], range[1], range[1] - range[0] + 1 > 60 ? 'week' : 'day'), [range]);
  const insights = useMemo(() => buildInsights(cur, prev, range), [cur, prev, range]);
  const overlapsCampaign = range[0] <= CAMPAIGN.end && range[1] >= CAMPAIGN.start;

  return (
    <div className="app">
      <a href="#main" className="skip-link">
        Skip to report
      </a>
      <div className="demo-banner">
        Demo with sample data · Built by{' '}
        <a href={PORTFOLIO} target="_blank" rel="noopener noreferrer">
          Blessed Masai
        </a>
      </div>

      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" width="32" height="32">
                <rect width="32" height="32" rx="8" fill="#1a73e8" />
                <rect x="7" y="17" width="4" height="8" rx="1" fill="#fff" />
                <rect x="14" y="12" width="4" height="13" rx="1" fill="#fff" />
                <rect x="21" y="7" width="4" height="18" rx="1" fill="#fff" />
              </svg>
            </span>
            <span className="brand-text">
              <strong>Duka Bora</strong>
              <span>Web Analytics Report</span>
            </span>
          </div>
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={navOpen}
            aria-controls="main-nav"
            onClick={() => setNavOpen((o) => !o)}
          >
            <span className="sr-only">{navOpen ? 'Close' : 'Open'} navigation</span>
            <span className={`burger ${navOpen ? 'burger-open' : ''}`} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
          <nav id="main-nav" className={`nav ${navOpen ? 'nav-open' : ''}`} aria-label="Report sections">
            {NAV.map((n) => (
              <a key={n.id} href={`#${n.id}`} onClick={() => setNavOpen(false)}>
                {n.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main id="main" className="container">
        <section className="report-head" id="overview" aria-labelledby="report-title">
          <div className="report-title-row">
            <div>
              <p className="eyebrow">dukabora.co.ke · GA4 property (sample)</p>
              <h1 id="report-title">Website performance</h1>
              <p className="period">
                {longDate(range[0])} – {longDate(range[1])}
                {prevRange && (
                  <span className="muted">
                    {' '}
                    vs {longDate(prevRange[0])} – {longDate(prevRange[1])}
                  </span>
                )}
              </p>
            </div>
            <div className="head-actions">
              <button type="button" className="btn btn-outline" onClick={copyLink}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M10.6 13.4a1 1 0 0 1 0-1.4l3.4-3.4a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0ZM8 21a5 5 0 0 1-3.5-8.5l2-2a1 1 0 1 1 1.4 1.4l-2 2A3 3 0 0 0 10.1 18l2-2a1 1 0 0 1 1.4 1.4l-2 2A5 5 0 0 1 8 21Zm9.5-7.5a1 1 0 0 1-.7-1.7l2-2A3 3 0 0 0 14.6 5.6l-2 2a1 1 0 0 1-1.4-1.4l2-2a5 5 0 0 1 7.1 7.1l-2 2a1 1 0 0 1-.8.2Z" />
                </svg>
                Copy link
              </button>
              <button type="button" className="btn btn-primary" onClick={exportCsv}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M12 3a1 1 0 0 1 1 1v8.6l2.3-2.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4l2.3 2.3V4a1 1 0 0 1 1-1ZM5 19h14a1 1 0 1 1 0 2H5a1 1 0 1 1 0-2Z" />
                </svg>
                Export CSV
              </button>
            </div>
          </div>

          <div className="controls card">
            <div className="control-group">
              <span className="control-label" id="range-label">
                Date range
              </span>
              <Segmented label="Date range" value={preset} onChange={choosePreset} options={PRESETS} />
            </div>
            {preset === 'custom' && (
              <form className="custom-range" onSubmit={applyCustom} noValidate>
                <div className="field">
                  <label htmlFor="from">Start date</label>
                  <input
                    id="from"
                    type="date"
                    min={isoOf(0)}
                    max={isoOf(LAST_INDEX)}
                    value={draft.from}
                    onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="to">End date</label>
                  <input
                    id="to"
                    type="date"
                    min={isoOf(0)}
                    max={isoOf(LAST_INDEX)}
                    value={draft.to}
                    onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Apply
                </button>
                {draftError && (
                  <p className="form-error" role="alert">
                    {draftError}
                  </p>
                )}
              </form>
            )}
            <div className="control-group compare-group">
              <label className="switch">
                <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
                <span className="switch-track" aria-hidden="true">
                  <span className="switch-thumb" />
                </span>
                Compare to previous period
              </label>
              {comparisonUnavailable && (
                <span className="note">No earlier data for a full previous period (data starts {longDate(0)}).</span>
              )}
            </div>
          </div>

          <details className="howto card">
            <summary>
              <span>How to read this report</span>
              <span className="chev" aria-hidden="true">
                ▾
              </span>
            </summary>
            <div className="howto-body">
              <ul>
                <li>
                  <strong>Pick a period</strong> with the date range buttons, or choose <em>Custom</em> to set exact dates (data covers {longDate(0)} – {longDate(LAST_INDEX)}).
                </li>
                <li>
                  <strong>Comparison</strong>: with “Compare to previous period” on, every change (▲/▼) is against the same number of days immediately before. Green is better, red is worse.
                </li>
                <li>
                  <strong>KPI cards</strong> summarise the period. Click any card to plot that metric in the chart below it.
                </li>
                <li>
                  <strong>Engagement rate</strong> is the share of sessions lasting 10+ seconds, viewing 2+ pages, or converting. <strong>Avg. engagement time</strong> counts only time the tab was in focus.
                </li>
                <li>
                  <strong>Channels</strong> follow the GA4 default grouping. Switch to <em>% share</em> to see mix shifts, and click a channel chip to hide it.
                </li>
                <li>
                  <strong>Tables</strong> can be sorted by clicking a column heading. The landing page table has a filter box.
                </li>
                <li>
                  The orange band marks the <strong>{CAMPAIGN.label}</strong> ({shortDate(CAMPAIGN.start)} – {longDate(CAMPAIGN.end)}). The <em>Campaign impact</em> panel compares fixed 4-week windows before and after launch.
                </li>
                <li>
                  <strong>Copy link</strong> shares this exact view; <strong>Export CSV</strong> downloads the daily numbers for the selected period.
                </li>
              </ul>
            </div>
          </details>

          <div className="insights" aria-label="Highlights">
            {insights.map((x) => (
              <div className="insight" key={x.title}>
                <span className="insight-icon" aria-hidden="true">
                  {x.icon}
                </span>
                <div>
                  <p className="insight-title">{x.title}</p>
                  <p className="insight-body">{x.body}</p>
                </div>
              </div>
            ))}
          </div>
          {overlapsCampaign && (
            <p className="campaign-flag">
              <span className="dot" aria-hidden="true" /> This period includes the {CAMPAIGN.label}.{' '}
              <a href="#campaign">See campaign impact</a>
            </p>
          )}

          <KpiGrid cur={cur} prev={prev} metric={metric} onSelect={setMetric} sparkBuckets={sparkBuckets} />
        </section>

        <TrendChart range={range} prevRange={prevRange} metric={metric} setMetric={setMetric} gran={gran} setGran={setGran} />

        <ChannelSection range={range} cur={cur} prev={prev} gran={gran} />

        <LandingPages cur={cur} prev={prev} />

        <div className="grid-1-2">
          <DeviceSplit cur={cur} prev={prev} />
          <GeoTable cur={cur} prev={prev} />
        </div>

        <CampaignImpact onViewPeriod={viewPeriod} />
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <p>
            <strong>Duka Bora</strong> is a fictional retailer. Demo with sample data · Built by{' '}
            <a href={PORTFOLIO} target="_blank" rel="noopener noreferrer">
              Blessed Masai
            </a>
          </p>
          <p className="muted small">All figures are generated for demonstration and do not describe any real business.</p>
        </div>
      </footer>

      <div className={`toast ${toast ? 'toast-show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}

function buildInsights(cur, prev, range) {
  const out = [];
  const chRows = CHANNELS.map((c, k) => ({ ...c, s: cur.ch[k].s, p: prev ? prev.ch[k].s : null }));
  const top = [...chRows].sort((a, b) => b.s - a.s)[0];
  out.push({
    icon: '🔎',
    title: `${top.label} leads`,
    body: `${formatValue(top.s / cur.tot.s, 'pct')} of sessions (${formatValue(top.s, 'int')}) came from ${top.label.toLowerCase()}.`,
  });

  if (prev) {
    const movers = chRows
      .filter((c) => c.s / cur.tot.s > 0.03 && c.p > 0)
      .map((c) => ({ ...c, d: pctChange(c.s, c.p) }))
      .sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const mv = movers[0];
    if (mv) {
      out.push({
        icon: mv.d >= 0 ? '📈' : '📉',
        title: `Biggest mover: ${mv.label}`,
        body: `${mv.d >= 0 ? 'Up' : 'Down'} ${formatValue(Math.abs(mv.d), 'pct')} vs the previous period (${formatValue(mv.p, 'int')} → ${formatValue(mv.s, 'int')} sessions).`,
      });
    }
  } else {
    const mobile = cur.dev[0].s / cur.tot.s;
    out.push({
      icon: '📱',
      title: 'Mobile-first audience',
      body: `${formatValue(mobile, 'pct')} of sessions were on a phone across ${range[1] - range[0] + 1} days.`,
    });
  }

  const pages = PAGES.map((p, k) => ({ ...p, m: cur.pg[k] }))
    .filter((p) => p.m.s / cur.tot.s >= 0.03)
    .sort((a, b) => b.m.c / b.m.s - a.m.c / a.m.s);
  const best = pages[0];
  if (best) {
    out.push({
      icon: '🛒',
      title: 'Best converting landing page',
      body: `${best.path} converts at ${formatValue(best.m.c / best.m.s, 'pct2')}, vs ${formatValue(cur.tot.c / cur.tot.s, 'pct2')} site-wide.`,
    });
  }
  return out;
}
