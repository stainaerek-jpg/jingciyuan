# Task Records V1

Task Records preserve the intent, scope, evidence, asset-boundary decisions,
known issues, and Git checkpoints for repository work. Git history records what
changed; a Task Record explains why the change was made and what was actually
verified.

## Required files

Each completed task uses this layout:

```text
docs/task-records/YYYY-MM/TASK-YYYY-MM-DD-short-name/
├── record.md
└── manifest.json
```

`record.md` is the human-readable audit record. `manifest.json` is the stable,
machine-readable index for future automation and CI validation.

## Evidence states

- `PASS`: the named check was executed successfully.
- `FAIL`: the named check was executed and failed.
- `KNOWN_ISSUE`: a reproduced issue is intentionally outside the current task.
- `NOT_VERIFIED`: no evidence was collected for the claim.

Do not convert `KNOWN_ISSUE` or `NOT_VERIFIED` into `PASS`. Do not record private
filesystem paths, credentials, user data, or private archive contents.

## Git relationship

The commit containing a Task Record is its immutable Git anchor. Earlier commits
may be listed explicitly when one task is intentionally split into reviewable
batches. Remote push and release tags remain separate evidence and must not be
marked complete before they exist.

## Automation status

The V1 format is established. Automatic `task:start`, `task:finish`, and CI
validation are planned follow-up work and are not yet implemented.
