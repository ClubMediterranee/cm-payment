#!/usr/bin/env node
// Runs an Artillery scenario after checking the target answers, so a stopped server fails in seconds
// instead of after the whole load profile, then writes the run report (`<scenario>.summary.json`, `<scenario>.html`).
// Usage: node scripts/run.mjs <scenario> [artillery flags...]   (STRESS_ENV=local|docker, or --target <url>)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildSummary, parseChecks, renderHtml } from './report.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [scenario, ...flags] = process.argv.slice(2);
const environment = process.env.STRESS_ENV || 'local';

function readEnvironmentTargets() {
  const yaml = readFileSync(join(root, 'config/environments.yml'), 'utf8');
  return Object.fromEntries(
    [...yaml.matchAll(/^ {4}([\w-]+):\n {6}target: (\S+)$/gm)].map(([, name, url]) => [name, url]),
  );
}

function resolveTarget() {
  const index = flags.findIndex((flag) => flag === '--target' || flag === '-t');
  if (index !== -1) {
    return flags[index + 1];
  }
  const target = readEnvironmentTargets()[environment];
  if (!target) {
    console.error(`Unknown STRESS_ENV "${environment}" (see config/environments.yml).`);
    process.exit(1);
  }
  return target;
}

async function check(url, headers = {}) {
  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
    return response.ok ? null : `HTTP ${response.status}`;
  } catch (error) {
    return error.cause?.code ?? error.name ?? String(error);
  }
}

async function preflight(target) {
  const local = /^https?:\/\/localhost[:/]/.test(`${target}/`);
  const server = await check(`${target}/rest/health`);
  if (server) {
    const hint = local
      ? ' Start it with `pnpm --filter @clubmed/server start`.'
      : ' Check the deployment and that this machine reaches the host (proxy).';
    return `the server does not answer on ${target}/rest/health (${server}).${hint}`;
  }
  const directus = await check(`${target}/rest/payment_config`);
  if (directus) {
    const hint = local
      ? ': check DIRECTUS_URL and DIRECTUS_API_TOKEN in packages/server/.env.local.'
      : ': check the Directus the server points to.';
    return `${target}/rest/payment_config fails (${directus})${hint}`;
  }
  return null;
}

// Names the measured build in the log and the report. Not fatal: an older server may not expose the route.
async function deployedVersion(target) {
  try {
    const response = await fetch(`${target}/rest/version`, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) {
      return { label: `unknown (/rest/version: HTTP ${response.status})`, version: null };
    }
    const { version, branch } = await response.json();
    return { label: `${branch ?? '?'} (package ${version ?? '?'})`, version: { branch, version } };
  } catch (error) {
    const cause = error.cause?.code ?? error.name ?? String(error);
    return { label: `unknown (/rest/version: ${cause})`, version: null };
  }
}

// Never changes the verdict: a report error is logged and the exit code stays Artillery's.
function writeReport(run) {
  try {
    const rawPath = join(root, 'reports', `${scenario}.json`);
    const raw = existsSync(rawPath) ? JSON.parse(readFileSync(rawPath, 'utf8')) : null;
    const summary = buildSummary(raw, run);
    writeFileSync(
      join(root, 'reports', `${scenario}.summary.json`),
      `${JSON.stringify(summary, null, 2)}\n`,
    );
    writeFileSync(join(root, 'reports', `${scenario}.html`), renderHtml(summary));
    console.log(
      `Report: reports/${scenario}.html and reports/${scenario}.summary.json (${summary.passed ? 'passed' : 'failed'}).`,
    );
  } catch (error) {
    console.error(`Unable to write the report: ${error.message}`);
  }
}

if (!scenario) {
  console.error('Usage: node scripts/run.mjs <scenario> [artillery flags...]');
  process.exit(1);
}

const target = resolveTarget();
const failure = await preflight(target);
if (failure) {
  console.error(`Preflight failed: ${failure}`);
  process.exit(1);
}
const deployed = await deployedVersion(target);
console.log(`Preflight OK on ${target}, deployed version: ${deployed.label}.`);
console.log(`Starting the "${scenario}" scenario.`);

mkdirSync(join(root, 'reports'), { recursive: true });
// A previous raw report must not be summed up as this run's when Artillery writes none.
rmSync(join(root, 'reports', `${scenario}.json`), { force: true });
const startedAt = new Date().toISOString();
let output = '';
let errorOutput = '';
const child = spawn(
  'artillery',
  [
    'run',
    `scenarios/${scenario}.yml`,
    '--config',
    'config/environments.yml',
    '--environment',
    environment,
    '--output',
    `reports/${scenario}.json`,
    ...flags,
  ],
  // Piped to read the `ensure` checks, and written through unchanged.
  { cwd: root, stdio: ['inherit', 'pipe', 'pipe'] },
);
for (const [stream, sink] of [
  [child.stdout, process.stdout],
  [child.stderr, process.stderr],
]) {
  stream.on('data', (chunk) => {
    sink.write(chunk);
    output += chunk;
    if (stream === child.stderr) {
      errorOutput += chunk;
    }
  });
}

const finish = (exitCode, error) => {
  writeReport({
    scenario,
    environment,
    target,
    version: deployed.version,
    startedAt,
    endedAt: new Date().toISOString(),
    exitCode,
    checks: parseChecks(output),
    error,
  });
  process.exit(exitCode);
};
child.on('error', (error) => {
  console.error(`Unable to start Artillery: ${error.message}`);
  finish(1, `Unable to start Artillery: ${error.message}`);
});
child.on('close', (code, signal) => {
  const exit = `Artillery exited with ${signal ? `signal ${signal}` : `code ${code}`}.`;
  if (code !== 0) {
    console.error(exit);
  }
  // A failed check already explains a non-zero exit code.
  const explained = code === 0 || parseChecks(output).some((check) => !check.ok);
  // The end of stderr usually holds the cause (invalid flag, crash).
  const cause = errorOutput
    .replace(/\u001b\[[0-9;]*m/g, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && line !== exit)
    .slice(-5)
    .join('\n');
  finish(code ?? 1, explained ? undefined : [exit, cause].filter(Boolean).join('\n'));
});
