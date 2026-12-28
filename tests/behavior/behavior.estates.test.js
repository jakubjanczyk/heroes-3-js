// @vitest-environment jsdom
import { describe, test } from 'vitest'

import { endTurns, expectResourceTotal } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario } from './builders.js'

const aSkillSpecialist = (name, skill) => ({
  name,
  heroClass: 'KNIGHT',
  specialty: { name: skill, description: 'Receives a 5% per level bonus.', secondarySkill: skill }
})

const STEWARD = 'Steward'
const LEVEL_3_EXPERIENCE = 2000

const gameDefinitions = {
  heroes: { STEWARD: aSkillSpecialist(STEWARD, 'ESTATES') },
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  resources: readGameData('resources.json'),
  secondarySkills: readGameData('secondary-skills.json')
}

const estates = (level) => [{ skill: 'ESTATES', level }]

const aScenarioWith = (...heroes) =>
  aScenario()
    .withSize(4)
    .withEntities(...heroes)
    .withDefinitions(gameDefinitions)

async function setupApp(scenario, { eventLog } = {}) {
  return setupMovementBehaviorApp({ loadGameOptions: scenario.build(), eventLog })
}

describe('Estates behavior', () => {
  test.each([
    { level: 'BASIC', gold: 125 },
    { level: 'ADVANCED', gold: 250 },
    { level: 'EXPERT', gold: 500 }
  ])('a hero with $level Estates brings $gold gold on the next day', async ({ level, gold }) => {
    const { user } = await setupApp(aScenarioWith(aHero().withSecondarySkills(estates(level))))

    await endTurns(user, 1)

    expectResourceTotal('Gold', gold)
  })

  test('on the first day Estates has brought nothing yet', async () => {
    await setupApp(aScenarioWith(aHero().withSecondarySkills(estates('EXPERT'))))

    expectResourceTotal('Gold', 0)
  })

  test('each hero with Estates brings their own gold', async () => {
    const { user } = await setupApp(
      aScenarioWith(
        aHero().withSecondarySkills(estates('BASIC')),
        aHero().withId('hero-2').withSecondarySkills(estates('ADVANCED')).at(2, 0)
      )
    )

    await endTurns(user, 1)

    expectResourceTotal('Gold', 375)
  })

  test('a hero without Estates brings nothing', async () => {
    const { user } = await setupApp(aScenarioWith(aHero().withSecondarySkills([])))

    await endTurns(user, 1)

    expectResourceTotal('Gold', 0)
  })

  test('after a reload and another day the gold has been paid once for each day', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aScenarioWith(aHero().withSecondarySkills(estates('BASIC')))
    const { user: firstUser } = await setupApp(scenario, { eventLog })
    await endTurns(firstUser, 1)

    const { user } = await setupApp(scenario, { eventLog })
    await endTurns(user, 1)

    expectResourceTotal('Gold', 250)
  })

  describe('a hero who specialises in Estates', () => {
    const aLevel3Steward = () =>
      aHero()
        .withName(STEWARD)
        .withExperience(LEVEL_3_EXPERIENCE)
        .withSecondarySkills(estates('BASIC'))

    test('given an Estates specialist at level 3 with Basic Estates when the next day starts then they bring 15% more gold, rounded to the nearest', async () => {
      const { user } = await setupApp(aScenarioWith(aLevel3Steward()))

      await endTurns(user, 1)

      expectResourceTotal('Gold', 144)
    })

    test('given an Estates specialist when the page reloads and another day passes then each day brought the bigger amount', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aScenarioWith(aLevel3Steward())
      const { user: firstUser } = await setupApp(scenario, { eventLog })
      await endTurns(firstUser, 1)

      const { user } = await setupApp(scenario, { eventLog })
      await endTurns(user, 1)

      expectResourceTotal('Gold', 288)
    })
  })
})
