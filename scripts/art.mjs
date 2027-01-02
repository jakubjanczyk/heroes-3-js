import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { creatures } from '../app/heroes/presentation/creatures/index.js'
import { checkArt, plots, props } from './art/art-check.mjs'
import { castleDrawing, detailedLayer, layer } from './art/compile.mjs'
import { template, textSource } from './art/source.mjs'
import { packDrawing, readDrawing } from './art/stops.mjs'
import { drawing, isMapUnitPiece, unit } from './art/units/compile.mjs'
import { decode } from './art/units/sheet.mjs'

const help = `npm run art -- check
npm run art -- init ID DIRECTORY
npm run art -- preview ID FILE [--detailed]
npm run art -- build ID FILE [--detailed]

Use a monster ID, a Castle layer, or MINE, MILL, SAILS, MAP_LIGHTHOUSE, MAP_SHIPYARD, LEAN_TO, PANDORAS_BOX, SWAN_POND, GRASS_1 to GRASS_4, GRASS_RIDGE_A to GRASS_RIDGE_F, GRASS_WEAR, FIRE, COURT, HALL_1 to HALL_4 or FORT_1 to FORT_3.
Try "npm run art -- init FIRE ../art" for a working text drawing.
See docs/notes/asset-workshop.md for style, source formats and examples.`
const catalog = 'app/heroes/presentation/creatures/index.js'
const monsters = JSON.parse(readFileSync('game/data/monsters.json', 'utf8'))

function describe(id) {
  if (Object.hasOwn(plots, id)) {
    const [x, y, width, height] = plots[id]
    return { id, kind: 'castle', width, height, x, y }
  }
  if (Object.hasOwn(props, id)) {
    const [width, height] = props[id]
    return { id, kind: 'object', width, height }
  }
  if (!Object.hasOwn(monsters, id))
    throw Error(`Unknown asset "${id}". Check game/data/monsters.json and castle-sites.js.`)
  const { name, namePlural, abilities = [], faction, tier, shots, upgradesTo } = monsters[id]
  const current = creatures.find((c) => c.id === id)
  const movement = abilities.includes('flying') ? 'fly' : 'walk'
  const motion = current?.motion ?? (shots ? 'shoot' : movement)
  const base = Object.keys(monsters).find((key) => monsters[key].upgradesTo === id)
  return {
    id,
    kind: 'creature',
    faction,
    tier,
    base,
    upgradesTo,
    abilities,
    unit: { motion, id, name, namePlural }
  }
}

function referenceViews({ id, kind, unit, faction }) {
  if (kind === 'creature')
    return [
      `${faction} · ${unit.name} full figure in combat`,
      `${unit.name} army portrait in a town or hero army`,
      `${unit.name} recruitment, details and map`,
      `${unit.name} ${unit.motion} cycle, attack and recovery`,
      ...(unit.motion === 'fly'
        ? ['Compare the wing root at raised, pass and down against a fixed baseline']
        : [])
    ]
  if (kind === 'castle')
    return [
      'Castle town panorama at early and full development',
      `${id} isolated in construction or information view`,
      `${id} with adjacent plots, entrances and paths visible`
    ]
  return [`${id} in context at play size`, `${id} anchor and moving parts`]
}

function init(spec, dir) {
  const { id, kind } = spec
  const files = ['md', 'json'].map((ext) => join(dir, `${id}.${ext}`))
  if (files.some(existsSync))
    throw Error(
      `A draft for ${id} already exists in ${dir}. Choose another directory to keep both.`
    )
  const guide = readFileSync('docs/notes/asset-workshop.md', 'utf8')
  const brief = `# ${id} · ${kind}

\`\`\`json
${JSON.stringify(spec, null, 2)}
\`\`\`

Edit ${id}.json, then run \`npm run art -- preview ${id} "${files[1]}"\` from the repository root.

${kind === 'object' ? '' : `For a painted PNG, try \`npm run art -- preview ${id} ${id}.png --detailed\` beside the standard preview.`}

## Reference log for ${id}

${referenceViews(spec)
  .map((view) => `- [ ] ${view} — unverified`)
  .join('\n')}

Check the supplied material and project first. Ask the user for any key view you cannot verify. For each view record the source, variant, scale and two identifying features. Keep the approved silhouette and palette beside the full set while drawing.

