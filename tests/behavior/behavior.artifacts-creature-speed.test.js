// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { readGameData } from './app.utils.js'
import {
  holdRightButtonOnBattleHex,
  isBattleHexReachable,
  readActiveStack,
  startBattle
} from './battle.utils.js'
import { aHero, aMonster, anArtifactDefinition, aScenario } from './builders.js'
import { readCreatureWindowStats } from './creature-window.utils.js'

const NECKLACE = 'NECKLACE'
const RING = 'RING'
const CAPE = 'CAPE'

const definitions = {
  monsters: readGameData('monsters.json'),
  artifacts: {
    [NECKLACE]: anArtifactDefinition().withSlot('NECKLACE').withCreatureSpeed(1).build(),
    [RING]: anArtifactDefinition().withSlot('RING').withCreatureSpeed(1).build(),
    [CAPE]: anArtifactDefinition().withSlot('CAPE').withCreatureSpeed(2).build()
  }
}

const PIKEMEN_SPEED = 4
const OWN_HEX = { row: 6, column: 1 }
const hexInRowAt = (distance) => ({ row: OWN_HEX.row, column: OWN_HEX.column + distance })

const aFight = ({ artifacts = [], monsterType = 'SKELETON' } = {}) =>
  aScenario()
    .withSize(3)
    .withEntities(
      aHero()
        .withArmy([{ creature: 'PIKEMAN', count: 10 }])
        .withArtifacts(artifacts),
      aMonster().withType(monsterType).withCount(10).withStacks(1).at(1, 0)
    )
    .withDefinitions(definitions)

const statOf = (label) => readCreatureWindowStats().find((stat) => stat.startsWith(label))

const canReach = ({ row, column }) => isBattleHexReachable(row, column)

describe('creature speed artifacts behavior', () => {
  test('given the hero wears a +2 speed artifact then their stack reaches two hexes further', async () => {
    await startBattle(aFight({ artifacts: [CAPE] }))

    expect(canReach(hexInRowAt(PIKEMEN_SPEED + 2))).toBe(true)
  })

  test('given the hero wears no speed artifact then their stack reaches only its own speed', async () => {
    await startBattle(aFight())

    expect(canReach(hexInRowAt(PIKEMEN_SPEED + 1))).toBe(false)
  })

  test('given two speed artifacts are worn then their speed adds up', async () => {
    await startBattle(aFight({ artifacts: [NECKLACE, CAPE] }))

    expect(canReach(hexInRowAt(PIKEMEN_SPEED + 3))).toBe(true)
  })

  test('given a speed artifact in the backpack then it adds no speed', async () => {
    await startBattle(aFight({ artifacts: [RING, RING, RING] }))

    expect(canReach(hexInRowAt(PIKEMEN_SPEED + 3))).toBe(false)
  })

  test('given enemy shooters two speed faster when the hero wears +2 speed then the hero stack acts before they shoot', async () => {
    await startBattle(aFight({ artifacts: [CAPE], monsterType: 'MARKSMAN' }))

    expect(readActiveStack()).toEqual({ stack: 'Pikemen 10', ...OWN_HEX })
  })

  test('given the hero wears a speed artifact then the creature window shows the raised speed', async () => {
    const { user } = await startBattle(aFight({ artifacts: [CAPE] }))

    await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)

    expect(statOf('Speed')).toBe('Speed 4 (6)')
  })

  test('given the hero wears a speed artifact then the monster stack keeps its own speed', async () => {
    const { user } = await startBattle(aFight({ artifacts: [CAPE], monsterType: 'PIKEMAN' }))

    await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column + 14)

    expect(statOf('Speed')).toBe('Speed 4')
  })
})
