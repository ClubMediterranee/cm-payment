## Why

A stress run only leaves Artillery's raw JSON (`reports/<scenario>.json`, CI artifact): a long dump of counters and
histograms that nobody reads, with neither the threshold results nor the measured version. Reading a CI run means
scrolling the job log. Artillery 2 dropped its HTML report (`artillery report` is deprecated in favour of Artillery
Cloud, an external paid service).

## What Changes

- After each run, `scripts/run.mjs` writes two files next to the raw report, whether the run passes or fails:
  - `reports/<scenario>.summary.json`: a stable summary (target, version, verdict, checks, requests, errors,
    CloudFront sources, latencies, per-interval series), meant for scripts and for comparing runs;
  - `reports/<scenario>.html`: a self-contained page of the same summary with charts (inline SVG, no script, no network).
- The checks come from the lines printed by Artillery's `ensure` plugin (`ok: …` / `fail: …`), so the report shows the
  exact verdict of the run without evaluating the thresholds again.
- CI: the HTML report is exposed on the job (`expose_as`) and its URL is printed at the end of the job.
- README: the report files.

## Non-goals

- Artillery Cloud or sending metrics to Datadog.
- Comparing runs inside the report, or keeping a history beyond the artifact retention.
- Changing the thresholds or the load profile.

## Capabilities

### Modified Capabilities

- `backend-stress-tests`: each run also writes a summary JSON and an HTML report, kept as CI artifacts.

## Impact

- `packages/stress-tests`: `scripts/run.mjs`, new `scripts/report.mjs` and its spec, `vitest.config.ts`, README.
- `.gitlab-ci.yml`: `stress-test` job artifacts.
