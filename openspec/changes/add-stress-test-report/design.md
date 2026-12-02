## Context

- `scripts/run.mjs` runs the preflight, prints the deployed version, then spawns `artillery run … --output
reports/<scenario>.json` with an inherited stdio and exits with Artillery's code.
- The raw report holds `aggregate` and `intermediate` (one entry per 10 s): `counters`, `rates`, `summaries` (min, max,
  mean, p50, p95, p99, p999 per metric).
- The `ensure` plugin evaluates the thresholds in Artillery's main process and logs `ok: <expression>` or
  `fail: <expression>[ (optional)]`; a failed strict check sets the exit code to 1. The results are not in the JSON.

## Decisions

### D1. Report built by `run.mjs` after Artillery exits

`scripts/report.mjs` exports pure functions: `parseChecks(output)`, `buildSummary(raw, run)` and `renderHtml(summary)`.
`run.mjs` calls them once Artillery exits, writes both files, then exits with Artillery's code. Writing the report never
changes the verdict: a report error is logged and the exit code stays Artillery's. When Artillery wrote no JSON (crash,
start failure), the summary still exists with `passed: false` and the cause, and no chart.

_Rejected: an Artillery plugin_ (runs inside Artillery, harder to test, and the `beforeExit` order with `ensure` is not
documented).

### D2. Checks read from Artillery's output

`run.mjs` pipes Artillery's stdout and stderr, writes them through unchanged, and keeps the `ok:` / `fail:` lines (ANSI
codes removed). The report shows the exact expressions and verdicts of the run. _Rejected: evaluating the `ensure`
section again_ (needs a YAML parser and a copy of Artillery's expression rules, which could disagree with the job).

Piping makes Artillery's stdout a non-TTY: no colours, which is already the case in CI.

### D3. One self-contained HTML file

Inline CSS and SVG charts, no JavaScript and no external resource: the file opens from the artifact browser, offline,
and passes strict CSPs. All values from the run are HTML-escaped. Charts: latency p50/p95/p99 and request rate per
interval, failed users per interval.

### D4. Summary JSON

A small stable shape (`schemaVersion: 1`), independent of Artillery's internal metric names, so a later tool can compare
runs: run info (scenario, environment, target, version, start, end, duration, exit code, `passed`), `checks`, totals
(requests, responses, completed and failed users, failure rate, codes, errors, CloudFront sources), `responseTime` and
`sessionLength` summaries, and `intervals`.

### D5. CI

`artifacts:expose_as: 'Stress test report'` on the HTML file, and an `after_script` printing its URL
(`$CI_JOB_URL/artifacts/file/…`). `expose_as` only shows in a merge request for merge request pipelines; stress
pipelines are branch pipelines, so the job page and the printed URL are the main entry points.
