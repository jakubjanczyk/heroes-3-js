// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  holdRightButtonOn,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  closeInteractionModal,
  endTurns,
  expectStatusBarText,
  readHeroListSpellPoints,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aBonusObject, aHero, anArtifact, anArtifactDefinition, aScenario } from './builders.js'
import { clickHeroInHeroList } from './hero-screen.utils.js'
import { releaseRightButton } from './town-screen.utils.js'

const RESTORED = 'A drink from the well has restored your spell points to maximum.'
const SECOND_DRINK = 'A second drink at the well in one day will not help you.'
const ALREADY_FULL =
  'A drink at the well is supposed to restore your spell points, but you are already at maximum.'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  resources: readGameData('resources.json'),
  bonusObjects: readGameData('bonus-objects.json'),
  artifacts: {
    TOME: anArtifactDefinition()
      .withName('Tome')
      .withSlot('MISC')
      .withPrimarySkills({ knowledge: 2 })
      .build(),
    CROWN: anArtifactDefinition()
      .withName('Crown')
      .withSlot('HELMET')
      .withPrimarySkills({ knowledge: 2 })
      .build()
  }
}

const KNOWLEDGE_1 = { attack: 0, defense: 0, power: 1, knowledge: 1 }
const HERO_START = { x: 3, y: 3 }
const TOME_TILE = { x: 4, y: 3 }
const CROWN_TILE = { x: 6, y: 3 }
const AWAY = { x: 1, y: 3 }
const WELL = { x: 3, y: 1 }
const OTHER_WELL = { x: 6, y: 1 }

const aWizard = () =>
  aHero().withName('Christian').withSecondarySkills([]).withPrimarySkills(KNOWLEDGE_1)

const aWell = (id, { x, y }) => aBonusObject().withId(id).withType('MAGIC_WELL').at(x, y)

function setupWell({ heroes = [aWizard().at(HERO_START.x, HERO_START.y)], eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 4)
      .withEntities(
        ...heroes,
        anArtifact().withType('TOME').at(TOME_TILE.x, TOME_TILE.y),
        anArtifact().withId('artifact-2').withType('CROWN').at(CROWN_TILE.x, CROWN_TILE.y),
        aWell('well-1', WELL),
        aWell('well-2', OTHER_WELL)
      )
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

const pickUpTheTome = () => walkTo(TOME_TILE)

const aSecondWizard = () => aWizard().withId('hero-2').withName('Valeska').at(5, 3)

async function drinkFrom(user, well = WELL) {
  await walkTo(well)
  const message = readMessage()
  await closeInteractionModal(user)
  await walkTo({ x: well.x, y: well.y + 1 })
  return message
}

async function readPopupOn(user, { x, y }) {
  await holdRightButtonOn(user, x, y)
  const lines = readInfoPopupLines()
  await releaseRightButton(user)
  return lines
}

describe('Magic Well', () => {
  describe('drinking', () => {
    test('a hero with spell points spent is told the well restored them', async () => {
      const { user } = await setupWell()
      await pickUpTheTome()

      expect(await drinkFrom(user)).toBe(RESTORED)
    })

    test('a hero with spell points spent is back at the maximum', async () => {
      const { user } = await setupWell()
      await pickUpTheTome()

      await drinkFrom(user)

      expect(readHeroListSpellPoints()).toEqual({ value: '30', max: '30' })
    })

    test('a second drink at the same well that day is refused', async () => {
      const { user } = await setupWell()
      await pickUpTheTome()
      await drinkFrom(user)

      expect(await drinkFrom(user)).toBe(SECOND_DRINK)
    })

    test('a hero who drank today is refused at another well', async () => {
      const { user } = await setupWell()
      await pickUpTheTome()
      await drinkFrom(user)

      expect(await drinkFrom(user, OTHER_WELL)).toBe(SECOND_DRINK)
    })

    test('a hero at full spell points is told they are already at maximum', async () => {
      const { user } = await setupWell()

      expect(await drinkFrom(user)).toBe(ALREADY_FULL)
    })

    test('a hero turned away for being full can drink once below the maximum the same day', async () => {
      const { user } = await setupWell()
      await drinkFrom(user)
      await pickUpTheTome()

      expect(await drinkFrom(user)).toBe(RESTORED)
    })

    test('after the day ends, the hero can drink again', async () => {
      const { user } = await setupWell()
      await pickUpTheTome()
      await drinkFrom(user)
      await endTurns(user, 1)
      await walkTo(CROWN_TILE)

      expect(await drinkFrom(user)).toBe(RESTORED)
    })

    test('a second hero can drink from the well the first one drank from that day', async () => {
      const { user } = await setupWell({
        heroes: [aWizard().at(HERO_START.x, HERO_START.y), aSecondWizard()]
      })
      await pickUpTheTome()
      await drinkFrom(user)
      await walkTo(AWAY)
      await clickHeroInHeroList(user, 'Valeska')
      await walkTo(CROWN_TILE)

      expect(await drinkFrom(user)).toBe(RESTORED)
    })
  })

  describe('status bar and right-click popup', () => {
    test('the status bar says the selected hero who drank today has visited a well', async () => {
      const { user } = await setupWell()
      await pickUpTheTome()
      await drinkFrom(user)

      await hoverTile(user, OTHER_WELL.x, OTHER_WELL.y)

      expectStatusBarText('Magic Well (Visited)')
    })

    test('the status bar says another hero has not visited', async () => {
      const { user } = await setupWell({
        heroes: [aWizard().at(HERO_START.x, HERO_START.y), aSecondWizard()]
      })
      await pickUpTheTome()
      await drinkFrom(user)
      await clickHeroInHeroList(user, 'Valeska')

      await hoverTile(user, WELL.x, WELL.y)

      expectStatusBarText('Magic Well (Not visited)')
    })

    test('the popup says the well restores spell points once per day', async () => {
      const { user } = await setupWell()

      expect(await readPopupOn(user, WELL)).toEqual([
        'Magic Well',
        '(Restore spell points once per day)',
        '(Not visited)'
      ])
    })
  })

  describe('after a reload', () => {
    test('the hero keeps the spell points', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupWell(session)
      await pickUpTheTome()
      await drinkFrom(user)

      await setupWell(session)

      expect(readHeroListSpellPoints()).toEqual({ value: '30', max: '30' })
    })

    test('the well still refuses the hero that day', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupWell(session)
      await pickUpTheTome()
      await drinkFrom(user)

      const reloaded = await setupWell(session)

      expect(await drinkFrom(reloaded.user)).toBe(SECOND_DRINK)
    })
  })
})

