import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const { stop_hook_active: alreadyBlocked } = JSON.parse(readFileSync(0, 'utf8'))
const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd()
const run = (command, args) => spawnSync(command, args, { cwd: root, encoding: 'utf8' })

function changedCode() {
  const uncommitted = run('git', ['status', '--porcelain', '--untracked-files=all']).stdout
  const pushed = run('git', ['rev-parse', '--verify', '--quiet', '@{upstream}']).status === 0
  const base = pushed ? '@{upstream}' : 'origin/main'
  const unpushed = run('git', ['diff', '--name-only', `${base}...HEAD`]).stdout
  return `${uncommitted}${unpushed}`
    .split('\n')
    .some((line) => /\.(js|mjs|json|css|html)"?$/.test(line))
}

// A second block in a row could loop on a failure the agent has already explained to the user.
if (alreadyBlocked || !existsSync(path.join(root, 'node_modules')) || !changedCode()) {
  process.exit(0)
}

const checks = [
  ['npm', ['run', '--silent', 'lint']],
  ['npx', ['vitest', 'run', '--project', 'unit', '--reporter=dot']]
]
for (const [command, args] of checks) {
  const { status, stdout, stderr } = run(command, args)
  if (status !== 0) {
    process.stderr.write(
      `"${command} ${args.join(' ')}" fails. Fix it before finishing. If you are stopping on purpose with a red test (scenarios waiting for approval, say), tell the user which test is red and why.\n${`${stdout}${stderr}`.slice(-6000)}`
    )
    process.exit(2)
  }
}
