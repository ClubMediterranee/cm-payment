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
- **Stable captures.** JPEG quality 80, full page, animations disabled, caret hidden, focus blurred, mouse parked, and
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

- **Journeys per issuer profile.** The screens and journeys follow the suite: the GM pays on the PSP page (PayPal,
  Alipay) without contact choice; the seller (GO, PARTNERS) sends a VoxPay payment link and always chooses the contact
  (one view per choice: email, SMS, phone during a call). A capture taken before a helper that does the whole payment
  (`payAsSeller`) only reads the page, so the helper still drives the payment.

## Risks / Trade-offs

- Base64 captures make the screen documents large (about 1.2 MB for 10 views): within the limit; JPEG quality can drop
  if a screen grows.
- Captures show the default English wording: stated in each screen's caveats.

## Findings

- The KB `caps` domains (!2) and channel journeys (!4) were still in review: they are cited in text, not linked.
- The showcase project (1186) is not readable from the agent's account; the `cms_api` (Directus) MCP was not
  authorized, so the cms-api architecture was written from the server code.
- On « Formulaire indisponible », the server message shows twice (in the error and under the form): left « à
  confirmer » in the screen caveats.
