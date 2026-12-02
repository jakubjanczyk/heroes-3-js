// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  holdRightButtonOnInfoBoxArmySlot,
  queryInfoBoxHelpPopup
} from './adventure-panels.utils.js'
import { readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aCreatureDefinition, aHero, aScenario, aTown } from './builders.js'
import {
  queryCreatureWindow,
  readCreatureWindowAbilities,
  readCreatureWindowCount,
  readCreatureWindowMoraleAndLuck,
  readCreatureWindowStats,
  readCreatureWindowTitle,
  releaseRightButton
} from './creature-window.utils.js'
import {
  clickHeroInHeroList,
  getHeroScreen,
  holdRightButtonOnHeroScreenArmySlot
} from './hero-screen.utils.js'
import {
  enterTownAt,
  holdRightButtonOnGarrisonSlot,
  holdRightButtonOnVisitingHeroSlot
} from './town-screen.utils.js'

const HERO_NAME = 'Sir Christian'

const CREATURES = {
  SPEARMAN: aCreatureDefinition()
    .withName('Spearman')
    .withNamePlural('Spearmen')
    .withAttack(4)
    .withDefense(5)
    .withDamage({ min: 1, max: 3 })
    .withHealth(10)
    .withSpeed(4)
    .build(),
  SLINGER: aCreatureDefinition()
    .withName('Slinger')
    .withNamePlural('Slingers')
    .withDamage({ min: 2, max: 2 })
    .withShots(12)
    .withAbilities(['ranged'])
    .withAbilityText('Shoots twice.')
    .build(),
  BONE_GUARD: aCreatureDefinition()
    .withName('Bone Guard')
    .withNamePlural('Bone Guards')
    .withAbilities(['undead'])
    .withAbilityText('Undead.')
    .build()
}

const gameDefinitions = {
  hero: { ...readGameData('hero.json'), name: HERO_NAME },
  heroClasses: readGameData('hero-classes.json'),
  monsters: CREATURES,
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json')
}

const stack = (creature, count) => ({ creature, count })

const NO_HERO_SKILLS = { attack: 0, defense: 0, power: 1, knowledge: 1 }
const ATTACK_2_DEFENSE_3 = { attack: 2, defense: 3, power: 1, knowledge: 1 }

// The hero starts at (4, 5), two tiles below Whitemoon's entrance at (4, 3).
const aCreatureScenario = ({
  army = [stack('SPEARMAN', 10)],
  primarySkills = NO_HERO_SKILLS,
  garrison = []
} = {}) =>
  aScenario()
    .withSize(8, 7)
    .withEntities(
      aHero().at(4, 5).withArmy(army).withPrimarySkills(primarySkills),
      aTown().named('Whitemoon').ownedByPlayer().at(4, 3).withGarrison(garrison)
    )
    .withDefinitions(gameDefinitions)

async function setupApp(scenario = aCreatureScenario()) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
}

async function startOnHeroScreen(scenario) {
  const app = await setupApp(scenario)
  await clickHeroInHeroList(app.user, HERO_NAME)
  getHeroScreen()
  return app
}

