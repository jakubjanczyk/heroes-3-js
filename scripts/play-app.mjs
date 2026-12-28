import { createMap } from '../engine/map.js'

export const VIEWPORTS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: {
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2
  }
}

export const SHOT_MONSTER_ID = 'monster-shot'

// Calls back with every error the page reports: an uncaught exception, a console error or a file
// that failed to load.
export function watchForPageErrors(page, onError) {
  page.on('pageerror', (error) => onError(`page error: ${error.stack ?? error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') {
      onError(`console error: ${message.text()} (${message.location().url})`)
    }
  })
}

// Opens the game, on the scenario given or else the demo map, and waits until the map shows.
export async function openGame(page, url, scenario = null) {
  if (scenario) {
    await page.route('**/scenarios/scenario.json', (route) => route.fulfill({ json: scenario }))
  }
  await page.goto(url)
  await page.locator('.terrain-tile').first().waitFor()
}

function createBattleHelpers(page, { isTouch, scenario, walkTo }) {
  const battle = () => page.getByRole('dialog', { name: 'Battle' })
  const battlefield = () => battle().getByRole('grid', { name: 'Battlefield' })
  const book = () => page.getByRole('dialog', { name: 'Spell book' })

  // Rows and columns are counted as in the behavior tests: row 1 at the top, column 1 on the
  // attacker's side.
  const hex = (row, column) =>
    battlefield()
      .locator(`[role="row"][aria-rowindex="${row}"]`)
      .locator(`[role="gridcell"][aria-colindex="${column + 1}"]`)
  const stackHex = (name) =>
    battlefield()
      .getByRole('gridcell')
      .filter({ has: page.getByRole('img', { name, exact: true }) })
      .first()

  // The hex takes the pointer, not the stack drawn on it, and a hex out of reach is
  // aria-disabled though the game still takes the click (to cast or shoot), hence force.
  const press = (locator) =>
    isTouch ? locator.tap({ force: true }) : locator.click({ force: true })
  const clickHex = (row, column) => press(hex(row, column))
  const clickStack = (name) => press(stackHex(name))

  async function startBattle(monsterId = SHOT_MONSTER_ID) {
    const monster = scenario?.entities.find(({ id }) => id === monsterId)
    if (!monster) throw new Error(`No ${monsterId} on the map: use withMonsterNextToHero`)
    await walkTo(monster.tile.x, monster.tile.y)
    await battlefield().waitFor()
    await page.waitForTimeout(500)
  }

  // Opens the battle's spell book, turns pages until the spell shows and casts it on a stack
  // (by its name, "Skeletons") or a hex ({ row, column }). The hero needs the spell points.
  async function castSpell(name, { on } = {}) {
    await press(battle().getByRole('button', { name: 'Cast spell' }))
    await book().waitFor()
    const spell = book().getByRole('button', { name, exact: true })
    for (let turned = 0; (await spell.count()) === 0; turned += 1) {
      if (turned > 10) throw new Error(`"${name}" isn't in the hero's spell book`)
      await press(book().getByRole('button', { name: 'Next page', exact: true }))
    }
    await press(spell)
    if (typeof on === 'string') await clickStack(on)
    else if (on) await clickHex(on.row, on.column)
    await page.waitForTimeout(500)
  }

  return { battle, hex, stackHex, clickHex, clickStack, startBattle, castSpell }
}

// Where the tile's centre is on the screen, and what a click there would hit when not the map.
// Large maps group terrain into rectangles, so a tile may have no element of its own.
const placeOfTile = ({ layer, left, top, tileWidth, tileHeight }) =>
  layer.evaluate(
    (element, tile) => {
      const box = element.getBoundingClientRect()
      const map = element.closest('.viewport')
      const view = map.getBoundingClientRect()
      const width = (tile.tileWidth * box.width) / element.offsetWidth
      const height = (tile.tileHeight * box.height) / element.offsetHeight
      const x = box.x + (tile.left + 0.5) * width
      const y = box.y + (tile.top + 0.5) * height
      const hit = document.elementFromPoint(x, y)
      return {
        x,
        y,
        left: x < view.left + width,
        right: x > view.right - width,
        up: y < view.top + height,
        down: y > view.bottom - height,
        coveredBy: map.contains(hit) ? null : (hit?.outerHTML.slice(0, 120) ?? 'nothing')
      }
    },
    { left, top, tileWidth, tileHeight }
  )

const arrowKeysToward = ({ left, right, up, down }) =>
  Object.entries({ ArrowLeft: left, ArrowRight: right, ArrowUp: up, ArrowDown: down })
    .filter(([, needed]) => needed)
    .map(([key]) => key)

// Scrolls the map with the arrow keys until the tile can be clicked. A tile at the map's edge stays
// at the edge of the screen, so it stops once a key press no longer moves the tile.
async function scrollToTile(page, tile) {
  let place = await placeOfTile(tile)
  for (let presses = 0; presses < 500; presses += 1) {
    const before = place
    for (const key of arrowKeysToward(place)) await page.keyboard.press(key)
    await page.waitForTimeout(20)
    place = await placeOfTile(tile)
    if (place.x === before.x && place.y === before.y) break
  }
  if (place.coveredBy) throw new Error(`A click on the tile would hit ${place.coveredBy}`)
  return place
}

export function createPlayer(page, { isTouch, scenario = null }) {
  const { tileWidth, tileHeight } = createMap(scenario?.terrain ?? {})
  const layer = page.locator('.terrain-layer')
  const tile = (x, y) => page.locator(`.terrain-tile[data-x="${x}"][data-y="${y}"]`)

  // The mouse or finger lands on the layer drawn above the tiles, so the click goes to the place on
  // the screen, not to the tile's element: a map that ignores real clicks must not pass here.
  async function clickTile(x, y) {
    const place = await scrollToTile(page, { layer, left: x, top: y, tileWidth, tileHeight })
    if (isTouch) await page.touchscreen.tap(place.x, place.y)
    else await page.mouse.click(place.x, place.y)
  }

  const dialog = () => page.getByRole('dialog').last()

  const heroTile = (heroId) =>
    page.evaluate((heroId) => {
      const hero = document.querySelector(`.entity--hero[data-entity-id="${heroId}"]`)
      return hero ? `${hero.dataset.tileX},${hero.dataset.tileY}` : null
    }, heroId)

  // Done once a dialog opens or the hero has stood still for a second: a pickup, a monster or a
  // blocked step stops the hero before the clicked tile.
  async function walkTo(x, y, heroId = 'hero-1') {
    await clickTile(x, y)
    await clickTile(x, y)
    let lastTile = await heroTile(heroId)
    let stillFor = 0
    for (let waited = 0; waited < 60_000 && stillFor < 1000; waited += 250) {
      await page.waitForTimeout(250)
      if ((await page.getByRole('dialog').count()) > 0) break
      const tileNow = await heroTile(heroId)
      stillFor = tileNow === lastTile ? stillFor + 250 : 0
      lastTile = tileNow
    }
    return lastTile
  }

  return {
    tile,
    clickTile,
    dialog,
    heroTile,
    walkTo,
    ...createBattleHelpers(page, { isTouch, scenario, walkTo })
  }
}
