// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  confirmTileClickByDispatch,
  dispatchTileClick,
  expectPreviewOverLimitDashAt,
  expectPreviewOverLimitTargetAt,
  getMapCursor,
  getPreviewOverLimitDashAt,
  hoverTile
} from './adventure-map.utils.js'
import {
  closeInteractionModal,
  endTurns,
  getTownInTownList,
  readMovementPointsOf
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  readKnightsForHire,
  setupMovementBehaviorApp
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import { aBonusObject, aHero, anArtifactDefinition, aScenario, aTown } from './builders.js'
import { hireHero, openTavern } from './town-screen.utils.js'

const HERO = 'Wanderer'
const HIRED_HERO = 'Orrin'

const BOOTS = 'BOOTS'
const STABLES = 'STABLES'

const basic = (skill) => ({ skill, level: 'BASIC' })

const aSkillSpecialist = (name, skill, extra = {}) => ({
  name,
  heroClass: 'KNIGHT',
  specialty: {
    name: skill,
    description: 'Receives a 5% per level bonus.',
    secondarySkill: skill,
    ...extra
  }
})

const PATHFINDER = 'Pathfinder'
const LEVEL_10_EXPERIENCE = 14700

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: {
    ...readGameData('heroes.json'),
    PATHFINDER: aSkillSpecialist(PATHFINDER, 'LOGISTICS')
  },
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  artifacts: {
    [BOOTS]: anArtifactDefinition()
      .withName('Boots of Speed')
      .withSlot('FEET')
      .withLandMovementPoints(600)
      .build()
  },
  bonusObjects: {
    [STABLES]: {
      name: 'Stables',
      footprint: [],
      visits: 'whileBonusLasts',
      rewards: [{ type: 'weekMovementPoints', amount: 400 }],
      messages: { gives: 'Horses for the week.', visited: 'No more horses this week.' }
    },
    WITCH_HUT: readGameData('bonus-objects.json').WITCH_HUT
  }
}

const aLogistician = (level = 'BASIC', { artifacts = [] } = {}) =>
  aHero()
    .withName(HERO)
    .withSecondarySkills([{ skill: 'LOGISTICS', level }])
    .withArtifacts(artifacts)

const aRow = (hero, ...others) =>
  aScenario()
    .withSize(70)
    .withEntities(hero, ...others)
    .withDefinitions(definitions)

const setupApp = (scenario, { eventLog, random = () => 0 } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random, interactionModalTransitionMs: 0 },
    eventLog
  })

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

function expectMovementPointsOf(heroName, value, max) {
  const bar = readMovementPointsOf(heroName)
  expect(bar.value).toBe(String(value))
  expect(bar.max).toBe(String(max))
}

describe('Logistics behavior', () => {
  test.each([
    ['Basic', 'BASIC', 1650],
    ['Advanced', 'ADVANCED', 1800],
    ['Expert', 'EXPERT', 1950]
  ])('given %s Logistics when the game starts then the hero has more movement points', async (_, level, points) => {
    await setupApp(aRow(aLogistician(level)))

    expectMovementPointsOf(HERO, points, points)
  })

  test('given Basic Logistics when the hero walks and the day ends then the new day starts with 1650', async () => {
    const { user } = await setupApp(aRow(aLogistician()))
    await walkTo(1, 0)

    await endTurns(user, 1)

    expectMovementPointsOf(HERO, 1650, 1650)
  })

  test('given Expert Logistics on grass when the preview is shown then only the step after the nineteenth is past today', async () => {
    await setupApp(aRow(aLogistician('EXPERT')))

    dispatchTileClick(21, 0)

    expect(getPreviewOverLimitDashAt(19, 0)).toBeFalsy()
    expectPreviewOverLimitDashAt(20, 0)
    expectPreviewOverLimitTargetAt(21, 0)
  })

  test('given Expert Logistics on grass when the mouse is over a tile 35 steps away then the horse shows 2', async () => {
    const { user } = await setupApp(aRow(aLogistician('EXPERT')))
    await loadAppStyles()

    await hoverTile(user, 35, 0)

    expect(getMapCursor()).toBe('move-2')
  })

  test('given Basic Logistics and Boots of Speed when the next day starts then the boots add their 600 alone', async () => {
    const { user } = await setupApp(aRow(aLogistician('BASIC', { artifacts: [BOOTS] })))

    await endTurns(user, 1)

    expectMovementPointsOf(HERO, 2250, 1650)
  })

  test('given Basic Logistics and a visit to the Stables when the next day starts then the Stables add their 400 alone', async () => {
    const { user } = await setupApp(aRow(aLogistician(), aBonusObject().withType(STABLES).at(1, 0)))
    await walkTo(1, 0)
    await closeInteractionModal(user)

    await endTurns(user, 1)

    expectMovementPointsOf(HERO, 2050, 1650)
  })

  describe('learning Logistics at a Witch Hut', () => {
    const aHutScenario = () =>
      aRow(
        aHero().withName(HERO).withSecondarySkills([]),
        aBonusObject().withType('WITCH_HUT').withSkill('LOGISTICS').at(1, 0)
      )

    test('the points left today stay as they are, out of the higher maximum', async () => {
      const { user } = await setupApp(aHutScenario())

      await walkTo(1, 0)
      await closeInteractionModal(user)

      expectMovementPointsOf(HERO, 1400, 1650)
    })

    test('the next day starts with 1650', async () => {
      const { user } = await setupApp(aHutScenario())
      await walkTo(1, 0)
      await closeInteractionModal(user)

      await endTurns(user, 1)

      expectMovementPointsOf(HERO, 1650, 1650)
    })
  })

  test('given a hero for hire with Basic Logistics and Pikemen when the player hires them then they start with 1716', async () => {
    const knights = readKnightsForHire()
    const heroes = {
      ...knights,
      ORRIN: { ...knights.ORRIN, secondarySkills: [basic('LOGISTICS')] }
    }
    const { user } = await setupApp(
      aScenario()
        .withSize(8, 4)
        .withEntities(
          aHero().withName(HERO).at(0, 3),
          aTown().named('Whitemoon').ownedByPlayer().withBuildings(['TAVERN']).at(4, 2)
        )
        .withDefinitions({ ...definitions, heroes })
        .withStartingResources({ GOLD_PILE: 10000 })
    )
    await user.dblClick(getTownInTownList('Whitemoon'))
    await openTavern(user)

    await hireHero(user, HIRED_HERO)

    expectMovementPointsOf(HIRED_HERO, 1716, 1716)
  })

  test('given Basic Logistics when the day ends and the page reloads then the hero still has 1650', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aRow(aLogistician())
    const { user } = await setupApp(scenario, { eventLog })
    await endTurns(user, 1)

    await setupApp(scenario, { eventLog })

    expectMovementPointsOf(HERO, 1650, 1650)
  })

  test('given a Logistics specialist at level 10 with Basic Logistics when the game starts then the hero has 15% more movement points', async () => {
    const hero = aLogistician().withName(PATHFINDER).withExperience(LEVEL_10_EXPERIENCE)
    await setupApp(aRow(hero))

    expectMovementPointsOf(PATHFINDER, 1725, 1725)
  })
})
