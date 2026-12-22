# Duka Bora · Web Analytics Report (demo)

A self-serve web analytics report, in the style of a Looker Studio dashboard, for **Duka Bora**, a fictional Kenyan online retailer. It covers six months of GA4-style data (1 Jun to 30 Nov 2026) and tells a clear story: the **#BoraNaWewe** social media campaign launched on 1 September lifts sessions by about 50% and average engagement time by about 30%.

> **Demo with sample data.** Every number is generated in code (`src/data.js`) with a seeded random generator, so the report looks the same on every load. Duka Bora is not a real business.

## Features

- **Date range presets**: last 28 days, last 90 days, last 6 months, or a custom range with validation
- **Comparison to the previous period** (same number of days immediately before), with a clear note when no earlier data exists
- **Six KPI cards** (users, sessions, engagement rate, average engagement time, conversions, conversion rate) with change badges and sparklines; click a card to chart it
- **Trend chart** for any metric, daily or weekly, with the previous period as a dashed line, the campaign period shaded and annotated, and Black Friday marked
- **Sessions by channel**: stacked area chart (absolute or % share) for Organic Search, Direct, Organic Social, Paid Social, Referral and Email; click channel chips to show or hide them; sortable channel table
- **Top landing pages**: sortable table with a filter box, sessions, change, engagement rate, average time, conversions and conversion rate
- **Device split**: donut chart with sessions, share and conversion rate per device
- **Top locations**: cities or countries (Nairobi, Mombasa, Kisumu, Nakuru and more, plus Uganda, Tanzania and Rwanda)
- **Campaign impact panel**: 4 weeks before vs 4 weeks after launch, a "where the extra sessions came from" breakdown, and a daily sessions chart; one click opens that window in the full report
- **Auto-generated highlights** for the selected period
- **"How to read this report"** collapsible guide
- **Export CSV** of the daily numbers in the selected period, and **Copy link** to share the exact view (the range is kept in the URL)
- Responsive down to 360px: collapsing navigation, horizontally scrolling tables, stacked layout

## Tech

Vite 5, React 18 and Recharts. Plain CSS. No backend, API keys or logins.

## Run it locally

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build in dist/
npm run preview  # preview the production build
```

## Credits

Built by [Blessed Masai](https://blessedmasai.inkristdesigns.tech).
