// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectHeroAt,
  holdRightButtonOn,
  hoverTile,
  isTileExplored,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  answerMessage,
  closeInteractionModal,
  expectStatusBarText,
  readHeroList,
  readMessage,
  readMovementPointsOf,
  readSelectedHeroInHeroList
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aHero, aPrison, aScenario } from './builders.js'
import {
  clickHeroInHeroList,
  clickHeroScreenDismissButton,
  clickHeroScreenSpellBook,
  readHeroScreenArmy,
  readHeroScreenArtifacts,
  readHeroScreenPrimarySkills,
  readHeroScreenSecondarySkills,
  readHeroScreenTitle
} from './hero-screen.utils.js'
import { clickSpellBookControl, readSpellBookSpellNames } from './spell-book.utils.js'

const FREED =
  'In a dazzling display of daring, you break into the local jail and free the hero imprisoned there, who, in return, pledges loyalty to your cause.'
const NO_ROOM =
  'You already have eight heroes, and regretfully must leave the prisoner in this jail to languish in agony for untold days.'

const definitions = {
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  spells: readGameData('spells.json'),
  artifacts: { AXE: { name: 'Axe', slot: 'WEAPON', class: 'TREASURE' } },
  prisons: readGameData('prisons.json')
}

const LEVEL_3_EXPERIENCE = 2000
const LOWEST_ROLLS = () => 0
const ROLLS_OF_TWO_STACKS = () => 0.87

const AFTER_A_DIAGONAL_STEP = 1500 - 141

const PRISON = { x: 6, y: 1 }
const VISITOR = 'Sir Christian'
const PRISONER = 'Sylvia'

const aPrisoner = () =>
  aHero()
    .withId('prisoner-1')
    .withName(PRISONER)
    .withHeroClass('KNIGHT')
    .withPrimarySkills({ attack: 4, defense: 5, power: 2, knowledge: 3 })
    .withSecondarySkills([{ skill: 'LEADERSHIP', level: 'ADVANCED' }])

const aVisitor = () => aHero().withName(VISITOR).withSecondarySkills([]).at(7, 2)

const sevenOtherHeroes = () =>
  Array.from({ length: 7 }, (_, index) =>
    aHero()
      .withId(`other-${index + 1}`)
      .withName(`Hero ${index + 1}`)
      .at(index, 3)
  )

function setupPrison({
  prisoner = aPrisoner(),
  heroes = [aVisitor()],
  fogOfWar = false,
  interactionRandom = LOWEST_ROLLS,
  eventLog
} = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(16, 4)
      .withFogOfWar(fogOfWar)
      .withEntities(...heroes, aPrison().holding(prisoner.build()).at(PRISON.x, PRISON.y))
      .withDefinitions(definitions)
      .build(),
    appConfig: { interactionRandom },
    eventLog
  })
}

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

const visitPrison = () => walkTo(PRISON.x, PRISON.y)

async function freePrisoner(user) {
  await visitPrison()
  await closeInteractionModal(user)
}

async function openPrisonersScreen(user) {
  await clickHeroInHeroList(user, PRISONER)
  await clickHeroInHeroList(user, PRISONER)
}

async function openFreedHeroesScreen(prisoner, options) {
  const { user } = await setupPrison({ prisoner, ...options })
  await freePrisoner(user)
  await openPrisonersScreen(user)
  return user
}

const queryPrison = () => screen.queryByText('Prison')

