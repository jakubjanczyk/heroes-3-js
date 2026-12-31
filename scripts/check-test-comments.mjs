import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const TEST_FILES = ['*.test.js', '*.spec.js']
const STRING_PATTERN = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g
const COMMENT_PATTERN = /(?:^|\s)(?:\/\/|\/\*).*/
const WHY =
  'Test files hold no comments: say it in the test name, a named constant, a helper or a builder value (AGENTS.md).'

function git(...args) {
  const { status, stdout, stderr } = spawnSync('git', args, {
    encoding: 'utf8',
    maxBuffer: Number.POSITIVE_INFINITY
  })
  return { ok: status === 0, stdout, stderr }
}

function gitOrFail(...args) {
  const { ok, stdout, stderr } = git(...args)
  if (!ok) {
    console.error(`git ${args[0]} failed: ${stderr}`)
    process.exit(1)
  }
  return stdout
}

function baseCommit() {
  if (process.env.LINT_BASE) {
    return gitOrFail('rev-parse', '--verify', `${process.env.LINT_BASE}^{commit}`).trim()
  }
  const { ok, stdout } = git('merge-base', 'origin/main', 'HEAD')
  return ok ? stdout.trim() : null
}

function commentIn(line) {
  const comment = line.replace(STRING_PATTERN, "''").match(COMMENT_PATTERN)?.[0].trim()
  return comment?.startsWith('// @vitest-environment') ? undefined : comment
}

function changedLines(base) {
  const diff = gitOrFail(
    'diff',
    '--unified=0',
    '--no-color',
    '--no-ext-diff',
    '--src-prefix=a/',
    '--dst-prefix=b/',
    base,
    '--',
    ...TEST_FILES
  )
  const added = []
  const removed = []
  let file = ''
  let lineNumber = 0
  let isInHunk = false

  for (const line of diff.split('\n')) {
    const hunk = line.match(/^@@ .*\+(\d+)/)
    if (hunk) {
      lineNumber = Number(hunk[1])
      isInHunk = true
    } else if (line.startsWith('diff ')) {
      isInHunk = false
    } else if (!isInHunk && line.startsWith('+++ b/')) {
      file = line.slice('+++ b/'.length).trimEnd()
    } else if (isInHunk && line.startsWith('+')) {
      added.push({ file, lineNumber, text: line.slice(1) })
      lineNumber += 1
    } else if (isInHunk && line.startsWith('-')) {
      removed.push(line.slice(1))
    }
  }

  return { added, removed }
}

function untrackedLines() {
  return gitOrFail('ls-files', '-z', '--others', '--exclude-standard', '--', ...TEST_FILES)
    .split('\0')
    .filter(Boolean)
    .flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .map((text, index) => ({ file, lineNumber: index + 1, text }))
    )
}

function newComments(base) {
  const { added, removed } = changedLines(base)
  const movable = removed.map(commentIn).filter(Boolean)

  return [...added, ...untrackedLines()].filter(({ text }) => {
    const comment = commentIn(text)
    const movedFrom = movable.indexOf(comment)
    if (movedFrom >= 0) {
      movable.splice(movedFrom, 1)
      return false
    }
    return Boolean(comment)
  })
}

const base = baseCommit()
if (base === null) {
  console.error('Check for new comments in test files skipped: no common commit with origin/main.')
  process.exit(0)
}

const problems = newComments(base)
if (problems.length > 0) {
  console.error(
    problems
      .map(({ file, lineNumber, text }) => `${file}:${lineNumber}: ${WHY}\n  ${text.trim()}`)
      .join('\n')
  )
  process.exit(1)
}
