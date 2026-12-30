import { readFile } from 'node:fs/promises'
import path from 'node:path'

import {
  assert,
  asyncProperty,
  boolean,
  constantFrom,
  integer,
  option,
  record,
  uniqueArray
} from 'fast-check'
import { describe, expect, test } from 'vitest'

import { APP_FACT_WORLD_READY, APP_UI_RESTORE_STARTED } from '../../app/events.js'
import { createGameStateStore, savedFactTypes } from '../../app/game-state.js'
import { heroesAppContent } from '../../app/heroes/content.js'
import {
  APP_COMMAND_BATTLE_AUTO_COMBAT_REQUESTED,
  APP_FACT_BATTLE_ENDED,
  APP_FACT_BATTLE_STARTED,
  APP_UI_BATTLE_UPDATED
} from '../../app/heroes/events.js'
import { registerBattleModule } from '../../app/heroes/modules/battle.module.js'
import { createReplayState } from '../../app/replay-state.js'
import { createBus } from '../../engine/bus.js'
import { buildWorld } from '../../game/build-world.js'
import { createEntityBehaviors } from '../../game/domain/entity-behaviors.js'
import { isOnBattlefieldOrEdge } from '../../game/heroes/battlefield.js'
import { BATTLE_DEFENDER_ENEMY_HERO } from '../../game/heroes/enemy-hero-battle.js'
import { loadGame } from '../../game/load.js'
import { PROPERTY_RUNS_CONFIG } from './property-runs.js'

const REPO_ROOT = path.resolve(import.meta.dirname, '../..')
const MAP_SIZE = 24
const HERO_TILE = { x: 1, y: 1 }
const BYSTANDER_TILE = { x: 1, y: 22 }
const PLAYER = 'red'
const ENEMY = 'blue'
const OTHER_ENEMY = 'green'
const HALF_THE_TIME = { freq: 1 }
const WATER = 9
const WALKABLE_TERRAINS = [0, 2, 3, 4, 5, 6, 7, 8]
const FORTS = [['FORT'], ['FORT', 'CITADEL'], ['FORT', 'CITADEL', 'CASTLE']]
const WAR_MACHINES = ['BALLISTA', 'AMMO_CART', 'FIRST_AID_TENT']

const readData = (file) =>
  readFile(path.join(REPO_ROOT, 'game/data', file), 'utf8').then(JSON.parse)
const monsters = await readData('monsters.json')
const spells = await readData('spells.json')
const secondarySkills = await readData('secondary-skills.json')
const towns = await readData('towns.json')

const CREATURES = Object.keys(monsters).filter((creature) => !monsters[creature].warMachine)
const COMBAT_SPELLS = Object.keys(spells).filter(
  (spell) => spells[spell].kind === 'combat' && !spells[spell].special
)

const anArmy = uniqueArray(
  record({ creature: constantFrom(...CREATURES), count: integer({ min: 1, max: 60 }) }),
  { minLength: 1, maxLength: 4, selector: ({ creature }) => creature }
)

const aFighter = record({
  army: anArmy,
  attack: integer({ min: 0, max: 15 }),
  defense: integer({ min: 0, max: 15 }),
  power: integer({ min: 1, max: 15 }),
  knowledge: integer({ min: 1, max: 10 }),
  spells: uniqueArray(constantFrom(...COMBAT_SPELLS), { maxLength: 6 }),
  skills: uniqueArray(constantFrom(...Object.keys(secondarySkills)), { maxLength: 4 }),
  artifacts: uniqueArray(constantFrom(...WAR_MACHINES), { maxLength: 3 })
})

const aBattle = record({
  attacker: aFighter,
  defender: aFighter,
  terrain: constantFrom(...WALKABLE_TERRAINS),
  tile: record({ x: integer({ min: 4, max: 20 }), y: integer({ min: 4, max: 20 }) }),
  siege: option(
    record({ type: constantFrom(...Object.keys(towns)), buildings: constantFrom(...FORTS) }),
    HALF_THE_TIME
  ),
  shipToShip: boolean(),
  rolls: integer({ min: 1, max: 2 ** 31 - 1 })
})

function seededRandom(seed) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
}