const SPRING_GIVES =
  'A drink from the spring fills your blood with magic!  You have twice your normal spell points in reserve.'
const SPRING_USED_THIS_WEEK =
  'The magic spring only regenerates once a week, and someone has already been here this week.'
const SPRING_ALREADY_DOUBLE =
  'A drink at the spring is supposed to give you twice your normal spell points, but you are already at that level.'

const SPRING = { x: 3, y: 1 }
const SPRING_LEFT_ENTRANCE = { x: 2, y: 1 }
const OTHER_SPRING = { x: 6, y: 1 }
const WELL_BY_THE_SPRINGS = { x: 0, y: 1 }
const DAYS_TO_NEXT_WEEK = 7

const aSpring = (id, { x, y }) => aBonusObject().withId(id).withType('MAGIC_SPRING').at(x, y)

const twoWizards = () => [aWizard().at(HERO_START.x, HERO_START.y), aSecondWizard()]

function setupSpring({ heroes = [aWizard().at(HERO_START.x, HERO_START.y)], eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(8, 4)
      .withEntities(
        ...heroes,
        anArtifact().withType('TOME').at(TOME_TILE.x, TOME_TILE.y),
        aSpring('spring-1', SPRING),
        aSpring('spring-2', OTHER_SPRING),
        aWell('well-1', WELL_BY_THE_SPRINGS)
      )
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })
}

async function switchToValeska(user) {
  await walkTo(AWAY)
  await clickHeroInHeroList(user, 'Valeska')
}

