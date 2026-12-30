import { execFile, spawn } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs, promisify } from 'node:util'

import { freeTilesNextTo, loadWorld, readDemoScenario } from './demo-map.mjs'
import {
  createPlayer,
  openGame,
  SHOT_MONSTER_ID,
  VIEWPORTS,
  watchForPageErrors
} from './play-app.mjs'

// Playwright isn't a dependency of the repo: cloud sessions have it installed globally, which only
// require() finds (through NODE_PATH).
const { chromium } = createRequire(import.meta.url)('playwright')

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const usage = `Usage: node scripts/screenshot.mjs <steps.mjs> [--out dir] [--viewports desktop,phone] [--port 8181] [--video]

Exits with 1 when a step fails or the page reports an error (an uncaught exception, a console error
or a file that failed to load).

--video also records each viewport's run to <out>/<viewport>.mp4, from the moment the map shows,
and holds the page still for a second after each shot so the outcome stays on screen.

The steps module:
  // Optional: an object, or a function of the demo scenario (it may be async).
  export const scenario = (demo, { withMonsterNextToHero, freeTileNextTo }) => ({ ...demo, ... })
  export default async function ({ page, shot, viewport, tile, clickTile, walkTo, dialog,
    startBattle, battle, hex, stackHex, clickHex, clickStack, castSpell }) { ... }`

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', default: '/tmp/shots' },
    viewports: { type: 'string', default: 'desktop,phone' },
    port: { type: 'string', default: '8181' },
    video: { type: 'boolean', default: false }
  }
})

if (positionals.length !== 1) {
  console.error(usage)
  process.exit(1)
}

const stepsModule = await import(pathToFileURL(path.resolve(positionals[0])).href)
const viewportNames = options.viewports.split(',').map((name) => name.trim())
const unknownViewport = viewportNames.find((name) => !VIEWPORTS[name])
if (unknownViewport) {
  console.error(`Unknown viewport "${unknownViewport}"; use ${Object.keys(VIEWPORTS).join(', ')}`)
  process.exit(1)
}

function createScenarioHelpers(world) {
  const freeTileNextTo = (tile) => {
    const [free] = freeTilesNextTo(world, tile)
    if (!free) throw new Error(`No free tile next to (${tile.x}, ${tile.y})`)
    return free
  }

  // The demo hero starts walled in by objects, so the battle's monster is put right next to it.
  // `hero` changes the hero (army, primarySkills, spells, secondarySkills, ...).
  const withMonsterNextToHero = (demo, { type = 'SKELETON', count = 10, hero = {} } = {}) => {
    const demoHero = demo.entities.find(({ id }) => id === 'hero-1')
    const monster = {
      id: SHOT_MONSTER_ID,
      kind: 'MONSTER',
      type,
      count,
      // Any other would sometimes offer to join instead of fighting.
      disposition: 'SAVAGE',
      tile: freeTileNextTo(demoHero.tile)
    }
    return {
      ...demo,
      fogOfWar: false,
      entities: [
        ...demo.entities.map((entity) => (entity === demoHero ? { ...entity, ...hero } : entity)),
        monster
      ]
    }
  }

  return { freeTileNextTo, withMonsterNextToHero }
}

async function waitForServer(url, attempts = 50) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`The static server did not answer at ${url}`)
}

async function loadScenario() {
  if (!stepsModule.scenario) return null
  if (typeof stepsModule.scenario !== 'function') return stepsModule.scenario
  const demo = await readDemoScenario()
  return stepsModule.scenario(demo, createScenarioHelpers(await loadWorld(demo)))
}

function createHelpers(page, viewportName, scenario) {
  let shotCount = 0

  async function shot(name) {
    shotCount += 1
    const file = path.join(
      options.out,
      `${viewportName}-${String(shotCount).padStart(2, '0')}-${name}.png`
    )
    await page.screenshot({ path: file })
    console.log(file)
    if (options.video) await page.waitForTimeout(1000)
    return file
  }

  return { ...createPlayer(page, { isTouch: viewportName === 'phone', scenario }), shot }
}

// Playwright records VP8 WebM, which Safari on a phone doesn't play, so the run is re-encoded to
// H.264 MP4, without the blank page and loading screen before the map shows.
async function saveVideo(page, viewportName, mapShownAfterMs) {
  const webm = path.join(options.out, `${viewportName}.webm`)
  const mp4 = path.join(options.out, `${viewportName}.mp4`)
  await page.video().saveAs(webm)
  await page.video().delete()
  await promisify(execFile)('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-ss',
    String((mapShownAfterMs + 300) / 1000),
    '-i',
    webm,
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-vf',
    'pad=ceil(iw/2)*2:ceil(ih/2)*2',
    '-movflags',
    '+faststart',
    mp4
  ])
  await rm(webm)
  console.log(mp4)
}

const pageProblems = []

async function run(browser, baseUrl, scenario, viewportName) {
  const { viewport } = VIEWPORTS[viewportName]
  const context = await browser.newContext({
    ...VIEWPORTS[viewportName],
    ...(options.video ? { recordVideo: { dir: options.out, size: viewport } } : {})
  })
  const page = await context.newPage()
  const recordingStartedAt = Date.now()
  watchForPageErrors(page, (problem) => {
    pageProblems.push(problem)
    console.error(`[${viewportName}] ${problem}`)
  })
  await openGame(page, baseUrl, scenario)
  await page.addStyleTag({ content: '.bus-dev-panel, .fps-overlay { display: none !important; }' })
  const mapShownAfterMs = Date.now() - recordingStartedAt
  try {
    await stepsModule.default({
      page,
      viewport: viewportName,
      ...createHelpers(page, viewportName, scenario)
    })
  } catch (error) {
    const file = path.join(options.out, `${viewportName}-failed.png`)
    await page.screenshot({ path: file }).catch(() => {})
    console.error(`[${viewportName}] steps failed, the page at that moment is in ${file}`)
    throw error
  } finally {
    await context.close()
    if (options.video) await saveVideo(page, viewportName, mapShownAfterMs)
  }
}

await mkdir(options.out, { recursive: true })
const baseUrl = `http://127.0.0.1:${options.port}/`
const server = spawn(
  process.execPath,
  [path.join(repoRoot, 'scripts/static-server.mjs'), options.port],
  {
    stdio: 'ignore'
  }
)
let failed = false
try {
  await waitForServer(baseUrl)
  const scenario = await loadScenario()
  const browser = await chromium.launch()
  try {
    for (const viewportName of viewportNames) {
      await run(browser, baseUrl, scenario, viewportName)
    }
  } finally {
    await browser.close()
  }
} catch (error) {
  failed = true
  console.error(error)
} finally {
  server.kill()
}
if (pageProblems.length > 0) {
  failed = true
  console.error(`The page reported ${pageProblems.length} error(s), listed above: fix them.`)
}
process.exit(failed ? 1 : 0)
