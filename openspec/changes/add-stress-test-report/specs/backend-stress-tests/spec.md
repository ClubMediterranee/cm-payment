## ADDED Requirements

### Requirement: Run report

Each run SHALL write, next to Artillery's JSON report, a summary JSON and a self-contained HTML report giving the
target, the measured version, the verdict of each threshold, the request and error totals, the latencies and their
evolution, whether the run passes or fails. The CI job SHALL keep both files as artifacts.

#### Scenario: Passing run

- **WHEN** a run ends with every threshold met
- **THEN** `reports/<scenario>.summary.json` and `reports/<scenario>.html` show the run as passed with each check `ok`

#### Scenario: Failed threshold

- **WHEN** a threshold fails
- **THEN** both files show the run as failed and name the failed check
- **AND** the command exits with Artillery's non-zero code

#### Scenario: No Artillery report

- **WHEN** Artillery exits without writing its JSON report
- **THEN** the summary JSON and the HTML report still exist, show the run as failed and give the exit code

#### Scenario: Report in CI

- **WHEN** the `stress-test` job ends, passed or failed
- **THEN** the HTML and summary JSON reports are job artifacts and the job log prints the URL of the HTML report
