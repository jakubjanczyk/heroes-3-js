import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, test } from 'vitest'

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'check-test-comments.mjs')
const repos = []

afterEach(() => {
  for (const dir of repos.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

function writeFiles(dir, files) {
  for (const [name, lines] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true })
    writeFileSync(path.join(dir, name), `${lines.join('\n')}\n`)
  }
}

function git(dir, ...args) {
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], {
    cwd: dir,
    stdio: 'pipe'
  })
}

function commitAll(dir) {
  git(dir, 'add', '.')
  git(dir, '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'change')
}

function aRepoWithMain(files = { 'readme.md': ['A game'] }) {
  const dir = mkdtempSync(path.join(tmpdir(), 'test-comments-'))
  repos.push(dir)
  git(dir, 'init', '-q')
  writeFiles(dir, files)
  commitAll(dir)
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD')
  return dir
}

function check(dir, { base } = {}) {
  const { LINT_BASE, ...env } = process.env
  return spawnSync(process.execPath, [script], {
    cwd: dir,
    encoding: 'utf8',
    env: base ? { ...env, LINT_BASE: base } : env
  })
}

describe('comments in test files', () => {
  test.each([
    ['a line of its own', '// The hero walks 3 tiles.'],
    ['the end of a line', 'const days = 3 // a week is 7'],
    ['a block', '/* The hero walks 3 tiles. */']
  ])('a new comment on %s fails, naming the file and line', (_place, line) => {
    const dir = aRepoWithMain({ 'hero.test.js': ['const hero = 1'] })
    writeFiles(dir, { 'hero.test.js': ['const hero = 1', line] })

    const { status, stderr } = check(dir)

    expect(status).toBe(1)
    expect(stderr).toContain('hero.test.js:2:')
  })

  test('a comment in a new file fails before the file is added to git', () => {
    const dir = aRepoWithMain()
    writeFiles(dir, { 'tests/browser/map.spec.js': ['// Taps the map.'] })

    const { status, stderr } = check(dir)

    expect(status).toBe(1)
    expect(stderr).toContain('tests/browser/map.spec.js:1:')
  })

  test('a comment committed on the branch fails', () => {
    const dir = aRepoWithMain()
    writeFiles(dir, { 'hero.test.js': ['// The hero.'] })
    commitAll(dir)

    expect(check(dir).status).toBe(1)
  })

  test('a comment main already has passes, also when it moves', () => {
    const dir = aRepoWithMain({ 'hero.test.js': ['// The hero.', 'const hero = 1'] })
    writeFiles(dir, { 'hero.test.js': ['const hero = 1', 'const town = 2', '  // The hero.'] })

    expect(check(dir).status).toBe(0)
  })

  test.each([
    ['the test environment', '// @vitest-environment jsdom'],
    ['a string holding slashes', "const text = 'a // b'"],
    ['an address', "const url = 'http://localhost'"]
  ])('%s passes', (_what, line) => {
    const dir = aRepoWithMain()
    writeFiles(dir, { 'hero.test.js': [line] })

    expect(check(dir).status).toBe(0)
  })

  test('a comment in a source file passes', () => {
    const dir = aRepoWithMain()
    writeFiles(dir, { 'hero.js': ['// Rounded down, so 1 is lost.'] })

    expect(check(dir).status).toBe(0)
  })

  test('LINT_BASE replaces origin/main', () => {
    const dir = aRepoWithMain()
    writeFiles(dir, { 'hero.test.js': ['// The hero.'] })
    commitAll(dir)

    expect(check(dir, { base: 'HEAD' }).status).toBe(0)
    expect(check(dir, { base: 'HEAD^1' }).status).toBe(1)
  })

  test('a LINT_BASE that does not exist fails rather than checking nothing', () => {
    expect(check(aRepoWithMain(), { base: 'no-such-commit' }).status).toBe(1)
  })

  test('a clone without origin/main says the check was skipped', () => {
    const dir = aRepoWithMain()
    git(dir, 'update-ref', '-d', 'refs/remotes/origin/main')

    const { status, stderr } = check(dir)

    expect(status).toBe(0)
    expect(stderr).toContain('skipped')
  })
})