${guide.slice(guide.indexOf('## Style guide'))}`
  mkdirSync(dir, { recursive: true })
  writeFileSync(files[0], brief, { flag: 'wx' })
  writeFileSync(files[1], `${JSON.stringify({ id, ...template(spec) }, null, 2)}\n`, { flag: 'wx' })
  console.log(files.join('\n'))
}

function compile(spec, path) {
  const { kind, id, width, height } = spec
  const json = path.endsWith('.json')
  if (!json && (!path.endsWith('.png') || kind === 'object'))
    throw Error('Use .json for text drawings or .png for a creature sheet or Castle cutout.')
  const source = json ? textSource(path, spec) : null
  if (kind === 'castle') {
    const paint = spec.detailed ? detailedLayer : layer
    const piece = json
      ? castleDrawing(id, width, height, source)
      : paint(resolve(path), id, width, height)
    return new Map([['castle', replace(readDrawing('castle'), id, [piece])]])
  }
  const core = readDrawing('units')
  if (kind === 'object') {
    const prop = drawing(id, 'prop', source, width, height)
    const packs = new Map([['units', replace(core, id, [prop])]])
    if (isMapUnitPiece(prop)) packs.set('map-units', replace(readDrawing('map-units'), id, [prop]))
    return packs
  }
  const moves = []
  const frames = []
  const sheet = json ? source : decode(readFileSync(path))
  sheet.preserveColors = spec.detailed || spec.faction !== 'CASTLE'
  unit(sheet, spec.unit, frames, moves)
  const changes = new Map([['units', replace(core, id, frames)]])
  if (moves.length) {
    changes.set('motion', replace(readDrawing('motion'), id, moves))
    changes.set(`motion/${id}`, moves)
  }
  return changes
}

function replace(parts, id, frames) {
  const at = parts.findIndex((p) => p.id === id)
  if (at < 0) return parts.concat(frames)
  const rest = parts.filter((p) => p.id !== id)
  rest.splice(at, 0, ...frames)
  return rest
}

function filesFor(spec, source) {
  const roster = [...creatures]
  const files = new Map()
  if (spec.unit && !roster.some((c) => c.id === spec.id)) {
    roster.push(spec.unit)
    const code = `export const creatures = ${JSON.stringify(roster)}\n`
    const biome = join('node_modules', '.bin', process.platform === 'win32' ? 'biome.cmd' : 'biome')
    files.set(
      catalog,
      execFileSync(biome, ['format', `--stdin-file-path=${catalog}`], { input: code })
    )
  }
  const changes = compile(spec, source)
  checkArt(roster, changes)
  for (const [name, parts] of changes)
    files.set(`app/heroes/gradients/${name}.gradients.gz`, packDrawing(parts))
  return files
}

function preview(spec) {
  mkdirSync('dist', { recursive: true })
  const root = mkdtempSync('dist/art-')
  execFileSync(process.execPath, ['scripts/build-site.mjs', root, '--music-from', '../..'])
  const base = `http://localhost:8080/${root}/`
  const page = spec.kind === 'castle' ? 'buildings.html' : 'art.html'
  writeFileSync(join(root, 'app/heroes/gradients', page), readFileSync(join('scripts/art', page)))
  let group = 'objects'
  if (/^(HALL|FORT)_/.test(spec.id)) group = 'shortcuts'
  if (spec.id.startsWith('GRASS_')) group = 'grass'
  const hash = spec.kind === 'object' ? group : spec.id
  console.log(
    `Run npm run dev:static and open ${base}app/heroes/gradients/${page}#${hash}\nGame copy: ${base}`
  )
  return root
}

function run([command, id, path, ...rest]) {
  if (!command || command === '--help') return console.log(help)
  if (command === 'check' && !id) return checkArt(creatures)
  const detailed = rest.length === 1 && rest[0] === '--detailed'
  if (detailed) rest.pop()
  if (!['init', 'build', 'preview'].includes(command) || !id || !path || rest.length)
    throw Error(help)
  const spec = describe(id.toUpperCase())
  if (detailed && (command === 'init' || !path.endsWith('.png') || spec.kind === 'object'))
    throw Error('--detailed requires a creature sheet or Castle cutout PNG for preview or build.')
  if (command === 'init') return init(spec, path)
  spec.detailed = detailed
  install(filesFor(spec, path), spec, command)
}

function install(files, spec, command) {
  const root = command === 'preview' ? preview(spec) : '.'
  for (const [name, bytes] of files) {
    const target = join(root, name)
    const before = existsSync(target) ? readFileSync(target) : Buffer.alloc(0)
    if (!before.equals(bytes)) {
      mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, bytes)
    }
    console.log(`${name}  ${before.length} → ${bytes.length} bytes`)
  }
}

try {
  run(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
