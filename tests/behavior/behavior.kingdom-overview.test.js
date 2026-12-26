// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { getMapViewCentreTile, panCamera } from './adventure-map.utils.js'
import {
  answerMessage,
  getTownInTownList,
  readMoraleAndLuck,
  readPrimarySkills,
  readSelectedHeroInHeroList
} from './adventure-panels.utils.js'
import { pressKey, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, anArtifactDefinition, aScenario, aSpellDefinition, aTown } from './builders.js'
import {
  clickHeroScreenArmySlot,
  clickHeroScreenArtifactSlot,
  clickHeroScreenBackpackFrame,
  clickHeroScreenDismissButton,
  clickHeroScreenSpellBook,
  closeHeroScreen,
  queryHeroScreen,
  readHeroScreenTitle
} from './hero-screen.utils.js'
import {
  clickHeroInKingdomOverview,
  clickPartOfHeroRow,
  closeKingdomOverview,
  getHeroRow,
  openKingdomOverview,
  pickArtifactList,
  queryKingdomOverviewScreen,
  readArmyInHeroRow,
  readBackpackInHeroRow,
  readBoxInHeroRow,
  readHeroesInKingdomOverview,
  readNameInHeroRow,
  readSecondarySkillsInHeroRow,
  readSpecialtyInHeroRow,
  readWornArtifactsInHeroRow
} from './kingdom-overview.utils.js'
import { clickSpell } from './spell-book.utils.js'

const CHRISTIAN = 'Christian'
const VALESKA = 'Valeska'
const ARCHERY_SPECIALIST = 'Bowyer'
const AXE = 'AXE'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: {
    BOWYER: {
      name: ARCHERY_SPECIALIST,
      heroClass: 'KNIGHT',
      specialty: { name: 'Archery', description: '', secondarySkill: 'ARCHERY' }
    }
  },
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  towns: { CASTLE: readGameData('towns.json').CASTLE },
  artifacts: {
    [AXE]: anArtifactDefinition()
      .withName("Centaur's Axe")
      .withSlot('WEAPON')
      .withPrimarySkills({ attack: 2 })
      .build()
  },
  spells: {
    TOWN_PORTAL: aSpellDefinition()
      .withName('Town Portal')
      .withLevel(4)
      .withSchools(['EARTH'])
      .withKind('adventure')
      .withCosts([16, 12, 12, 12])
      .withTownPortal({
        choosesTown: [false, false, true, true],
        movementPoints: [300, 300, 300, 200]
      })
      .build()
  }
}

const christian = () => aHero().withName(CHRISTIAN).withSecondarySkills([]).at(5, 5)
const anotherHero = (number, name) =>
  aHero().withId(`hero-${number}`).withName(name).withSecondarySkills([]).at(number, 0)
const valeska = () => anotherHero(2, VALESKA)
const whitemoon = () => aTown().named('Whitemoon').ownedByPlayer().at(15, 5)

const aKingdomOf = (...entities) =>
  aScenario()
    .withSize(60, 40)
    .withEntities(...entities)
    .withDefinitions(gameDefinitions)

async function setupApp(...entities) {
  return setupMovementBehaviorApp({
    loadGameOptions: aKingdomOf(...entities).build(),
    appConfig: { interactionModalTransitionMs: 0 }
  })
}

async function startOnKingdomOverview(...entities) {
  const app = await setupApp(...entities)
  await openKingdomOverview(app.user)
  return app
}

async function startOnHeroScreenFromOverview(heroName, ...entities) {
  const app = await startOnKingdomOverview(...entities)
  await clickHeroInKingdomOverview(app.user, heroName)
  return app
}

