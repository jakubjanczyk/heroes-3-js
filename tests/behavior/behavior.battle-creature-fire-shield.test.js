// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  clickBattleButton,
  moveActiveStackTo,
  playOnToNextRound,
  readCombatMessages,
  startBattle
} from './battle.utils.js'
import { aCaster, aFight, ENEMY_HEX, OWN_HEX, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition, anArtifactDefinition } from './builders.js'

const BRUTE_ATTACK = 20
const BRUTES = 10
const BRUTE_DAMAGE = 10
const DAMAGE_OF_THE_BRUTES = BRUTES * BRUTE_DAMAGE
const DEFENSE_ABOVE_EVERY_ATTACK = 30
const OWN_SHIELD_PERCENT = 20
const OWN_SHIELD_BURN = (DAMAGE_OF_THE_BRUTES * OWN_SHIELD_PERCENT) / 100
const EXPERT_SPELL_BURN = (DAMAGE_OF_THE_BRUTES * 30) / 100
const NINE_BRUTES_BURN = ((BRUTES - 1) * BRUTE_DAMAGE * OWN_SHIELD_PERCENT) / 100
const ADVANCED_SORCERY_BURN = Math.floor((OWN_SHIELD_BURN * 110) / 100)

const aBrute = ({ speed = 5 } = {}) =>
  aCreatureDefinition()
    .withName('Brute')
    .withNamePlural('Brutes')
    .withAttack(BRUTE_ATTACK)
    .withDamage({ min: BRUTE_DAMAGE, max: BRUTE_DAMAGE })
    .withHealth(100)
    .withSpeed(speed)
    .build()

const anEmber = ({ speed = 20 } = {}) =>
  aCreatureDefinition()
    .withName('Ember')
    .withNamePlural('Embers')
    .withTier(5)
    .withDefense(DEFENSE_ABOVE_EVERY_ATTACK)
    .withDamage({ min: 10, max: 10 })
    .withHealth(100)
    .withSpeed(speed)
    .withFireShieldPercent(OWN_SHIELD_PERCENT)
    .build()

const CREATURES = { BRUTE: aBrute(), EMBER: anEmber() }

const FIRE_ORB = 'FIRE_ORB'
const ARTIFACTS = {
  [FIRE_ORB]: anArtifactDefinition()
    .withName('Fire Orb')
    .withSlot('MISC')
    .withSpellDamagePercent({ FIRE: 50 })
    .build()
}
const FIRE_ORB_BURN = Math.floor((OWN_SHIELD_BURN * 150) / 100)

const anEmberHero = ({ secondarySkills = [], artifacts = [] } = {}) =>
  aCaster({
    knowledge: 4,
    spells: ['FIRE_SHIELD', 'CLONE', 'DISPEL'],
    secondarySkills,
    artifacts,
    army: [stack('EMBER', 10)]
  })

const aFightOfEmbers = (hero = anEmberHero()) =>
  aFight({ hero, monster: 'BRUTE', count: BRUTES, creatures: CREATURES, artifacts: ARTIFACTS })

const fireShieldLines = () =>
  readCombatMessages().filter((message) => message.startsWith('The Fire Shield'))

const EMBERS_CLOSE_BY = { row: 6, column: 6 }
const BRUTES_CLOSE_BY = { row: 6, column: 10 }

async function bringTheBrutesCloser(user) {
  await moveActiveStackTo(user, EMBERS_CLOSE_BY.row, EMBERS_CLOSE_BY.column)
  await waitMs(1000)
}

async function takeTheBrutesAttack(user) {
  await bringTheBrutesCloser(user)
  await playOnToNextRound(user)
}

