#!/usr/bin/env node

import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'

const ID_PATTERN = /^TASK-(\d{4})-(\d{2})-(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*$/
const SCHEMA_V1 = 'repository-task-record/v1'
const SCHEMA_V2 = 'repository-task-record/v2'
const EVIDENCE_STATES = new Set(['PASS', 'FAIL'])
const NOTE_KINDS = new Set(['known-issue', 'not-verified', 'decision', 'boundary'])
const PRIVATE_PATTERNS = [
  /[A-Za-z]:[\\/]Users[\\/][^\\/\s]+/i,
  /\/Users\/[^/\s]+/,
  /\/home\/[^/\s]+/,
  /\.codex-remote-attachments/i,
  /\bsk-[A-Za-z0-9_-]{12,}\b/,
  /\bbearer\s+[A-Za-z0-9._-]{12,}/i
]

function fail(message, code = 1) {
  console.error(`TASK_RECORD_ERROR=${message}`)
  process.exit(code)
}

function git(root, args, options = {}) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options }).trim()
}

function gitBuffer(root, args) {
  return execFileSync('git', args, { cwd: root, encoding: 'buffer', stdio: ['ignore', 'pipe', 'pipe'] })
}

function repoRoot() {
  return git(process.cwd(), ['rev-parse', '--show-toplevel'])
}

function parse(argv) {
  const separator = argv.indexOf('--')
  const optionTokens = separator >= 0 ? argv.slice(0, separator) : argv
  const command = separator >= 0 ? argv.slice(separator + 1) : []
  const options = {}
  for (let index = 0; index < optionTokens.length; index += 1) {
    const token = optionTokens[index]
    if (!token.startsWith('--')) fail(`unexpected argument ${token}`)
    const key = token.slice(2)
    const next = optionTokens[index + 1]
    if (!next || next.startsWith('--')) options[key] = true
    else { options[key] = next; index += 1 }
  }
  return { options, command }
}

function required(options, key) {
  const value = options[key]
  if (typeof value !== 'string' || !value.trim()) fail(`--${key} is required`)
  return value.trim()
}

function statePaths(root) {
  const stateRoot = join(root, '.task-state')
  return { stateRoot, active: join(stateRoot, 'active.json'), logs: join(stateRoot, 'logs'), completed: join(stateRoot, 'completed') }
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
}

function repositoryName(root) {
  const origin = git(root, ['remote', 'get-url', 'origin'])
  const match = origin.match(/github\.com[/:]([^/]+\/[^/.]+)(?:\.git)?$/i)
  return match ? match[1] : basename(root)
}

function activeState(root) {
  const paths = statePaths(root)
  if (!existsSync(paths.active)) fail('no active task; run task:start first')
  return { paths, state: readJson(paths.active) }
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex')
}

function nulList(buffer) {
  return buffer.toString('utf8').split('\0').filter(Boolean).map((item) => item.replaceAll('\\', '/'))
}

function changedFiles(root, baseline) {
  const files = new Set()
  const commands = [
    ['diff', '--name-only', '-z', `${baseline}..HEAD`],
    ['diff', '--name-only', '-z'],
    ['diff', '--cached', '--name-only', '-z'],
    ['ls-files', '--others', '--exclude-standard', '-z']
  ]
  for (const args of commands) for (const file of nulList(gitBuffer(root, args))) files.add(file)
  return [...files]
    .filter((file) => !file.startsWith('.task-state/'))
    .sort()
}

function commitsSince(root, baseline) {
  const shas = git(root, ['rev-list', '--reverse', `${baseline}..HEAD`])
  if (!shas) return []
  return shas.split(/\r?\n/).map((sha) => ({ sha, subject: git(root, ['show', '-s', '--format=%s', sha]) }))
}

function stringValues(value) {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(stringValues)
  if (value && typeof value === 'object') return Object.values(value).flatMap(stringValues)
  return []
}

function assertPublic(value, label) {
  for (const text of stringValues(value)) {
    for (const pattern of PRIVATE_PATTERNS) if (pattern.test(text)) throw new Error(`${label} contains private or credential-like data (${pattern})`)
  }
}

function taskDirectory(root, taskId) {
  const match = taskId.match(ID_PATTERN)
  if (!match) throw new Error(`invalid task id: ${taskId}`)
  return join(root, 'docs', 'task-records', `${match[1]}-${match[2]}`, taskId)
}

function renderRecord(manifest) {
  const rows = manifest.evidence.length
    ? manifest.evidence.map((item) => `| ${item.name} | ${item.state} | \`${item.command}\` |`).join('\n')
    : '| No executed checks | NOT_VERIFIED | — |'
  const list = (items) => items.length ? items.map((item) => `- **${item.name}:** ${item.detail}`).join('\n') : '- None recorded.'
  return `# ${manifest.task_id}: ${manifest.title}\n\n## Goal\n\n${manifest.goal}\n\n## Outcome\n\n${manifest.summary}\n\nStatus: \`${manifest.status}\`\n\n## Changes\n\n${manifest.changes.files.map((file) => `- \`${file}\``).join('\n') || '- No repository files changed.'}\n\n## Executed evidence\n\n| Check | State | Command |\n| --- | --- | --- |\n${rows}\n\n## Known issues\n\n${list(manifest.known_issues)}\n\n## Not verified\n\n${list(manifest.not_verified)}\n\n## Decisions\n\n${list(manifest.decisions)}\n\n## Asset boundaries\n\n${list(manifest.boundaries)}\n`
}

