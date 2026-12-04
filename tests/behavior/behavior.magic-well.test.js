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
