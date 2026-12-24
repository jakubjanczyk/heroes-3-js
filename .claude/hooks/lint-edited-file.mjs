import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const { tool_input: input = {} } = JSON.parse(readFileSync(0, 'utf8'))
const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd()
const biome = path.join(root, 'node_modules/.bin/biome')
const file = path.resolve(root, input.file_path ?? '')
const isInRepo = file.startsWith(`${root}${path.sep}`)

if (isInRepo && /\.(js|mjs|json|css)$/.test(file) && existsSync(file) && existsSync(biome)) {
  const { status, stdout, stderr } = spawnSync(
    biome,
    ['check', '--no-errors-on-unmatched', '--colors=off', file],
    { cwd: root, encoding: 'utf8' }
  )
  if (status !== 0) {
    process.stderr.write(
      `Biome found problems in the file you just edited. Fix them; "npm run lint:fix" does the formatting.\n${stdout}${stderr}`
    )
    process.exit(2)
  }
}
