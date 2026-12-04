---
name: update-caps-kb
description: Update the Club Med product knowledge base (MCP server knowledge, kb_* tools) from the Playwright E2E suite of the CAPS web app - takes the documentation captures of the @docs scenarios, rebuilds the screen documents (captures inlined, data-zone hot spots) and proposes the screens, journeys and known issues the tests prove in the caps project (and the Directus dependencies in cms-api). Never publishes. Use when an E2E scenario or a payment journey is added or changed in packages/app/e2e, when a known bug (test.fail) appears or is fixed, or when the user asks to update the KB, the journeys, the screens or the captures of CAPS.
---

# Update the CAPS knowledge base from the E2E suite

The E2E suite of the CAPS web app (`packages/app/e2e`, spec `openspec/specs/app-e2e-tests/spec.md`) proves the payment journeys. This skill turns what it proves into knowledge base documents, with captures taken by the suite itself, so the KB follows the code.

## Hard rules

- **Never publish, approve, abandon or delete** (`kb_publish_proposal`, `kb_abandon_proposal`, `kb_delete_documents`) without the user's explicit yes. Approval is always human.
- **`dry_run: true` first** for every `kb_create_document` / `kb_update_document`, and `--dry-run` for the screens upload.
- **One proposal per update**: the first write opens it, every related document joins it (`proposal: <iid>`).
- **Update, never duplicate**: `kb_search` before writing; a published document is changed with `kb_update_document` (or the screens upload, which updates a published id).
- **French, Club Med words**, the app's labels between « » exactly as on screen (default wording is English). What the tests do not establish stays « à confirmer ».
- **Fixture data only** in captures: `e2e/data` (Chamonix Mont-Blanc, dossier 1234567, Jeanne Martin, `*.example.test`, fake keys). Look at every new capture before sending it; never capture a real environment.
- A `kb://` reference must be **published or in the same proposal**: a colleague's open proposal is cited in plain text («proposition !4»), not linked.

## Where to write

| Project (`kb_list_projects`) | Types          | What                                                                                                                                                                                                                    |
| ---------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `caps` (1190)                | `screen`       | One per page of the web app (`screen-page-paiement`, `screen-confirmation-paiement`); one view per capture.                                                                                                             |
| `caps`                       | `journey`      | A business journey proved end to end (`paiement-page-caps-client`, `paiement-page-caps-vendeur`): steps, rules (`source`: spec file › test), « Si ça bloque », links to the screen views (`kb://caps/<screen>#<view>`). |
| `caps`                       | `known-issue`  | One per `test.fail` or per scenario asserting a defect (Findings of the change `design.md`); `confidence: confirmed`, the scenario as proof. Mark it fixed (`status: archived`) when the test flips.                    |
| `cms-api` (1191)             | `architecture` | Only when a Directus collection (`caps_*`) or its use changes (`kb://cms-api/caps-collections-directus`).                                                                                                               |
| showcase (1186)              | —              | Not readable from the agents' accounts so far: tell the user, never write elsewhere instead.                                                                                                                            |

Domains of `caps` (`domain:` field): `canaux-emetteurs`, `integration-sdk`, `actions-echeanciers`, `psp-moyens-paiement`, `statuts-erreurs`.

## Steps

### 1. Find what changed

- `git diff develop -- packages/app/e2e openspec/specs/app-e2e-tests` and the change `design.md` Findings.
- `kb_search` (project `caps`, types `journey`, `screen`, `known-issue`; `publication: in_review` too) for the documents covering it, and `kb_list_reviews` for open proposals to join instead of opening a new one.

### 2. Capture

