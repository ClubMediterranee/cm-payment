## 1. Report

- [x] 1.1 Add `scripts/report.mjs` (`parseChecks`, `buildSummary`, `renderHtml`) and its spec with a fixture
- [x] 1.2 Add `packages/stress-tests/vitest.config.ts` so the root `pnpm test` runs the spec

## 2. Runner and CI

- [x] 2.1 `scripts/run.mjs`: pipe Artillery's output, collect the checks, write `<scenario>.summary.json` and `<scenario>.html`, keep Artillery's exit code
- [x] 2.2 `.gitlab-ci.yml`: expose the HTML report and print its URL
- [x] 2.3 README: report files

## 3. Checks

- [x] 3.1 `pnpm check`, `pnpm lint`, `pnpm fmt:check`, the spec, `openspec validate --strict`
- [x] 3.2 Run a short scenario on a local server, passing and failing, and open the HTML report
