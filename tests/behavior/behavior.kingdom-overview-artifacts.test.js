// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { getMapViewCentreTile, queryInfoPopup, readInfoPopupLines } from './adventure-map.utils.js'
import { readSelectedHeroInHeroList } from './adventure-panels.utils.js'
import { pressKey, readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import {
  aHero,
  anArtifactDefinition,
  aScenario,
  aSpellDefinition,
  aTown,
  aWarMachineDefinition
} from './builders.js'
import { releaseRightButton } from './creature-window.utils.js'
import {
  closeHeroScreen,
  readHeroScreenBackpack,
  readHeroScreenPopup
} from './hero-screen.utils.js'
import {
  clickBackpackArrow,
  clickHeroInKingdomOverview,
  clickSpellBookInHeroRow,
  closeKingdomOverview,
  getBackpackArrow,
  holdRightButtonOnArtifactListButton,
  holdRightButtonOnArtifactPlace,
  holdRightButtonOnSpellBookInHeroRow,
  hoverArtifactListButton,
  hoverArtifactPlace,
  liftFinger,
  openKingdomOverview,
  pickArtifactList,
  queryKingdomOverviewScreen,
  readBackpackInHeroRow,
  readKingdomOverviewStatusBar,
  readWornArtifactsInHeroRow,
  touchArtifactPlace
} from './kingdom-overview.utils.js'
import { clickSpell, clickSpellBookControl, readSpellBookSpellNames } from './spell-book.utils.js'

const LONG_PRESS_MS = 500

const CHRISTIAN = 'Christian'
const VALESKA = 'Valeska'

const EQUIPPED = 'Equipped'
const MISCELLANEOUS = 'Miscellaneous'
const IN_BACKPACK = 'In Backpack'

const AXE_DESCRIPTION = 'This right handed weapon increases your Attack skill by +2.'

const anArtifactFor = (slot, name) =>
  anArtifactDefinition().withName(name).withSlot(slot).withDescription(`About ${name}.`)
const aSpell = (name) =>
  aSpellDefinition().withName(name).withLevel(1).withSchools(['EARTH']).withKind('adventure')

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  towns: { CASTLE: readGameData('towns.json').CASTLE },
  artifacts: {
    AXE: anArtifactFor('WEAPON', "Centaur's Axe").withDescription(AXE_DESCRIPTION).build(),
    HELM: anArtifactFor('HELMET', 'Helm').build(),
    CAPE: anArtifactFor('CAPE', 'Cape of Velocity').build(),
    PENDANT: anArtifactFor('NECKLACE', 'Pendant').build(),
    BUCKLER: anArtifactFor('SHIELD', 'Buckler').build(),
    ARMOR: anArtifactFor('TORSO', 'Breastplate').build(),
    GOLD_RING: anArtifactFor('RING', 'Gold Ring').build(),
    IRON_RING: anArtifactFor('RING', 'Iron Ring').build(),
    BOOTS: anArtifactFor('FEET', 'Boots').build(),
    CHARM: anArtifactFor('MISC', 'Charm').build(),
    BALLISTA: aWarMachineDefinition().withName('Ballista').withSlot('BALLISTA').build(),
    TENT: aWarMachineDefinition().withName('First Aid Tent').withSlot('FIRST_AID_TENT').build(),
    SHIELD_HALF: anArtifactFor('SHIELD', 'Shield Half').build(),
    TORSO_HALF: anArtifactFor('TORSO', 'Torso Half').build(),
    COMBINED_ARMOR: anArtifactFor('TORSO', 'Combined Armor')
      .withParts(['SHIELD_HALF', 'TORSO_HALF'])
      .build(),
    ...Object.fromEntries(
      ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map((name) => [
        name,
        anArtifactFor('WEAPON', name).build()
      ])
    )
  },
  spells: {
    TOWN_PORTAL: aSpell('Town Portal')
      .withCosts([16, 12, 12, 12])
      .withTownPortal({
        choosesTown: [false, false, true, true],
        movementPoints: [300, 300, 300, 200]
      })
      .build(),
    VISIONS: aSpell('Visions').build()
  }
}

