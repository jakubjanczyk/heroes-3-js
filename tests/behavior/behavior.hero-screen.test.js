// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmTileClickByDispatch,
  expectHeroAt,
  getHeroEntity,
  getMapViewCentreTile,
  panCamera
} from './adventure-map.utils.js'
import {
  answerMessage,
  closeLevelUpPopup,
  getHeroInfoBox,
  getTownInTownList,
  readHeroList,
  readMessage,
  readSelectedHeroInHeroList,
  takeFromTreasureChest
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  pressKey,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aHero, anArtifactDefinition, aScenario, aTown, aTreasureChest } from './builders.js'
import {
  clickHeroInHeroList,
  clickHeroOnHeroScreenList,
  clickHeroScreenArmySlot,
  clickHeroScreenArtifactSlot,
  clickHeroScreenDismissButton,
  closeHeroScreen,
  getHeroScreen,
  getHeroScreenDismissButton,
  holdRightButtonOnHeroScreenBox,
  holdRightButtonOnHeroScreenDismissButton,
  holdRightButtonOnHeroScreenPrimarySkill,
  hoverHeroScreenCloseButton,
  hoverHeroScreenDismissButton,
  hoverHeroScreenPortrait,
  hoverHeroScreenSplitButton,
  hoverOnHeroScreen,
  queryHeroScreen,
  queryHeroScreenPopup,
  readHeroScreenArmy,
  readHeroScreenArtifacts,
  readHeroScreenBox,
  readHeroScreenFramedHero,
  readHeroScreenHeldArtifact,
  readHeroScreenHeroList,
  readHeroScreenPopup,
  readHeroScreenPopupPicture,
  readHeroScreenPrimarySkills,
  readHeroScreenSelectedSlot,
  readHeroScreenStatusBar,
  readHeroScreenTitle,
  releaseRightButtonOnHeroScreen,
  unhoverOnHeroScreen
} from './hero-screen.utils.js'
import {
  clickGarrisonSlot,
  clickVisitingHeroSlot,
  enterTownAt,
  getVisitingHero,
  getVisitingHeroFrame,
  queryTownScreen
} from './town-screen.utils.js'

const HERO_NAME = 'Sir Christian'
const DISMISS_QUESTION = 'Are you sure you want to dismiss this Hero?'
const SECOND_HERO_NAME = 'Valeska'
const AXE = 'AXE'

const gameDefinitions = {
  hero: { ...readGameData('hero.json'), name: HERO_NAME },
  heroClasses: readGameData('hero-classes.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  artifacts: {
    [AXE]: anArtifactDefinition().withName("Centaur's Axe").withSlot('WEAPON').build()
  }
}

// Rolls Defense on a Knight's level-up (Attack 35%, Defense 45%, Power 10%, Knowledge 10%).
const ROLL_DEFENSE = 0.5

const pikemen = (count) => ({ creature: 'PIKEMAN', count })
const archers = (count) => ({ creature: 'ARCHER', count })

// The hero starts at (4, 5), two tiles below Whitemoon's entrance at (4, 3).
const aHeroScreenScenario = ({ hero = aHero(), town = aTown().named('Whitemoon') } = {}) =>
  aScenario()
    .withSize(8, 7)
    .withEntities(hero.at(4, 5), town.ownedByPlayer().at(4, 3))
    .withDefinitions(gameDefinitions)

async function setupApp(scenario = aHeroScreenScenario(), options = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0, random: () => ROLL_DEFENSE },
    ...options
  })
}

const aSecondHero = () =>
  aHero()
    .withId('hero-2')
    .withName(SECOND_HERO_NAME)
    .withPrimarySkills({ attack: 4, defense: 3, power: 2, knowledge: 1 })
    .withExperience(2000)
    .withArmy([archers(4)])

// The second hero stands at (1, 1), away from Whitemoon.
const aTwoHeroScenario = ({ hero = aHero() } = {}) =>
  aScenario()
    .withSize(8, 7)
    .withEntities(
      hero.at(4, 5),
      aSecondHero().at(1, 1),
      aTown().named('Whitemoon').ownedByPlayer().at(4, 3)
    )
    .withDefinitions(gameDefinitions)

