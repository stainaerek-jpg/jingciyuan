# Repository Policy V1.0

This repository uses the Asset Boundary Principle to keep durable product history without mixing software, public test evidence, private user state, and disposable runtime output.

## What belongs in Git

- BOS and Visual OS source code, schemas, migrations, tests, and documentation.
- Jingku Workbench and Learning Executor application source within the current monorepo boundary.
- ComfyUI workflow definitions, reusable scripts, portable templates, manifests, and reviewed QA evidence.
- Public synthetic fixtures, including explicitly reviewed binary fixtures.
- Durable assets whose source, license, purpose, and repository ownership have been reviewed.

## What must not enter public Git

- Current user databases, WAL/SHM files, personal plans, evidence, notes, or imported source snapshots.
- Private historical archives and disaster-recovery copies.
- Credentials, private keys, environment files, or machine-specific local configuration.
- Codex transfer attachments, package dependencies, caches, build output, releases, logs, and disposable smoke-test user data.

Git LFS is a storage mechanism, not a privacy boundary. Private user data must not be committed through either normal Git objects or LFS.

## Four data layers

| Layer | Examples | Policy |
| --- | --- | --- |
| Software | Source, migrations, tests, docs | Version in Git |
| Fixture | Synthetic parser or migration samples | Version in Git after privacy review |
| User Data | Active SQLite data, plans, evidence, snapshots | Keep in application user data and private backups |
| Historical Archive | Immutable real-world migration or recovery baseline | Keep outside the public repository with hashes and provenance |

## Ignore policy

- Broad runtime classes may be ignored: dependencies, caches, build output, releases, logs, runtime SQLite databases, WAL/SHM files, environment files, and certificates.
- Durable asset classes remain visible by default. Do not broadly ignore images, fonts, `assets/`, `fixtures/`, or `migrations/`.
- Binary fixtures require an exact reviewed exception. The current exception is `learning-executor/fixtures/migration-v1/app.sqlite`.
- New private or runtime directories require a precise path rule and a documented reason; do not use a broad wildcard merely to make `git status` clean.
- ComfyUI machine configuration is represented by `extra_model_paths.example.yaml`; the populated `extra_model_paths.yaml` is local-only.
- ComfyUI character/style reference images and their generated local manifest stay outside public Git until a human confirms ownership, consent, and publication rights. `comfyui-workflows/reference-pack/README.md` is the public dependency contract.

## Current monorepo boundary

- Root application: BOS and Visual OS.
- `jingku-workbench/`: existing business workbench application; retained without restructuring.
- `learning-executor/`: independent application retained in the monorepo while its release and data boundaries mature.
- `comfyui-workflows/`: AI production infrastructure; portable workflows and reviewed assets are versionable, while local machine configuration is not.

Physical source reorganization is outside repository-consolidation scope. Boundaries are documented before any future directory migration.

## Review checklist for new files

Before adding a new file, identify whether it is Software, Fixture, User Data, Historical Archive, Durable Asset, or Runtime Output. Unknown files remain visible and unmodified until a human confirms their class.

For fixtures and durable assets, verify provenance, privacy, license, purpose, stable naming, and whether the file can safely appear in the public repository.