function validateV2(root, manifest, path) {
  const requiredKeys = ['task_id', 'title', 'goal', 'summary', 'status', 'started_at', 'finished_at', 'repository', 'branch', 'baseline_before', 'changes', 'commits', 'evidence', 'known_issues', 'not_verified', 'decisions', 'boundaries']
  for (const key of requiredKeys) if (!(key in manifest)) throw new Error(`${path}: missing ${key}`)
  if (!ID_PATTERN.test(manifest.task_id)) throw new Error(`${path}: invalid task_id`)
  if (!['completed', 'completed_with_exceptions', 'failed'].includes(manifest.status)) throw new Error(`${path}: invalid status`)
  if (!/^[0-9a-f]{40}$/.test(manifest.baseline_before)) throw new Error(`${path}: invalid baseline_before`)
  if (!Array.isArray(manifest.changes?.files)) throw new Error(`${path}: changes.files must be an array`)
  for (const file of manifest.changes.files) {
    if (file.includes('\\') || file.startsWith('/') || /^[A-Za-z]:/.test(file) || file.startsWith('.task-state/') || file.startsWith('docs/task-records/')) throw new Error(`${path}: invalid changed path ${file}`)
  }
  for (const evidence of manifest.evidence) {
    if (!EVIDENCE_STATES.has(evidence.state)) throw new Error(`${path}: invalid evidence state`)
    if (evidence.state === 'PASS' && evidence.exit_code !== 0) throw new Error(`${path}: PASS evidence has nonzero exit code`)
    if (evidence.state === 'FAIL' && evidence.exit_code === 0) throw new Error(`${path}: FAIL evidence has zero exit code`)
  }
  for (const commit of manifest.commits) {
    if (!/^[0-9a-f]{40}$/.test(commit.sha)) throw new Error(`${path}: invalid commit sha`)
    git(root, ['cat-file', '-e', `${commit.sha}^{commit}`])
  }
  const expected = taskDirectory(root, manifest.task_id)
  if (resolve(dirname(path)) !== resolve(expected)) throw new Error(`${path}: directory does not match task_id`)
  assertPublic(manifest, path)
}

function manifestPaths(root) {
  const base = join(root, 'docs', 'task-records')
  if (!existsSync(base)) return []
  const found = []
  const visit = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) visit(path)
      else if (entry.name === 'manifest.json') found.push(path)
    }
  }
  visit(base)
  return found
}

function validateAll(root) {
  let count = 0
  for (const path of manifestPaths(root)) {
    const manifest = readJson(path)
    if (manifest.schema === SCHEMA_V2) validateV2(root, manifest, path)
    else if (manifest.schema !== SCHEMA_V1) throw new Error(`${path}: unsupported schema ${manifest.schema}`)
    assertPublic(manifest, path)
    count += 1
  }
  return count
}

function commandStart(root, options) {
  const id = required(options, 'id')
  if (!ID_PATTERN.test(id)) fail('task id must match TASK-YYYY-MM-DD-lowercase-slug')
  const paths = statePaths(root)
  if (existsSync(paths.active)) fail('another task is already active')
  const status = git(root, ['status', '--porcelain=v1', '--untracked-files=all'])
  if (status && !options['allow-dirty']) fail('worktree is dirty; finish or isolate existing work first')
  const state = {
    schema: 'repository-task-state/v2', task_id: id, title: required(options, 'title'), goal: required(options, 'goal'),
    started_at: new Date().toISOString(), repository: repositoryName(root), branch: git(root, ['branch', '--show-current']),
    baseline_before: git(root, ['rev-parse', 'HEAD']), initial_status: status ? status.split(/\r?\n/) : [], checks: [], notes: []
  }
  assertPublic(state, 'task state')
  writeJson(paths.active, state)
  console.log(`TASK_STARTED=${id}`)
  console.log(`BASELINE=${state.baseline_before}`)
}

function commandCheck(root, options, command) {
  if (!command.length) fail('task:check requires a command after --')
  const { paths, state } = activeState(root)
  const name = required(options, 'name')
  const startedAt = new Date().toISOString()
  const result = spawnSync(command[0], command.slice(1), { cwd: options.cwd ? resolve(root, options.cwd) : root, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 64 * 1024 * 1024 })
  if (result.stdout) process.stdout.write(result.stdout)
  if (result.stderr) process.stderr.write(result.stderr)
  const combined = `${result.stdout || ''}${result.stderr || ''}`
  const logDirectory = join(paths.logs, state.task_id)
  mkdirSync(logDirectory, { recursive: true })
  const logName = `${String(state.checks.length + 1).padStart(2, '0')}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'check'}.log`
  writeFileSync(join(logDirectory, logName), combined, 'utf8')
  const exitCode = Number.isInteger(result.status) ? result.status : 1
  state.checks.push({ name, state: exitCode === 0 ? 'PASS' : 'FAIL', command: command.join(' '), cwd: options.cwd || '.', exit_code: exitCode, started_at: startedAt, finished_at: new Date().toISOString(), log_sha256: sha256(combined) })
  writeJson(paths.active, state)
  console.log(`TASK_CHECK=${name} STATE=${exitCode === 0 ? 'PASS' : 'FAIL'}`)
  process.exit(exitCode)
}

