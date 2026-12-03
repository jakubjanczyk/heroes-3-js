// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  confirmMove,
  dispatchTileClick,
  expectHeroAt,
  expectPreviewTargetAt
} from './adventure-map.utils.js'
import {
  answerMessage,
  clickEndTurnButton,
  END_TURN_REMINDER,
  expectCalendarDate,
  getSleepHeroButton,
  readHeroList,
  readMessage,
  readSelectedHeroInHeroList
} from './adventure-panels.utils.js'
import { readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario } from './builders.js'
import { clickHeroInHeroList } from './hero-screen.utils.js'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json')
}

const FAR_BEYOND_ONE_DAY = 25

const aHeroNamed = (id, name) =>
  aHero()
    .withId(id)
    .withName(name)
    .withArmy([{ creature: 'PIKEMAN', count: 5 }])

const CHRISTIAN = () => aHeroNamed('hero-1', 'Sir Christian')
const VALESKA = () => aHeroNamed('hero-2', 'Valeska')

const aOneHeroScenario = () =>
  aScenario().withSize(30, 3).withEntities(CHRISTIAN().at(0, 0)).withDefinitions(gameDefinitions)

const aTwoHeroScenario = () =>
  aScenario()
    .withSize(30, 3)
    .withEntities(CHRISTIAN().at(0, 0), VALESKA().at(0, 2))
    .withDefinitions(gameDefinitions)

async function setupApp(scenario = aOneHeroScenario()) {
  return setupMovementBehaviorApp({ loadGameOptions: scenario.build() })
}

async function spendAllMovementPoints(user) {
  await confirmMove(user, FAR_BEYOND_ONE_DAY, 0)
}

describe('end turn reminder behavior', () => {
  test('given a hero with movement points left when the player clicks End turn then it asks whether to end the turn', async () => {
    const { user } = await setupApp()

    await clickEndTurnButton(user)

    expect(readMessage()).toBe(END_TURN_REMINDER)
  })

  test('given the question is open when the player answers Yes then the next day starts', async () => {
    const { user } = await setupApp()
    await clickEndTurnButton(user)

    await answerMessage(user, 'Yes')

    expectCalendarDate({ month: 1, week: 1, day: 2 })
  })

  test('given the question is open when the player answers No then it is still the same day and the hero keeps the movement points left', async () => {
    const { user } = await setupApp()
    await confirmMove(user, 3, 0)
    const [heroBeforeEndTurn] = readHeroList()
    await clickEndTurnButton(user)

    await answerMessage(user, 'No')

    expectCalendarDate({ month: 1, week: 1, day: 1 })
    expect(heroBeforeEndTurn).not.toBe('Sir Christian 1500')
    expect(readHeroList()).toEqual([heroBeforeEndTurn])
  })

  test('given a planned route when the player answers No then the route is still shown and the same hero is selected', async () => {
    const { user } = await setupApp(aTwoHeroScenario())
    await clickHeroInHeroList(user, 'Valeska')
    dispatchTileClick(4, 2)
    await clickEndTurnButton(user)

    await answerMessage(user, 'No')

    expectPreviewTargetAt(4, 2)
    expect(readSelectedHeroInHeroList()).toEqual(['Valeska'])
  })

  test('given the hero has no movement points left when the player clicks End turn then the next day starts without asking', async () => {
    const { user } = await setupApp()
    await spendAllMovementPoints(user)

    await clickEndTurnButton(user)

    expect(readMessage()).toBeNull()
    expectCalendarDate({ month: 1, week: 1, day: 2 })
  })

  test('given the only hero with movement points left is asleep when the player clicks End turn then the next day starts without asking', async () => {
    const { user } = await setupApp()
    await user.click(getSleepHeroButton())

    await clickEndTurnButton(user)

    expect(readMessage()).toBeNull()
    expectCalendarDate({ month: 1, week: 1, day: 2 })
  })

  test('given the selected hero has no movement points but another hero has when the player clicks End turn then it asks', async () => {
    const { user } = await setupApp(aTwoHeroScenario())
    await spendAllMovementPoints(user)
    expectHeroAt(15, 0)

    await clickEndTurnButton(user)

    expect(readMessage()).toBe(END_TURN_REMINDER)
  })
})