describe('battle creature fire shield behavior', () => {
  test("given a monster stack's creature has its own Fire Shield when the hero's stack attacks it then the Fire Shield does 20% of the damage back, after the attack and before the strike back", async () => {
    const hero = aCaster({ army: [stack('BRUTE', BRUTES)] })
    const { user } = await startBattle(
      aFight({
        hero,
        monster: 'EMBER',
        count: 10,
        creatures: { BRUTE: aBrute({ speed: 20 }), EMBER: anEmber({ speed: 3 }) }
      })
    )

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')

    expect(readCombatMessages().slice(0, 3)).toEqual([
      'The Brutes do 80 damage.',
      `The Fire Shield does ${OWN_SHIELD_BURN} damage.`,
      'The Embers do 92 damage. One Brute perishes.'
    ])
  })

  test("given a hero with Sorcery has a stack with its own Fire Shield when an enemy stack attacks it then Sorcery doesn't raise the damage back", async () => {
    const hero = anEmberHero({ secondarySkills: [{ skill: 'SORCERY', level: 'EXPERT' }] })
    const { user } = await startBattle(aFightOfEmbers(hero))

    await takeTheBrutesAttack(user)

    expect(fireShieldLines()).toEqual([`The Fire Shield does ${OWN_SHIELD_BURN} damage.`])
  })

  test('given the hero casts a stronger Fire Shield on a stack with its own when an enemy stack attacks it then only the stronger one does damage back', async () => {
    const hero = anEmberHero({ secondarySkills: [{ skill: 'FIRE_MAGIC', level: 'EXPERT' }] })
    const { user } = await startBattle(aFightOfEmbers(hero))

    await castSpellAt(user, 'Fire Shield', OWN_HEX)
    await takeTheBrutesAttack(user)

    expect(fireShieldLines()).toEqual([`The Fire Shield does ${EXPERT_SPELL_BURN} damage.`])
  })

  test("given a hero with Sorcery casts a Fire Shield as strong as the stack's own when an enemy stack attacks it then the spell's damage back counts, raised by Sorcery", async () => {
    const hero = anEmberHero({ secondarySkills: [{ skill: 'SORCERY', level: 'ADVANCED' }] })
    const { user } = await startBattle(aFightOfEmbers(hero))

    await castSpellAt(user, 'Fire Shield', OWN_HEX)
    await takeTheBrutesAttack(user)

    expect(fireShieldLines()).toEqual([`The Fire Shield does ${ADVANCED_SORCERY_BURN} damage.`])
  })

  test("given a hero wearing a Fire Orb casts a Fire Shield as strong as the stack's own when an enemy stack attacks it then the damage back is raised by half", async () => {
    const { user } = await startBattle(aFightOfEmbers(anEmberHero({ artifacts: [FIRE_ORB] })))

    await castSpellAt(user, 'Fire Shield', OWN_HEX)
    await takeTheBrutesAttack(user)

    expect(fireShieldLines()).toEqual([`The Fire Shield does ${FIRE_ORB_BURN} damage.`])
  })

  test("given a hero wearing a Fire Orb has a stack with its own Fire Shield when an enemy stack attacks it then the Orb doesn't raise the damage back", async () => {
    const { user } = await startBattle(aFightOfEmbers(anEmberHero({ artifacts: [FIRE_ORB] })))

    await takeTheBrutesAttack(user)

    expect(fireShieldLines()).toEqual([`The Fire Shield does ${OWN_SHIELD_BURN} damage.`])
  })

  test('given the hero clones a stack with its own Fire Shield when the enemy strikes back at the clone then the clone does no damage back', async () => {
    const { user } = await startBattle(aFightOfEmbers())
    await bringTheBrutesCloser(user)

    await castSpellAt(user, 'Clone', EMBERS_CLOSE_BY)
    await waitMs()
    const castLine = readCombatMessages().length - 1
    await clickBattleButton(user, 'Defend')
    await waitMs(1000)
    await attackBattleHexFrom(user, BRUTES_CLOSE_BY.row, BRUTES_CLOSE_BY.column, 'left')

    expect(readCombatMessages().slice(castLine + 1, castLine + 6)).toEqual([
      'The Embers do 105 damage. One Brute perishes.',
      'The Brutes do 63 damage.',
      'The Embers perish.',
      'The Brutes do 49 damage.',
      `The Fire Shield does ${NINE_BRUTES_BURN} damage.`
    ])
  })

  test('given the hero casts Dispel on a stack with its own Fire Shield when an enemy stack attacks it then its Fire Shield still does damage back', async () => {
    const { user } = await startBattle(aFightOfEmbers())

    await castSpellAt(user, 'Dispel', OWN_HEX)
    await takeTheBrutesAttack(user)

    expect(fireShieldLines()).toEqual([`The Fire Shield does ${OWN_SHIELD_BURN} damage.`])
  })
})