function commandNote(root, options) {
  const { paths, state } = activeState(root)
  const kind = required(options, 'kind')
  if (!NOTE_KINDS.has(kind)) fail(`--kind must be one of ${[...NOTE_KINDS].join(', ')}`)
  const note = { kind, name: required(options, 'name'), detail: required(options, 'detail'), recorded_at: new Date().toISOString() }
  assertPublic(note, 'task note')
  state.notes.push(note)
  writeJson(paths.active, state)
  console.log(`TASK_NOTE=${kind}`)
}

function commandFinish(root, options) {
  const { paths, state } = activeState(root)
  const files = changedFiles(root, state.baseline_before).filter((file) => !file.startsWith('docs/task-records/'))
  const commits = commitsSince(root, state.baseline_before)
  if (!files.length && !commits.length && !options['allow-no-change']) fail('task has no repository changes')
  const byKind = (kind) => state.notes.filter((note) => note.kind === kind).map(({ name, detail, recorded_at }) => ({ name, detail, recorded_at }))
  const latestChecks = new Map()
  for (const check of state.checks) latestChecks.set(check.name, check)
  const failed = [...latestChecks.values()].some((check) => check.state === 'FAIL')
  const exceptions = byKind('known-issue').length || byKind('not-verified').length
  const manifest = {
    schema: SCHEMA_V2, task_id: state.task_id, title: state.title, goal: state.goal, summary: required(options, 'summary'),
    status: failed ? 'failed' : exceptions ? 'completed_with_exceptions' : 'completed', started_at: state.started_at,
    finished_at: new Date().toISOString(), repository: state.repository, branch: state.branch, baseline_before: state.baseline_before,
    changes: { files }, commits, evidence: state.checks, known_issues: byKind('known-issue'), not_verified: byKind('not-verified'),
    decisions: byKind('decision'), boundaries: byKind('boundary')
  }
  assertPublic(manifest, 'generated manifest')
  const directory = taskDirectory(root, state.task_id)
  if (existsSync(directory)) fail(`task record already exists: ${relative(root, directory)}`)
  writeJson(join(directory, 'manifest.json'), manifest)
  writeFileSync(join(directory, 'record.md'), renderRecord(manifest), 'utf8')
  mkdirSync(paths.completed, { recursive: true })
  renameSync(paths.active, join(paths.completed, `${state.task_id}.json`))
  console.log(`TASK_FINISHED=${state.task_id}`)
  console.log(`TASK_RECORD=${relative(root, directory).split(sep).join('/')}`)
}

function commandValidate(root, options) {
  const count = validateAll(root)
  if (options.base) {
    git(root, ['cat-file', '-e', `${options.base}^{commit}`])
    const changed = changedFiles(root, options.base)
    const nonRecord = changed.filter((file) => !file.startsWith('docs/task-records/'))
    if (nonRecord.length) {
      const actual = new Set(nonRecord)
      const candidates = manifestPaths(root).filter((path) => {
        const relativePath = relative(root, path).split(sep).join('/')
        return changed.includes(relativePath)
      }).map(readJson).filter((manifest) => manifest.schema === SCHEMA_V2)
      if (!candidates.length) throw new Error('non-record changes require a new or updated V2 Task Record')
      const covered = new Set(candidates.flatMap((manifest) => manifest.changes.files))
      const missing = [...actual].filter((file) => !covered.has(file))
      const stale = [...covered].filter((file) => !actual.has(file))
      if (missing.length) throw new Error(`Task Record does not cover changed files: ${missing.join(', ')}`)
      if (stale.length) throw new Error(`Task Record claims unchanged files: ${stale.join(', ')}`)
    }
  }
  console.log(`TASK_RECORD_VALIDATE=PASS MANIFESTS=${count}`)
}

const [subcommand, ...argv] = process.argv.slice(2)
if (!subcommand) fail('expected start, check, note, finish, or validate')
const root = repoRoot()
const { options, command } = parse(argv)
try {
  if (subcommand === 'start') commandStart(root, options)
  else if (subcommand === 'check') commandCheck(root, options, command)
  else if (subcommand === 'note') commandNote(root, options)
  else if (subcommand === 'finish') commandFinish(root, options)
  else if (subcommand === 'validate') commandValidate(root, options)
  else fail(`unknown command ${subcommand}`)
} catch (error) {
  fail(error instanceof Error ? error.message : String(error))
}
