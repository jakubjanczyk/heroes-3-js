// @vitest-environment jsdom
import { describe, test } from 'vitest'

import { endTurns, expectResourceTotal } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario } from './builders.js'

const gameDefinitions = {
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
})
