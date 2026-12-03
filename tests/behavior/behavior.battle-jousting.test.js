// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { readGameData, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  getBattleStatusBarText,
  pointAtBattleHexSide,
  readCombatMessages,
  startBattle
} from './battle.utils.js'
import { aCreatureDefinition, aHero, aMonster, aScenario } from './builders.js'

const aCreature = (name) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withFaction('CASTLE')
    .withAttack(10)
    .withDefense(10)
    .withDamage({ min: 10, max: 10 })
    .withHealth(1000)

const CREATURES = {
  JOUSTER: aCreature('Jouster').withSpeed(20).withAbilities(['jousting']).build(),
  WALKER: aCreature('Walker').withSpeed(20).build(),
  FIGHTER: aCreature('Fighter').withSpeed(20).withAbilities(['flying']).build(),
  SITTER: aCreature('Sitter').withSpeed(3).build(),
  FOOTMAN: aCreature('Footman')
    .withNamePlural('Footmen')
    .withHealth(10)
    .withSpeed(3)
    .withAiValue(100)
    .build(),
  PIKE: aCreature('Pike').withSpeed(3).withAbilities(['immuneToJousting']).build(),
  CHARGER: aCreature('Charger').withSpeed(20).withAbilities(['jousting']).build()
}

const definitions = {
  monsters: { ...readGameData('monsters.json'), ...CREATURES },
  secondarySkills: readGameData('secondary-skills.json')
}

// The hero's creatures start on row 6, column 1; the monster's 10 stand on row 6, column 15.
const aFight = ({ army, count = 1, monster, skills = [] }) =>
  aScenario()
    .withSize(3)
    .withEntities(
      aHero()
        .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
        .withSecondarySkills(skills)
        .withArmy([{ creature: army, count }]),
      aMonster().withType(monster).withCount(10).withStacks(1).at(1, 0)
    )
    .withDefinitions(definitions)

const THE_MONSTER = { row: 6, column: 15 }
const HEXES_TO_ITS_LEFT = 13
const HEXES_TO_ITS_TOP_RIGHT = 15
const withJousting = (hexes) => Math.floor(10 * (1 + hexes * 0.05))
const ALWAYS = () => 0
// The Jouster's attack and the Sitters' retaliation, then the Sitters' attack and the Jouster's.
const ROUND_ONE_MESSAGES = 4
// 10 Chargers attack the Footmen on row 6, column 1 from the side furthest from them: 14 hexes.
const CHARGE_ON_THE_FOOTMEN = 10 * withJousting(14)

const attackTheMonsterFrom = (user, side) =>
  attackBattleHexFrom(user, THE_MONSTER.row, THE_MONSTER.column, side)

describe('battle jousting behavior', () => {
  test('given a jousting creature walks to its target then it does 5% more damage for every hex walked', async () => {
    const { user } = await startBattle(aFight({ army: 'JOUSTER', monster: 'SITTER' }))

    await attackTheMonsterFrom(user, 'left')

    expect(readCombatMessages()[0]).toBe(
      `The Jouster does ${withJousting(HEXES_TO_ITS_LEFT)} damage.`
    )
  })

  test('given a jousting creature attacks from where it stands then the damage is as usual', async () => {
    const { user } = await startBattle(aFight({ army: 'JOUSTER', monster: 'SITTER' }))
    await attackTheMonsterFrom(user, 'left')

    await attackTheMonsterFrom(user, 'left')

    expect(readCombatMessages()[ROUND_ONE_MESSAGES]).toBe('The Jouster does 10 damage.')
  })

  test('given a jousting creature strikes back then its retaliation gets no bonus', async () => {
    const { user } = await startBattle(aFight({ army: 'FIGHTER', monster: 'CHARGER' }))
    await waitMs()

    await attackTheMonsterFrom(user, 'left')

    expect(readCombatMessages()[1]).toBe('The Chargers do 100 damage.')
  })

  test('given the target is immune to jousting then the charge adds nothing', async () => {
    const { user } = await startBattle(aFight({ army: 'JOUSTER', monster: 'PIKE' }))

    await attackTheMonsterFrom(user, 'left')

    expect(readCombatMessages()[0]).toBe('The Jouster does 10 damage.')
  })

  test('given a creature without jousting walks to its target then the damage is as usual', async () => {
    const { user } = await startBattle(aFight({ army: 'WALKER', monster: 'SITTER' }))

    await attackTheMonsterFrom(user, 'left')

    expect(readCombatMessages()[0]).toBe('The Walker does 10 damage.')
  })

  test('given a lucky charge then luck and jousting add up', async () => {
    const { user } = await startBattle(
      aFight({ army: 'JOUSTER', monster: 'SITTER', skills: [{ skill: 'LUCK', level: 'BASIC' }] }),
      { appConfig: { luckRandom: ALWAYS } }
    )

    await attackTheMonsterFrom(user, 'left')

    expect(readCombatMessages()[1]).toBe(
      `The Jouster does ${withJousting(HEXES_TO_ITS_LEFT) + 10} damage.`
    )
  })

  test("given the monster's jousting creature charges the hero's stack then it gets the bonus too", async () => {
    await startBattle(aFight({ army: 'FOOTMAN', count: 100, monster: 'CHARGER' }))

    await waitMs(1000)

    expect(readCombatMessages()[0]).toBe(
      `The Chargers do ${CHARGE_ON_THE_FOOTMEN} damage. ${CHARGE_ON_THE_FOOTMEN / 10} Footmen perish.`
    )
  })

  test('when the player points at the target then the status bar damage includes the bonus for the hexes to that side', async () => {
    const { user } = await startBattle(aFight({ army: 'JOUSTER', monster: 'SITTER' }))

    await pointAtBattleHexSide(user, THE_MONSTER.row, THE_MONSTER.column, 'left')

    expect(getBattleStatusBarText()).toBe(
      `Attack Sitters (damage ${withJousting(HEXES_TO_ITS_LEFT)})`
    )
  })

  test('when the player points at a side further away then the status bar shows the larger bonus', async () => {
    const { user } = await startBattle(aFight({ army: 'JOUSTER', monster: 'SITTER' }))

    await pointAtBattleHexSide(user, THE_MONSTER.row, THE_MONSTER.column, 'top-right')

    expect(getBattleStatusBarText()).toBe(
      `Attack Sitters (damage ${withJousting(HEXES_TO_ITS_TOP_RIGHT)})`
    )
  })
})
