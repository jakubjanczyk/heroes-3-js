import { clickEndTurn } from './adventure-panels.utils.js'
import { readGameData, waitMs } from './app.utils.js'

const COMPUTER_TURN_MS = 2000

const monsters = readGameData('monsters.json')
const towns = readGameData('towns.json')
const buildings = readGameData('buildings.json')

const BEYOND_MEANS = { GOLD_PILE: 100000 }

// Every building costs more than a computer player has, so its town builds nothing unless a test
// makes one cheaper; computer players start with 7500 gold, 10 wood, 10 ore and 4 of each rare
// resource.
export function definitionsWithDearBuildings({ buildingCosts = {}, creatureCosts = {} } = {}) {
  const priced = (catalogue) =>
    Object.fromEntries(
      Object.entries(catalogue).map(([buildingId, building]) => [
        buildingId,
        { ...building, cost: buildingCosts[buildingId] ?? BEYOND_MEANS }
      ])
    )
  return {
    hero: readGameData('hero.json'),
    heroClasses: readGameData('hero-classes.json'),
    heroes: readGameData('heroes.json'),
    secondarySkills: readGameData('secondary-skills.json'),
    resources: readGameData('resources.json'),
    dwellings: readGameData('dwellings.json'),
    mines: readGameData('mines.json'),
    tavern: readGameData('tavern.json'),
    monsters: Object.fromEntries(
      Object.entries(monsters).map(([creature, monster]) => [
        creature,
        creatureCosts[creature] ? { ...monster, cost: creatureCosts[creature] } : monster
      ])
    ),
    buildings: priced(buildings),
    towns: { ...towns, CASTLE: { ...towns.CASTLE, buildings: priced(towns.CASTLE.buildings) } }
  }
}

export async function endTurnAndWaitForComputer(user) {
  await clickEndTurn(user)
  await waitMs(COMPUTER_TURN_MS)
}
