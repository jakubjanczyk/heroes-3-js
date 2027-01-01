// What a test of computer heroes and monoliths or boats needs: a map cut up by walls of rock or drawn by hand, monoliths of
// every kind to get past them, and the red and blue heroes on it.

import { expectHeroAt, getHeroEntity } from './adventure-map.utils.js'
import { readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aMonolith, aResource, aScenario, aTownDefinition } from './builders.js'
import { endTurn, RIGGED_CREATURES } from './computer-attack.utils.js'
import { SUMMON_BOAT } from './summon-boat.fixtures.js'
import { GRASS, ROCK } from './terrain-codes.js'
import { WATER_WALK } from './water-walk.fixtures.js'

export const MONOLITHS = {
  ENTRANCE: { name: 'Entrance', set: 'RED', isEntrance: true, isExit: false },
  EXIT: { name: 'Exit', set: 'RED', isEntrance: false, isExit: true },
  TWO_WAY: { name: 'Two Way', set: 'GREEN', isEntrance: true, isExit: true }
}

export const TOWN_WITH_NOTHING_TO_BUILD = 'HARBOUR'
export const TOWN_BUILDING_WITH_WOOD = 'TIMBERTON'

const towns = {
  ...readGameData('towns.json'),
  [TOWN_WITH_NOTHING_TO_BUILD]: aTownDefinition().withName('Harbour').build(),
  [TOWN_BUILDING_WITH_WOOD]: aTownDefinition()
    .withName('Timberton')
    .withBuildings({ TIMBER_HALL: { name: 'Timber Hall', cost: { WOOD_PILE: 5 } } })
    .withHall([[['TIMBER_HALL']]])
    .build()
}

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: RIGGED_CREATURES,
  towns,
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  mines: readGameData('mines.json'),
  resources: {
    GOLD_PILE: { name: 'Gold', amount: 100, price: 1 },
    WOOD_PILE: { name: 'Wood', amount: 5, price: 250 },
    GEMS_PILE: { name: 'Gems', amount: 5, price: 500 }
  },
  monoliths: MONOLITHS,
  shipyards: readGameData('shipyards.json'),
  lighthouses: readGameData('lighthouses.json'),
  garrisons: readGameData('garrisons.json'),
  spells: { SUMMON_BOAT, WATER_WALK }
}

const PICKS_THE_FIRST = () => 0

const NO_SKILLS = { attack: 0, defense: 0, power: 1, knowledge: 1 }
export const KNIGHTS = (count) => [{ creature: 'KNIGHT', count }]
export const WEAKLINGS = (count) => [{ creature: 'WEAKLING', count }]

const at = (entity, { x, y }) => entity.at(x, y)

export const aRedHero = (tile, army) =>
  at(aHero().withPrimarySkills(NO_SKILLS).withArmy(army), tile)
export const anotherRedHero = (tile, army) => aRedHero(tile, army).withId('hero-4').ownedBy('red')
export const aBlueHero = (tile, army = KNIGHTS(5)) =>
  aRedHero(tile, army).withId('hero-2').ownedBy('blue')

export const monolith = (id, type, tile) => at(aMonolith().withId(id).withType(type), tile)
export const aTwoWayPairAt = (gate, farGate) => [
  monolith('gate', 'TWO_WAY', gate),
  monolith('far-gate', 'TWO_WAY', farGate)
]
export const aOneWayPairAt = (entrance, exit) => [
  monolith('entrance', 'ENTRANCE', entrance),
  monolith('exit', 'EXIT', exit)
]

export const aPile = (id, tile, type = 'WOOD_PILE') =>
  at(aResource().withId(id).withType(type), tile)

export const aMapWithWalls = ({ width, height, walls, redHeroTile }) =>
  aScenario()
    .withSize(width, height)
    .withTiles(
      Array.from({ length: width * height }, (_, index) =>
        walls.includes(index % width) ? ROCK : GRASS
      )
    )
    .withRockAround(redHeroTile.x, redHeroTile.y)
    .withDefinitions(definitions)

// `rows` as `withTerrain` takes them.
export const aMapDrawnAs = (rows, redHeroTile) =>
  aScenario()
    .withTerrain(...rows)
    .withRockAround(redHeroTile.x, redHeroTile.y)
    .withDefinitions(definitions)

export function setupApp(
  scenario,
  { random = PICKS_THE_FIRST, summonBoatRandom, ...options } = {}
) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random, summonBoatRandom },
    ...options
  })
}

export async function startBlueTurn(scenario, options) {
  const app = await setupApp(scenario, options)
  await endTurn(app.user)
  return app
}

export const expectBlueHeroAt = ({ x, y }) => expectHeroAt(x, y, 'hero-2')
export const blueHeroX = () => Number(getHeroEntity('hero-2').dataset.tileX)
