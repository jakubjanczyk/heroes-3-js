// Starting the app in a behavior test, and waiting for it: the page, the faked game data and
// the event log a reload replays.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { fireEvent } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { expect, vi } from 'vitest'

import { bootApp } from '../../app/boot-app.js'
import { aScenario, WALKER, WALKER_DEFINITION } from './builders.js'

const INDEX_HTML_PATH = join(import.meta.dirname, '../../index.html')
const appBodyHtml = readFileSync(INDEX_HTML_PATH, 'utf8')
  .match(/<body>([\s\S]*)<\/body>/)[1]
  .replace(/<script[\s\S]*?<\/script>/g, '')

export function readGameData(fileName) {
  return JSON.parse(readFileSync(join(import.meta.dirname, '../../game/data', fileName), 'utf8'))
}

const KNIGHTS_FOR_HIRE = [
  'ORRIN',
  'VALESKA',
  'EDRIC',
  'SYLVIA',
  'LORD_HAART',
  'SORSHA',
  'CHRISTIAN'
]

// A tavern pool of seven Knights, in this order, each bringing the Knights' starting army.
export function readKnightsForHire() {
  const heroes = readGameData('heroes.json')
  return Object.fromEntries(
    KNIGHTS_FOR_HIRE.map((id) => {
      const { startingArmy: _ownArmy, ...knight } = heroes[id]
      return [id, knight]
    })
  )
}

// Parsing the page is the slowest part of starting the app in jsdom, so it is parsed once per page.
let appBodyTemplate = null

export function mountAppTemplate() {
  if (appBodyTemplate?.ownerDocument !== document) {
    appBodyTemplate = document.createElement('template')
    appBodyTemplate.innerHTML = appBodyHtml
  }
  document.body.replaceChildren(appBodyTemplate.content.cloneNode(true))
}

export function createMemoryEventLog() {
  const entries = []

  return {
    async init() {},
    async record(event) {
      entries.push({
        id: entries.length + 1,
        v: 1,
        type: event.type,
        detail: event.detail,
        at: Date.now()
      })
    },
    getAll() {
      return [...entries]
    },
    isStored() {
      return true
    },
    async getAllWritten() {
      return structuredClone(entries)
    },
    async replaceAll(newEntries) {
      entries.splice(0, entries.length, ...newEntries)
    },
    async reset() {
      entries.length = 0
    },
    hasExistingSession() {
      return entries.length > 0
    }
  }
}

// A window whose reload is only counted, so a test can boot the app again itself after a reset.
export function createWindowWithReloadSpy(baseWindow = window) {
  const reloadCalls = []
  const envWindow = Object.create(baseWindow)
  Object.defineProperty(envWindow, 'location', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: {
      reload() {
        reloadCalls.push('reload')
      }
    }
  })

  return { envWindow, reloadCalls }
}

export function createLoadGame({
  width = 4,
  height = 1,
  tiles = [0, 0, 0, 0],
  roads,
  startingResources,
  fogOfWar = false,
  standardVictoryAndLoss = false,
  victoryCondition,
  lossCondition,
  rumours,
  timedEvents,
  grail,
  name,
  description,
  entities = [{ id: 'hero-1', kind: 'HERO', type: 'HERO', tile: { x: 0, y: 0 } }],
  definitions = {}
} = {}) {
  const terrainTiles = Array.isArray(tiles) ? [...tiles] : []
  const scenarioEntities = Array.isArray(entities)
    ? entities.map((entity) => ({
        ...entity,
        tile: entity?.tile ? { ...entity.tile } : entity.tile
      }))
    : []

  return {
    scenario: {
      meta: {
        id: 'demo',
        ...(name ? { name } : {}),
        ...(description ? { description } : {})
      },
      terrain: { width, height, tiles: terrainTiles, ...(roads ? { roads: [...roads] } : {}) },
      entities: scenarioEntities,
      fogOfWar,
      standardVictoryAndLoss,
      ...(startingResources ? { startingResources: { ...startingResources } } : {}),
      ...(victoryCondition ? { victoryCondition: { ...victoryCondition } } : {}),
      ...(lossCondition ? { lossCondition: { ...lossCondition } } : {}),
      ...(rumours ? { rumours: [...rumours] } : {}),
      ...(timedEvents ? { timedEvents: [...timedEvents] } : {}),
      ...(grail ? { grail: { ...grail } } : {})
    },
    definitions: {
      hero: {},
      heroClasses: {},
      resources: {},
      towns: {},
      buildings: {},
      mines: {},
      tavern: {},
      ...definitions,
      monsters: { [WALKER]: WALKER_DEFINITION, ...definitions.monsters }
    }
  }
}

// setImmediate is left real by the fake clock and runs only once the microtask queue is empty,
// so every promise chain already started settles, without moving the clock.
export async function flushMicrotasks() {
  await new Promise((resolve) => setImmediate(resolve))
}

export async function shiftClick(user, element) {
  await user.keyboard('{Shift>}')
  await user.click(element)
  await user.keyboard('{/Shift}')
}

// Moves the fake clock (see fake-timers.setup.js) on by `ms`, running every timer due on the way.
export async function waitMs(ms = 0) {
  await vi.advanceTimersByTimeAsync(ms)
}

function createJsonResponse(value) {
  return {
    ok: true,
    status: 200,
    async json() {
      return value
    }
  }
}

