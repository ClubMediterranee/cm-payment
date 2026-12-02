// Builds the run report from Artillery's JSON (`--output`) and the checks printed by its `ensure` plugin:
// `<scenario>.summary.json` (stable shape, for scripts) and `<scenario>.html` (self-contained page, no script).

const ANSI = /\u001b\[[0-9;]*m/g;

/** The `ok: …` / `fail: …` lines printed by Artillery's `ensure` plugin. */
export function parseChecks(output) {
  return output
    .replace(ANSI, '')
    .split(/\r?\n/)
    .map((line) => line.trim().match(/^(ok|fail): (.+?)( \(optional\))?$/))
    .filter(Boolean)
    .map(([, verdict, expression, optional]) => ({
      expression,
      ok: verdict === 'ok',
      strict: !optional,
    }));
}

const LATENCY_FIELDS = ['min', 'mean', 'p50', 'p95', 'p99', 'max'];

function pickSummary(summary) {
  return summary
    ? Object.fromEntries(LATENCY_FIELDS.map((field) => [field, summary[field] ?? null]))
    : null;
}

/** Counters `<prefix><name>` as `{ name: count }`. */
function countersWithPrefix(counters, prefix) {
  return Object.fromEntries(
    Object.entries(counters)
      .filter(([name]) => name.startsWith(prefix))
      .map(([name, count]) => [name.slice(prefix.length), count]),
  );
}

const toIso = (ms) => (Number.isFinite(ms) ? new Date(ms).toISOString() : null);

/**
 * @param raw Artillery's JSON report, or `null` when Artillery wrote none.
 * @param run `{ scenario, environment, target, version, exitCode, checks, startedAt, endedAt, error? }`
 */
export function buildSummary(raw, run) {
  const aggregate = raw?.aggregate;
  const counters = aggregate?.counters ?? {};
  const created = counters['vusers.created'] ?? 0;
  const failed = counters['vusers.failed'] ?? 0;
  const strictFailure = run.checks.some((check) => check.strict && !check.ok);

  return {
    schemaVersion: 1,
    scenario: run.scenario,
    environment: run.environment,
    target: run.target,
    version: run.version,
    startedAt: toIso(aggregate?.firstMetricAt) ?? run.startedAt,
    endedAt: toIso(aggregate?.lastMetricAt) ?? run.endedAt,
    durationSeconds: aggregate
      ? Math.round((aggregate.lastMetricAt - aggregate.firstMetricAt) / 1000)
      : null,
    exitCode: run.exitCode,
    passed: run.exitCode === 0 && Boolean(aggregate) && !strictFailure,
    error: run.error ?? (aggregate ? null : 'Artillery wrote no report.'),
    checks: run.checks,
    totals: {
      requests: counters['http.requests'] ?? 0,
      responses: counters['http.responses'] ?? 0,
      usersCreated: created,
      usersCompleted: counters['vusers.completed'] ?? 0,
      usersFailed: failed,
      failureRate: created ? failed / created : 0,
      peakRequestRate: Math.max(
        0,
        ...(raw?.intermediate ?? []).map((entry) => entry.rates?.['http.request_rate'] ?? 0),
      ),
      codes: countersWithPrefix(counters, 'http.codes.'),
      errors: countersWithPrefix(counters, 'errors.'),
      cloudfront: countersWithPrefix(counters, 'cloudfront.'),
    },
    responseTime: pickSummary(aggregate?.summaries?.['http.response_time']),
    sessionLength: pickSummary(aggregate?.summaries?.['vusers.session_length']),
    intervals: (raw?.intermediate ?? []).map((entry) => {
      const latency = entry.summaries?.['http.response_time'];
      return {
        at: toIso(Number(entry.period)),
        requestRate: entry.rates?.['http.request_rate'] ?? 0,
        requests: entry.counters?.['http.requests'] ?? 0,
        usersFailed: entry.counters?.['vusers.failed'] ?? 0,
        p50: latency?.p50 ?? null,
        p95: latency?.p95 ?? null,
        p99: latency?.p99 ?? null,
      };
    }),
  };
}

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );

const formatNumber = (value, digits = 0) =>
  value === null || value === undefined
    ? '–'
    : Number(value).toLocaleString('en-US', { maximumFractionDigits: digits });

