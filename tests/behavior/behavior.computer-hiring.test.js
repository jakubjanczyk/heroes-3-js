// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import {
  countHeroesOnMap,
  expectResourceNotPresent,
  holdRightButtonOn
} from './adventure-map.utils.js'
import { clickEndTurn } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readKnightsForHire,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { aHero, aResource, aScenario, aTown } from './builders.js'
import { definitionsWithDearBuildings, endTurnAndWaitForComputer } from './computer-towns.utils.js'

const LOWEST_ROLLS = () => 0
const COMPUTER_TURN_MS = 2000
const STEP_MS = 100
const TWO_STEPS_MS = 250

const TOWN = { x: 15, y: 3 }
const RED_HERO = { x: 1, y: 1 }

const PRICE_BLUE_HAS_ON_ITS_SECOND_TURN = { GOLD_PILE: 8000 }

const definitions = { ...definitionsWithDearBuildings(), heroes: readKnightsForHire() }

const aBlueTown = () => aTown().ownedBy('blue').withBuildings(['TAVERN']).at(TOWN.x, TOWN.y)

const aPile = (number, { x, y }) => aResource().withId(`pile-${number}`).at(x, y)

const blueHeroes = (count) =>
  Array.from({ length: count }, (_, index) =>
    aHero()
      .withId(`blue-hero-${index + 1}`)
      .withName(`Blue ${index + 1}`)
      .ownedBy('blue')
      .at(10 + index, 6)
  )

const piles = (count) =>
  Array.from({ length: count }, (_, index) => aPile(index + 1, { x: 10 + index, y: 5 }))

const aHiringScenario = (...entities) =>
  aScenario()
    .withSize(30, 7)
    .withRockAround(RED_HERO.x, RED_HERO.y)
    .withEntities(aHero().at(RED_HERO.x, RED_HERO.y), aBlueTown(), ...entities)
    .withDefinitions(definitions)

const setupApp = (scenario, options = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random: LOWEST_ROLLS },
    ...options
  })

describe('computer players hiring behavior', () => {
  test('given blue has no hero when its turn comes then it hires one who takes the pile beside the town the same day', async () => {
    const { user } = await setupApp(aHiringScenario(aPile(1, { x: 18, y: 4 })))

    await endTurnAndWaitForComputer(user)

    expectResourceNotPresent('pile-1')
  })

  test('given blue has no hero and too little gold when its turns pass then it puts off a building and hires once it has the price', async () => {
    const { user } = await setupApp(
      aHiringScenario().withDefinitions({
        ...definitionsWithDearBuildings({ buildingCosts: { TOWN_HALL: { GOLD_PILE: 1000 } } }),
        heroes: readKnightsForHire(),
        tavern: { ...definitions.tavern, cost: PRICE_BLUE_HAS_ON_ITS_SECOND_TURN }
      })
    )

    await endTurnAndWaitForComputer(user)
    const heroesAfterFirstTurn = countHeroesOnMap()
    await endTurnAndWaitForComputer(user)

    expect(heroesAfterFirstTurn).toBe(1)
    expect(countHeroesOnMap()).toBe(2)
  })

  test('given two heroes for hire when blue hires then it takes the one with the stronger army', async () => {
    const { ORRIN, VALESKA, ...others } = definitions.heroes
    const { user } = await setupApp(
      aHiringScenario().withDefinitions({
        ...definitions,
        heroes: {
          ORRIN: { ...ORRIN, startingArmy: [{ creature: 'PIKEMAN', min: 20, max: 20 }] },
          VALESKA: { ...VALESKA, startingArmy: [{ creature: 'ANGEL', min: 1, max: 1 }] },
          ...others
        }
      })
    )

    await endTurnAndWaitForComputer(user)
    await holdRightButtonOn(user, TOWN.x, TOWN.y)

    expect(screen.getByRole('tooltip').textContent).toContain('Valeska')
  })

  test("given more than five things to gather for its one hero when blue's turn comes then it hires a second", async () => {
    const { user } = await setupApp(aHiringScenario(...blueHeroes(1), ...piles(6)))

    await endTurnAndWaitForComputer(user)

    expect(countHeroesOnMap()).toBe(3)
  })

  test.each([
    ['five things to gather for its one hero', { heroes: 1, things: 5 }],
    ['three heroes and plenty to gather', { heroes: 3, things: 16 }]
  ])("given %s when blue's turn comes then it hires nobody", async (_limit, { heroes, things }) => {
    const { user } = await setupApp(aHiringScenario(...blueHeroes(heroes), ...piles(things)))

    await endTurnAndWaitForComputer(user)

    expect(countHeroesOnMap()).toBe(1 + heroes)
  })

  test("given the page reloads during blue's turn after it hired then blue has only the one new hero", async () => {
    const scenario = aHiringScenario(aPile(1, { x: 25, y: 4 }))
    const options = { eventLog: createMemoryEventLog(), movementStepDelayMs: STEP_MS }
    const beforeReload = await setupApp(scenario, options)
    await clickEndTurn(beforeReload.user)
    await waitMs(TWO_STEPS_MS)

    await setupApp(scenario, options)
    await waitMs(COMPUTER_TURN_MS)

    expect(countHeroesOnMap()).toBe(2)
  })
})
