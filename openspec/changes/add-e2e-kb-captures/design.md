## Context

The KB screen documents (`type: screen`) are Markdown with one `html view=<id>` block per view. The upload of
`kb_publish_screens` takes Markdown only (3.8 MB per file); the documents tools take no image. The Portal API screens
already inline a JPEG capture in base64 with absolutely positioned `data-zone` spans, which the KB uses to link zones
and rules to the drawing.

## Decisions

- **Captures from the scenarios, not a separate suite.** A capture is taken at the exact step a scenario asserts, so
  it shows a proven state with fixture data and breaks with it. A dedicated Playwright project would duplicate the
  journeys.
- **Opt-in by `E2E_DOCS` and the `@docs` tag.** `captureForDocs()` returns at once without `E2E_DOCS`; CI keeps
  running `pnpm test:e2e`, so it neither slows down nor produces captures. `--grep @docs` keeps the docs run short.
- **Zones measured by the browser.** Each zone is a locator; its page box (scroll included) is stored in percent of the
  full page, so the hot spots stay right whatever the page height. A zone not visible fails the capture.
- **Stable captures.** JPEG quality 60, full page, animations disabled, caret hidden, focus blurred, mouse parked, and
  every image loaded before the shot; the browser clock is already frozen by the fixtures.
- **Screen drafts versioned with the tests** (`e2e/docs/screens/<id>.md`, frontmatter only). The builder replaces only
  the drawing blocks (`css screen`, `html view=…`) and refuses a capture whose view or zone the draft does not describe.
  `--base <dir>` starts from the published version downloaded from the KB, so the reviewers' edits are kept.
- **Cross references.** The server refuses a `kb://` reference that is neither published nor in the proposal: screens
  citing each other are uploaded without those references first (a whole transition item, even wrapped over several
  lines by oxfmt, or the line citing it), then whole. Journeys and known issues go through the
  documents tools, created first, then linked.
- **Node runs the TypeScript builder directly** (type stripping): no new dependency, no YAML parser (views and zones are
  matched by their `- id:` lines).

- **One screen document per family of views, each under 1 MB.** The KB renders a document only up to 1 MB (the
  screen page and `kb_show_screen` fail above: « The result exceeds the size limit 1 MB »), so the builder refuses a
  document above 950 KB. The payment page is split into `screen-page-paiement` (GM: schedules, amount, providers, terms),
  `screen-page-paiement-options` (GM: card installments, Oney, donation, comments), `screen-page-paiement-psp` (GM:
  PayPal button, iframe, billing address, WeChat), `screen-page-paiement-vendeur` (GO, PARTNERS: payment link and contact), `screen-page-paiement-erreurs`
  (form, payment, stay, address and login errors) and `screen-page-paiement-ancien-theme` (legacy theme). The published
  `screen-page-paiement` keeps its id with the GM views, so no document is deleted.
- **Journeys per issuer profile.** The screens and journeys follow the suite: the GM pays on the PSP page (PayPal,
  Alipay) without contact choice; the seller (GO, PARTNERS) sends a VoxPay payment link and always chooses the contact
  (one view per choice: email, SMS, phone during a call). A capture taken before a helper that does the whole payment
  (`payAsSeller`) only reads the page, so the helper still drives the payment.

## Risks / Trade-offs

- Base64 captures make the screen documents large (about 100 KB per view): a family holds 8 views at most; a new view
  that does not fit goes to a new screen document.
- Captures show the default English wording: stated in each screen's caveats.

## Findings

- The KB `caps` domains (!2) and channel journeys (!4) were still in review: they are cited in text, not linked.
- The showcase project (1186) is not readable from the agent's account; the `cms_api` (Directus) MCP was not
  authorized, so the cms-api architecture was written from the server code.
- On « Formulaire indisponible », the server message shows twice (in the error and under the form): left « à
  confirmer » in the screen caveats.
- The first `screen-page-paiement` (12 views, 1.6 MB) was accepted by the upload (3.8 MB) but its KB page did not open:
  the real limit is the 1 MB rendering limit. Split as above (proposal caps !6).
- The login services are named OIDC GM (the GM) and OIDC GO (GO and PARTNERS), never « IdP »; the OIDC KB project is
  not documented yet, so it is not linked.
- A first `-options` with 8 views weighed 1 MB: split into `-options` and `-psp`. The largest screen is now 735 KB.
- The dry run of a batch removes the cross references line by line: a caveat item citing a batch screen broke, and a
  list whose items all cited the batch was left empty. Caveats name the neighbour screens in text; the builder drops an
  emptied top-level list.
- New findings: an invalid payment URL (`/400?error=invalid_parameters`) shows only « Something went wrong »; with no
  eligible provider, nothing tells the GM why; in the legacy theme, Alipay takes the PayPal wording. Left « à confirmer »
  in the screens (no ticket yet).
- The published screens of !6 only differ from the drafts by the `owners` the server adds: the drafts stay the base.
- The variants (caps !8) add the screens `-validations` and `-ancien-theme-options`. New findings left « à confirmer »:
  the terms error shows in red as soon as the form opens (PayPal button), the legacy Oney simulation reads « 2th / 3th
  due date » and shows the simulated amounts as euros, the legacy donation is added to the schedule amounts, the loader
  blur does not cover the last provider, and an unknown page shows only « 404 not found ».
- The client journey has another open proposal (caps !7): it was not edited in !8 to avoid a conflict; the new screens
  cite the journeys in `related`.