const aHeroEntity = (id, owner, tile, fighter) => ({
  id,
  kind: 'HERO',
  type: 'HERO',
  name: id,
  heroClass: 'KNIGHT',
  owner,
  tile,
  army: fighter.army,
  primarySkills: {
    attack: fighter.attack,
    defense: fighter.defense,
    power: fighter.power,
    knowledge: fighter.knowledge
  },
  secondarySkills: fighter.skills.map((skill) => ({ skill, level: 'EXPERT' })),
  spellBook: true,
  spells: fighter.spells,
  artifacts: fighter.artifacts
})

const isShipToShip = ({ siege, shipToShip }) => shipToShip && !siege

const aBoatEntity = (id, tile) => ({ id, kind: 'BOAT', type: 'BOAT', tile })

const scenarioOf = (battle, attackerOwner) => {
  const { attacker, defender, terrain, tile, siege } = battle
  return {
    meta: { id: 'property-test' },
    terrain: {
      width: MAP_SIZE,
      height: MAP_SIZE,
      tiles: Array(MAP_SIZE * MAP_SIZE).fill(isShipToShip(battle) ? WATER : terrain)
    },
    fogOfWar: false,
    entities: [
      aHeroEntity('attacker', attackerOwner, HERO_TILE, attacker),
      aHeroEntity('defender', ENEMY, tile, defender),
      aHeroEntity('bystander', PLAYER, BYSTANDER_TILE, attacker),
      ...(siege ? [{ id: 'town', kind: 'TOWN', owner: ENEMY, tile, garrison: [], ...siege }] : []),
      ...(isShipToShip(battle)
        ? [
            aBoatEntity('attacker-boat', HERO_TILE),
            aBoatEntity('defender-boat', tile),
            aBoatEntity('bystander-boat', BYSTANDER_TILE)
          ]
        : [])
    ]
  }
}

async function loadWorld(scenario) {
  const fetch = async (url) =>
    url.endsWith('scenario.json')
      ? Response.json(scenario)
      : new Response(await readFile(path.join(REPO_ROOT, url)))
  const { terrainTypes, roadTypes } = heroesAppContent
  const loaded = await loadGame({ fetch, ...heroesAppContent })
  const built = buildWorld({
    ...loaded,
    entityBehaviors: createEntityBehaviors(heroesAppContent.entityBehaviors),
    terrainTypes,
    roadTypes
  })
  return { ...loaded, ...built }
}

function startBattleApp(world, { rolls = 1 } = {}) {
  const random = seededRandom(rolls)
  const config = {
    content: heroesAppContent,
    battleStepDelayMs: 0,
    random,
    moraleRandom: random,
    luckRandom: random,
    resistanceRandom: random,
    abilityRandom: random,
    catapultRandom: random,
    towerRandom: random
  }
  const store = createGameStateStore({ content: heroesAppContent, config })
  const replayState = createReplayState()
  const savedTypes = savedFactTypes(heroesAppContent)
  const savedFacts = []
  const settledViews = []
  const seenTypes = new Set()
  const bus = createBus({
    shouldLogEvent: (type) => savedTypes.has(type),
    eventLog: { record: async (fact) => savedFacts.push(JSON.parse(JSON.stringify(fact))) },
    beforeDispatch: (event) => {
      seenTypes.add(event.type)
      store.apply(event)
      replayState.apply(event)
    }
  })
  bus.addEventListener(APP_UI_BATTLE_UPDATED, ({ detail }) => {
    if (detail?.stacks && !detail.moving) settledViews.push(detail)
  })
  registerBattleModule({ bus, env: {}, config, state: { get: store.get }, replay: replayState })
  bus.emit(APP_FACT_WORLD_READY, world)
  return { bus, savedFacts, settledViews, seenTypes }
}

const battleStartOf = ({ tile, siege }) => ({
  heroId: 'attacker',
  entityId: siege ? 'town' : 'defender',
  entityType: siege ? 'TOWN' : 'HERO',
  tile,
  defender: {
    kind: BATTLE_DEFENDER_ENEMY_HERO,
    heroId: 'defender',
    ...(siege ? { townId: 'town' } : {})
  }
})

