import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = join(dirname(fileURLToPath(import.meta.url)), 'task-record.mjs')

function run(root, args, expected = 0) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' })
  assert.equal(result.status, expected, `${result.stdout}\n${result.stderr}`)
  return result
}

function repository() {
  const root = mkdtempSync(join(tmpdir(), 'task-record-test-'))
  execFileSync('git', ['init', '-b', 'main'], { cwd: root })
  execFileSync('git', ['config', 'user.name', 'Task Test'], { cwd: root })
  execFileSync('git', ['config', 'user.email', 'task@example.invalid'], { cwd: root })
  execFileSync('git', ['remote', 'add', 'origin', 'https://github.com/example/repository.git'], { cwd: root })
  writeFileSync(join(root, '.gitignore'), '.task-state/\n', 'utf8')
  writeFileSync(join(root, 'README.md'), '# Test\n', 'utf8')
  execFileSync('git', ['add', '.'], { cwd: root })
  execFileSync('git', ['commit', '-m', 'initial'], { cwd: root })
  return root
}

test('records checks, notes, changes, and validates exact coverage', () => {
  const root = repository()
  try {
    const baseline = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
    run(root, ['start', '--id', 'TASK-2026-08-24-example', '--title', 'Example', '--goal', 'Verify automation'])
    run(root, ['start', '--id', 'TASK-2026-08-24-second', '--title', 'Second', '--goal', 'Must fail'], 1)
    run(root, ['check', '--name', 'Node check', '--', 'node', '--version'])
    run(root, ['note', '--kind', 'known-issue', '--name', 'Example issue', '--detail', 'Explicitly retained'])
    writeFileSync(join(root, 'feature.txt'), 'feature\n', 'utf8')
    run(root, ['validate', '--base', baseline], 1)
    run(root, ['finish', '--summary', 'Generated a governed record'])
    run(root, ['validate', '--all'])
    run(root, ['validate', '--base', baseline])
    const manifest = JSON.parse(readFileSync(join(root, 'docs', 'task-records', '2026-08', 'TASK-2026-08-24-example', 'manifest.json'), 'utf8'))
    assert.deepEqual(manifest.changes.files, ['feature.txt'])
    assert.equal(manifest.evidence[0].state, 'PASS')
    assert.equal(manifest.status, 'completed_with_exceptions')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('rejects dirty starts and private data in generated notes', () => {
  const root = repository()
  try {
    writeFileSync(join(root, 'dirty.txt'), 'dirty\n', 'utf8')
    run(root, ['start', '--id', 'TASK-2026-08-24-dirty', '--title', 'Dirty', '--goal', 'Must fail'], 1)
    rmSync(join(root, 'dirty.txt'))
    run(root, ['start', '--id', 'TASK-2026-08-24-private', '--title', 'Private', '--goal', 'Check privacy'])
    run(root, ['note', '--kind', 'decision', '--name', 'Path', '--detail', 'C:\\Users\\Example\\secret'], 1)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
