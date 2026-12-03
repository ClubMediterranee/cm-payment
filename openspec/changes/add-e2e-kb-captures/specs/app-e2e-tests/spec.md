## ADDED Requirements

### Requirement: The suite takes the knowledge base captures

The E2E suite SHALL take the captures of the knowledge base screens from its own scenarios, with fixture data only, and
only on demand, so that the normal local and CI runs neither take nor publish them.

#### Scenario: Documentation run

- **WHEN** a developer runs `pnpm test:e2e:docs`
- **THEN** only the scenarios tagged `@docs` run and each writes, at the asserted step, a full-page capture and the box of each named zone under `packages/app/e2e-docs/captures/<screen>/<view>`

#### Scenario: Normal run

- **WHEN** the suite runs with `pnpm test:e2e`, locally or in CI
- **THEN** no capture is taken and no file is written under `packages/app/e2e-docs`

#### Scenario: Screen documents

- **WHEN** `pnpm --filter @clubmed/app docs:kb-screens` runs after the captures
- **THEN** each screen draft gets one drawing per captured view (inlined image and `data-zone` hot spots), and a capture whose view or zone the draft does not describe is refused