const letTheBattlePlayOut = () => new Promise((resolve) => setImmediate(resolve))

async function playUnseenBattle(battle) {
  const app = startBattleApp(await loadWorld(scenarioOf(battle, OTHER_ENEMY)), battle)
  app.bus.emit(APP_FACT_BATTLE_STARTED, battleStartOf(battle))
  await letTheBattlePlayOut()
  return app
}

async function playSeenBattleOnce(battle) {
  const world = await loadWorld(scenarioOf(battle, PLAYER))
  const app = startBattleApp(world, battle)
  app.bus.emit(APP_FACT_BATTLE_STARTED, battleStartOf(battle))
  app.bus.emit(APP_COMMAND_BATTLE_AUTO_COMBAT_REQUESTED, {})
  await letTheBattlePlayOut()
  return { ...app, world }
}

const seenBattles = new Map()

function playSeenBattle(battle) {
  const key = JSON.stringify(battle)
  if (!seenBattles.has(key)) seenBattles.set(key, playSeenBattleOnce(battle))
  return seenBattles.get(key)
}

function replay(world, savedFacts) {
  const app = startBattleApp(world)
  app.bus.emit(APP_UI_RESTORE_STARTED, {})
  for (const { type, detail } of savedFacts) {
    app.bus.emit(type, detail, { log: false })
  }
  return app
}

const livingStacks = ({ stacks }) => stacks.filter(({ count }) => count > 0)
const hexName = ({ row, column }) => `${row},${column}`

const sharedHexes = (view) => {
  const taken = livingStacks(view).flatMap(({ hexes }) => hexes.map(hexName))
  return taken.filter((hex, index) => taken.indexOf(hex) !== index)
}

const stacksOffTheBattlefield = (view) =>
  livingStacks(view).filter(({ hexes }) => !hexes.every(isOnBattlefieldOrEdge))

const stacksInTheGap = (view) => {
  const gap = view.gap.map(hexName)
  return livingStacks(view).filter(({ hexes }) =>
    hexes.map(hexName).some((hex) => gap.includes(hex))
  )
}

const stacksWithAnImpossibleCount = ({ stacks }) =>
  stacks.filter(({ count }) => !Number.isInteger(count) || count < 0)

const asSaved = (value) => JSON.parse(JSON.stringify(value))

const checkRandomBattles = (check) => assert(asyncProperty(aBattle, check), PROPERTY_RUNS_CONFIG)

describe('random battles', () => {
  test('a battle the AI plays for both sides always ends', async () => {
    await checkRandomBattles(async (battle) => {
      const { seenTypes } = await playUnseenBattle(battle)

      expect(seenTypes).toContain(APP_FACT_BATTLE_ENDED)
    })
  })

  test('living stacks never share a hex or leave the battlefield', async () => {
    await checkRandomBattles(async (battle) => {
      const { settledViews } = await playSeenBattle(battle)

      expect(settledViews.flatMap(sharedHexes)).toEqual([])
      expect(settledViews.flatMap(stacksOffTheBattlefield)).toEqual([])
    })
  })

  test('living stacks never stand in the gap between two ships', async () => {
    await checkRandomBattles(async (battle) => {
      const { settledViews } = await playSeenBattle(battle)

      expect(settledViews.flatMap(stacksInTheGap)).toEqual([])
    })
  })

  test('a stack never has a negative or fractional count', async () => {
    await checkRandomBattles(async (battle) => {
      const { settledViews } = await playSeenBattle(battle)

      expect(settledViews.flatMap(stacksWithAnImpossibleCount)).toEqual([])
    })
  })

  test("replaying a battle's saved actions gives the same battle", async () => {
    await checkRandomBattles(async (battle) => {
      const { world, savedFacts, settledViews } = await playSeenBattle(battle)

      const replayed = replay(world, savedFacts).settledViews.at(-1)

      const played = settledViews.at(-1)
      expect(asSaved(replayed.stacks)).toEqual(asSaved(played.stacks))
      expect(asSaved(replayed.walls)).toEqual(asSaved(played.walls))
      expect(asSaved(replayed.messages)).toEqual(asSaved(played.messages))
    })
  })
})
