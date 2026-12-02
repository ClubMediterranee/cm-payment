import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { buildSummary, parseChecks, renderHtml } from './report.mjs';

// Trimmed report of the 2026-11-30 staging run from a Wi-Fi machine (3 515 failed users).
const raw = JSON.parse(
  readFileSync(new URL('./__fixtures__/artillery-report.json', import.meta.url), 'utf8'),
);

const run = {
  scenario: 'payment-config',
  environment: 'staging',
  target: 'https://staging.caps.api.clubmed',
  version: { branch: 'fix-server-rest-hardening-20261130161101', version: '1.0.1' },
  startedAt: '2026-11-30T16:00:00.000Z',
  endedAt: '2026-11-30T16:05:00.000Z',
};

const passingChecks = [
  { expression: 'http.response_time.p95 < 300', ok: true, strict: true },
  { expression: 'vusers.failed / vusers.created < 0.01', ok: true, strict: true },
];

describe('parseChecks', () => {
  it('reads the ensure lines and ignores the rest of the output', () => {
    const output = [
      'Summary report @ 16:05:00(+0100)',
      '\u001b[31mfail\u001b[39m: http.response_time.p99 < 800',
      '\u001b[32mok\u001b[39m: http.response_time.p95 < 300',
      'fail: vusers.session_length.p99 < 1000 (optional)',
      'http.requests: ..... 12255',
    ].join('\n');

    expect(parseChecks(output)).toEqual([
      { expression: 'http.response_time.p99 < 800', ok: false, strict: true },
      { expression: 'http.response_time.p95 < 300', ok: true, strict: true },
      { expression: 'vusers.session_length.p99 < 1000', ok: false, strict: false },
    ]);
  });
});

describe('buildSummary', () => {
  it('sums up the run', () => {
    const summary = buildSummary(raw, { ...run, exitCode: 0, checks: passingChecks });

    expect(summary).toMatchObject({
      schemaVersion: 1,
      scenario: 'payment-config',
      environment: 'staging',
      startedAt: new Date(raw.aggregate.firstMetricAt).toISOString(),
      durationSeconds: 279,
      passed: true,
      error: null,
      totals: {
        requests: 11659,
        usersFailed: 3515,
        codes: { 200: 8716 },
        errors: { ERR_SOCKET_TIMEOUT: 3505, ENOTFOUND: 7, ECONNRESET: 3 },
        cloudfront: { miss: 8716 },
      },
      responseTime: { p50: 29.1, p95: 284.3, p99: 3752.7, max: 5036 },
    });
    expect(summary.totals.failureRate).toBeCloseTo(3515 / 11659);
    expect(summary.intervals).toHaveLength(3);
    expect(summary.intervals[1]).toMatchObject({ usersFailed: 269, p95: 4403.8 });
  });

  it('fails the run when a strict check fails, even with a zero exit code', () => {
    const checks = [{ expression: 'http.response_time.p99 < 800', ok: false, strict: true }];

    expect(buildSummary(raw, { ...run, exitCode: 0, checks }).passed).toBe(false);
  });

  it('keeps the run passed when only an optional check fails', () => {
    const checks = [{ expression: 'vusers.session_length.p99 < 1000', ok: false, strict: false }];

    expect(buildSummary(raw, { ...run, exitCode: 0, checks }).passed).toBe(true);
  });

  it('fails the run on a non-zero exit code', () => {
    expect(buildSummary(raw, { ...run, exitCode: 1, checks: passingChecks }).passed).toBe(false);
  });

  it('still sums up a run without Artillery report', () => {
    const summary = buildSummary(null, { ...run, exitCode: 1, checks: [] });

    expect(summary).toMatchObject({
      passed: false,
      error: 'Artillery wrote no report.',
      startedAt: run.startedAt,
      durationSeconds: null,
      totals: { requests: 0, failureRate: 0 },
      responseTime: null,
      intervals: [],
    });
  });
});

describe('renderHtml', () => {
  it('renders a self-contained page with the verdict, the checks and the charts', () => {
    const checks = [{ expression: 'http.response_time.p99 < 800', ok: false, strict: true }];
    const html = renderHtml(buildSummary(raw, { ...run, exitCode: 1, checks }));

    expect(html).toContain('<span class="badge failed">Failed</span>');
    expect(html).toContain('fail: <code>http.response_time.p99 &lt; 800</code>');
    expect(html).toContain('ERR_SOCKET_TIMEOUT');
    expect(html.match(/<svg /g)).toHaveLength(3);
    expect(html).not.toMatch(/<script|src="http|href="http/);
  });

  it('escapes the values coming from the run', () => {
    const html = renderHtml(
      buildSummary(null, {
        ...run,
        target: '<img src=x onerror=alert(1)>',
        exitCode: 1,
        checks: [],
      }),
    );

    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img');
    expect(html).toContain('No interval data.');
  });
});
