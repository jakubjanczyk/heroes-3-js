// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  answerMessage,
  endTurns,
  expectResourceTotal,
  readMessage
} from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario } from './builders.js'
import {
  clickHeroInHeroList,
  clickHeroScreenBox,
  clickHeroScreenDismissButton,
  holdRightButtonOnHeroScreenBox,
  hoverOnHeroScreenBox,
  readHeroScreenBox,
  readHeroScreenBoxPicture,
  readHeroScreenPopup,
  readHeroScreenPopupPicture,
  readHeroScreenStatusBar
} from './hero-screen.utils.js'

const GOLD_HERO = 'Goldhand'
const MERCURY_HERO = 'Quickhand'
const PLAIN_HERO = 'Nobody'
const GOLD_SPECIALTY = {
  name: '+350 Gold',
  description: "Increases kingdom's income by 350 gold per day."
}
const MERCURY_SPECIALTY = {
  name: '+1 Mercury',
  description: "Increases kingdom's mercury production by 1 per day."
}

const ARCHER = 'Bowyer'
const ARCHERY_SPECIALTY = {
  name: 'Archery',
  description: 'Receives a 5% per level bonus to Archery skill percentage.',
  secondarySkill: 'ARCHERY'
}

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  resources: readGameData('resources.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  heroes: {
    GOLDHAND: {
      name: GOLD_HERO,
      heroClass: 'KNIGHT',
      specialty: GOLD_SPECIALTY,
      dailyIncome: { GOLD_PILE: 350 }
    },
    BOWYER: { name: ARCHER, heroClass: 'KNIGHT', specialty: ARCHERY_SPECIALTY },
    QUICKHAND: {
      name: MERCURY_HERO,
      heroClass: 'KNIGHT',
      specialty: MERCURY_SPECIALTY,
      dailyIncome: { MERCURY_PILE: 1 }
    }
  }
}

const aGoldHero = () => aHero().withName(GOLD_HERO).withSecondarySkills([])
const aMercuryHero = () =>
  aHero().withId('hero-2').withName(MERCURY_HERO).withSecondarySkills([]).at(2, 0)
const aPlainHero = () =>
  aHero().withId('hero-3').withName(PLAIN_HERO).withSecondarySkills([]).at(3, 0)

const aScenarioWith = (...heroes) =>
  aScenario()
    .withSize(4)
    .withEntities(...heroes)
    .withDefinitions(gameDefinitions)

async function setupApp(scenario, { eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })
}

async function openHeroScreenOf(heroName, scenario) {
  const app = await setupApp(scenario)
  await clickHeroInHeroList(app.user, heroName)
  return app
}

describe('hero specialties behavior', () => {
  describe('the specialty box', () => {
    test('given a hero with a specialty when the hero screen opens then the Specialty box shows its name', async () => {
      await openHeroScreenOf(GOLD_HERO, aScenarioWith(aGoldHero()))

      expect(readHeroScreenBox('Specialty')).toBe('+350 Gold')
    })

    test('given a hero with a resource a day when the hero screen opens then the Specialty box shows that resource', async () => {
      await openHeroScreenOf(MERCURY_HERO, aScenarioWith(aMercuryHero()))

      expect(readHeroScreenBoxPicture('Specialty')).toBe('Mercury')
    })

    test("given a skill specialist when the hero screen opens then the Specialty box shows the skill's picture", async () => {
      await openHeroScreenOf(ARCHER, aScenarioWith(aHero().withName(ARCHER)))

      expect(readHeroScreenBoxPicture('Specialty')).toBe('Archery')
    })

    test("holding the right button on a skill specialist's Specialty box shows the skill's picture", async () => {
      const { user } = await openHeroScreenOf(ARCHER, aScenarioWith(aHero().withName(ARCHER)))

      await holdRightButtonOnHeroScreenBox(user, 'Specialty')

      expect(readHeroScreenPopupPicture()).toBe('Archery')
    })

    test('hovering the Specialty box says View Special Ability Info', async () => {
      const { user } = await openHeroScreenOf(GOLD_HERO, aScenarioWith(aGoldHero()))

      await hoverOnHeroScreenBox(user, 'Specialty')

      expect(readHeroScreenStatusBar()).toBe('View Special Ability Info')
    })

    test('holding the right button on the Specialty box shows its description', async () => {
      const { user } = await openHeroScreenOf(GOLD_HERO, aScenarioWith(aGoldHero()))

      await holdRightButtonOnHeroScreenBox(user, 'Specialty')

      expect(readHeroScreenPopup().lines).toEqual([GOLD_SPECIALTY.description])
    })

    test('clicking the Specialty box shows its description in a message', async () => {
      const { user } = await openHeroScreenOf(GOLD_HERO, aScenarioWith(aGoldHero()))

      await clickHeroScreenBox(user, 'Specialty')

      expect(readMessage()).toBe(GOLD_SPECIALTY.description)
    })

    test("given a hero not in the heroes' data when the hero screen opens then the Specialty box is empty", async () => {
      await openHeroScreenOf(PLAIN_HERO, aScenarioWith(aPlainHero()))

      expect(readHeroScreenBox('Specialty')).toBe('')
    })
  })

  describe('resources a day', () => {
    test('a hero with +350 gold a day brings 350 gold on the next day', async () => {
      const { user } = await setupApp(aScenarioWith(aGoldHero()))

      await endTurns(user, 1)

      expectResourceTotal('Gold', 350)
    })

    test('a hero with +1 mercury a day brings 1 mercury on the next day', async () => {
      const { user } = await setupApp(aScenarioWith(aMercuryHero()))

      await endTurns(user, 1)

      expectResourceTotal('Mercury', 1)
    })

    test('on the first day a specialty has brought nothing yet', async () => {
      await setupApp(aScenarioWith(aGoldHero()))

      expectResourceTotal('Gold', 0)
    })

    test('each specialty hero brings their own income', async () => {
      const { user } = await setupApp(aScenarioWith(aGoldHero(), aMercuryHero().withId('hero-2')))

      await endTurns(user, 1)

      expectResourceTotal('Gold', 350)
      expectResourceTotal('Mercury', 1)
    })

    test("a computer player's specialty hero brings nothing to the player", async () => {
      const { user } = await setupApp(aScenarioWith(aPlainHero(), aGoldHero().ownedBy('blue')))

      await endTurns(user, 1)

      expectResourceTotal('Gold', 0)
    })

    test('given the hero was dismissed when the day ends then the specialty brings nothing', async () => {
      const { user } = await openHeroScreenOf(GOLD_HERO, aScenarioWith(aGoldHero(), aPlainHero()))
      await clickHeroScreenDismissButton(user)
      await answerMessage(user, 'Yes')

      await endTurns(user, 1)

      expectResourceTotal('Gold', 0)
    })

    test('after a reload and another day the income has been paid once for each day', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aScenarioWith(aGoldHero())
      const { user: firstUser } = await setupApp(scenario, { eventLog })
      await endTurns(firstUser, 1)

      const { user } = await setupApp(scenario, { eventLog })
      await endTurns(user, 1)

      expectResourceTotal('Gold', 700)
    })
  })
})