describe('Magic Spring', () => {
  describe('drinking', () => {
    test('a hero is told the spring gave twice their normal spell points', async () => {
      const { user } = await setupSpring()

      expect(await drinkFrom(user, SPRING)).toBe(SPRING_GIVES)
    })

    test('a hero has twice the maximum spell points after drinking', async () => {
      const { user } = await setupSpring()

      await drinkFrom(user, SPRING)

      expect(readHeroListSpellPoints()).toEqual({ value: '20', max: '10' })
    })

    test('a hero with spell points spent also gets twice the maximum', async () => {
      const { user } = await setupSpring()
      await pickUpTheTome()

      await drinkFrom(user, SPRING)

      expect(readHeroListSpellPoints()).toEqual({ value: '60', max: '30' })
    })

    test('a hero walking onto the left tile drinks from the spring', async () => {
      const { user } = await setupSpring()

      expect(await drinkFrom(user, SPRING_LEFT_ENTRANCE)).toBe(SPRING_GIVES)
    })

    test('a new day adds no spell points while the hero is above the maximum', async () => {
      const { user } = await setupSpring()
      await drinkFrom(user, SPRING)

      await endTurns(user, 1)

      expect(readHeroListSpellPoints()).toEqual({ value: '20', max: '10' })
    })

    test('another hero the same week is told someone has already been here this week', async () => {
      const { user } = await setupSpring({ heroes: twoWizards() })
      await drinkFrom(user, SPRING)
      await switchToValeska(user)

      expect(await drinkFrom(user, SPRING)).toBe(SPRING_USED_THIS_WEEK)
    })

    test('after a hero drinks at one drinking point, another hero can drink at the other', async () => {
      const { user } = await setupSpring({ heroes: twoWizards() })
      await drinkFrom(user, SPRING)
      await switchToValeska(user)

      expect(await drinkFrom(user, SPRING_LEFT_ENTRANCE)).toBe(SPRING_GIVES)
    })

    test('a hero who drank at one drinking point can drink at the other the same week', async () => {
      const { user } = await setupSpring()
      await drinkFrom(user, SPRING)
      await pickUpTheTome()

      expect(await drinkFrom(user, SPRING_LEFT_ENTRANCE)).toBe(SPRING_GIVES)
    })

    test('the left drinking point turns away another hero the same week', async () => {
      const { user } = await setupSpring({ heroes: twoWizards() })
      await drinkFrom(user, SPRING_LEFT_ENTRANCE)
      await switchToValeska(user)

      expect(await drinkFrom(user, SPRING_LEFT_ENTRANCE)).toBe(SPRING_USED_THIS_WEEK)
    })

    test('the hero who drank is turned away too for the rest of the week', async () => {
      const { user } = await setupSpring()
      await drinkFrom(user, SPRING)
      await pickUpTheTome()
      await endTurns(user, 1)

      expect(await drinkFrom(user, SPRING)).toBe(SPRING_USED_THIS_WEEK)
    })

    test('the spring works again once the next week starts', async () => {
      const { user } = await setupSpring()
      await drinkFrom(user, SPRING)
      await pickUpTheTome()
      await endTurns(user, DAYS_TO_NEXT_WEEK)

      expect(await drinkFrom(user, SPRING)).toBe(SPRING_GIVES)
    })

    test('a hero at twice the maximum is told they are already at that level', async () => {
      const { user } = await setupSpring()
      await drinkFrom(user, SPRING)

      expect(await drinkFrom(user, OTHER_SPRING)).toBe(SPRING_ALREADY_DOUBLE)
    })

    test('a hero turned away at twice the maximum leaves the spring for another hero that week', async () => {
      const { user } = await setupSpring({ heroes: twoWizards() })
      await drinkFrom(user, SPRING)
      await drinkFrom(user, OTHER_SPRING)
      await switchToValeska(user)

      expect(await drinkFrom(user, OTHER_SPRING)).toBe(SPRING_GIVES)
    })

    test('a Magic Well turns away a hero above the maximum and leaves their spell points as they are', async () => {
      const { user } = await setupSpring()
      await drinkFrom(user, SPRING)

      expect(await drinkFrom(user, WELL_BY_THE_SPRINGS)).toBe(ALREADY_FULL)
      expect(readHeroListSpellPoints()).toEqual({ value: '20', max: '10' })
    })
  })

  describe('right-click popup', () => {
    test('the popup says the spring doubles maximum spell points once per week', async () => {
      const { user } = await setupSpring()

      expect(await readPopupOn(user, SPRING)).toEqual([
        'Magic Spring',
        '(Double maximum spell points once per week)'
      ])
    })
  })

  describe('after a reload', () => {
    test('the hero keeps twice the maximum spell points', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupSpring(session)
      await drinkFrom(user, SPRING)

      await setupSpring(session)

      expect(readHeroListSpellPoints()).toEqual({ value: '20', max: '10' })
    })

    test('the spring still turns away another hero that week', async () => {
      const session = { heroes: twoWizards(), eventLog: createMemoryEventLog() }
      const { user } = await setupSpring(session)
      await drinkFrom(user, SPRING)

      const reloaded = await setupSpring(session)
      await switchToValeska(reloaded.user)

      expect(await drinkFrom(reloaded.user, SPRING)).toBe(SPRING_USED_THIS_WEEK)
    })
  })
})