describe('A Prison', () => {
  describe('freeing the prisoner', () => {
    test('tells the visiting hero that the prisoner is free and has joined', async () => {
      await setupPrison()

      await visitPrison()

      expect(readMessage()).toBe(FREED)
    })

    test('puts the freed hero in the place of the Prison, beside the visitor', async () => {
      await setupPrison()

      await visitPrison()

      expect(queryPrison()).toBeNull()
      expectHeroAt(PRISON.x, PRISON.y, 'prisoner-1')
      expectHeroAt(7, 2)
    })

    test('adds the freed hero to the end of the hero list, the visitor still selected', async () => {
      const { user } = await setupPrison()

      await freePrisoner(user)

      expect(readHeroList()).toEqual([`${VISITOR} ${AFTER_A_DIAGONAL_STEP}`, `${PRISONER} 1500`])
      expect(readSelectedHeroInHeroList()).toEqual([VISITOR])
    })

    test('lets the freed hero walk the same day, over the tile the Prison blocked', async () => {
      const { user } = await setupPrison()
      await freePrisoner(user)
      await clickHeroInHeroList(user, PRISONER)

      await walkTo(5, 1)

      expectHeroAt(5, 1, 'prisoner-1')
      expect(readMovementPointsOf(PRISONER)).toEqual({ value: '1400', max: '1500' })
    })

    test('explores the land around the freed hero', async () => {
      const { user } = await setupPrison({ fogOfWar: true })
      const wasExplored = isTileExplored(1, 1)

      await freePrisoner(user)

      expect(wasExplored).toBe(false)
      expect(isTileExplored(1, 1)).toBe(true)
    })

    test('keeps the freed hero, and no Prison, after a reload', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await setupPrison({ eventLog })
      await freePrisoner(user)

      await setupPrison({ eventLog })

      expect(readHeroList()).toEqual([`${VISITOR} ${AFTER_A_DIAGONAL_STEP}`, `${PRISONER} 1500`])
      expectHeroAt(PRISON.x, PRISON.y, 'prisoner-1')
      expect(queryPrison()).toBeNull()
    })
  })

  describe('the freed hero', () => {
    test('has the level and skills the scenario gives them', async () => {
      await openFreedHeroesScreen(aPrisoner().withExperience(LEVEL_3_EXPERIENCE))

      expect(readHeroScreenTitle()).toEqual([PRISONER, 'Level 3 Knight'])
      expect(readHeroScreenPrimarySkills()).toEqual([
        'Attack 4',
        'Defense 5',
        'Power 2',
        'Knowledge 3'
      ])
      expect(readHeroScreenSecondarySkills()[0]).toBe('Advanced Leadership')
    })

    test('has the artifacts the scenario gives them', async () => {
      await openFreedHeroesScreen(aPrisoner().withArtifacts(['AXE']))

      expect(readHeroScreenArtifacts().Weapon).toBe('Axe')
    })

    test('has the spells the scenario gives them', async () => {
      const user = await openFreedHeroesScreen(
        aPrisoner().withSpellBook(true).withSpells(['HASTE'])
      )

      await clickHeroScreenSpellBook(user)
      await clickSpellBookControl(user, 'Combat spells')

      expect(readSpellBookSpellNames()).toEqual(['Haste'])
    })

    test('has the army the scenario gives them', async () => {
      await openFreedHeroesScreen(aPrisoner().withArmy([{ creature: 'GRIFFIN', count: 6 }]))

      expect(readHeroScreenArmy()).toEqual(['Griffins 6', '', '', '', '', '', ''])
    })

    test('brings their usual starting army when the scenario gives them none', async () => {
      await openFreedHeroesScreen(aPrisoner().withArmy(undefined), {
        interactionRandom: ROLLS_OF_TWO_STACKS
      })

      expect(readHeroScreenArmy()).toEqual(['Pikemen 19', 'Archers 7', '', '', '', '', ''])
    })

    test('keeps that same army after a reload', async () => {
      const eventLog = createMemoryEventLog()
      const prisoner = aPrisoner().withArmy(undefined)
      const { user } = await setupPrison({
        prisoner,
        eventLog,
        interactionRandom: ROLLS_OF_TWO_STACKS
      })
      await freePrisoner(user)

      const { user: userAfterReload } = await setupPrison({
        prisoner,
        eventLog,
        interactionRandom: LOWEST_ROLLS
      })
      await openPrisonersScreen(userAfterReload)

      expect(readHeroScreenArmy()).toEqual(['Pikemen 19', 'Archers 7', '', '', '', '', ''])
    })
  })

  describe('for a player with eight heroes', () => {
    test('stays, with the prisoner in it', async () => {
      await setupPrison({ heroes: [aVisitor(), ...sevenOtherHeroes()] })

      await visitPrison()

      expect(readMessage()).toBe(NO_ROOM)
      expect(queryPrison()).toBeTruthy()
      expect(readHeroList()).toHaveLength(8)
    })

    test('frees the prisoner on a later visit, once they have room', async () => {
      const { user } = await setupPrison({ heroes: [aVisitor(), ...sevenOtherHeroes()] })
      await visitPrison()
      await closeInteractionModal(user)
      await clickHeroInHeroList(user, 'Hero 1')
      await clickHeroInHeroList(user, 'Hero 1')
      await clickHeroScreenDismissButton(user)
      await answerMessage(user, 'Yes')

      await visitPrison()

      expect(readMessage()).toBe(FREED)
      expect(readHeroList()).toHaveLength(8)
    })
  })

  test('is named in the status bar, without its prisoner', async () => {
    const { user } = await setupPrison()

    await hoverTile(user, PRISON.x, PRISON.y)

    expectStatusBarText('Prison')
  })

  test('is named in its popup, without its prisoner', async () => {
    const { user } = await setupPrison()

    await holdRightButtonOn(user, PRISON.x, PRISON.y)

    expect(readInfoPopupLines()).toEqual(['Prison'])
  })
})