async function openHeroScreen(scenario) {
  const app = await setupApp(scenario)
  await clickHeroInHeroList(app.user, HERO_NAME)
  getHeroScreen()
  return app
}

describe('hero screen behavior', () => {
  describe('opening it', () => {
    test("given the hero is selected when the player clicks the hero's portrait in the hero list then the hero screen opens", async () => {
      const { user } = await setupApp()

      await clickHeroInHeroList(user, HERO_NAME)

      expect(queryHeroScreen()).toBeTruthy()
    })

    // The first click on a hero in the list selects them; only a second opens the
    // hero screen.
    test("given a town is selected when the player clicks the hero's portrait in the hero list then the hero is selected and the hero screen stays closed", async () => {
      const { user } = await setupApp()
      await user.click(getTownInTownList('Whitemoon'))

      await clickHeroInHeroList(user, HERO_NAME)

      expect(getHeroInfoBox()).toBeTruthy()
      expect(queryHeroScreen()).toBeNull()
    })

    test('given the hero is selected when the player clicks the hero on the map then the hero screen opens', async () => {
      const { user } = await setupApp()

      await clickTile(user, 4, 5)

      expect(queryHeroScreen()).toBeTruthy()
    })

    // In a town, the first click on the visiting hero's portrait frames it and
    // the second opens the hero screen over the town.
    test("given the town screen with a visiting hero when the player clicks the hero's portrait twice then the hero screen opens", async () => {
      const { user } = await setupApp()
      await enterTownAt(4, 3)

      await user.click(getVisitingHero(HERO_NAME))
      await user.click(getVisitingHero(HERO_NAME))

      expect(queryHeroScreen()).toBeTruthy()
    })

    test("given the town screen with a visiting hero when the player clicks the hero's portrait once then the hero screen stays closed", async () => {
      const { user } = await setupApp()
      await enterTownAt(4, 3)

      await user.click(getVisitingHero(HERO_NAME))

      expect(queryHeroScreen()).toBeNull()
    })
  })

  describe('closing it', () => {
    test('given the hero screen is open when the player presses the ✓ then it closes', async () => {
      const { user } = await openHeroScreen()

      await closeHeroScreen(user)

      expect(queryHeroScreen()).toBeNull()
    })

    test.each([
      '{Enter}',
      '{Escape}'
    ])('given the hero screen is open when the player presses %s then it closes', async (key) => {
      const { user } = await openHeroScreen()

      await pressKey(user, key)

      expect(queryHeroScreen()).toBeNull()
    })

    test('given the hero screen opened from a town when the player presses Escape then the town screen is still open', async () => {
      const { user } = await setupApp()
      await enterTownAt(4, 3)
      await user.dblClick(getVisitingHero(HERO_NAME))

      await pressKey(user, '{Escape}')

      expect(queryHeroScreen()).toBeNull()
      expect(queryTownScreen()).toBeTruthy()
    })

    test('given the hero screen opened from a town when it closes then the arrow keys still leave the map behind the town screen alone', async () => {
      const { user } = await setupApp(
        aScenario()
          .withSize(60, 40)
          .withEntities(aHero().at(20, 17), aTown().named('Whitemoon').ownedByPlayer().at(20, 15))
          .withDefinitions(gameDefinitions),
        { viewportSize: { width: 1000, height: 700 } }
      )
      await enterTownAt(20, 15)
      await user.dblClick(getVisitingHero(HERO_NAME))
      await closeHeroScreen(user)
      const centreInTown = getMapViewCentreTile()

      panCamera('ArrowRight', 20)

      expect(getMapViewCentreTile()).toEqual(centreInTown)
    })

    test('given the hero screen is open when the page reloads then the adventure map is shown without it', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await setupApp(aHeroScreenScenario(), { eventLog })
      await clickHeroInHeroList(user, HERO_NAME)

      await setupApp(aHeroScreenScenario(), { eventLog })

      expect(queryHeroScreen()).toBeNull()
      expectHeroAt(4, 5)
    })
  })

  test('given the hero screen is open when the player clicks the map behind it then the hero does not move', async () => {
    await openHeroScreen()

    confirmTileClickByDispatch(5, 5)
    await flushMicrotasks()

    expectHeroAt(4, 5)
  })

  describe('what it shows', () => {
    test("given a hero with no experience then it shows the hero's name and Level 1 Knight", async () => {
      await openHeroScreen()

      expect(readHeroScreenTitle()).toEqual([HERO_NAME, 'Level 1 Knight'])
    })

    test('given a hero with 2000 experience then it shows Level 3 Knight', async () => {
      await openHeroScreen(aHeroScreenScenario({ hero: aHero().withExperience(2000) }))

      expect(readHeroScreenTitle()).toEqual([HERO_NAME, 'Level 3 Knight'])
    })

    test('given a hero with 2000 experience then the Experience box shows 2000', async () => {
      await openHeroScreen(aHeroScreenScenario({ hero: aHero().withExperience(2000) }))

      expect(readHeroScreenBox('Experience')).toBe('Experience 2000')
    })

    test('given a scenario that sets the primary skills then it shows Attack, Defense, Power and Knowledge with those values', async () => {
      await openHeroScreen(
        aHeroScreenScenario({
          hero: aHero().withPrimarySkills({ attack: 5, defense: 0, power: 3, knowledge: 4 })
        })
      )

      expect(readHeroScreenPrimarySkills()).toEqual([
        'Attack 5',
        'Defense 0',
        'Power 3',
        'Knowledge 4'
      ])
    })

    // The chest's 1000 experience takes the hero to level 2, which rolls Defense.
    test('given the hero went up a level then it shows the level, the experience and the gained primary skill', async () => {
      const { user } = await setupApp(
        aScenario()
          .withSize(5)
          .withEntities(aHero(), aTreasureChest().withTier(2).at(1, 0))
          .withDefinitions(gameDefinitions)
      )
      await takeFromTreasureChest(user, { x: 1, y: 0 }, 'experience')
      await closeLevelUpPopup(user, HERO_NAME)

      await clickHeroInHeroList(user, HERO_NAME)

      expect([
        readHeroScreenTitle()[1],
        readHeroScreenBox('Experience'),
        readHeroScreenPrimarySkills()
      ]).toEqual([
        'Level 2 Knight',
        'Experience 1000',
        ['Attack 2', 'Defense 3', 'Power 1', 'Knowledge 1']
      ])
    })

    test('given a hero army with gaps then the seven army slots show each stack in its slot', async () => {
      await openHeroScreen(
        aHeroScreenScenario({ hero: aHero().withArmy([pikemen(12), null, archers(5)]) })
      )

      expect(readHeroScreenArmy()).toEqual(['Pikemen 12', '', 'Archers 5', '', '', '', ''])
    })

    test("given the hero took a stack from the town's garrison then the hero screen shows it in the hero's army", async () => {
      const { user } = await setupApp(
        aHeroScreenScenario({
          hero: aHero().withArmy([archers(5)]),
          town: aTown()
            .named('Whitemoon')
            .withGarrison([pikemen(10)])
        })
      )
      await enterTownAt(4, 3)
      await clickGarrisonSlot(user, 1)
      await clickVisitingHeroSlot(user, 2)

      await user.dblClick(getVisitingHero(HERO_NAME))

      expect(readHeroScreenArmy()).toEqual(['Archers 5', 'Pikemen 10', '', '', '', '', ''])
    })
  })

  describe('status bar', () => {
    test.each([
      'Attack',
      'Defense',
      'Power',
      'Knowledge'
    ])('hovering %s shows its "View … Info" text', async (skill) => {
      const { user } = await openHeroScreen()

      await hoverOnHeroScreen(user, skill)

      expect(readHeroScreenStatusBar()).toBe(`View ${skill} Info`)
    })

    test('moving off Experience clears the status bar', async () => {
      const { user } = await openHeroScreen()
      await hoverOnHeroScreen(user, 'Experience')

      await unhoverOnHeroScreen(user, 'Experience')

      expect(readHeroScreenStatusBar()).toBe('')
    })

    test("hovering the portrait shows the hero's name and class", async () => {
      const { user } = await openHeroScreen()

      await hoverHeroScreenPortrait(user, HERO_NAME)

      expect(readHeroScreenStatusBar()).toBe(`${HERO_NAME} the Knight`)
    })

    test('hovering the ✓ shows "Exit Hero Screen"', async () => {
      const { user } = await openHeroScreen()

      await hoverHeroScreenCloseButton(user)

      expect(readHeroScreenStatusBar()).toBe('Exit Hero Screen')
    })

    test('given a framed Pikemen stack when the player hovers Split then it shows "Split Pikemen"', async () => {
      const { user } = await openHeroScreen(
        aHeroScreenScenario({ hero: aHero().withArmy([pikemen(12)]) })
      )
      await clickHeroScreenArmySlot(user, 1)

      await hoverHeroScreenSplitButton(user)

      expect(readHeroScreenStatusBar()).toBe('Split Pikemen')
    })

    test('given no stack is framed when the player hovers the greyed-out Split then the status bar is empty', async () => {
      const { user } = await openHeroScreen(
        aHeroScreenScenario({ hero: aHero().withArmy([pikemen(12)]) })
      )

      await hoverHeroScreenSplitButton(user)

      expect(readHeroScreenStatusBar()).toBe('')
    })

    test('hovering Experience shows "View Experience Info"', async () => {
      const { user } = await openHeroScreen()

      await hoverOnHeroScreen(user, 'Experience')

      expect(readHeroScreenStatusBar()).toBe('View Experience Info')
    })
  })

  describe('the hero list', () => {
    test('given two heroes when the hero screen opens then its list shows both, with the shown hero framed', async () => {
      await openHeroScreen(aTwoHeroScenario())

      expect(readHeroScreenHeroList()).toEqual([HERO_NAME, SECOND_HERO_NAME])
      expect(readHeroScreenFramedHero()).toBe(HERO_NAME)
    })

    test("given two heroes when the player clicks the other hero in the list then the screen shows that hero's name, level, skills and army", async () => {
      const { user } = await openHeroScreen(aTwoHeroScenario())

      await clickHeroOnHeroScreenList(user, SECOND_HERO_NAME)

      expect(readHeroScreenTitle()).toEqual([SECOND_HERO_NAME, 'Level 3 Knight'])
      expect(readHeroScreenPrimarySkills()).toEqual([
        'Attack 4',
        'Defense 3',
        'Power 2',
        'Knowledge 1'
      ])
      expect(readHeroScreenArmy()).toEqual(['Archers 4', '', '', '', '', '', ''])
      expect(readHeroScreenFramedHero()).toBe(SECOND_HERO_NAME)
    })

    test('given the player picked the other hero in the list when the hero screen closes then that hero is selected and the camera is centred on them', async () => {
      const { user } = await openHeroScreen(
        aScenario()
          .withSize(60, 40)
          .withEntities(aHero().at(5, 5), aSecondHero().at(40, 25))
          .withDefinitions(gameDefinitions)
      )
      await clickHeroOnHeroScreenList(user, SECOND_HERO_NAME)

      await closeHeroScreen(user)

      expect(readSelectedHeroInHeroList()).toEqual([SECOND_HERO_NAME])
      expect(getMapViewCentreTile()).toEqual({ x: 40, y: 25 })
    })

    test('given a framed stack when the player clicks the hero already shown in the list then the screen stays as it was', async () => {
      const { user } = await openHeroScreen(
        aTwoHeroScenario({ hero: aHero().withArmy([pikemen(12)]) })
      )
      await clickHeroScreenArmySlot(user, 1)

      await clickHeroOnHeroScreenList(user, HERO_NAME)

      expect(readHeroScreenTitle()).toEqual([HERO_NAME, 'Level 1 Knight'])
      expect(readHeroScreenSelectedSlot()).toBe(1)
    })

    test('given a held artifact when the player switches to the other hero then the artifact goes back on the hero it came from', async () => {
      const { user } = await openHeroScreen(
        aTwoHeroScenario({ hero: aHero().withArtifacts([AXE]) })
      )
      await clickHeroScreenArtifactSlot(user, 'Weapon')

      await clickHeroOnHeroScreenList(user, SECOND_HERO_NAME)

      expect(readHeroScreenHeldArtifact()).toBeNull()
      await clickHeroOnHeroScreenList(user, HERO_NAME)
      expect(readHeroScreenArtifacts()).toEqual({ Weapon: "Centaur's Axe" })
    })

    test('given a framed stack when the player switches to the other hero then no stack is framed', async () => {
      const { user } = await openHeroScreen(
        aTwoHeroScenario({ hero: aHero().withArmy([pikemen(12)]) })
      )
      await clickHeroScreenArmySlot(user, 1)

      await clickHeroOnHeroScreenList(user, SECOND_HERO_NAME)

      expect(readHeroScreenSelectedSlot()).toBeNull()
    })

    test('given the hero screen opened from a town when the player switches to the other hero and closes it then the town screen still shows its own visiting hero', async () => {
      const { user } = await setupApp(aTwoHeroScenario())
      await enterTownAt(4, 3)
      await user.dblClick(getVisitingHero(HERO_NAME))
      await clickHeroOnHeroScreenList(user, SECOND_HERO_NAME)

      await closeHeroScreen(user)

      expect(queryTownScreen()).toBeTruthy()
      expect(getVisitingHero(HERO_NAME)).toBeTruthy()
    })
  })

  describe('dismissing the hero', () => {
    const aLoneHeroScenario = () =>
      aScenario().withSize(8, 7).withEntities(aHero().at(4, 5)).withDefinitions(gameDefinitions)

    async function dismissShownHero(user) {
      await clickHeroScreenDismissButton(user)
      await answerMessage(user, 'Yes')
    }

    test('hovering Dismiss Hero shows "Dismiss <name> the <class>"', async () => {
      const { user } = await openHeroScreen()

      await hoverHeroScreenDismissButton(user)

      expect(readHeroScreenStatusBar()).toBe(`Dismiss ${HERO_NAME} the Knight`)
    })

    test('holding the right button on Dismiss Hero shows "Click to dismiss this hero"', async () => {
      const { user } = await openHeroScreen()

      await holdRightButtonOnHeroScreenDismissButton(user)

      expect(readHeroScreenPopup().lines).toEqual(['Click to dismiss this hero'])
    })

    test('clicking Dismiss Hero asks whether to dismiss the hero', async () => {
      const { user } = await openHeroScreen()

      await clickHeroScreenDismissButton(user)

      expect(readMessage()).toBe(DISMISS_QUESTION)
    })

    test('answering No keeps the hero on the screen and on the map', async () => {
      const { user } = await openHeroScreen()
      await clickHeroScreenDismissButton(user)

      await answerMessage(user, 'No')

      expect(readHeroScreenTitle()).toEqual([HERO_NAME, 'Level 1 Knight'])
      expectHeroAt(4, 5)
    })

    test("answering Yes closes the screen, takes the hero off the map and the hero list, and selects the player's other hero", async () => {
      const { user } = await openHeroScreen(aTwoHeroScenario())

      await dismissShownHero(user)

      expect(queryHeroScreen()).toBeNull()
      expect(getHeroEntity()).toBeNull()
      expect(readHeroList().map((hero) => hero.split(' ')[0])).toEqual([SECOND_HERO_NAME])
      expect(readSelectedHeroInHeroList()).toEqual([SECOND_HERO_NAME])
    })

    test('a dismissed hero is still gone after a reload', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await setupApp(aTwoHeroScenario(), { eventLog })
      await clickHeroInHeroList(user, HERO_NAME)
      await dismissShownHero(user)

      await setupApp(aTwoHeroScenario(), { eventLog })

      expect(getHeroEntity()).toBeNull()
      expect(readSelectedHeroInHeroList()).toEqual([SECOND_HERO_NAME])
    })

    test('dismissing the hero from the town screen goes back to the town, which has no visiting hero', async () => {
      const { user } = await setupApp()
      await enterTownAt(4, 3)
      await user.dblClick(getVisitingHero(HERO_NAME))

      await dismissShownHero(user)

      expect(queryHeroScreen()).toBeNull()
      expect(queryTownScreen()).toBeTruthy()
      expect(getVisitingHeroFrame().textContent.trim()).toBe('')
    })

    test("Dismiss Hero is greyed out for the player's only hero when they own no town", async () => {
      await openHeroScreen(aLoneHeroScenario())

      expect(getHeroScreenDismissButton().disabled).toBe(true)
    })

    test("the player's only hero can be dismissed when the player owns a town", async () => {
      const { user } = await openHeroScreen()

      await dismissShownHero(user)

      expect(getHeroEntity()).toBeNull()
    })

    test('Dismiss Hero is greyed out for the hero the scenario is lost without', async () => {
      await openHeroScreen(
        aHeroScreenScenario().withLossCondition({ type: 'loseHero', hero: 'hero-1' })
      )

      expect(getHeroScreenDismissButton().disabled).toBe(true)
    })
  })

  describe('right-click popups', () => {
    const PRIMARY_SKILL_DESCRIPTIONS = {
      Attack: {
        title: 'Attack',
        lines: [
          'Attack skill is a bonus added to the attack skill of any troops your hero commands, allowing them to inflict more damage in combat.'
        ]
      },
      Defense: {
        title: 'Defense',
        lines: [
          'Defense skill is a bonus added to the defense skill of any troops your hero commands, allowing them to resist more damage in combat.'
        ]
      },
      Power: {
        title: 'Spell Power',
        lines: ['Spell power determines the duration or strength of a spell.']
      },
      Knowledge: {
        title: 'Knowledge',
        lines: [
          'Knowledge determines how many spell points your hero may have.  Under normal circumstances, a hero is limited to 10 spell points per level of Knowledge.'
        ]
      }
    }

    test.each(
      Object.keys(PRIMARY_SKILL_DESCRIPTIONS)
    )('given the hero screen when the player holds the right button on %s then the popup describes the skill', async (skill) => {
      const { user } = await openHeroScreen()

      await holdRightButtonOnHeroScreenPrimarySkill(user, skill)

      const popup = readHeroScreenPopup()
      expect(popup.title).toBe(PRIMARY_SKILL_DESCRIPTIONS[skill].title)
      expect(popup.lines).toEqual(PRIMARY_SKILL_DESCRIPTIONS[skill].lines)
    })

    test('given the hero screen when the player holds the right button on Defense then the popup shows its picture', async () => {
      const { user } = await openHeroScreen()

      await holdRightButtonOnHeroScreenPrimarySkill(user, 'Defense')

      expect(readHeroScreenPopupPicture()).toBe('Defense')
    })

    test('given a hero with 2500 experience when the player holds the right button on Experience then the popup shows level 3, the next level at 3200 and the experience', async () => {
      const { user } = await openHeroScreen(
        aHeroScreenScenario({ hero: aHero().withExperience(2500) })
      )

      await holdRightButtonOnHeroScreenBox(user, 'Experience')

      const popup = readHeroScreenPopup()
      expect(popup.title).toBe('Level 3')
      expect(popup.lines).toEqual(['Next level: 3200', 'Current experience: 2500'])
    })

    test('given a hero with no experience when the player holds the right button on Experience then the popup shows level 1 and the next level at 1000', async () => {
      const { user } = await openHeroScreen()

      await holdRightButtonOnHeroScreenBox(user, 'Experience')

      const popup = readHeroScreenPopup()
      expect(popup.title).toBe('Level 1')
      expect(popup.lines).toEqual(['Next level: 1000', 'Current experience: 0'])
    })

    test('given the popup over a primary skill when the player releases the right button then it closes', async () => {
      const { user } = await openHeroScreen()
      await holdRightButtonOnHeroScreenPrimarySkill(user, 'Attack')

      await releaseRightButtonOnHeroScreen(user)

      expect(queryHeroScreenPopup()).toBeNull()
    })
  })
})