const formatMs = (value) =>
  value === null || value === undefined ? '–' : `${formatNumber(value, 1)} ms`;

function niceMax(value) {
  if (value <= 0) {
    return 1;
  }
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].map((step) => step * magnitude).find((step) => step >= value);
}

/** Line chart of `series` (`{ name, color, values }`) over the interval times, as inline SVG. */
function lineChart(title, unit, times, series) {
  const width = 760;
  const height = 220;
  const pad = { top: 16, right: 16, bottom: 28, left: 56 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values.filter(Number.isFinite))));
  const x = (index) => pad.left + (times.length > 1 ? (index / (times.length - 1)) * plotWidth : 0);
  const y = (value) => pad.top + plotHeight - (value / max) * plotHeight;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ratio * max);
  const label = (iso) => iso?.slice(11, 19) ?? '';
  const xLabels = times.length ? [0, Math.floor((times.length - 1) / 2), times.length - 1] : [];

  const paths = series.map((s) => {
    const points = s.values
      .map((value, index) =>
        Number.isFinite(value) ? `${x(index).toFixed(1)},${y(value).toFixed(1)}` : null,
      )
      .filter(Boolean);
    return points.length
      ? `<polyline fill="none" stroke="${s.color}" stroke-width="2" points="${points.join(' ')}"><title>${escapeHtml(s.name)}</title></polyline>`
      : '';
  });

  return `<figure>
<figcaption>${escapeHtml(title)}</figcaption>
<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(title)}">
${ticks
  .map(
    (tick) =>
      `<line class="grid" x1="${pad.left}" x2="${width - pad.right}" y1="${y(tick)}" y2="${y(tick)}"/><text class="axis" x="${pad.left - 6}" y="${y(tick) + 4}" text-anchor="end">${formatNumber(tick, 2)}${unit}</text>`,
  )
  .join('\n')}
${[...new Set(xLabels)]
  .map(
    (index) =>
      `<text class="axis" x="${x(index)}" y="${height - 8}" text-anchor="${index === 0 ? 'start' : index === times.length - 1 ? 'end' : 'middle'}">${escapeHtml(label(times[index]))}</text>`,
  )
  .join('\n')}
${paths.join('\n')}
</svg>
<p class="legend">${series
    .map((s) => `<span><i style="background:${s.color}"></i>${escapeHtml(s.name)}</span>`)
    .join('')}</p>
</figure>`;
}

function table(rows) {
  return `<table>${rows
    .map(
      ([name, value]) =>
        `<tr><th scope="row">${escapeHtml(name)}</th><td>${escapeHtml(value)}</td></tr>`,
    )
    .join('')}</table>`;
}

function countTable(title, counts) {
  const entries = Object.entries(counts);
  return `<section><h2>${escapeHtml(title)}</h2>${
    entries.length
      ? table(
          entries.sort(([, a], [, b]) => b - a).map(([name, count]) => [name, formatNumber(count)]),
        )
      : '<p class="muted">None.</p>'
  }</section>`;
}

export function renderHtml(summary) {
  const { totals, responseTime, sessionLength, intervals } = summary;
  const verdict = summary.passed ? 'Passed' : 'Failed';
  const times = intervals.map((interval) => interval.at);
  const version = summary.version
    ? `${summary.version.branch ?? '?'} (package ${summary.version.version ?? '?'})`
    : 'unknown';

  const checks = summary.checks.length
    ? `<ul class="checks">${summary.checks
        .map(
          (check) =>
            `<li class="${check.ok ? 'ok' : 'fail'}">${check.ok ? 'ok' : 'fail'}: <code>${escapeHtml(check.expression)}</code>${check.strict ? '' : ' (optional)'}</li>`,
        )
        .join('')}</ul>`
    : '<p class="muted">Artillery printed no check.</p>';

  const latencyRows = (summary_) =>
    summary_
      ? LATENCY_FIELDS.map((field) => [field, formatMs(summary_[field])])
      : [['', 'No data']];

  const charts = intervals.length
    ? [
        lineChart('Response time per 10 s interval', ' ms', times, [
          { name: 'p50', color: '#2f80ed', values: intervals.map((i) => i.p50) },
          { name: 'p95', color: '#f2994a', values: intervals.map((i) => i.p95) },
          { name: 'p99', color: '#eb5757', values: intervals.map((i) => i.p99) },
        ]),
        lineChart('Request rate', ' rps', times, [
          {
            name: 'requests per second',
            color: '#27ae60',
            values: intervals.map((i) => i.requestRate),
          },
        ]),
        lineChart('Failed virtual users per 10 s interval', '', times, [
          { name: 'failed users', color: '#eb5757', values: intervals.map((i) => i.usersFailed) },
        ]),
      ].join('\n')
    : '<p class="muted">No interval data.</p>';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(`${verdict} – ${summary.scenario} on ${summary.environment}`)}</title>
