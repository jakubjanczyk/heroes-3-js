// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { castSpellAt, readCombatMessages, startBattle } from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aHero,
  aMonster,
  anArtifactDefinition,
  aScenario,
  aSpellDefinition
} from './builders.js'
import {
  clickSpellBookControl,
  holdRightButtonOnSpell,
  openSpellBookFromMap,
  readSpellPopup
} from './spell-book.utils.js'

const AIR_ORB = 'AIR_ORB'
const FIRE_ORB = 'FIRE_ORB'
const TRINKET = 'TRINKET'
const MISC_SLOTS = 5

const anOrb = (name, school) =>
  anArtifactDefinition()
    .withName(name)
    .withSlot('MISC')
    .withSpellDamagePercent({ [school]: 50 })
    .build()

const aDamageSpell = (name, schools, damage) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(1)
    .withSchools(schools)
    .withCosts([5, 5, 5, 5])
    .withDamage({ base: [damage, damage, damage, damage], perPower: 0 })
    .describedAs(`${name} description.`)
    .build()

const ODD_DAMAGE = 11
const SORCERY_DAMAGE = 30

const spells = {
  LIGHTNING: aDamageSpell('Lightning', ['AIR'], ODD_DAMAGE),
  ICE: aDamageSpell('Ice', ['WATER'], ODD_DAMAGE),
  ARROW: aDamageSpell('Arrow', ['AIR', 'EARTH', 'FIRE', 'WATER'], 10),
  STRIKE: aDamageSpell('Strike', ['AIR'], SORCERY_DAMAGE)
}

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  artifacts: {
    [AIR_ORB]: anOrb('Air Orb', 'AIR'),
    [FIRE_ORB]: anOrb('Fire Orb', 'FIRE'),
    [TRINKET]: anArtifactDefinition().withName('Trinket').withSlot('MISC').stacking().build()
  },
  spells
}

const aMage = ({ artifacts = [AIR_ORB], secondarySkills = [] } = {}) =>
  aHero()
    .withName('Lord Haart')
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 10 })
    .withSecondarySkills(secondarySkills)
    .withSpellBook(true)
    .withSpells(Object.keys(spells))
    .withArtifacts(artifacts)
    .withArmy(ARMY_THAT_WINS)

const IN_THE_BACKPACK = [...Array(MISC_SLOTS).fill(TRINKET), AIR_ORB]

const ENEMY_HEX = { row: 6, column: 15 }

const aFight = (hero) =>
  aScenario()
    .withSize(3)
    .withEntities(
      hero.at(0, 0),
      aMonster().withType('PIKEMAN').withCount(50).withStacks(1).at(1, 0)
    )
    .withDefinitions(gameDefinitions)

async function castAtThePikemen(hero, spell) {
  const { user } = await startBattle(aFight(hero))
  await castSpellAt(user, spell, ENEMY_HEX)
  return readCombatMessages().at(-1)
}

async function readPopupOf(hero, spell) {
  const { user } = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(3)
      .withEntities(hero.at(0, 0))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
  await openSpellBookFromMap(user)
  await clickSpellBookControl(user, 'Combat spells')
  await holdRightButtonOnSpell(user, spell)
  return readSpellPopup()[1]
}

describe('Orbs behavior', () => {
  describe('battle damage', () => {
    test('given a hero wearing an Air Orb when they cast an Air spell then it does half as much again, rounded down', async () => {
      expect(await castAtThePikemen(aMage(), 'Lightning')).toMatch(/^The Lightning does 16 damage./)
    })

    test('given a hero wearing an Air Orb when they cast a Water spell then the damage is not raised', async () => {
      expect(await castAtThePikemen(aMage(), 'Ice')).toMatch(/^The Ice does 11 damage./)
    })

    test('given a hero with Basic Sorcery and an Air Orb when they cast then Sorcery raises it and rounds down before the Orb does', async () => {
      const hero = aMage({ secondarySkills: [{ skill: 'SORCERY', level: 'BASIC' }] })

      expect(await castAtThePikemen(hero, 'Strike')).toMatch(/^The Strike does 46 damage./)
    })

    test('given a hero wearing an Air Orb and a Fire Orb when they cast a spell of both schools then it is raised by half once', async () => {
      const hero = aMage({ artifacts: [AIR_ORB, FIRE_ORB] })

      expect(await castAtThePikemen(hero, 'Arrow')).toMatch(/^The Arrow does 15 damage./)
    })

    test('given a hero with the Air Orb in the backpack when they cast an Air spell then the damage is not raised', async () => {
      const hero = aMage({ artifacts: IN_THE_BACKPACK })

      expect(await castAtThePikemen(hero, 'Lightning')).toMatch(/^The Lightning does 11 damage./)
    })

    test('given a computer hero wearing an Air Orb when it casts an Air spell then the damage is raised', async () => {
      const enemy = aHero()
        .withId('hero-2')
        .withName('Valeska')
        .ownedBy('blue')
        .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 2 })
        .withSpellBook(true)
        .withSpells(['LIGHTNING'])
        .withArtifacts([AIR_ORB])
        .withArmy([{ creature: 'SWORDSMAN', count: 10 }])
      await startBattle(
        aScenario()
          .withSize(3)
          .withEntities(
            aHero()
              .withName('Lord Haart')
              .withArmy([{ creature: 'PIKEMAN', count: 10 }])
              .at(0, 0),
            enemy.at(1, 0)
          )
          .withDefinitions(gameDefinitions)
      )
      await waitMs(1000)

      expect(readCombatMessages()).toContainEqual(
        expect.stringMatching(/^The Lightning does 16 damage./)
      )
    })
  })

  describe('spell book', () => {
    test('given a hero wearing an Air Orb when the player right-clicks an Air spell then the popup shows the raised damage', async () => {
      expect(await readPopupOf(aMage(), 'Lightning')).toBe(
        'Lightning description. Does 16 points of damage.'
      )
    })

    test('given a hero with the Air Orb in the backpack when the player right-clicks an Air spell then the popup shows the normal damage', async () => {
      expect(await readPopupOf(aMage({ artifacts: IN_THE_BACKPACK }), 'Lightning')).toBe(
        'Lightning description. Does 11 points of damage.'
      )
    })
  })
})