describe('kingdom overview behavior', () => {
  describe('opening and closing', () => {
    test('the Kingdom Overview button opens the screen', async () => {
      const { user } = await setupApp(christian())

      await openKingdomOverview(user)

      expect(queryKingdomOverviewScreen()).toBeTruthy()
    })

    test('K opens the screen', async () => {
      const { user } = await setupApp(christian())

      await pressKey(user, 'k')

      expect(queryKingdomOverviewScreen()).toBeTruthy()
    })

    test('the Exit button closes it, back to the adventure map', async () => {
      const { user } = await startOnKingdomOverview(christian())

      await closeKingdomOverview(user)
      panCamera('ArrowDown', 20)

      expect(queryKingdomOverviewScreen()).toBeNull()
      expect(getMapViewCentreTile().y).toBeGreaterThan(5)
    })

    test('Escape closes it', async () => {
      const { user } = await startOnKingdomOverview(christian())

      await pressKey(user, '{Escape}')

      expect(queryKingdomOverviewScreen()).toBeNull()
    })

    test('Escape leaves it open while a message is over it', async () => {
      const { user } = await startOnKingdomOverview(christian())
      await clickPartOfHeroRow(user, CHRISTIAN, 'Attack')

      await pressKey(user, '{Escape}')

      expect(queryKingdomOverviewScreen()).toBeTruthy()
    })
  })

  describe("a hero's row", () => {
    test("shows the hero's name, primary skills, experience and spell points", async () => {
      await startOnKingdomOverview(
        christian()
          .withPrimarySkills({ attack: 4, defense: 3, power: 2, knowledge: 1 })
          .withExperience(9999)
      )

      expect(readNameInHeroRow(CHRISTIAN)).toBe(CHRISTIAN)
      expect(readPrimarySkills(getHeroRow(CHRISTIAN))).toEqual([
        'Attack 4',
        'Defense 3',
        'Power 2',
        'Knowledge 1'
      ])
      expect(readBoxInHeroRow(CHRISTIAN, 'Experience')).toBe('9999')
      expect(readBoxInHeroRow(CHRISTIAN, 'Spell Points')).toBe('10/10')
    })

    test.each([
      { experience: 10000, shown: '10k' },
      { experience: 19999, shown: '19k' }
    ])('shows experience from 10,000 up in thousands: $experience as $shown', async ({
      experience,
      shown
    }) => {
      await startOnKingdomOverview(christian().withExperience(experience))

      expect(readBoxInHeroRow(CHRISTIAN, 'Experience')).toBe(shown)
    })

    test("shows the hero's morale and luck", async () => {
      await startOnKingdomOverview(
        christian()
          .withArmy([{ creature: 'PIKEMAN', count: 5 }])
          .withSecondarySkills([
            { skill: 'LEADERSHIP', level: 'BASIC' },
            { skill: 'LUCK', level: 'EXPERT' }
          ])
      )

      expect(readMoraleAndLuck(getHeroRow(CHRISTIAN))).toEqual(['Morale +2', 'Luck +3'])
    })

    test("shows the hero's specialty", async () => {
      await startOnKingdomOverview(christian().withName(ARCHERY_SPECIALIST))

      expect(readSpecialtyInHeroRow(ARCHERY_SPECIALIST)).toBe('Archery')
    })

    test("shows the hero's secondary skills with their levels", async () => {
      await startOnKingdomOverview(
        christian().withSecondarySkills([
          { skill: 'LOGISTICS', level: 'EXPERT' },
          { skill: 'ARCHERY', level: 'BASIC' }
        ])
      )

      expect(readSecondarySkillsInHeroRow(CHRISTIAN)).toEqual([
        'Logistics Expert',
        'Archery Basic',
        '',
        '',
        '',
        '',
        '',
        ''
      ])
    })

    test("shows the hero's creatures in their slots", async () => {
      await startOnKingdomOverview(
        christian().withArmy([
          { creature: 'PIKEMAN', count: 12 },
          null,
          { creature: 'ARCHER', count: 4 }
        ])
      )

      expect(readArmyInHeroRow(CHRISTIAN)).toEqual(['Pikemen 12', '', 'Archers 4', '', '', '', ''])
    })
  })

  describe('the list', () => {
    test("shows the player's heroes in the hero list's order", async () => {
      await startOnKingdomOverview(valeska(), christian(), anotherHero(3, 'Edric'), whitemoon())

      expect(readHeroesInKingdomOverview()).toEqual([VALESKA, CHRISTIAN, 'Edric', ''])
    })

    test("doesn't show other players' heroes", async () => {
      await startOnKingdomOverview(christian(), valeska().ownedBy('blue'))

      expect(readHeroesInKingdomOverview()).not.toContain(VALESKA)
    })

    test('shows empty places up to four when the player has fewer heroes', async () => {
      await startOnKingdomOverview(christian())

      expect(readHeroesInKingdomOverview()).toEqual([CHRISTIAN, '', '', ''])
    })

    test('shows every hero when the player has more than four', async () => {
      await startOnKingdomOverview(
        christian(),
        valeska(),
        anotherHero(3, 'Edric'),
        anotherHero(4, 'Sylvia'),
        anotherHero(6, 'Tyris')
      )

      expect(readHeroesInKingdomOverview()).toEqual([
        CHRISTIAN,
        VALESKA,
        'Edric',
        'Sylvia',
        'Tyris'
      ])
    })

    test('shows only empty places when the player has no hero', async () => {
      await startOnKingdomOverview(whitemoon())

      expect(readHeroesInKingdomOverview()).toEqual(['', '', '', ''])
    })
  })

  describe('opening a hero', () => {
    test("clicking a portrait opens that hero's screen", async () => {
      const { user } = await startOnKingdomOverview(christian(), valeska())

      await clickHeroInKingdomOverview(user, VALESKA)

      expect(readHeroScreenTitle()).toEqual([VALESKA, 'Level 1 Knight'])
    })

    test('the hero opened is the selected one back on the map', async () => {
      const { user } = await startOnHeroScreenFromOverview(
        VALESKA,
        christian(),
        valeska().at(40, 25)
      )

      await closeHeroScreen(user)
      await closeKingdomOverview(user)

      expect(readSelectedHeroInHeroList()).toEqual([VALESKA])
      expect(getMapViewCentreTile()).toEqual({ x: 40, y: 25 })
    })

    test('given a town was picked in the town list, the hero opened is the selected one back on the map', async () => {
      const { user } = await setupApp(christian(), whitemoon())
      await user.click(getTownInTownList('Whitemoon'))
      await openKingdomOverview(user)
      await clickHeroInKingdomOverview(user, CHRISTIAN)

      await closeHeroScreen(user)
      await closeKingdomOverview(user)

      expect(readSelectedHeroInHeroList()).toEqual([CHRISTIAN])
    })

    test('closing the hero screen comes back to the overview', async () => {
      const { user } = await startOnHeroScreenFromOverview(CHRISTIAN, christian())

      await pressKey(user, '{Escape}')

      expect(queryHeroScreen()).toBeNull()
      expect(queryKingdomOverviewScreen()).toBeTruthy()
    })

    test('creatures moved on the hero screen have moved in the overview', async () => {
      const { user } = await startOnHeroScreenFromOverview(
        CHRISTIAN,
        christian().withArmy([{ creature: 'PIKEMAN', count: 12 }])
      )
      await clickHeroScreenArmySlot(user, 1)
      await clickHeroScreenArmySlot(user, 3)

      await closeHeroScreen(user)

      expect(readArmyInHeroRow(CHRISTIAN)).toEqual(['', '', 'Pikemen 12', '', '', '', ''])
    })

    test("an artifact taken off on the hero screen no longer counts in the overview's primary skills", async () => {
      const { user } = await startOnHeroScreenFromOverview(
        CHRISTIAN,
        christian()
          .withPrimarySkills({ attack: 1, defense: 1, power: 1, knowledge: 1 })
          .withArtifacts([AXE])
      )
      await clickHeroScreenArtifactSlot(user, 'Weapon')
      await clickHeroScreenBackpackFrame(user, 1)

      await closeHeroScreen(user)

      expect(readPrimarySkills(getHeroRow(CHRISTIAN))).toEqual([
        'Attack 1',
        'Defense 1',
        'Power 1',
        'Knowledge 1'
      ])
    })

    test('an artifact moved to the backpack on the hero screen has moved in the overview', async () => {
      const { user } = await startOnHeroScreenFromOverview(
        CHRISTIAN,
        christian().withArtifacts([AXE])
      )
      await clickHeroScreenArtifactSlot(user, 'Weapon')
      await clickHeroScreenBackpackFrame(user, 1)

      await closeHeroScreen(user)

      expect(readWornArtifactsInHeroRow(CHRISTIAN, 'Equipped')).toEqual({})
      await pickArtifactList(user, CHRISTIAN, 'In Backpack')
      expect(readBackpackInHeroRow(CHRISTIAN)).toEqual(["Centaur's Axe"])
    })

    test('a hero dismissed on the hero screen is gone from the overview', async () => {
      const { user } = await startOnHeroScreenFromOverview(VALESKA, christian(), valeska())
      await clickHeroScreenDismissButton(user)

      await answerMessage(user, 'Yes')

      expect(readHeroesInKingdomOverview()).toEqual([CHRISTIAN, '', '', ''])
    })

    test("casting an adventure spell from the hero's spell book closes the overview", async () => {
      const { user } = await startOnHeroScreenFromOverview(
        CHRISTIAN,
        christian()
          .withPrimarySkills({ knowledge: 5 })
          .withSpellBook(true)
          .withSpells(['TOWN_PORTAL']),
        whitemoon()
      )
      await clickHeroScreenSpellBook(user)

      await clickSpell(user, 'Town Portal')

      expect(queryKingdomOverviewScreen()).toBeNull()
    })
  })
})
