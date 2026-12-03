## Why

The Playwright E2E suite of the CAPS web app proves every payment journey, but the product knowledge base (MCP
`knowledge`, project `caps`) describes them only from Confluence and staging trials, without screens. Captures taken by
hand drift from the app and may leak real data. The suite already reaches every screen state with fixture data: it can
take the captures itself, reproducibly, and feed the KB screens, journeys and known issues.

## What Changes

- Add a documentation capture mode to the E2E suite: `captureForDocs()` takes a full-page JPEG and the box of each
  named zone, only when `E2E_DOCS` is set; the scenarios that capture are tagged `@docs`.
- Add `pnpm test:e2e:docs` (root and `@clubmed/app`): runs the `@docs` scenarios and writes
  `packages/app/e2e-docs/captures` (git-ignored). Normal local and CI runs (`pnpm test:e2e`) are unchanged.
- Add `pnpm --filter @clubmed/app docs:kb-screens`: builds the KB screen documents from the drafts in
  `packages/app/e2e/docs/screens` and the captures (base64 image, `data-zone` hot spots), and can upload them to a
  `kb_publish_screens` link (dry run first).
- Add the project skill `update-caps-kb`: when and how to refresh the KB (caps screens, journeys, known issues; cms-api
  architecture) from the E2E suite.

## Capabilities

### New Capabilities

### Modified Capabilities

- `app-e2e-tests`: adds documentation captures taken by the suite.

## Impact

- `packages/app/e2e/support/docs.ts`, `packages/app/e2e/docs/`, 14 scenarios tagged `@docs` (`specs/gm`, `specs/seller`, root specs), `package.json` scripts,
  `.gitignore`, `.agents/skills/update-caps-kb`.
- No change to the app, the SDK or the server; no new dependency.