1. In each scenario that shows a screen state worth documenting, tag it and call the helper at the right step. The specs are split per issuer profile (`specs/gm`, `specs/seller`, every issuer at the root): document the GM (PSP payment, PayPal, no contact choice) and the seller (VoxPay links, contact choice always) in their own views and journeys, never mixed. Capture before a helper that does the whole payment (`payWithPaypal`, `payAsSeller`):

   ```ts
   import { blockOf, captureForDocs, DOCS_TAG } from '../../support/docs';

   test('pays a deposit and shows the balance schedule', { tag: DOCS_TAG }, async ({ page }) => {
     // … reach the state …
     await captureForDocs(page, {
       screen: 'screen-page-paiement', // KB screen id
       view: 'acompte', // view id in that screen document
       zones: { deposit: blockOf(page, page.getByText('Pay in 2x', { exact: true })) },
     });
   });
   ```

   Zones are role/text locators (`blockOf` = innermost `div` holding all anchors). The helper is a no-op unless `E2E_DOCS` is set, so normal and CI runs are unchanged.

2. `pnpm test:e2e:docs` (root) runs only the `@docs` scenarios and writes `packages/app/e2e-docs/captures/<screen>/<view>.jpg|json` (git-ignored, regenerated every time).
3. Open every new or changed capture and check it shows fixture data only.

### 3. Screens

1. Describe each new view and zone in `packages/app/e2e/docs/screens/<screen>.md` (frontmatter only: views, zones, transitions between views or `kb://` screens, rules with their test as `source`, caveats). The builder refuses a capture whose view or zone is not described.
2. When the screen is already published, first `kb_download_document` it into a folder and pass `--base <folder>`, so the reviewers' edits are kept; report any difference back into the draft.
3. `pnpm --filter @clubmed/app docs:kb-screens` writes `e2e-docs/kb/<screen>.md` (captures inlined in base64, `data-zone` hot spots). The KB renders a document only up to 1 MB: the builder refuses one above 950 KB, so a screen holds about 8 views; group the views by family (`screen-page-paiement`, `-validations`, `-options`, `-psp`, `-vendeur`, `-erreurs`, `-ancien-theme`, `-ancien-theme-options`) and open a new screen document rather than overfill one. Check that every uploaded screen opens in the KB (`kb_show_screen`). In a caveat, name a neighbour screen of the batch in text, not by `kb://` (the first pass removes the lines citing the batch).
4. `kb_publish_screens` (project `caps`, `proposal` if one is open) gives an upload link, then:
   `pnpm --filter @clubmed/app docs:kb-screens --upload "<link>" --proposal <iid> --dry-run`, then again without `--dry-run`. Add `--screens <screen>,<screen>` to send only the screens that changed. Screens citing each other are sent twice (without, then with the cross references).

### 4. Journeys and known issues

- `kb_get_schema` (type, `project: caps`) and read a neighbour document to follow its sections (`En bref`, `Qui et quand`, `Les étapes`, `Exemple`, `Si ça bloque`, `Points d'attention`, `Questions ouvertes` for journeys; `Ce qui se passe`, `Effet pour l'utilisateur`, `Contournement`, `Preuve`, `À confirmer` for known issues).
- Frontmatter: `written-from: "cm-payment <sha> (…suite Playwright packages/app/e2e)"`, `checks: 0`, rules with `source` = spec file › test name and `status: read-in-code`.
- Create the documents without forward references first, then link them (`screens`, `related`, view links) with `kb_update_document` in the same proposal.
- Check a rule against the code when the test only mocks it (e.g. a server rule emulated by `e2e/mocks/api.ts`) and say so in `source`.

### 5. Report

Give the user, per project, the proposal link (`https://knowledge.ai.clubmed/projects/<id>/reviews/<iid>`), the `kb://` refs created or updated, the points « à confirmer », and what could not be done (unreadable project, MCP not authorized such as `cms_api`).

## Checklist

- [ ] `@docs` scenarios pass: `pnpm test:e2e:docs`; normal run unchanged: `pnpm test:e2e`
- [ ] Every capture looked at, fixture data only
- [ ] Dry runs done, one proposal per project, nothing published
- [ ] Rules cite their scenario; open points « à confirmer »
- [ ] Report with `kb://` refs and proposal links