describe('creature info window behavior', () => {
  describe('on the hero screen', () => {
    test("holding the right button on a stack shows the creature's name and the stack's count", async () => {
      const { user } = await startOnHeroScreen(aCreatureScenario())

      await holdRightButtonOnHeroScreenArmySlot(user, 1)

      expect(readCreatureWindowTitle()).toBe('Spearman')
      expect(readCreatureWindowCount()).toBe('10')
    })

    test('the window lists every stat, with empty Shots for a creature that does not shoot and Health Left kept for battle', async () => {
      const { user } = await startOnHeroScreen(aCreatureScenario())

      await holdRightButtonOnHeroScreenArmySlot(user, 1)

      expect(readCreatureWindowStats()).toEqual([
        'Attack 4',
        'Defense 5',
        'Shots',
        'Damage 1 - 3',
        'Health 10',
        'Health Left',
        'Speed 4'
      ])
    })

    test('releasing the right button closes the window', async () => {
      const { user } = await startOnHeroScreen(aCreatureScenario())
      await holdRightButtonOnHeroScreenArmySlot(user, 1)

      await releaseRightButton(user)

      expect(queryCreatureWindow()).toBeNull()
    })

    test("the hero's Attack and Defense show after the creature's own", async () => {
      const { user } = await startOnHeroScreen(
        aCreatureScenario({ primarySkills: ATTACK_2_DEFENSE_3 })
      )

      await holdRightButtonOnHeroScreenArmySlot(user, 1)

      expect(readCreatureWindowStats().slice(0, 2)).toEqual(['Attack 4 (6)', 'Defense 5 (8)'])
    })

    test('a shooter shows its shots, and a damage with one value shows it once', async () => {
      const { user } = await startOnHeroScreen(aCreatureScenario({ army: [stack('SLINGER', 5)] }))

      await holdRightButtonOnHeroScreenArmySlot(user, 1)

      expect(readCreatureWindowStats()).toEqual([
        'Attack 4',
        'Defense 5',
        'Shots 12',
        'Damage 2',
        'Health 10',
        'Health Left',
        'Speed 4'
      ])
    })

    test("the window shows the creature's abilities", async () => {
      const { user } = await startOnHeroScreen(aCreatureScenario({ army: [stack('SLINGER', 5)] }))

      await holdRightButtonOnHeroScreenArmySlot(user, 1)

      expect(readCreatureWindowAbilities()).toBe('Shoots twice.')
    })

    test('a creature with no abilities shows none', async () => {
      const { user } = await startOnHeroScreen(aCreatureScenario())

      await holdRightButtonOnHeroScreenArmySlot(user, 1)

      expect(readCreatureWindowAbilities()).toBeNull()
    })

    test("a stack shows the hero's morale, lowered by undead in the army", async () => {
      const { user } = await startOnHeroScreen(
        aCreatureScenario({ army: [stack('SPEARMAN', 10), stack('BONE_GUARD', 5)] })
      )

      await holdRightButtonOnHeroScreenArmySlot(user, 1)

      expect(readCreatureWindowMoraleAndLuck()).toEqual(['Morale -1', 'Luck 0'])
    })

    test("undead keep neutral morale whatever the hero's", async () => {
      const { user } = await startOnHeroScreen(
        aCreatureScenario({ army: [stack('SPEARMAN', 10), stack('BONE_GUARD', 5)] })
      )

      await holdRightButtonOnHeroScreenArmySlot(user, 2)

      expect(readCreatureWindowMoraleAndLuck()).toEqual(['Morale 0', 'Luck 0'])
    })
  })

  describe('in the info box', () => {
    test('holding the right button on a stack shows its window', async () => {
      const { user } = await setupApp(aCreatureScenario({ primarySkills: ATTACK_2_DEFENSE_3 }))

      await holdRightButtonOnInfoBoxArmySlot(user, 1)

      expect(readCreatureWindowStats()[0]).toBe('Attack 4 (6)')
    })

    test("a stack's window takes the place of the info box's help popup", async () => {
      const { user } = await setupApp()

      await holdRightButtonOnInfoBoxArmySlot(user, 1)

      expect(queryInfoBoxHelpPopup()).toBeNull()
    })
  })

  describe('in a town', () => {
    test("a garrison stack's window shows the creature's own stats", async () => {
      const { user } = await setupApp(
        aCreatureScenario({
          primarySkills: ATTACK_2_DEFENSE_3,
          garrison: [stack('SPEARMAN', 7)]
        })
      )
      await enterTownAt(4, 3)

      await holdRightButtonOnGarrisonSlot(user, 1)

      expect(readCreatureWindowStats()[0]).toBe('Attack 4')
    })

    test("a visiting hero's stack shows the hero's Attack", async () => {
      const { user } = await setupApp(aCreatureScenario({ primarySkills: ATTACK_2_DEFENSE_3 }))
      await enterTownAt(4, 3)

      await holdRightButtonOnVisitingHeroSlot(user, 1)

      expect(readCreatureWindowStats()[0]).toBe('Attack 4 (6)')
    })
  })
})
