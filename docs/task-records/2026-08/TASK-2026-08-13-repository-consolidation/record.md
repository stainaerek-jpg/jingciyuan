# TASK-2026-08-13 Repository Consolidation

## Outcome

Established a recoverable local Git baseline for BOS 0.7.0, Visual OS, Learning
Executor, and the Yuguangli ComfyUI workflow system. Software, synthetic
fixtures, user data, historical archives, local configuration, and private
reference assets now have explicit repository boundaries.

The baseline is committed locally. Remote push and release tagging have not been
performed and are not claimed by this record.

## Scope and constraints

- Inventory and classify before modifying repository policy.
- Preserve unknown and private files; do not use `git clean` or destructive reset.
- Do not restructure source directories or modify unrelated business logic.
- Keep real user databases and historical migration data outside public Git.
- Keep ComfyUI machine configuration and unreviewed reference images outside public Git.

## Safety checkpoint

A private checkpoint was created before the baseline commits with:

- complete Git history bundle at pre-baseline HEAD;
- binary patch for tracked modifications;
- copies of 14 modified and 138 untracked Git-visible files;
- SHA-256 manifest with zero copy mismatches.

The checkpoint is identified as `pre-baseline-2026-08-24-005949` and is stored
outside the public repository. Its private filesystem location is intentionally
not recorded here.

## Commit batches

| Commit | Scope |
| --- | --- |
| `105b8d88ad7175d162de136c359930a3282aa33e` | Repository and asset-boundary policy |
| `6a8b70fedc7ea08fdf52a1e80eab026f8040fdd2` | BOS 0.7.0 and Visual OS baseline |
| `7d287b842babb1e52905b4d3996ec61c0a759f0c` | Learning Executor and synthetic migration fixture |
| `d88cda6837df283ebd3cbcf94df0b8e6b90d8814` | Portable ComfyUI workflows and private-reference boundary |
| `cde8c50ae7bf09f3d821768da2bfede5e0284f26` | Removal of machine-specific paths from public documentation |

## Validation evidence

| Component | Evidence | State |
| --- | --- | --- |
| BOS / Visual OS | Typecheck, 37/37 tests, production build | PASS |
| BOS isolated Electron smoke | Startup, 45 tables, SQLite integrity, zero FK violations | PASS |
| Visual OS migration QA | Integrity, schema, status and record-count checks | PASS |
| Jingku Workbench | Typecheck, 9/9 tests, production build | PASS |
| Learning Executor | Typecheck, production bundle, synthetic V1 migration | PASS |
| Learning Executor full suite | 38/39 tests; fixed-date pause/resume assertion | KNOWN_ISSUE |
| ComfyUI public-boundary scan | Zero visible personal paths and zero detected credentials | PASS |
| ComfyUI reference-pack generator | Relative paths, stable source IDs, no legacy source paths | PASS |
| ComfyUI workflows and custom nodes | Three workflow JSON files and node verification | PASS |
| BOS / Visual OS manual UI click-through | No manual visual acceptance run | NOT_VERIFIED |
| ComfyUI private image publication rights | Images excluded pending human rights review | NOT_VERIFIED |

## Asset-boundary decisions

- Learning Executor migration tests use a synthetic public fixture.
- The historical Learning Executor database remains in Private Backup.
- Runtime SQLite/WAL/SHM, smoke data, Codex attachments, and local environment files remain ignored.
- ComfyUI publishes `extra_model_paths.example.yaml`; the populated configuration remains local.
- ComfyUI reference images and their local manifest remain private permanent assets.
- Git LFS is not used as a privacy boundary.

## Known issues and next gate

- The Learning Executor pause/resume test depends on fixed August 2026 dates and remains a separate test-design issue.
- Manual BOS / Visual OS UI acceptance remains unverified.
- Phase 5 must verify the target remote, push the branch, create the approved release tag, and confirm the remote references before remote synchronization can be marked complete.