<style>
:root { color-scheme: light dark; --fg: #1f2933; --muted: #6b7280; --line: #d1d5db; --bg: #fff; --card: #f9fafb; }
@media (prefers-color-scheme: dark) { :root { --fg: #e5e7eb; --muted: #9ca3af; --line: #374151; --bg: #111827; --card: #1f2937; } }
body { font: 14px/1.5 system-ui, sans-serif; color: var(--fg); background: var(--bg); margin: 0 auto; padding: 24px; max-width: 840px; }
h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 16px; margin: 28px 0 8px; }
.badge { display: inline-block; padding: 2px 10px; border-radius: 999px; color: #fff; font-weight: 600; }
.passed { background: #27ae60; } .failed { background: #eb5757; }
.muted, .meta { color: var(--muted); }
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; margin-top: 16px; }
.kpi { background: var(--card); border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; }
.kpi b { display: block; font-size: 20px; } .kpi span { color: var(--muted); font-size: 12px; }
table { border-collapse: collapse; width: 100%; } th, td { text-align: left; padding: 4px 8px; border-bottom: 1px solid var(--line); }
th { font-weight: 500; color: var(--muted); width: 45%; } td { font-variant-numeric: tabular-nums; }
.checks { list-style: none; padding: 0; } .checks li { padding: 2px 0; } .ok { color: #27ae60; } .fail { color: #eb5757; font-weight: 600; }
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; } @media (max-width: 640px) { .grid-2 { grid-template-columns: 1fr; } }
figure { margin: 24px 0 0; } figcaption { font-weight: 600; margin-bottom: 4px; } svg { width: 100%; height: auto; }
.grid { stroke: var(--line); } .axis { fill: var(--muted); font-size: 11px; }
.legend span { margin-right: 16px; color: var(--muted); } .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; }
.error { background: var(--card); border-left: 4px solid #eb5757; padding: 8px 12px; white-space: pre-wrap; }
</style>
</head>
<body>
<h1>${escapeHtml(summary.scenario)} stress test <span class="badge ${summary.passed ? 'passed' : 'failed'}">${verdict}</span></h1>
<p class="meta">${escapeHtml(summary.environment)} · ${escapeHtml(summary.target)} · version ${escapeHtml(version)}<br>
${escapeHtml(summary.startedAt ?? '?')} → ${escapeHtml(summary.endedAt ?? '?')}${summary.durationSeconds === null ? '' : ` (${formatNumber(summary.durationSeconds)} s)`} · Artillery exit code ${escapeHtml(summary.exitCode ?? '?')}</p>
${summary.error ? `<p class="error">${escapeHtml(summary.error)}</p>` : ''}
<div class="kpis">
<div class="kpi"><b>${formatNumber(totals.requests)}</b><span>requests</span></div>
<div class="kpi"><b>${formatNumber(totals.usersFailed)}</b><span>failed users (${formatNumber(totals.failureRate * 100, 2)} %)</span></div>
<div class="kpi"><b>${formatNumber(totals.peakRequestRate)}</b><span>peak rps</span></div>
<div class="kpi"><b>${formatMs(responseTime?.p95)}</b><span>p95</span></div>
<div class="kpi"><b>${formatMs(responseTime?.p99)}</b><span>p99</span></div>
</div>
<section><h2>Checks</h2>${checks}</section>
<div class="grid-2">
<section><h2>Response time</h2>${table(latencyRows(responseTime))}</section>
<section><h2>Session length</h2>${table(latencyRows(sessionLength))}</section>
</div>
<div class="grid-2">
${countTable('Status codes', totals.codes)}
${countTable('Errors', totals.errors)}
</div>
${countTable('Response source (CloudFront)', totals.cloudfront)}
<section><h2>Over time</h2>${charts}</section>
</body>
</html>
`;
}
