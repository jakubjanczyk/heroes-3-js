// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import { answerMessage, readMoraleAndLuck } from './adventure-panels.utils.js'
import { readGameData, readKnightsForHire, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import {
  clickBattleButton,
  LOWEST_ROLLS,
  moveActiveStackTo,
  readCombatMessages,
  startBattle
} from './battle.utils.js'
import { aHero, aMonster, aScenario, aTown, aTownDefinition } from './builders.js'
import {
  clickHeroInHeroList,
  clickHeroScreenDismissButton,
  closeHeroScreen,
  getHeroScreen,
  holdRightButtonOnHeroScreenBox,
  readHeroScreenPopup
} from './hero-screen.utils.js'
import {
  enterTownAt,
  holdRightButtonOnHeroForHire,
  leaveTown,
  openTavern
} from './town-screen.utils.js'

const HERO = 'Christian'
const TOWN = { x: 4, y: 3 }
const OTHER_TOWN = { x: 12, y: 3 }

const aHeroBuilding = (name, heroBonuses) => ({ name, description: name, heroBonuses })

const definitions = {
  hero: { ...readGameData('hero.json'), name: HERO },
  heroClasses: readGameData('hero-classes.json'),
  heroes: { CHRISTIAN: readKnightsForHire().CHRISTIAN },
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  tavern: readGameData('tavern.json'),
  buildings: readGameData('buildings.json'),
  towns: {
    CASTLE: {
      ...readGameData('towns.json').CASTLE,
      ...aTownDefinition().build(),
      buildings: {
        STATUE: aHeroBuilding('Statue', { morale: 2 }),
        FOUNTAIN: aHeroBuilding('Fountain', { luck: 2 })
      }
    }
  }
}

const stack = (creature, count = 10) => ({ creature, count })
const ARMY_WITH_NO_MORALE = [stack('PIKEMAN'), stack('IMP')]

const just = (chanceIn24) => () => chanceIn24 / 24 - 0.001
const HIGH_MORALE = (name) => `High morale enables the ${name} to attack again.`

const aHeroWithNoMorale = () =>
  aHero().withName(HERO).withSecondarySkills([]).withArmy(ARMY_WITH_NO_MORALE)

const aTownWith = (...buildings) =>
  aTown().named('Whitemoon').ownedByPlayer().withBuildings(buildings).at(TOWN.x, TOWN.y)

const aMap = (...entities) =>
  aScenario()
    .withSize(16, 7)
    .withEntities(...entities)
    .withDefinitions(definitions)

const startApp = (scenario, appConfig = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random: LOWEST_ROLLS, interactionModalTransitionMs: 0, ...appConfig }
  })

async function openHeroScreenOnMap(scenario) {
  const app = await startApp(scenario)
  await clickHeroInHeroList(app.user, HERO)
  return app
}

describe("a town's building that helps its owner's heroes", () => {
  test('given a building that raises luck when the screen of a hero away from the town opens then luck is 2 higher', async () => {
    await openHeroScreenOnMap(aMap(aHeroWithNoMorale().at(8, 6), aTownWith('FOUNTAIN')))

    expect(readMoraleAndLuck(getHeroScreen())).toEqual(['Morale 0', 'Luck +2'])
  })

  test('given two towns whose buildings raise morale when the player holds the right button on morale then the popup lists both', async () => {
    const { user } = await openHeroScreenOnMap(
      aMap(
        aHeroWithNoMorale().at(8, 6),
        aTownWith('STATUE'),
        aTownWith('STATUE').withId('town-2').named('Kirkwall').at(OTHER_TOWN.x, OTHER_TOWN.y)
      )
    )

    await holdRightButtonOnHeroScreenBox(user, 'Morale')

    const { lines } = readHeroScreenPopup()
    expect(lines.filter((line) => line.includes('Statue'))).toEqual(['Statue +2', 'Statue +2'])
  })

  test("given another player's town with the building when the hero captures it then their morale goes up by 2", async () => {
    const { user } = await openHeroScreenOnMap(
      aMap(aHeroWithNoMorale().at(4, 5), aTownWith('STATUE').ownedBy('blue'))
    )
    expect(readMoraleAndLuck(getHeroScreen())).toEqual(['Morale 0', 'Luck 0'])
    await closeHeroScreen(user)

    await enterTownAt(TOWN.x, TOWN.y)
    await leaveTown(user)
    await clickHeroInHeroList(user, HERO)

    expect(readMoraleAndLuck(getHeroScreen())).toEqual(['Morale +2', 'Luck 0'])
  })

  test("given a dismissed hero offered in the tavern when the player looks at them then their luck is without the building's", async () => {
    const { user } = await openHeroScreenOnMap(
      aMap(
        aHeroWithNoMorale().at(8, 6),
        aHero().withId('hero-2').withName('Sir Mullich').at(4, 5),
        aTownWith('FOUNTAIN', 'TAVERN')
      )
    )
    await clickHeroScreenDismissButton(user)
    await answerMessage(user, 'Yes')
    await clickHeroInHeroList(user, 'Sir Mullich')
    await closeHeroScreen(user)
    await enterTownAt(TOWN.x, TOWN.y)
    await openTavern(user)

    await holdRightButtonOnHeroForHire(user, HERO)

    expect(readMoraleAndLuck(screen.getByRole('tooltip'))[1]).toBe('Luck 0')
  })

  test('given a hero whose morale comes from the building alone when their stack acts with the roll just under 2 in 24 then it acts again', async () => {
    const { user } = await startBattle(
      aMap(
        aHeroWithNoMorale()
          .withArmy([stack('IMP'), stack('PIKEMAN')])
          .at(0, 0),
        aMonster().withType('SKELETON').withCount(100).withStacks(1).at(1, 0),
        aTownWith('STATUE').at(8, 4)
      ),
      { appConfig: { moraleRandom: just(2) } }
    )

    await moveActiveStackTo(user, 3, 2)

    expect(readCombatMessages()).toContain(HIGH_MORALE('Imps'))
  })

  test('given a town garrison without a hero when its stack acts with the lowest morale roll then it does not act again', async () => {
    const garrison = [stack('CENTAUR'), stack('IMP')]
    const { user } = await startApp(
      aMap(
        aHeroWithNoMorale()
          .withArmy([stack('PIKEMAN'), stack('PEASANT')])
          .at(4, 5),
        aTownWith('STATUE').ownedBy('blue').withGarrison(garrison)
      ),
      { moraleRandom: LOWEST_ROLLS }
    )
    confirmTileClickByDispatch(TOWN.x, TOWN.y)
    await waitMs(5000)

    await clickBattleButton(user, 'Defend')
    await clickBattleButton(user, 'Defend')
    await waitMs(5000)

    expect(readCombatMessages()).not.toContain(HIGH_MORALE('Centaurs'))
  })
})
