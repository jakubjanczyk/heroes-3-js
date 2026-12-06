// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { getTownInTownList } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario, aTown, aTownDefinition } from './builders.js'
import {
  cancelTransformer,
  clickBuildingOnPicture,
  clickTransformerStack,
  convertInTransformer,
  getConvertButton,
  moveAllIntoTransformer,
  querySkeletonTransformer,
  readGarrison,
  readSkeletonTransformerHeadings,
  readSkeletonTransformerTexts,
  readTransformerHoldingArea,
  readTransformerSide,
  readVisitingHeroArmy
} from './town-screen.utils.js'

const TRANSFORMER = 'Skeleton Transformer'

const transformerTownType = aTownDefinition()
  .withName('Bone')
  .withBuildings({ TRANSFORMER: { name: TRANSFORMER, cost: {}, skeletonTransformer: true } })
  .withHall([[['VILLAGE_HALL'], ['TRANSFORMER']]])
  .withPicture({ VILLAGE_HALL: { x: 100, y: 100 }, TRANSFORMER: { x: 300, y: 100 } })
  .build()

const gameDefinitions = {
  hero: { name: 'Sir Christian' },
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  towns: { BONE: transformerTownType }
}

const pikemen = (count) => ({ creature: 'PIKEMAN', count })
const archers = (count) => ({ creature: 'ARCHER', count })
const greenDragons = (count) => ({ creature: 'GREEN_DRAGON', count })
const boneDragons = (count) => ({ creature: 'BONE_DRAGON', count })

const EMPTY = ''

const aTransformerScenario = ({
  army = [pikemen(10), null, archers(4)],
  heroAt = 2,
  garrison = []
} = {}) =>
  aScenario()
    .withSize(12, 6)
    .withEntities(
      aHero().at(heroAt, 2).withArmy(army),
      aTown()
        .withType('BONE')
        .named('Gravemoor')
        .ownedByPlayer()
        .withBuildings(['TRANSFORMER'])
        .withGarrison(garrison)
        .at(2, 2)
    )
    .withDefinitions(gameDefinitions)

async function openTransformer(scenario = aTransformerScenario(), { eventLog } = {}) {
  const app = await setupMovementBehaviorApp({ loadGameOptions: scenario.build(), eventLog })
  await app.user.dblClick(getTownInTownList('Gravemoor'))
  await clickBuildingOnPicture(app.user, TRANSFORMER)
  return app
}

describe('Skeleton Transformer', () => {
  test("clicking it with a visiting hero shows the hero's stacks in the holding area", async () => {
    await openTransformer()

    expect(readSkeletonTransformerHeadings()).toEqual(['Holding Area', 'Skeleton Transformer'])
    expect(readSkeletonTransformerTexts()).toEqual([
      'Move creatures to the Transformer to create Skeletons',
      'Creatures in the Transformer will become Skeletons'
    ])
    expect(readTransformerHoldingArea()).toEqual(['Pikemen 10', 'Archers 4'])
    expect(readTransformerSide()).toEqual([])
  })

  test('clicking a stack moves it to the transformer, shown as the Skeletons it will become, and clicking it there moves it back', async () => {
    const { user } = await openTransformer()

    await clickTransformerStack(user, 'Archers 4')
    expect(readTransformerHoldingArea()).toEqual(['Pikemen 10'])
    expect(readTransformerSide()).toEqual(['Skeletons 4'])

    await clickTransformerStack(user, 'Skeletons 4')
    expect(readTransformerHoldingArea()).toEqual(['Pikemen 10', 'Archers 4'])
    expect(readTransformerSide()).toEqual([])
  })

  test('converting turns the stacks in the transformer into as many Skeletons in their slots, and leaves the others', async () => {
    const { user } = await openTransformer()

    await clickTransformerStack(user, 'Archers 4')
    await convertInTransformer(user)

    expect(readVisitingHeroArmy()).toEqual([
      'Pikemen 10',
      EMPTY,
      'Skeletons 4',
      EMPTY,
      EMPTY,
      EMPTY,
      EMPTY
    ])
  })

  test('moving all and converting turns the whole army into Skeletons', async () => {
    const { user } = await openTransformer()

    await moveAllIntoTransformer(user)
    await convertInTransformer(user)

    expect(readVisitingHeroArmy()).toEqual([
      'Skeletons 10',
      EMPTY,
      'Skeletons 4',
      EMPTY,
      EMPTY,
      EMPTY,
      EMPTY
    ])
  })

  test('Green Dragons become Bone Dragons', async () => {
    const { user } = await openTransformer(aTransformerScenario({ army: [greenDragons(2)] }))

    await moveAllIntoTransformer(user)
    expect(readTransformerSide()).toEqual(['Bone Dragons 2'])
    await convertInTransformer(user)

    expect(readVisitingHeroArmy()[0]).toBe('Bone Dragons 2')
  })

  test('Bone Dragons become Skeletons', async () => {
    const { user } = await openTransformer(aTransformerScenario({ army: [boneDragons(2)] }))

    await moveAllIntoTransformer(user)
    await convertInTransformer(user)

    expect(readVisitingHeroArmy()[0]).toBe('Skeletons 2')
  })

  test('with no visiting hero it shows the garrison, and converting changes the garrison', async () => {
    const { user } = await openTransformer(
      aTransformerScenario({ heroAt: 8, garrison: [archers(6)] })
    )
    expect(readTransformerHoldingArea()).toEqual(['Archers 6'])

    await moveAllIntoTransformer(user)
    await convertInTransformer(user)

    expect(readGarrison()[0]).toBe('Skeletons 6')
  })

  test('Convert cannot be clicked while the transformer is empty', async () => {
    await openTransformer()

    expect(getConvertButton().disabled).toBe(true)
  })

  test('cancelling closes the window and leaves the army as it was', async () => {
    const { user } = await openTransformer()

    await moveAllIntoTransformer(user)
    await cancelTransformer(user)

    expect(querySkeletonTransformer()).toBeNull()
    expect(readVisitingHeroArmy()[0]).toBe('Pikemen 10')
  })

  test('after converting the window stays open with the converted army back in the holding area', async () => {
    const { user } = await openTransformer()

    await clickTransformerStack(user, 'Archers 4')
    await convertInTransformer(user)

    expect(readTransformerHoldingArea()).toEqual(['Pikemen 10', 'Skeletons 4'])
    expect(readTransformerSide()).toEqual([])
  })

  test('the Skeletons are still there after a reload', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await openTransformer(aTransformerScenario(), { eventLog })
    await moveAllIntoTransformer(user)
    await convertInTransformer(user)

    await openTransformer(aTransformerScenario(), { eventLog })

    expect(readTransformerHoldingArea()).toEqual(['Skeletons 10', 'Skeletons 4'])
  })

  test('it can be used again the same day', async () => {
    const { user } = await openTransformer()
    await clickTransformerStack(user, 'Archers 4')
    await convertInTransformer(user)

    await clickTransformerStack(user, 'Pikemen 10')
    await convertInTransformer(user)

    expect(readVisitingHeroArmy()[0]).toBe('Skeletons 10')
  })
})
