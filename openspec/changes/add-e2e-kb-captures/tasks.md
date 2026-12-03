## 1. Captures

- [x] 1.1 Add `captureForDocs()`, `blockOf()` and `DOCS_TAG` (`packages/app/e2e/support/docs.ts`), no-op without `E2E_DOCS`
- [x] 1.2 Tag and capture 14 scenarios, per issuer profile: GM (`specs/gm`: payment form, deposit, free amount, overpayment, billing address, WeChat QR), seller (`specs/seller/contact-choice`: link by email, by SMS, payment by phone during a call), every issuer (form and payment errors, unknown stay, confirmation validated and failed)
- [x] 1.3 Add `test:e2e:docs` (root and app) and git-ignore `packages/app/e2e-docs`

## 2. Knowledge base

- [x] 2.1 Write the screen drafts `screen-page-paiement` and `screen-confirmation-paiement`
- [x] 2.2 Add the builder and uploader `e2e/docs/build-kb-screens.ts` (`docs:kb-screens`)
- [x] 2.3 Propose the screens, journeys and known issues in `caps` (!5) and the Directus architecture in `cms-api` (!1)

## 3. Skill and checks

- [x] 3.1 Add the project skill `update-caps-kb`
- [x] 3.2 Rebase on the E2E suite organised by issuer profile (`specs/gm`, `specs/seller`) and regenerate the captures, the screens and the journeys (GM / vendeur)
- [x] 3.3 `pnpm test:e2e:docs` and `pnpm test:e2e` pass; `pnpm check`, `pnpm lint`, `pnpm fmt:check` pass
