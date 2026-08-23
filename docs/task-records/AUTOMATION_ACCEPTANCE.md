# Task Record Automation Acceptance

## Acceptance target

Verify that a repository task can move through the complete governed lifecycle:

`start -> check -> note -> finish -> validate -> commit -> push -> CI`

## Acceptance criteria

| Criterion | Required result |
| --- | --- |
| Clean task start | Refuse dirty starts unless the operator explicitly uses `--allow-dirty` |
| Evidence capture | Preserve command, exit code, timestamps, and log SHA-256 without publishing raw logs |
| Boundary notes | Separate known issues, not-verified claims, decisions, and asset boundaries |
| Public record | Generate `manifest.json` and `record.md` under the dated task directory |
| Exact coverage | Reject changed non-record files that are missing from the new V2 manifest |
| CI enforcement | Run policy tests and exact-coverage validation on every push and pull request |

## Verified evidence

- The bootstrap automation task completed from baseline
  `4c8d751a1ebde16b7b87d8f08614fa9d02c9cb52` and generated a V2 record.
- Local V2 integration tests passed 2/2.
- Local whole-repository Task Record validation passed with two manifests.
- GitHub Actions run `32655548788` passed the Task Record policy job and both
  Windows build jobs for commit
  `16b594963da5f5493cb9dda3ca3a5134e51a07c1`.

## Evidence boundary

Raw command logs remain in ignored `.task-state/`. The committed task manifest
contains reproducible command metadata and hashes, not raw terminal output or
local absolute paths. The CI result for the commit containing this acceptance
record remains in GitHub Actions rather than being written back into the same
commit, which avoids a self-referential commit cycle.

## Known exception

The Learning Executor full suite retains its previously recorded fixed-date
pause/resume assertion issue. It is not caused by Task Record automation.

## Not verified

This acceptance validates repository automation and CI behavior. It does not
claim manual BOS / Visual OS desktop click-through or visual acceptance.
