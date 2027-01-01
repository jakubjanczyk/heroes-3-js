import { expect } from 'vitest'
import { getMineEntity, readOwnerFlags } from './adventure-map.utils.js'
import { aBoat, aMine } from './builders.js'
import { endTurn } from './computer-attack.utils.js'
import {
  aBlueHero,
  aMapDrawnAs,
  aRedHero,
  startBlueTurn,
  WEAKLINGS
} from './computer-monoliths.utils.js'

export const TWO_SHORES = new Array(4).fill('ggggggggggggggggggggggwwwwwwgggggggggggg')
export const START = { x: 18, y: 2 }
export const INLAND = { x: 33, y: 2 }

const RED_CORNER = { x: 0, y: 3 }
const FOG_MAP_ROWS = 4

export const boatAt = ({ x, y }) => aBoat().at(x, y)
export const mineAt = ({ x, y }) => aMine().withId('mine').at(x, y)
export const aBlueHeroAtSea = (tile) => [aBlueHero(tile), boatAt(tile)]

export const aBlueCaster = (tile, { water: level, spells = ['SUMMON_BOAT'] } = {}) =>
  aBlueHero(tile)
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 10 })
    .withSecondarySkills(level ? [{ skill: 'WATER_MAGIC', level }] : [])
    .withSpellBook(true)
    .withSpells(spells)

export const aMapWith = (rows, ...entities) =>
  aMapDrawnAs(rows, RED_CORNER).withEntities(aRedHero(RED_CORNER, WEAKLINGS(1)), ...entities)

export const aSeaMapWith = (...entities) => aMapWith(TWO_SHORES, ...entities)

export const land = (width) => 'g'.repeat(width)
export const water = (width) => 'w'.repeat(width)

export const inTheFog = (row, ...entities) => {
  const redTile = { x: row.length - 1, y: FOG_MAP_ROWS - 1 }
  return aMapDrawnAs(new Array(FOG_MAP_ROWS).fill(row), redTile)
    .withFogOfWar(true)
    .withEntities(aRedHero(redTile, WEAKLINGS(1)), ...entities)
}

export async function playBlueTurns(scenario, turns, options) {
  const app = await startBlueTurn(scenario, options)
  for (let turn = 2; turn <= turns; turn += 1) {
    await endTurn(app.user)
  }
  return app
}

export const expectMineOfBlue = () =>
  expect(readOwnerFlags(getMineEntity('mine'))).toEqual(['Blue player flag'])
