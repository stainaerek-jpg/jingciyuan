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

## Automation commands

```powershell
npm.cmd run task:start -- --id TASK-2026-08-24-example --title "Example" --goal "Describe the outcome"
npm.cmd run task:check -- --name "Root build" -- npm.cmd run build
npm.cmd run task:note -- --kind known-issue --name "Known issue" --detail "Reproduced and out of scope"
npm.cmd run task:finish -- --summary "What changed and why"
npm.cmd run task:validate -- --all
```

`task:start` requires a clean worktree by default and allows only one active
task. `task:check` derives `PASS` or `FAIL` from the real command exit code and
stores only a log hash in the public record. `task:note` is the explicit path
for `KNOWN_ISSUE`, `NOT_VERIFIED`, decisions, and asset boundaries. `task:finish`
generates V2 Markdown and JSON without committing or pushing.

Local state and full check logs live under ignored `.task-state/`. The strict CI
validator requires every non-record change to be covered by a V2 Task Record.
