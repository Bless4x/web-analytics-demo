import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  ReferenceLine,
  PieChart,
  Pie,
} from 'recharts';
import {
  CHANNELS,
  PAGES,
  DEVICES,
  CITIES,
  CAMPAIGN,
  BLACK_FRIDAY,
  IMPACT_BEFORE,
  IMPACT_AFTER,
  METRICS,
  metricByKey,
  aggregate,
  shortDate,
  longDate,
  formatValue,
  axisFormat,
  pctChange,
} from './data.js';
import { Card, Delta, Segmented, SortTable, ShareBar, ChartTooltip, Sparkline } from './components.jsx';

const ACCENT = '#1a73e8';
const PREV = '#9aa0a6';
const axisTick = { fontSize: 12, fill: '#5f6368' };

export function makeBuckets(from, to, gran) {
  const out = [];
  if (gran !== 'week') {
    for (let s = from; s <= to; s++) out.push([s, s]);
    return out;
  }
  // Weeks end on the last day of the range, so the latest week is always complete.
  // A short leading week would show a false dip in totals, so it is left out.
  for (let e = to; e >= from; e -= 7) out.unshift([Math.max(from, e - 6), e]);
  if (out.length > 4 && out[0][1] - out[0][0] + 1 < 7) out.shift();
  return out;
}

const bucketLabel = (s, e) => (s === e ? longDate(s) : `${shortDate(s)} – ${longDate(e)}`);

/* ---------------- KPI cards ---------------- */

