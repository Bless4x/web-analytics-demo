import React, { useMemo, useState } from 'react';
import { formatValue } from './data.js';

export function Delta({ value, invert = false, size = 'sm' }) {
  if (value == null || !Number.isFinite(value)) {
    return <span className={`delta delta-none delta-${size}`}>no comparison</span>;
  }
  const up = value >= 0;
  const good = invert ? !up : up;
  const flat = Math.abs(value) < 0.005;
  const cls = flat ? 'delta-flat' : good ? 'delta-good' : 'delta-bad';
  return (
    <span className={`delta ${cls} delta-${size}`}>
      <span aria-hidden="true">{flat ? '•' : up ? '▲' : '▼'}</span>
      <span className="sr-only">{up ? 'up' : 'down'}</span> {Math.abs(value * 100).toFixed(1)}%
    </span>
  );
}

export function Sparkline({ values, color = '#1a73e8', height = 36 }) {
  if (!values || values.length < 2) return null;
  const w = 120;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, height - 3 - ((v - min) / span) * (height - 6)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${d} L${w},${height} L0,${height} Z`;
  return (
    <svg className="sparkline" viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={area} fill={color} opacity="0.1" />
      <path d={d} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Segmented({ options, value, onChange, label, small }) {
  return (
    <div className={`segmented ${small ? 'segmented-sm' : ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={value === o.value ? 'active' : ''}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Card({ title, subtitle, actions, children, className = '', id }) {
  return (
    <section className={`card ${className}`} id={id} aria-labelledby={id ? `${id}-title` : undefined}>
      {(title || actions) && (
        <header className="card-head">
          <div>
            {title && (
              <h2 className="card-title" id={id ? `${id}-title` : undefined}>
                {title}
              </h2>
            )}
            {subtitle && <p className="card-sub">{subtitle}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/**
 * Sortable table. columns: [{key, label, align, render(row), sortValue(row), width}]
 */
export function SortTable({ columns, rows, initialSort, caption, rowKey, emptyText = 'No rows match.' }) {
  const [sort, setSort] = useState(initialSort);
  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return rows;
    const get = col.sortValue || ((r) => r[col.key]);
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      const cmp = typeof x === 'string' ? x.localeCompare(y) : (x ?? -Infinity) - (y ?? -Infinity);
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [rows, sort, columns]);

  const toggle = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));

  return (
    <div className="table-wrap">
      <table className="table">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                className={c.align === 'right' ? 'num' : ''}
                style={c.width ? { width: c.width } : undefined}
                aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                {c.sortable === false ? (
                  c.label
                ) : (
                  <button type="button" className="th-btn" onClick={() => toggle(c.key)}>
                    {c.label}
                    <span className="sort-ind" aria-hidden="true">
                      {sort.key === c.key ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}
                    </span>
                  </button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="empty">
                {emptyText}
              </td>
            </tr>
          )}
          {sorted.map((r) => (
            <tr key={rowKey(r)}>
              {columns.map((c) => (
                <td key={c.key} className={c.align === 'right' ? 'num' : ''}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ShareBar({ value, color = '#1a73e8' }) {
  return (
    <span className="sharebar" aria-hidden="true">
      <span style={{ width: `${Math.max(1, Math.min(100, value * 100))}%`, background: color }} />
    </span>
  );
}

export function ChartTooltip({ active, payload, title, rows }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="tt">
      <div className="tt-title">{title}</div>
      {rows.map((r) => (
        <div className="tt-row" key={r.label}>
          <span className="tt-dot" style={{ background: r.color }} />
          <span className="tt-label">{r.label}</span>
          <span className="tt-val">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

export const fmt = formatValue;
