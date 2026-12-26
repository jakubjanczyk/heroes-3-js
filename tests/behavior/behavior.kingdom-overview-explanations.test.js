// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { queryInfoPopup, readInfoPopupLines } from './adventure-map.utils.js'
import {
  closeInteractionModal,
  expectInteractionModalClosed,
  readMessage,
  readMessageDetails,
  readMessagePictures,
  readMessageTitle
} from './adventure-panels.utils.js'
import { readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { aHero, aScenario } from './builders.js'
import {
  queryCreatureWindow,
  readCreatureWindowStats,
  releaseRightButton
} from './creature-window.utils.js'
import {
  clickPartOfHeroRow,
  holdRightButtonOnArmySlotOfHeroRow,
  holdRightButtonOnPartOfHeroRow,
  hoverKingdomOverviewExit,
  hoverPartOfHeroRow,
  hoverPortraitInKingdomOverview,
  hoverSecondarySkillPlaceInHeroRow,
  liftFinger,
  openKingdomOverview,
  queryKingdomOverviewScreen,
  readKingdomOverviewStatusBar,
  touchArmySlotOfHeroRow,
  touchPartOfHeroRow,
  unhoverPartOfHeroRow
} from './kingdom-overview.utils.js'

const LONG_PRESS_MS = 500

const CHRISTIAN = 'Christian'
const VALESKA = 'Valeska'
const ARCHERY_SPECIALIST = 'Bowyer'

const ATTACK_DESCRIPTION =
  'Attack skill is a bonus added to the attack skill of any troops your hero commands, allowing them to inflict more damage in combat.'
const POWER_DESCRIPTION = 'Spell power determines the duration or strength of a spell.'
const BASIC_ARCHERY_DESCRIPTION = "Increases the damage of the hero's shooters by 10%."
const SPECIALTY_DESCRIPTION = 'Receives a 5% per level bonus to Archery skill percentage.'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: {
    BOWYER: {
      name: ARCHERY_SPECIALIST,
      heroClass: 'KNIGHT',
      specialty: {
        name: 'Archery',
        description: SPECIALTY_DESCRIPTION,
        secondarySkill: 'ARCHERY'
      }
    }
  },
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json')
}

const basic = (skill) => ({ skill, level: 'BASIC' })
const christian = () => aHero().withName(CHRISTIAN).withSecondarySkills([]).at(5, 5)
const valeska = () => aHero().withId('hero-2').withName(VALESKA).withSecondarySkills([]).at(2, 0)
const anArcherySpecialist = () => christian().withName(ARCHERY_SPECIALIST)
const withPikemen = (hero) => hero.withArmy([{ creature: 'PIKEMAN', count: 5 }])

async function startOnKingdomOverview(...heroes) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(20, 10)
      .withEntities(...heroes)
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0, longPressMs: LONG_PRESS_MS }
  })
  await openKingdomOverview(app.user)
  return app
}