function createGameFetch({ scenario, definitions, musicTracks = {} }) {
  const dataFiles = {
    'hero.json': definitions.hero,
    'hero-classes.json': definitions.heroClasses,
    'monsters.json': definitions.monsters,
    'resources.json': definitions.resources,
    'towns.json': definitions.towns,
    'buildings.json': definitions.buildings,
    'mines.json': definitions.mines,
    'dwellings.json': definitions.dwellings,
    'resource-generators.json': definitions.resourceGenerators,
    'bonus-objects.json': definitions.bonusObjects,
    'tavern.json': definitions.tavern,
    'heroes.json': definitions.heroes,
    'secondary-skills.json': definitions.secondarySkills,
    'artifacts.json': definitions.artifacts,
    'obstacles.json': definitions.obstacles,
    'prisons.json': definitions.prisons,
    'spells.json': definitions.spells,
    'score-ranks.json': definitions.scoreRanks,
    'marketplace.json': definitions.marketplace,
    'markets.json': definitions.markets,
    'hill-forts.json': definitions.hillForts,
    'universities.json': definitions.universities,
    'dens-of-thieves.json': definitions.densOfThieves,
    'monoliths.json': definitions.monoliths,
    'whirlpools.json': definitions.whirlpools,
    'border-guards.json': definitions.borderGuards,
    'garrisons.json': definitions.garrisons,
    'shipyards.json': definitions.shipyards,
    'lighthouses.json': definitions.lighthouses,
    'war-machine-factories.json': definitions.warMachineFactories,
    'refugee-camps.json': definitions.refugeeCamps,
    'factions.json': definitions.factions,
    'battle-obstacles.json': definitions.battleObstacles
  }
  const routes = {
    'scenarios/scenario.json': scenario,
    'assets/music/tracks.json': musicTracks,
    ...Object.fromEntries(
      Object.entries(dataFiles).map(([fileName, data]) => [`game/data/${fileName}`, data ?? {}])
    )
  }
  const routeMap = new Map(
    Object.entries(routes).flatMap(([path, value]) => [
      [`./${path}`, value],
      [`/${path}`, value]
    ])
  )

  return async (url) => {
    if (!routeMap.has(url)) {
      return {
        ok: false,
        status: 404,
        async json() {
          return null
        }
      }
    }

    return createJsonResponse(routeMap.get(url))
  }
}

export function setViewportSize(width, height) {
  const viewport = document.querySelector('.viewport')
  expect(viewport).toBeTruthy()
  Object.defineProperty(viewport, 'clientWidth', {
    value: width,
    configurable: true
  })
  Object.defineProperty(viewport, 'clientHeight', {
    value: height,
    configurable: true
  })
  viewport.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    right: width,
    bottom: height
  })
}

let runningApp = null

// A reload or the next test leaves the page, so the app on it stops listening to the window: an
// app left running answers every key press and pointer move of the ones started after it.
export function stopRunningApp() {
  runningApp?.dispose()
  runningApp = null
}

// Morale and luck never take effect in battle unless a test says otherwise: no roll is under
// the highest chance, 6 in 24.
const NO_MORALE_OR_LUCK = () => 0.99
const ORDINARY_WEEKS = () => 0.99
const NO_RESISTANCE = () => 0.99
const NO_MONTH_GROUPS = () => 0.99

export async function setupMovementBehaviorApp({
  loadGameOptions,
  viewportSize,
  musicTracks = {},
  AudioCtor,
  movementStepDelayMs = 0,
  appConfig = {},
  eventLog,
  savedGames,
  envWindow
} = {}) {
  stopRunningApp()
  mountAppTemplate()
  if (viewportSize) {
    setViewportSize(viewportSize.width, viewportSize.height)
  }

  const gameData = createLoadGame(loadGameOptions)
  const fetch = createGameFetch({
    scenario: gameData.scenario,
    definitions: gameData.definitions,
    musicTracks
  })

  const movementSleep = (ms) => {
    if (ms <= 0) {
      return Promise.resolve()
    }

    return new Promise((resolve) => {
      setTimeout(resolve, ms)
    })
  }

  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  const world = await bootApp({
    fetch,
    document,
    window: envWindow ?? window,
    ...(AudioCtor ? { AudioCtor } : {}),
    ...(eventLog ? { eventLog } : {}),
    ...(savedGames ? { savedGames } : {}),
    config: {
      musicTracks,
      movementStepDelayMs,
      movementSleep,
      battleStepDelayMs: 0,
      interactionModalTransitionMs: 0,
      moraleRandom: NO_MORALE_OR_LUCK,
      luckRandom: NO_MORALE_OR_LUCK,
      resistanceRandom: NO_RESISTANCE,
      weekRandom: ORDINARY_WEEKS,
      monthGroupsRandom: NO_MONTH_GROUPS,
      ...appConfig
    }
  })
  runningApp = world

  return { user, world }
}

export async function setupLinearMovementApp(options = {}) {
  const {
    width = 20,
    viewportSize,
    musicTracks,
    AudioCtor,
    movementStepDelayMs,
    appConfig
  } = options
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario().withSize(width).build(),
    viewportSize,
    musicTracks,
    AudioCtor,
    movementStepDelayMs,
    appConfig
  })
}

// The cursor the mouse shows over an element, by its picture in assets/cursors:
// 'arrow', 'hero', 'move', 'attack' or 'visit', with '-2' to '-4' for the day the hero gets there.
export function getCursorOver(element) {
  const cursor = window.getComputedStyle(element).cursor
  return cursor.match(/cursors\/([\w-]+)\.png/)?.[1] ?? cursor
}

export async function pressKey(user, key) {
  await user.keyboard(key)
  await waitMs()
}

export async function holdKey(key) {
  fireEvent.keyDown(document.body, { key })
  for (let press = 0; press < 5; press += 1) {
    fireEvent.keyDown(document.body, { key, repeat: true })
  }
  fireEvent.keyUp(document.body, { key })
  await waitMs()
}
