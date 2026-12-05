// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { expectHeroAt } from './adventure-map.utils.js'
import { getTownInTownList, readMovementPointsOf } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario, aTown, aTownDefinition } from './builders.js'
import {
  cancelTownGate,
  clickBuildingOnPicture,
  getVisitingHero,
  goThroughTownGate,
  leaveTown,
  queryTownGate,
  readTownGatePrompt,
  readTownGateTowns,
  readTownMessage,
  readTownName
} from './town-screen.utils.js'

const HERO = 'Sir Christian'
const GATE = 'Ember Gate'
const ONLY_VISITING_HEROES = 'Only visiting heroes may use the Town Gate.'

const gate = { name: GATE, cost: { GOLD_PILE: 1000 }, townGate: true }

const aGateTownType = (name) =>
  aTownDefinition()
    .withName(name)
    .withBuildings({ GATE: gate })
    .withHall([[['VILLAGE_HALL'], ['GATE']]])
    .withPicture({ VILLAGE_HALL: { x: 100, y: 100 }, GATE: { x: 300, y: 100 } })
    .build()

const gameDefinitions = {
  hero: { name: HERO },
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  towns: { ASH: aGateTownType('Ash'), STONE: aGateTownType('Stone') }
}

const anAshTown = (id, name, x, buildings = ['GATE']) =>
  aTown().withId(id).withType('ASH').named(name).ownedByPlayer().withBuildings(buildings).at(x, 2)

const ashgate = (buildings) => anAshTown('town-1', 'Ashgate', 2, buildings)
const emberfall = () => anAshTown('town-2', 'Emberfall', 8)

const aGateScenario = ({ hero = aHero().withName(HERO).at(2, 2), others = [] } = {}) =>
  aScenario()
    .withSize(30, 6)
    .withEntities(hero, ashgate(), emberfall(), ...others)
    .withDefinitions(gameDefinitions)

function setupApp(scenario = aGateScenario(), { eventLog } = {}) {
  return setupMovementBehaviorApp({ loadGameOptions: scenario.build(), eventLog })
}

async function clickGateInAshgate(scenario) {
  const app = await setupApp(scenario)
  await app.user.dblClick(getTownInTownList('Ashgate'))
  await clickBuildingOnPicture(app.user, GATE)
  return app
}

describe('Castle Gate', () => {
  test("a visiting hero clicking the gate is offered the player's other towns of that type with a gate", async () => {
    await clickGateInAshgate(aGateScenario({ others: [anAshTown('town-3', 'Cinderhold', 14)] }))

    expect(readTownGatePrompt()).toBe('Select a town through the gate.')
    expect(readTownGateTowns()).toEqual(['Emberfall', 'Cinderhold'])
  })

  test('a town of that type without a gate is not offered', async () => {
    await clickGateInAshgate(aGateScenario({ others: [anAshTown('town-3', 'Cinderhold', 14, [])] }))

    expect(readTownGateTowns()).toEqual(['Emberfall'])
  })

  test('a town with a hero in its entrance is not offered', async () => {
    await clickGateInAshgate(
      aGateScenario({
        others: [
          aHero().withId('hero-2').withName('Adela').at(8, 2),
          anAshTown('town-3', 'Cinderhold', 14)
        ]
      })
    )

    expect(readTownGateTowns()).toEqual(['Cinderhold'])
  })

  test("another player's town and a town of another type are not offered", async () => {
    await clickGateInAshgate(
      aGateScenario({
        others: [
          anAshTown('town-3', 'Cinderhold', 14).ownedBy('blue'),
          anAshTown('town-4', 'Granite', 20).withType('STONE')
        ]
      })
    )

    expect(readTownGateTowns()).toEqual(['Emberfall'])
  })

  test("going through the gate puts the hero in the other town's entrance with the same movement points, visiting it", async () => {
    const { user } = await clickGateInAshgate()
    const movementPoints = readMovementPointsOf(HERO)

    await goThroughTownGate(user, 'Emberfall')

    expect(readTownName()).toBe('Emberfall')
    expect(getVisitingHero(HERO)).toBeTruthy()
    expect(readMovementPointsOf(HERO)).toEqual(movementPoints)
    await leaveTown(user)
    expectHeroAt(8, 2)
  })

  test('cancelling leaves the hero in the town', async () => {
    const { user } = await clickGateInAshgate()

    await cancelTownGate(user)

    expect(queryTownGate()).toBeNull()
    expect(readTownName()).toBe('Ashgate')
    await leaveTown(user)
    expectHeroAt(2, 2)
  })

  test('without a visiting hero the gate says only visiting heroes may use it', async () => {
    await clickGateInAshgate(aGateScenario({ hero: aHero().withName(HERO).at(2, 4) }))

    expect(readTownMessage()).toBe(ONLY_VISITING_HEROES)
    expect(queryTownGate()).toBeNull()
  })

  test('after going through the gate and reloading, the hero is still in the other town', async () => {
    const eventLog = createMemoryEventLog()
    const app = await setupApp(aGateScenario(), { eventLog })
    await app.user.dblClick(getTownInTownList('Ashgate'))
    await clickBuildingOnPicture(app.user, GATE)
    await goThroughTownGate(app.user, 'Emberfall')

    await setupApp(aGateScenario(), { eventLog })

    expectHeroAt(8, 2)
  })
})