const EIGHT_IN_BACKPACK = ['AXE', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
const NINE_IN_BACKPACK = [...EIGHT_IN_BACKPACK, 'I']

const christian = () => aHero().withName(CHRISTIAN).withSecondarySkills([]).at(5, 5)
const valeska = () => aHero().withId('hero-2').withName(VALESKA).withSecondarySkills([]).at(40, 25)
const withSpellBook = (hero, spells) =>
  hero.withPrimarySkills({ knowledge: 5 }).withSpellBook(true).withSpells(spells)

async function startOnKingdomOverview(...entities) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(60, 40)
      .withEntities(...entities)
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0, longPressMs: LONG_PRESS_MS }
  })
  await openKingdomOverview(app.user)
  return app
}

async function startOnArtifactList(listName, ...entities) {
  const app = await startOnKingdomOverview(...entities)
  await pickArtifactList(app.user, CHRISTIAN, listName)
  return app
}

describe("the heroes' artifacts in the Kingdom Overview", () => {
  describe('the lists', () => {
    test('shows the equipped artifacts first, each in its place', async () => {
      await startOnKingdomOverview(
        christian().withArtifacts([
          'AXE',
          'HELM',
          'CAPE',
          'PENDANT',
          'BUCKLER',
          'ARMOR',
          'GOLD_RING',
          'IRON_RING',
          'BOOTS'
        ])
      )

      expect(readWornArtifactsInHeroRow(CHRISTIAN, EQUIPPED)).toEqual({
        Helmet: 'Helm',
        Cape: 'Cape of Velocity',
        Necklace: 'Pendant',
        Weapon: "Centaur's Axe",
        Shield: 'Buckler',
        Torso: 'Breastplate',
        'Right ring': 'Gold Ring',
        'Left ring': 'Iron Ring',
        Feet: 'Boots'
      })
    })

    test('"Miscellaneous" shows the misc artifacts, the war machines and the spell book', async () => {
      const { user } = await startOnKingdomOverview(
        withSpellBook(christian(), []).withArtifacts(['CHARM', 'BALLISTA', 'TENT'])
      )

      await pickArtifactList(user, CHRISTIAN, MISCELLANEOUS)

      expect(readWornArtifactsInHeroRow(CHRISTIAN, MISCELLANEOUS)).toEqual({
        'Misc 1': 'Charm',
        Ballista: 'Ballista',
        'First Aid Tent': 'First Aid Tent',
        'Spell Book': 'Spell Book'
      })
    })

    test('"In Backpack" shows the backpack\'s first eight artifacts in order', async () => {
      const { user } = await startOnKingdomOverview(christian().withArtifacts(NINE_IN_BACKPACK))

      await pickArtifactList(user, CHRISTIAN, IN_BACKPACK)

      expect(readBackpackInHeroRow(CHRISTIAN)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
    })

    test("picking a list in one hero's row leaves the other heroes' rows as they were", async () => {
      const { user } = await startOnKingdomOverview(
        christian(),
        valeska().withArtifacts(['AXE', 'A'])
      )

      await pickArtifactList(user, CHRISTIAN, IN_BACKPACK)

      expect(readWornArtifactsInHeroRow(VALESKA, EQUIPPED)).toEqual({ Weapon: "Centaur's Axe" })
      expect(readBackpackInHeroRow(VALESKA)).toBeNull()
    })

    test("the picked list is still shown after opening and closing the hero's screen", async () => {
      const { user } = await startOnArtifactList(
        IN_BACKPACK,
        christian().withArtifacts(['AXE', 'A'])
      )
      await clickHeroInKingdomOverview(user, CHRISTIAN)

      await closeHeroScreen(user)

      expect(readBackpackInHeroRow(CHRISTIAN)).toEqual(['A'])
    })

    test('opening the overview again starts at the equipped artifacts', async () => {
      const { user } = await startOnArtifactList(IN_BACKPACK, christian().withArtifacts(['AXE']))
      await closeKingdomOverview(user)

      await openKingdomOverview(user)

      expect(readWornArtifactsInHeroRow(CHRISTIAN, EQUIPPED)).toEqual({ Weapon: "Centaur's Axe" })
    })

    test('shows a place locked by a combination as locked', async () => {
      await startOnKingdomOverview(christian().withArtifacts(['COMBINED_ARMOR']))

      expect(readWornArtifactsInHeroRow(CHRISTIAN, EQUIPPED)).toEqual({
        Shield: 'Locked',
        Torso: 'Combined Armor'
      })
    })

    test("shows a spell book's place empty for a hero without one", async () => {
      const { user } = await startOnArtifactList(MISCELLANEOUS, christian())

      await hoverArtifactPlace(user, CHRISTIAN, 'Spell Book')

      expect(readWornArtifactsInHeroRow(CHRISTIAN, MISCELLANEOUS)).toEqual({})
      expect(readKingdomOverviewStatusBar()).toBe('Empty')
    })
  })

  describe("the backpack's arrows", () => {
    test('the right arrow shows the second to the ninth of nine artifacts', async () => {
      const { user } = await startOnArtifactList(
        IN_BACKPACK,
        christian().withArtifacts(NINE_IN_BACKPACK)
      )

      await clickBackpackArrow(user, CHRISTIAN, 'right')

      expect(readBackpackInHeroRow(CHRISTIAN)).toEqual(['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'])
    })

    test('the left arrow shows the ninth and then the first seven', async () => {
      const { user } = await startOnArtifactList(
        IN_BACKPACK,
        christian().withArtifacts(NINE_IN_BACKPACK)
      )

      await clickBackpackArrow(user, CHRISTIAN, 'left')

      expect(readBackpackInHeroRow(CHRISTIAN)).toEqual(['I', 'A', 'B', 'C', 'D', 'E', 'F', 'G'])
    })

    test("the arrows turn the backpack of the row's hero, not the selected one's", async () => {
      const { user } = await startOnArtifactList(
        IN_BACKPACK,
        christian().withArtifacts(NINE_IN_BACKPACK),
        valeska().withArtifacts(NINE_IN_BACKPACK)
      )
      await pickArtifactList(user, VALESKA, IN_BACKPACK)

      await clickBackpackArrow(user, VALESKA, 'right')

      expect(readBackpackInHeroRow(CHRISTIAN)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
      expect(readBackpackInHeroRow(VALESKA)).toEqual(['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'])
    })

    test('pressing Enter again on an arrow moves the backpack again', async () => {
      const { user } = await startOnArtifactList(
        IN_BACKPACK,
        christian().withArtifacts(NINE_IN_BACKPACK)
      )
      await clickBackpackArrow(user, CHRISTIAN, 'right')

      await pressKey(user, '{Enter}')

      expect(readBackpackInHeroRow(CHRISTIAN)).toEqual(['C', 'D', 'E', 'F', 'G', 'H', 'I', 'A'])
    })

    test('the arrows are greyed out with eight artifacts or fewer', async () => {
      await startOnArtifactList(IN_BACKPACK, christian().withArtifacts(EIGHT_IN_BACKPACK))

      expect(getBackpackArrow(CHRISTIAN, 'left').disabled).toBe(true)
      expect(getBackpackArrow(CHRISTIAN, 'right').disabled).toBe(true)
    })

    test('the hero screen shows the order the backpack was left in', async () => {
      const { user } = await startOnArtifactList(
        IN_BACKPACK,
        christian().withArtifacts(NINE_IN_BACKPACK)
      )
      await clickBackpackArrow(user, CHRISTIAN, 'right')

      await clickHeroInKingdomOverview(user, CHRISTIAN)

      expect(readHeroScreenBackpack()).toEqual(['B', 'C', 'D', 'E', 'F'])
    })
  })

  describe('the spell book', () => {
    test("clicking it opens that hero's spell book", async () => {
      const { user } = await startOnKingdomOverview(
        withSpellBook(christian(), ['TOWN_PORTAL']),
        withSpellBook(valeska(), ['VISIONS'])
      )
      await pickArtifactList(user, VALESKA, MISCELLANEOUS)

      await clickSpellBookInHeroRow(user, VALESKA)

      expect(readSpellBookSpellNames()).toEqual(['Visions'])
    })

    test('its hero is the selected one back on the map', async () => {
      const { user } = await startOnKingdomOverview(christian(), withSpellBook(valeska(), []))
      await pickArtifactList(user, VALESKA, MISCELLANEOUS)
      await clickSpellBookInHeroRow(user, VALESKA)

      await clickSpellBookControl(user, 'Close')
      await closeKingdomOverview(user)

      expect(readSelectedHeroInHeroList()).toEqual([VALESKA])
      expect(getMapViewCentreTile()).toEqual({ x: 40, y: 25 })
    })

    test('casting an adventure spell from it closes the overview', async () => {
      const { user } = await startOnArtifactList(
        MISCELLANEOUS,
        withSpellBook(christian(), ['TOWN_PORTAL']),
        aTown().named('Whitemoon').ownedByPlayer().at(15, 5)
      )
      await clickSpellBookInHeroRow(user, CHRISTIAN)

      await clickSpell(user, 'Town Portal')

      expect(queryKingdomOverviewScreen()).toBeNull()
    })
  })

  describe('the status bar', () => {
    test.each([
      [EQUIPPED, 'View Equipped Artifacts'],
      [MISCELLANEOUS, 'View Miscellaneous Items'],
      [IN_BACKPACK, "View Hero's Backpack"]
    ])('says what the "%s" button shows', async (listName, status) => {
      const { user } = await startOnKingdomOverview(christian())

      await hoverArtifactListButton(user, CHRISTIAN, listName)

      expect(readKingdomOverviewStatusBar()).toBe(status)
    })

    test('names an artifact', async () => {
      const { user } = await startOnKingdomOverview(christian().withArtifacts(['AXE']))

      await hoverArtifactPlace(user, CHRISTIAN, 'Weapon')

      expect(readKingdomOverviewStatusBar()).toBe("View Centaur's Axe Info")
    })

    test('says "Empty" over an empty place', async () => {
      const { user } = await startOnKingdomOverview(christian())

      await hoverArtifactPlace(user, CHRISTIAN, 'Weapon')

      expect(readKingdomOverviewStatusBar()).toBe('Empty')
    })
  })

  describe('holding the right button', () => {
    test('on an artifact shows its name and description until the button is let go', async () => {
      const { user } = await startOnKingdomOverview(christian().withArtifacts(['AXE']))

      await holdRightButtonOnArtifactPlace(user, CHRISTIAN, 'Weapon')
      const { title, lines } = readHeroScreenPopup()
      await releaseRightButton(user)

      expect(title).toBe("Centaur's Axe")
      expect(lines).toEqual([AXE_DESCRIPTION])
      expect(queryInfoPopup()).toBeNull()
    })

    test.each([
      [EQUIPPED, 'Displays the artifacts that the hero currently has equipped.'],
      [MISCELLANEOUS, 'Displays items which are in effect but do not need to be equipped.'],
      [IN_BACKPACK, "Displays items that are currently in the hero's backpack."]
    ])('on the "%s" button shows its help', async (listName, help) => {
      const { user } = await startOnKingdomOverview(christian())

      await holdRightButtonOnArtifactListButton(user, CHRISTIAN, listName)

      expect(readInfoPopupLines()).toEqual([help])
    })

    test('on the spell book shows its help', async () => {
      const { user } = await startOnArtifactList(MISCELLANEOUS, withSpellBook(christian(), []))

      await holdRightButtonOnSpellBookInHeroRow(user, CHRISTIAN)

      expect(readInfoPopupLines()).toEqual(['Left-click on the spell book to view your spells.'])
    })

    test('on an empty place shows nothing', async () => {
      const { user } = await startOnKingdomOverview(christian())

      await holdRightButtonOnArtifactPlace(user, CHRISTIAN, 'Weapon')

      expect(queryInfoPopup()).toBeNull()
    })

    test('on a locked place shows nothing', async () => {
      const { user } = await startOnKingdomOverview(christian().withArtifacts(['COMBINED_ARMOR']))

      await holdRightButtonOnArtifactPlace(user, CHRISTIAN, 'Shield')

      expect(queryInfoPopup()).toBeNull()
    })
  })

  describe('holding a finger', () => {
    test('on an artifact shows its description until the finger lifts', async () => {
      const { user } = await startOnKingdomOverview(christian().withArtifacts(['AXE']))

      await touchArtifactPlace(user, CHRISTIAN, 'Weapon')
      await waitMs(LONG_PRESS_MS)
      const lines = readInfoPopupLines()
      await liftFinger(user)

      expect(lines).toEqual([AXE_DESCRIPTION])
      expect(queryInfoPopup()).toBeNull()
    })
  })
})