export function KpiGrid({ cur, prev, metric, onSelect, sparkBuckets }) {
  return (
    <div className="kpi-grid">
      {METRICS.map((m) => {
        const v = m.get(cur.tot);
        const p = prev ? m.get(prev.tot) : null;
        const spark = sparkBuckets.map(([s, e]) => m.get(aggregate(s, e).tot));
        const selected = metric === m.key;
        return (
          <button
            key={m.key}
            type="button"
            className={`kpi ${selected ? 'kpi-active' : ''}`}
            aria-pressed={selected}
            onClick={() => onSelect(m.key)}
            title={`${m.help} Click to chart it.`}
          >
            <span className="kpi-label">{m.label}</span>
            <span className="kpi-value">{formatValue(v, m.fmt)}</span>
            <span className="kpi-foot">
              <Delta value={prev ? pctChange(v, p) : null} />
              {prev && <span className="kpi-prev">vs {formatValue(p, m.fmt)}</span>}
            </span>
            <Sparkline values={spark} color={selected ? ACCENT : '#80868b'} />
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Trend chart ---------------- */

export function TrendChart({ range, prevRange, metric, setMetric, gran, setGran }) {
  const m = metricByKey[metric];
  const n = range[1] - range[0] + 1;
  const data = useMemo(() => {
    return makeBuckets(range[0], range[1], gran).map(([s, e]) => {
      const row = { idx: s, end: e, value: m.get(aggregate(s, e).tot) };
      if (prevRange) row.prev = m.get(aggregate(s - n, e - n).tot);
      return row;
    });
  }, [range, prevRange, gran, m, n]);

  const first = data[0]?.idx ?? range[0];
  const last = data[data.length - 1]?.idx ?? range[1];
  const campX1 = Math.max(CAMPAIGN.start, first);
  const campX2 = Math.min(CAMPAIGN.end, last);
  const showCampaign = campX1 <= campX2 || (CAMPAIGN.start >= range[0] && CAMPAIGN.start <= range[1]);
  const showLaunch = CAMPAIGN.start >= first && CAMPAIGN.start <= last;
  const showBF = gran === 'day' && BLACK_FRIDAY >= first && BLACK_FRIDAY <= last;

  const renderTip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const row = payload[0].payload;
    const rows = [{ label: 'This period', value: formatValue(row.value, m.fmt), color: ACCENT }];
    if (row.prev != null) {
      rows.push({ label: `Previous (${bucketLabel(row.idx - n, row.end - n)})`, value: formatValue(row.prev, m.fmt), color: PREV });
      const ch = pctChange(row.value, row.prev);
      rows.push({ label: 'Change', value: ch == null ? '–' : `${ch >= 0 ? '+' : ''}${(ch * 100).toFixed(1)}%`, color: 'transparent' });
    }
    if (row.idx <= CAMPAIGN.end && row.end >= CAMPAIGN.start) {
      rows.push({ label: 'Campaign live', value: CAMPAIGN.name, color: '#e8710a' });
    }
    return <ChartTooltip active={active} payload={payload} title={bucketLabel(row.idx, row.end)} rows={rows} />;
  };

  return (
    <Card
      id="trend"
      title={`${m.label} over time`}
      subtitle={prevRange ? 'Solid line: selected period · dashed line: previous period' : 'Selected period'}
      actions={
        <>
          <label className="sr-only" htmlFor="metric-select">
            Metric
          </label>
          <select id="metric-select" className="select" value={metric} onChange={(e) => setMetric(e.target.value)}>
            {METRICS.map((x) => (
              <option key={x.key} value={x.key}>
                {x.label}
              </option>
            ))}
          </select>
          <Segmented
            small
            label="Granularity"
            value={gran}
            onChange={setGran}
            options={[
              { value: 'day', label: 'Daily' },
              { value: 'week', label: 'Weekly' },
            ]}
          />
        </>
      }
    >
      <div className="chart chart-lg" role="img" aria-label={`${m.label} by ${gran} from ${longDate(range[0])} to ${longDate(range[1])}`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 22, right: 24, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={ACCENT} stopOpacity={0.22} />
                <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#eceff3" />
            <XAxis
              dataKey="idx"
              type="number"
              domain={['dataMin', 'dataMax']}
              allowDecimals={false}
              tickFormatter={(v) => shortDate(Math.round(v))}
              tick={axisTick}
              tickLine={false}
              axisLine={{ stroke: '#dadce0' }}
              minTickGap={28}
            />
            <YAxis tickFormatter={(v) => axisFormat(v, m.fmt)} tick={axisTick} tickLine={false} axisLine={false} width={48} />
            <Tooltip content={renderTip} />
            {showCampaign && (
              <ReferenceArea
                x1={campX1}
                x2={Math.max(campX1, campX2)}
                fill="#e8710a"
                fillOpacity={0.07}
                ifOverflow="hidden"
              />
            )}
            {showLaunch && (
              <ReferenceLine
                x={CAMPAIGN.start}
                stroke="#e8710a"
                strokeDasharray="4 3"
                label={{ value: `${CAMPAIGN.name} launch`, position: 'insideTopLeft', fill: '#b45309', fontSize: 11, fontWeight: 600, dy: -18 }}
              />
            )}
            {showBF && (
              <ReferenceLine
                x={BLACK_FRIDAY}
                stroke="#5f6368"
                strokeDasharray="2 3"
                label={{ value: 'Black Friday', position: 'insideTopRight', fill: '#5f6368', fontSize: 11, dy: -18 }}
              />
            )}
            {prevRange && (
              <Line type="monotone" dataKey="prev" stroke={PREV} strokeWidth={1.6} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
            )}
            <Area type="monotone" dataKey="value" stroke={ACCENT} strokeWidth={2.2} fill="url(#trendFill)" dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="legend-row">
        <span className="legend-item">
          <span className="swatch" style={{ background: ACCENT }} /> {shortDate(range[0])} – {longDate(range[1])}
        </span>
        {prevRange && (
          <span className="legend-item">
            <span className="swatch swatch-dash" style={{ borderColor: PREV }} /> {shortDate(prevRange[0])} – {longDate(prevRange[1])}
          </span>
        )}
        {showCampaign && (
          <span className="legend-item">
            <span className="swatch" style={{ background: 'rgba(232,113,10,.25)' }} /> {CAMPAIGN.label} ({shortDate(CAMPAIGN.start)} – {shortDate(CAMPAIGN.end)})
          </span>
        )}
      </div>
    </Card>
  );
}

/* ---------------- Acquisition ---------------- */

export function ChannelSection({ range, cur, prev, gran }) {
  const [mode, setMode] = useState('abs');
  const [hidden, setHidden] = useState({});
  const data = useMemo(
    () =>
      makeBuckets(range[0], range[1], gran).map(([s, e]) => {
        const a = aggregate(s, e);
        const row = { idx: s, end: e };
        CHANNELS.forEach((c, k) => (row[c.key] = a.ch[k].s));
        return row;
      }),
    [range, gran]
  );

  const visible = CHANNELS.filter((c) => !hidden[c.key]);
  const toggle = (key) =>
    setHidden((h) => {
      const next = { ...h, [key]: !h[key] };
      return CHANNELS.every((c) => next[c.key]) ? h : next; // keep at least one
    });

  const rows = CHANNELS.map((c, k) => ({
    ...c,
    m: cur.ch[k],
    share: cur.ch[k].s / cur.tot.s,
    delta: prev ? pctChange(cur.ch[k].s, prev.ch[k].s) : null,
  }));

  const renderTip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const row = payload[0].payload;
    const total = visible.reduce((a, c) => a + row[c.key], 0);
    return (
      <ChartTooltip
        active={active}
        payload={payload}
        title={bucketLabel(row.idx, row.end)}
        rows={[...visible]
          .reverse()
          .map((c) => ({
            label: c.label,
            color: c.color,
            value: mode === 'pct' ? formatValue(row[c.key] / total, 'pct') : formatValue(row[c.key], 'int'),
          }))}
      />
    );
  };

  return (
    <div className="grid-2-1">
      <Card
        id="acquisition"
        title="Sessions by channel"
        subtitle="Default channel grouping. Click a channel to show or hide it."
        actions={
          <Segmented
            small
            label="Chart scale"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'abs', label: 'Sessions' },
              { value: 'pct', label: '% share' },
            ]}
          />
        }
      >
        <div className="chip-row">
          {CHANNELS.map((c) => (
            <button
              key={c.key}
              type="button"
              className={`chip ${hidden[c.key] ? 'chip-off' : ''}`}
              aria-pressed={!hidden[c.key]}
              onClick={() => toggle(c.key)}
            >
              <span className="swatch" style={{ background: c.color }} />
              {c.label}
            </button>
          ))}
        </div>
        <div className="chart chart-md" role="img" aria-label="Stacked area chart of sessions by channel">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} stackOffset={mode === 'pct' ? 'expand' : 'none'} margin={{ top: 8, right: 24, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#eceff3" />
              <XAxis
                dataKey="idx"
                type="number"
                domain={['dataMin', 'dataMax']}
                allowDecimals={false}
                tickFormatter={(v) => shortDate(Math.round(v))}
                tick={axisTick}
                tickLine={false}
                axisLine={{ stroke: '#dadce0' }}
                minTickGap={28}
              />
              <YAxis
                tickFormatter={(v) => (mode === 'pct' ? Math.round(v * 100) + '%' : axisFormat(v, 'int'))}
                tick={axisTick}
                tickLine={false}
                axisLine={false}
                width={48}
              />
              <Tooltip content={renderTip} />
              {visible.map((c) => (
                <Area
                  key={c.key}
                  type="monotone"
                  dataKey={c.key}
                  stackId="ch"
                  stroke={c.color}
                  fill={c.color}
                  fillOpacity={0.78}
                  strokeWidth={1}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card title="Channel performance" subtitle={prev ? 'Change vs previous period' : 'Selected period'}>
        <SortTable
          key={prev ? 'cmp' : 'nocmp'}
          caption="Channel performance"
          rowKey={(r) => r.key}
          rows={rows}
          initialSort={{ key: 'sessions', dir: 'desc' }}
          columns={[
            {
              key: 'label',
              label: 'Channel',
              render: (r) => (
                <span className="cell-label">
                  <span className="swatch" style={{ background: r.color }} />
                  {r.label}
                </span>
              ),
            },
            {
              key: 'sessions',
              label: 'Sessions',
              align: 'right',
              sortValue: (r) => r.m.s,
              render: (r) => (
                <>
                  {formatValue(r.m.s, 'int')}
                  <ShareBar value={r.share} color={r.color} />
                </>
              ),
            },
            ...(prev ? [{ key: 'delta', label: 'Δ', align: 'right', sortValue: (r) => r.delta, render: (r) => <Delta value={r.delta} /> }] : []),
            {
              key: 'cr',
              label: 'Conv. rate',
              align: 'right',
              sortValue: (r) => r.m.c / r.m.s,
              render: (r) => formatValue(r.m.c / r.m.s, 'pct2'),
            },
          ]}
        />
      </Card>
    </div>
  );
}

/* ---------------- Landing pages ---------------- */

export function LandingPages({ cur, prev }) {
  const [q, setQ] = useState('');
  const rows = PAGES.map((p, k) => ({
    ...p,
    m: cur.pg[k],
    share: cur.pg[k].s / cur.tot.s,
    delta: prev && prev.pg[k].s / prev.tot.s >= 0.01 ? pctChange(cur.pg[k].s, prev.pg[k].s) : null,
  }))
    .filter((r) => r.m.s >= 1)
    .filter((r) => !q || (r.path + ' ' + r.title).toLowerCase().includes(q.toLowerCase()));

  return (
    <Card
      id="engagement"
      title="Top landing pages"
      subtitle="Where sessions start, and how well each page engages and converts"
      actions={
        <div className="search">
          <label htmlFor="page-search" className="sr-only">
            Filter landing pages
          </label>
          <input id="page-search" type="search" placeholder="Filter pages…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      }
    >
      <SortTable
        caption="Top landing pages"
        rowKey={(r) => r.path}
        rows={rows}
        emptyText="No landing pages match that filter (or none had sessions in this period)."
        initialSort={{ key: 'sessions', dir: 'desc' }}
        columns={[
          {
            key: 'path',
            label: 'Landing page',
            render: (r) => (
              <span className="page-cell">
                <code>{r.path}</code>
                <span className="muted">{r.title}</span>
              </span>
            ),
          },
          {
            key: 'sessions',
            label: 'Sessions',
            align: 'right',
            sortValue: (r) => r.m.s,
            render: (r) => (
              <>
                {formatValue(r.m.s, 'int')}
                <ShareBar value={r.share / 0.35} />
              </>
            ),
          },
          ...(prev ? [{ key: 'delta', label: 'Δ', align: 'right', sortValue: (r) => r.delta, render: (r) => (r.delta == null ? <span className="badge">New</span> : <Delta value={r.delta} />) }] : []),
          { key: 'er', label: 'Engagement rate', align: 'right', sortValue: (r) => r.m.e / r.m.s, render: (r) => formatValue(r.m.e / r.m.s, 'pct') },
          { key: 'time', label: 'Avg. time', align: 'right', sortValue: (r) => r.m.t / r.m.s, render: (r) => formatValue(r.m.t / r.m.s, 'dur') },
          { key: 'conv', label: 'Conversions', align: 'right', sortValue: (r) => r.m.c, render: (r) => formatValue(r.m.c, 'int') },
          { key: 'cr', label: 'Conv. rate', align: 'right', sortValue: (r) => r.m.c / r.m.s, render: (r) => formatValue(r.m.c / r.m.s, 'pct2') },
        ]}
      />
    </Card>
  );
}

/* ---------------- Audience ---------------- */

export function DeviceSplit({ cur, prev }) {
  const rows = DEVICES.map((d, k) => ({
    ...d,
    m: cur.dev[k],
    share: cur.dev[k].s / cur.tot.s,
    delta: prev ? pctChange(cur.dev[k].s, prev.dev[k].s) : null,
  }));
  const mobile = rows[0];
  return (
    <Card id="audience" className="device-card" title="Device split" subtitle="Sessions by device category">
      <div className="device-wrap">
        <div className="donut" role="img" aria-label={`Mobile ${formatValue(mobile.share, 'pct')} of sessions`}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={rows} dataKey={(r) => r.m.s} nameKey="label" innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none" isAnimationActive={false}>
                {rows.map((r) => (
                  <Cell key={r.key} fill={r.color} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <ChartTooltip
                      active
                      payload={payload}
                      title={payload[0].payload.label}
                      rows={[
                        { label: 'Sessions', value: formatValue(payload[0].payload.m.s, 'int'), color: payload[0].payload.color },
                        { label: 'Share', value: formatValue(payload[0].payload.share, 'pct'), color: 'transparent' },
                      ]}
                    />
                  ) : null
                }
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="donut-center">
            <strong>{formatValue(mobile.share, 'pct')}</strong>
            <span>mobile</span>
          </div>
        </div>
        <ul className="device-list">
          {rows.map((r) => (
            <li key={r.key}>
              <span className="cell-label">
                <span className="swatch" style={{ background: r.color }} />
                {r.label}
              </span>
              <span className="device-stats">
                <strong>{formatValue(r.share, 'pct')}</strong>
                <span className="muted">
                  {formatValue(r.m.s, 'int')} sessions · {formatValue(r.m.c / r.m.s, 'pct2')} conv.
                </span>
                <Delta value={r.delta} />
              </span>
            </li>
          ))}
        </ul>
        {rows[0].m.s > 0 && rows[1].m.s > 0 && (
          <p className="device-note">
            Desktop converts at {formatValue(rows[1].m.c / rows[1].m.s, 'pct2')} vs {formatValue(rows[0].m.c / rows[0].m.s, 'pct2')} on mobile, so most
            sessions come from phones but desktop visits are about {((rows[1].m.c / rows[1].m.s) / (rows[0].m.c / rows[0].m.s)).toFixed(1)}x as likely to end in an order.
          </p>
        )}
      </div>
    </Card>
  );
}

export function GeoTable({ cur, prev }) {
  const [mode, setMode] = useState('city');
  const rows = useMemo(() => {
    if (mode === 'city') {
      return CITIES.map((c, k) => ({
        id: c.city,
        name: c.city,
        country: c.country,
        code: c.code,
        m: cur.city[k],
        p: prev ? prev.city[k] : null,
      }));
    }
    const map = new Map();
    CITIES.forEach((c, k) => {
      const r = map.get(c.country) || { id: c.country, name: c.country, country: c.country, code: c.code, m: { s: 0, u: 0, c: 0 }, p: prev ? { s: 0, u: 0, c: 0 } : null };
      r.m = { s: r.m.s + cur.city[k].s, u: r.m.u + cur.city[k].u, c: r.m.c + cur.city[k].c };
      if (prev) r.p = { s: r.p.s + prev.city[k].s, u: r.p.u + prev.city[k].u, c: r.p.c + prev.city[k].c };
      map.set(c.country, r);
    });
    return [...map.values()];
  }, [mode, cur, prev]);

  return (
    <Card
      title="Top locations"
      subtitle="Mostly Kenya, with cross-border orders from East Africa"
      actions={
        <Segmented
          small
          label="Location level"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'city', label: 'Cities' },
            { value: 'country', label: 'Countries' },
          ]}
        />
      }
    >
      <SortTable
        key={mode}
        caption="Top locations"
        rowKey={(r) => r.id}
        rows={rows}
        initialSort={{ key: 'users', dir: 'desc' }}
        columns={[
          {
            key: 'name',
            label: mode === 'city' ? 'City' : 'Country',
            render: (r) => (
              <span className="cell-label">
                <span className="cc">{r.code}</span>
                {r.name}
                {mode === 'city' && <span className="muted small"> · {r.country}</span>}
              </span>
            ),
          },
          {
            key: 'users',
            label: 'Users',
            align: 'right',
            sortValue: (r) => r.m.u,
            render: (r) => (
              <>
                {formatValue(r.m.u, 'int')}
                <ShareBar value={r.m.s / cur.tot.s / (mode === 'city' ? 0.55 : 0.9)} />
              </>
            ),
          },
          { key: 'share', label: 'Share', align: 'right', sortValue: (r) => r.m.s, render: (r) => formatValue(r.m.s / cur.tot.s, 'pct') },
          ...(prev ? [{ key: 'delta', label: 'Δ', align: 'right', sortValue: (r) => pctChange(r.m.s, r.p.s), render: (r) => <Delta value={pctChange(r.m.s, r.p.s)} /> }] : []),
          { key: 'cr', label: 'Conv. rate', align: 'right', sortValue: (r) => r.m.c / r.m.s, render: (r) => formatValue(r.m.c / r.m.s, 'pct2') },
        ]}
      />
    </Card>
  );
}

/* ---------------- Campaign impact ---------------- */

export function CampaignImpact({ onViewPeriod }) {
  const before = useMemo(() => aggregate(...IMPACT_BEFORE), []);
  const after = useMemo(() => aggregate(...IMPACT_AFTER), []);
  const socialIdx = [2, 3];
  const social = (a) => socialIdx.reduce((x, k) => x + a.ch[k].s, 0);

  const rows = [
    ...METRICS.map((m) => ({ label: m.label, b: m.get(before.tot), a: m.get(after.tot), fmt: m.fmt })),
    { label: 'Social sessions (organic + paid)', b: social(before), a: social(after), fmt: 'int' },
    { label: 'Mobile share of sessions', b: before.dev[0].s / before.tot.s, a: after.dev[0].s / after.tot.s, fmt: 'pct' },
  ];

  const incTotal = after.tot.s - before.tot.s;
  const contributions = CHANNELS.map((c, k) => ({ ...c, inc: after.ch[k].s - before.ch[k].s }))
    .sort((x, y) => y.inc - x.inc);
  const maxInc = Math.max(...contributions.map((c) => Math.abs(c.inc)));

  const daily = useMemo(() => {
    const out = [];
    for (let i = IMPACT_BEFORE[0]; i <= IMPACT_AFTER[1]; i++) {
      out.push({ idx: i, value: aggregate(i, i).tot.s, after: i >= CAMPAIGN.start });
    }
    return out;
  }, []);
  const avgBefore = before.tot.s / 28;
  const avgAfter = after.tot.s / 28;

  const sessionsLift = pctChange(after.tot.s, before.tot.s);
  const timeLift = pctChange(after.tot.t / after.tot.s, before.tot.t / before.tot.s);

  return (
    <Card
      id="campaign"
      className="campaign"
      title={`Campaign impact: ${CAMPAIGN.label}`}
      subtitle={`4 weeks before (${shortDate(IMPACT_BEFORE[0])} – ${shortDate(IMPACT_BEFORE[1])}) vs first 4 weeks live (${shortDate(IMPACT_AFTER[0])} – ${longDate(IMPACT_AFTER[1])})`}
      actions={
        <button type="button" className="btn btn-outline" onClick={() => onViewPeriod(IMPACT_BEFORE[0], IMPACT_AFTER[1])}>
          Open this period in the report
        </button>
      }
    >
      <div className="impact-hero">
        <div className="impact-stat">
          <span className="impact-num">+{Math.round(sessionsLift * 100)}%</span>
          <span>sessions</span>
        </div>
        <div className="impact-stat">
          <span className="impact-num">+{Math.round(timeLift * 100)}%</span>
          <span>avg. engagement time</span>
        </div>
        <div className="impact-stat">
          <span className="impact-num">+{formatValue(after.tot.c - before.tot.c, 'int')}</span>
          <span>extra conversions</span>
        </div>
        <p className="impact-text">{CAMPAIGN.description}</p>
      </div>

      <div className="impact-grid">
        <div>
          <h3 className="h3">Before vs after</h3>
          <div className="table-wrap">
            <table className="table table-compact">
              <caption className="sr-only">Campaign before and after comparison</caption>
              <thead>
                <tr>
                  <th>Metric</th>
                  <th className="num">Before</th>
                  <th className="num">After</th>
                  <th className="num">Change</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <td>{r.label}</td>
                    <td className="num muted">{formatValue(r.b, r.fmt)}</td>
                    <td className="num strong">{formatValue(r.a, r.fmt)}</td>
                    <td className="num">
                      <Delta value={pctChange(r.a, r.b)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h3 className="h3">Where the extra {formatValue(incTotal, 'int')} sessions came from</h3>
          <ul className="contrib">
            {contributions.map((c) => (
              <li key={c.key}>
                <span className="contrib-label">{c.label}</span>
                <span className="contrib-bar">
                  <span
                    style={{
                      width: `${(Math.abs(c.inc) / maxInc) * 100}%`,
                      background: c.inc >= 0 ? c.color : '#d93025',
                    }}
                  />
                </span>
                <span className="contrib-val">
                  {c.inc >= 0 ? '+' : '−'}
                  {formatValue(Math.abs(c.inc), 'int')}
                  <span className="muted small"> ({formatValue(c.inc / incTotal, 'pct')})</span>
                </span>
              </li>
            ))}
          </ul>
          <h3 className="h3">Daily sessions</h3>
          <div className="chart chart-sm" role="img" aria-label={`Daily sessions averaged ${formatValue(avgBefore, 'int')} before and ${formatValue(avgAfter, 'int')} after launch`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#eceff3" />
                <XAxis dataKey="idx" tickFormatter={(v) => shortDate(v)} tick={axisTick} tickLine={false} axisLine={{ stroke: '#dadce0' }} minTickGap={24} />
                <YAxis tickFormatter={(v) => axisFormat(v, 'int')} tick={axisTick} tickLine={false} axisLine={false} width={40} />
                <Tooltip
                  cursor={{ fill: 'rgba(26,115,232,.06)' }}
                  content={({ active, payload }) =>
                    active && payload?.length ? (
                      <ChartTooltip
                        active
                        payload={payload}
                        title={longDate(payload[0].payload.idx)}
                        rows={[{ label: payload[0].payload.after ? 'Campaign live' : 'Before launch', value: formatValue(payload[0].payload.value, 'int') + ' sessions', color: payload[0].payload.after ? ACCENT : '#bdc1c6' }]}
                      />
                    ) : null
                  }
                />
                <ReferenceLine y={avgBefore} stroke="#80868b" strokeDasharray="4 3" />
                <ReferenceLine y={avgAfter} stroke={ACCENT} strokeDasharray="4 3" />
                <Bar dataKey="value" radius={[3, 3, 0, 0]} isAnimationActive={false}>
                  {daily.map((d) => (
                    <Cell key={d.idx} fill={d.after ? ACCENT : '#bdc1c6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="muted small">
            Dashed lines: daily average before ({formatValue(avgBefore, 'int')}) and after ({formatValue(avgAfter, 'int')}) launch.
          </p>
        </div>
      </div>
    </Card>
  );
}