describe("what a hero's row in the Kingdom Overview explains", () => {
  describe('the status bar', () => {
    test('names the hero and their class over the portrait', async () => {
      const { user } = await startOnKingdomOverview(valeska())

      await hoverPortraitInKingdomOverview(user, VALESKA)

      expect(readKingdomOverviewStatusBar()).toBe('Valeska the Knight')
    })

    test.each([
      { part: 'Attack', text: 'View Attack Info' },
      { part: 'Defense', text: 'View Defense Info' },
      { part: 'Power', text: 'View Power Info' },
      { part: 'Knowledge', text: 'View Knowledge Info' },
      { part: 'Experience', text: 'View Experience Info' },
      { part: 'Spell Points', text: 'View Spell Points Info' }
    ])('says $text over $part', async ({ part, text }) => {
      const { user } = await startOnKingdomOverview(christian())

      await hoverPartOfHeroRow(user, CHRISTIAN, part)

      expect(readKingdomOverviewStatusBar()).toBe(text)
    })

    test('says "View Special Ability Info" over the specialty', async () => {
      const { user } = await startOnKingdomOverview(anArcherySpecialist())

      await hoverPartOfHeroRow(user, ARCHERY_SPECIALIST, 'Specialty')

      expect(readKingdomOverviewStatusBar()).toBe('View Special Ability Info')
    })

    test('names the level and the skill over a secondary skill', async () => {
      const { user } = await startOnKingdomOverview(
        christian().withSecondarySkills([basic('ARCHERY')])
      )

      await hoverPartOfHeroRow(user, CHRISTIAN, 'Archery')

      expect(readKingdomOverviewStatusBar()).toBe('View Basic Archery Info')
    })

    test('stays empty over an empty secondary skill place', async () => {
      const { user } = await startOnKingdomOverview(
        christian().withSecondarySkills([basic('ARCHERY')])
      )

      await hoverSecondarySkillPlaceInHeroRow(user, CHRISTIAN, 2)

      expect(readKingdomOverviewStatusBar()).toBe('')
    })

    test('says "View Good Morale Info" over good morale', async () => {
      const { user } = await startOnKingdomOverview(withPikemen(christian()))

      await hoverPartOfHeroRow(user, CHRISTIAN, 'Morale')

      expect(readKingdomOverviewStatusBar()).toBe('View Good Morale Info')
    })

    test('says "Exit" over the Exit button', async () => {
      const { user } = await startOnKingdomOverview(christian())

      await hoverKingdomOverviewExit(user)

      expect(readKingdomOverviewStatusBar()).toBe('Exit')
    })

    test('is cleared when the mouse moves off a part', async () => {
      const { user } = await startOnKingdomOverview(christian())
      await hoverPartOfHeroRow(user, CHRISTIAN, 'Attack')

      await unhoverPartOfHeroRow(user, CHRISTIAN, 'Attack')

      expect(readKingdomOverviewStatusBar()).toBe('')
    })
  })

  describe('clicking a part opens a message', () => {
    test('a primary skill: its description and picture', async () => {
      const { user } = await startOnKingdomOverview(christian().withPrimarySkills({ attack: 4 }))

      await clickPartOfHeroRow(user, CHRISTIAN, 'Attack')

      expect(readMessageTitle()).toBe('Attack')
      expect(readMessage()).toBe(ATTACK_DESCRIPTION)
      expect(readMessagePictures()).toEqual(['4 Attack'])
    })

    test('a primary skill at 0: its picture too', async () => {
      const { user } = await startOnKingdomOverview(christian().withPrimarySkills({ attack: 0 }))

      await clickPartOfHeroRow(user, CHRISTIAN, 'Attack')

      expect(readMessagePictures()).toEqual(['0 Attack'])
    })

    test('experience: the level, the next level and the experience in full', async () => {
      const { user } = await startOnKingdomOverview(christian().withExperience(12345))

      await clickPartOfHeroRow(user, CHRISTIAN, 'Experience')

      expect(readMessageTitle()).toBe('Level 9')
      expect(readMessage()).toBe('Next level: 14700')
      expect(readMessageDetails()).toEqual(['Current experience: 12345'])
    })

    test("spell points: the hero's points and maximum", async () => {
      const { user } = await startOnKingdomOverview(christian().withPrimarySkills({ knowledge: 3 }))

      await clickPartOfHeroRow(user, CHRISTIAN, 'Spell Points')

      expect(readMessageTitle()).toBe('Spell Points')
      expect(readMessage()).toContain(
        'Christian currently has 30 spell points out of a maximum of 30.'
      )
    })

    test('the specialty: its description', async () => {
      const { user } = await startOnKingdomOverview(anArcherySpecialist())

      await clickPartOfHeroRow(user, ARCHERY_SPECIALIST, 'Specialty')

      expect(readMessage()).toBe(SPECIALTY_DESCRIPTION)
    })

    test('a secondary skill: its description and picture', async () => {
      const { user } = await startOnKingdomOverview(
        christian().withSecondarySkills([basic('LOGISTICS'), basic('ARCHERY')])
      )

      await clickPartOfHeroRow(user, CHRISTIAN, 'Archery')

      expect(readMessageTitle()).toBe('Basic Archery')
      expect(readMessage()).toBe(BASIC_ARCHERY_DESCRIPTION)
      expect(readMessagePictures()).toEqual(['Basic Archery'])
    })

    test('morale: its description and modifiers', async () => {
      const { user } = await startOnKingdomOverview(
        withPikemen(christian()).withSecondarySkills([basic('LEADERSHIP')])
      )

      await clickPartOfHeroRow(user, CHRISTIAN, 'Morale')

      expect(readMessageTitle()).toBe('Good Morale')
      expect(readMessage()).toBe('Good morale may give your troops an extra attack in combat.')
      expect(readMessageDetails()).toEqual([
        'Current Morale Modifiers:',
        'Basic Leadership +1',
        'All troops of one alignment +1'
      ])
    })

    test('luck: its description and modifiers', async () => {
      const { user } = await startOnKingdomOverview(christian())

      await clickPartOfHeroRow(user, CHRISTIAN, 'Luck')

      expect(readMessageTitle()).toBe('Neutral Luck')
      expect(readMessage()).toBe('Neutral luck means your troops will never strike a lucky blow.')
      expect(readMessageDetails()).toEqual(['Current Luck Modifiers:', 'None'])
    })

    test('with two heroes, the message is about the hero whose row was clicked', async () => {
      const { user } = await startOnKingdomOverview(christian(), valeska())

      await clickPartOfHeroRow(user, VALESKA, 'Spell Points')

      expect(readMessage()).toContain('Valeska currently has')
    })

    test('closing the message comes back to the overview', async () => {
      const { user } = await startOnKingdomOverview(christian())
      await clickPartOfHeroRow(user, CHRISTIAN, 'Attack')

      await closeInteractionModal(user)

      expectInteractionModalClosed()
      expect(queryKingdomOverviewScreen()).toBeTruthy()
    })
  })

  describe('holding the right button', () => {
    test('on a skill shows its description until the button is let go', async () => {
      const { user } = await startOnKingdomOverview(christian())

      await holdRightButtonOnPartOfHeroRow(user, CHRISTIAN, 'Power')
      const lines = readInfoPopupLines()
      await releaseRightButton(user)

      expect(lines).toEqual([POWER_DESCRIPTION])
      expect(queryInfoPopup()).toBeNull()
    })

    test("on a creature shows its window, with the attack and defense that row's hero gives it", async () => {
      const { user } = await startOnKingdomOverview(
        christian(),
        withPikemen(valeska()).withPrimarySkills({ attack: 3, defense: 2 })
      )

      await holdRightButtonOnArmySlotOfHeroRow(user, VALESKA, 1)

      expect(readCreatureWindowStats()).toContain('Attack 4 (7)')
      expect(readCreatureWindowStats()).toContain('Defense 5 (7)')
    })

    test('on an empty army slot shows nothing', async () => {
      const { user } = await startOnKingdomOverview(withPikemen(christian()))

      await holdRightButtonOnArmySlotOfHeroRow(user, CHRISTIAN, 2)

      expect(queryInfoPopup()).toBeNull()
    })
  })

  describe('holding a finger', () => {
    test('on a creature shows its window until the finger lifts', async () => {
      const { user } = await startOnKingdomOverview(withPikemen(christian()))

      await touchArmySlotOfHeroRow(user, CHRISTIAN, 1)
      await waitMs(LONG_PRESS_MS)
      const stats = readCreatureWindowStats()
      await liftFinger(user)

      expect(stats).toContain('Health 10')
      expect(queryCreatureWindow()).toBeNull()
    })

    test('on a skill shows its popup, and lifting the finger opens no message', async () => {
      const { user } = await startOnKingdomOverview(christian())

      await touchPartOfHeroRow(user, CHRISTIAN, 'Power')
      await waitMs(LONG_PRESS_MS)
      const lines = readInfoPopupLines()
      await liftFinger(user)

      expect(lines).toEqual([POWER_DESCRIPTION])
      expectInteractionModalClosed()
    })
  })
})
