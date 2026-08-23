# Learning Executor Data Asset Governance V1.0

Learning Executor separates software, public test fixtures, user data, and historical archives. A file's usefulness to a test does not make real user data a software asset.

This separation is the Asset Boundary Principle: durable knowledge may be preserved, but software capability, public evidence, private user state, and historical provenance must not collapse into one storage class.

## Four data layers

| Layer | Purpose | Repository policy |
| --- | --- | --- |
| Software | Application code, schemas, migrations, and tests | Versioned in Git |
| Fixture | Synthetic samples that exercise public tests | Versioned in Git |
| User Data | Current plans, activity, evidence, notes, and source snapshots | Stored in the application's user-data directory; never committed |
| Historical Archive | Immutable point-in-time copies retained for recovery or audit | Stored in private backup; never committed |

## Public V1 migration fixture

`fixtures/migration-v1/` is synthetic. It preserves the V1 schema and relationship scale needed by migration and parser regression tests:

- 1 learning plan
- 19 capabilities
- 7 stages
- 12 weeks
- 60 tasks
- 34 stage-capability links
- 192 task-capability links

The fixture uses stable synthetic identifiers, synthetic dates, relative locators, and generic content. It must not be replaced with a copy of a production or personal database.

`manifest.json` records the expected hashes and counts. Changes to the fixture must be intentional and accompanied by updated validation evidence.

## Private historical archive

The original V1 migration baseline is a private historical-data artifact. Its database and imported source snapshot remain together with a hash manifest and archive README outside the repository.

Git LFS is not a privacy boundary. Real user data must not be committed to either normal Git objects or LFS.

## Test boundary

Migration and parser tests must read only from `fixtures/`. Tests must not depend on `work/`, the application user-data directory, a Codex attachment directory, or a private backup path.
