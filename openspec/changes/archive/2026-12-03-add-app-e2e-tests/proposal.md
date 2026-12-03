## Why

The CAPS web app (`packages/app`) has no browser end-to-end coverage: unit tests (Vitest) and Storybook interaction
tests exercise components in isolation, but nothing checks a real journey in a browser — the OIDC login per issuer, the
payment parameters taken from the URL, the SDK form fed by the CAPS API, the redirect to the PSP and the confirmation
page. Regressions such as the production `InvalidClientMetadata` OIDC failure or a provider shown to the wrong issuer are
only found by hand on integration or staging.

## What Changes

- Add a Playwright E2E suite to `packages/app` (`e2e/`), run headless against the Vite dev server started with a
  dedicated `e2e` environment (`config/.env.e2e`: fake identity providers on the reserved `.test` TLD, fake client ids
  and API keys).
- Mock every outgoing call at the browser network layer with typed fixtures: CAPS REST API (`/rest/*`), Club Med API
  proxied under `/api/*` (booking, proposal, product), CMS content (`/rest/payment_content`) and the OIDC identity
  providers (discovery, authorize, token, userinfo). Any other request is aborted, so the suite is offline and
  deterministic and can never reach a real PSP, IdP, staging or production.
- Cover every journey of the web app (listed in the spec delta): login per issuer and its callback, each payment
  `action`, provider visibility per issuer, amount validation, schedules, BNPL, redirect to the PSP, confirmation page,
  locale, API errors, expired or invalid session, unknown booking, IdP errors.
- Add `pnpm test:e2e` (root) and a GitLab CI job `e2e` (headless, HTML report, JUnit and traces as artifacts).

## Capabilities

### New Capabilities

- `app-e2e-tests`: the browser E2E test suite of the CAPS web app — what it covers, how it isolates the app from the
  network and how it runs locally and in CI.

### Modified Capabilities

None.

## Impact

- `packages/app`: new `e2e/` folder, `playwright.config.ts`, `config/.env.e2e`.
- Root: `@playwright/test` (same version as the `playwright` already used by Vitest browser mode) and `@types/node` dev
  dependencies,
  `test:e2e` script, `tsconfig.e2e.json` referenced by `tsconfig.json`, `.gitignore` entry for `e2e-results`.
- CI: new `e2e` job in `.gitlab-ci.yml` (stage `test`, `WORKFLOW == "build"`).
- No production code change.
