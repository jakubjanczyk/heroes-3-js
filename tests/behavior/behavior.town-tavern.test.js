// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import { confirmTileClickByDispatch, holdRightButtonOn } from './adventure-map.utils.js'
import {
  closeInteractionModal,
  closePuzzleMap,
  dig,
  endTurns,
  expectResourceTotal,
  getTownInTownList,
  readArmySlots,
  readHeroList,
  readPrimarySkills,
  readSelectedHeroInHeroList
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  readKnightsForHire,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  ARMY_THAT_WINS,
  aBonusObject,
  aGrailDefinition,
  aHero,
  aMine,
  anArtifactDefinition,
  aPrison,
  aScenario,
  aTown,
  aTownDefinition,
  aWarMachineDefinition
} from './builders.js'
import {
  clickHeroInHeroList,
  clickHeroScreenSpellBook,
  readHeroScreenSpellBook,
  readHeroScreenWarMachines
} from './hero-screen.utils.js'
import { clickSpellBookControl, readSpellBookSpellNames } from './spell-book.utils.js'
import {
  closeTavern,
  enterTownAt,
  getHireButton,
  getVisitingHero,
  hireHero,
  holdRightButtonOnHeroForHire,
  hoverHeroForHire,
  leaveTown,
  openTavern,
  queryTavern,
  readHeroesForHire,
  readHeroForHireDescription,
  readHiringCost,
  readSelectedHeroForHire,
  readTavernRumour,
  readTavernStatusBar,
  readVisitingHeroArmy,
  releaseRightButton,
  selectHeroForHire
} from './town-screen.utils.js'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readKnightsForHire(),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  prisons: readGameData('prisons.json'),
  artifacts: {
    CATAPULT: aWarMachineDefinition()
      .withName('Catapult')
      .withSlot('CATAPULT')
      .givenToEveryHero()
      .neverMoved()
      .build(),
    FIRST_AID_TENT: aWarMachineDefinition()
      .withName('First Aid Tent')
      .withSlot('FIRST_AID_TENT')
      .build()
  }
}

// Every roll the lowest: the first heroes of the pool still free (Orrin, then Valeska), the first
// rumour, and the smallest starting army with all three of its stacks.
const LOWEST_ROLLS = () => 0
// Every roll the highest: the last heroes of the pool still free (Christian, then Sorsha).
const HIGHEST_ROLLS = () => 0.99
// A starting army roll of 51: the first two stacks come, the third (25 or less) doesn't.
const ROLL_OF_TWO_STACKS = () => 0.5

const TAVERN = ['TAVERN']
const COMPUTER_TURN_MS = 2000

const PIKEMEN = { creature: 'PIKEMAN', min: 10, max: 20 }
const ARCHERS = { creature: 'ARCHER', min: 4, max: 7 }
const GRIFFINS = { creature: 'GRIFFIN', min: 2, max: 3 }
const A_MAGIC_CLASS = { ...gameDefinitions.heroClasses.KNIGHT, name: 'Cleric', kind: 'MAGIC' }

const definitionsWithDearerHeroes = {
  ...gameDefinitions,
  tavern: { ...gameDefinitions.tavern, cost: { GOLD_PILE: 4000 } }
}

const withHeroes = (heroes) => ({ ...gameDefinitions, heroes })

// Whitemoon's entrance is at (4, 3) and Greywater's at (12, 3); the hero starts away from both, so
// the player opens the towns from the town list.
const aWhitemoon = () => aTown().named('Whitemoon').ownedByPlayer().withBuildings(TAVERN).at(4, 3)

const aGreywater = () =>
  aTown().withId('town-2').named('Greywater').ownedByPlayer().withBuildings(TAVERN).at(12, 3)

const aTavernScenario = ({
  heroes = [aHero().withName('Sir Christian').at(0, 6)],
  towns = [aWhitemoon()],
  resources = { GOLD_PILE: 10000 }
} = {}) =>
  aScenario()
    .withSize(16, 7)
    .withEntities(...heroes, ...towns)
    .withDefinitions(gameDefinitions)
    .withStartingResources(resources)

async function setupApp(scenario = aTavernScenario(), { random = LOWEST_ROLLS, eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0, random },
    eventLog
  })
}

async function openTown(user, townName) {
  await user.dblClick(getTownInTownList(townName))
}

async function openTavernIn(user, townName = 'Whitemoon') {
  await openTown(user, townName)
  await openTavern(user)
}

async function startInTavern(scenario, options) {
  const app = await setupApp(scenario, options)
  await openTavernIn(app.user)
  return app
}

async function hireHeroInTown(user, heroName, townName = 'Whitemoon') {
  await openTavernIn(user, townName)
  await hireHero(user, heroName)
}

describe('town tavern behavior', () => {
  describe('opening the tavern', () => {
    test('clicking the Tavern on the town picture opens the tavern window', async () => {
      const { user } = await setupApp()
      await openTown(user, 'Whitemoon')

      await openTavern(user)

      expect(queryTavern()).toBeTruthy()
    })

    test('the tavern window offers two heroes for 2500 gold', async () => {
      await startInTavern()

      expect(readHeroesForHire()).toEqual(['Orrin', 'Valeska'])
      expect(readHiringCost()).toBe('2500')
    })

    test('no hero is picked when the tavern opens', async () => {
      await startInTavern()

      expect(readSelectedHeroForHire()).toBeUndefined()
      expect(readHeroForHireDescription()).toBe('')
    })

    test('recruit is disabled until a hero is picked', async () => {
      await startInTavern()

      expect(getHireButton().disabled).toBe(true)
    })

    test('clicking the other hero selects and describes them', async () => {
      const { user } = await startInTavern()

      await selectHeroForHire(user, 'Valeska')

      expect(readSelectedHeroForHire()).toBe('Valeska')
      expect(readHeroForHireDescription()).toBe('Valeska is a level 1 Knight with 0 artifacts.')
    })

    test("hovering a hero for hire writes 'Select <name>' in the tavern's status bar", async () => {
      const { user } = await startInTavern()

      await hoverHeroForHire(user, 'Valeska')

      expect(readTavernStatusBar()).toBe('Select Valeska')
    })

    test('the close button closes the tavern window', async () => {
      const { user } = await startInTavern()

      await closeTavern(user)

      expect(queryTavern()).toBeNull()
    })
  })

  describe("a hero's info", () => {
    test('holding the right button on a hero for hire shows their name, primary skills and army', async () => {
      const { user } = await startInTavern()

      await holdRightButtonOnHeroForHire(user, 'Valeska')

      const popup = screen.getByRole('tooltip')
      expect(popup.textContent).toContain('Valeska')
      expect(readPrimarySkills(popup)).toEqual(['Attack 2', 'Defense 2', 'Power 1', 'Knowledge 1'])
      expect(readArmySlots(popup)).toEqual([
        'Pikemen 10',
        'Archers 4',
        'Griffins 2',
        '',
        '',
        '',
        ''
      ])
    })

    test("releasing the right button closes the hero's info", async () => {
      const { user } = await startInTavern()
      await holdRightButtonOnHeroForHire(user, 'Valeska')

      await releaseRightButton(user)

      expect(screen.queryByRole('tooltip')).toBeNull()
    })
  })

  describe('hiring', () => {
    test('hiring a hero takes 2500 gold', async () => {
      const { user } = await startInTavern()

      await hireHero(user, 'Orrin')

      expectResourceTotal('Gold', 7500)
    })

    test('hiring a hero closes the tavern and shows them as the town’s visiting hero', async () => {
      const { user } = await startInTavern()

      await hireHero(user, 'Valeska')

      expect(queryTavern()).toBeNull()
      expect(getVisitingHero('Valeska')).toBeTruthy()
    })

    test('the hired hero stands at the town’s entrance, selected in the hero list', async () => {
      const { user } = await startInTavern()
      await hireHero(user, 'Orrin')

      await leaveTown(user)

      expect(readSelectedHeroInHeroList()).toEqual(['Orrin'])
      await holdRightButtonOn(user, 4, 3)
      expect(screen.getByRole('tooltip').textContent).toContain('Orrin')
    })

    test('the hired hero has a full day of movement points', async () => {
      const { user } = await startInTavern()

      await hireHero(user, 'Orrin')

      expect(readHeroList()).toEqual(['Sir Christian 1500', 'Orrin 1560'])
    })

    test("a hired hero with no starting army of their own brings their class's", async () => {
      const { user } = await startInTavern()

      await hireHero(user, 'Orrin')

      expect(readVisitingHeroArmy()).toEqual([
        'Pikemen 10',
        'Archers 4',
        'Griffins 2',
        '',
        '',
        '',
        ''
      ])
    })

    test("a hired hero brings the starting army of their own, not their class's", async () => {
      const valeskaWithArchers = {
        ...gameDefinitions.heroes.VALESKA,
        startingArmy: [ARCHERS, ARCHERS, ARCHERS]
      }
      const { user } = await startInTavern(
        aTavernScenario().withDefinitions(
          withHeroes({ ...gameDefinitions.heroes, VALESKA: valeskaWithArchers })
        )
      )

      await hireHero(user, 'Valeska')

      expect(readVisitingHeroArmy()).toEqual([
        'Archers 4',
        'Archers 4',
        'Archers 4',
        '',
        '',
        '',
        ''
      ])
    })

    describe("with a war machine in the hero's starting army", () => {
      const valeskaWithFirstAidTent = {
        ...gameDefinitions.heroes.VALESKA,
        startingArmy: [PIKEMEN, { warMachine: 'FIRST_AID_TENT', min: 1, max: 1 }, GRIFFINS]
      }
      const aScenarioWithValeskasTent = () =>
        aTavernScenario().withDefinitions(
          withHeroes({ ...gameDefinitions.heroes, VALESKA: valeskaWithFirstAidTent })
        )

      async function hireValeskaAndOpenHeroScreen() {
        const { user } = await startInTavern(aScenarioWithValeskasTent())
        await hireHero(user, 'Valeska')
        await leaveTown(user)
        await clickHeroInHeroList(user, 'Valeska')
      }

      test('a hired hero whose roll brings the war machine has it in its frame', async () => {
        await hireValeskaAndOpenHeroScreen()

        expect(readHeroScreenWarMachines()).toEqual({
          'First Aid Tent': 'First Aid Tent',
          Catapult: 'Catapult'
        })
      })

      test('the stack after the war machine comes next to the first in the army', async () => {
        const { user } = await startInTavern(aScenarioWithValeskasTent())

        await hireHero(user, 'Valeska')

        expect(readVisitingHeroArmy()).toEqual(['Pikemen 10', 'Griffins 2', '', '', '', '', ''])
      })

      test('a hired hero whose roll stops before the war machine has only the Catapult', async () => {
        const valeskaWithTentLast = {
          ...gameDefinitions.heroes.VALESKA,
          startingArmy: [PIKEMEN, GRIFFINS, { warMachine: 'FIRST_AID_TENT', min: 1, max: 1 }]
        }
        const { user } = await startInTavern(
          aTavernScenario().withDefinitions(withHeroes({ VALESKA: valeskaWithTentLast })),
          { random: ROLL_OF_TWO_STACKS }
        )
        await hireHero(user, 'Valeska')
        await leaveTown(user)

        await clickHeroInHeroList(user, 'Valeska')

        expect(readHeroScreenWarMachines()).toEqual({ Catapult: 'Catapult' })
      })

      test("the tavern doesn't count the war machines in the hero's artifacts", async () => {
        const { user } = await startInTavern(aScenarioWithValeskasTent())

        await selectHeroForHire(user, 'Valeska')

        expect(readHeroForHireDescription()).toBe('Valeska is a level 1 Knight with 0 artifacts.')
      })
    })

    test('a hired hero whose data gives a spell book has it on the hero screen, holding their spell', async () => {
      const definitions = {
        ...withHeroes({
          ORRIN: gameDefinitions.heroes.ORRIN,
          ADELA: { name: 'Adela', heroClass: 'CLERIC', spellBook: true, spells: ['BLESS'] }
        }),
        heroClasses: { ...gameDefinitions.heroClasses, CLERIC: A_MAGIC_CLASS },
        spells: readGameData('spells.json'),
        secondarySkills: readGameData('secondary-skills.json')
      }
      const { user } = await startInTavern(aTavernScenario().withDefinitions(definitions))
      await hireHero(user, 'Adela')
      await leaveTown(user)

      await clickHeroInHeroList(user, 'Adela')

      expect(readHeroScreenSpellBook()).toBe('Spell Book')
      await clickHeroScreenSpellBook(user)
      await clickSpellBookControl(user, 'Combat spells')
      expect(readSpellBookSpellNames()).toEqual(['Bless'])
    })

    test("another hero takes the hired hero's place in the tavern", async () => {
      const { user } = await startInTavern()
      await hireHero(user, 'Orrin')
      await leaveTown(user)

      await openTavernIn(user)

      expect(readHeroesForHire()).toEqual(['Edric', 'Valeska'])
    })

    test("the hero who takes the hired hero's place brings a single first-level creature", async () => {
      const { user } = await startInTavern()
      await hireHero(user, 'Orrin')
      await leaveTown(user)
      await openTavernIn(user)

      await holdRightButtonOnHeroForHire(user, 'Edric')

      expect(readArmySlots(screen.getByRole('tooltip'))).toEqual([
        'Pikeman 1',
        '',
        '',
        '',
        '',
        '',
        ''
      ])
    })

    test("the hired hero is no longer offered in the player's other tavern", async () => {
      const { user } = await setupApp(aTavernScenario({ towns: [aWhitemoon(), aGreywater()] }))
      await hireHeroInTown(user, 'Orrin', 'Whitemoon')
      await leaveTown(user)

      await openTavernIn(user, 'Greywater')

      expect(readHeroesForHire()).not.toContain('Orrin')
    })

    test('recruit is disabled with less than 2500 gold', async () => {
      const { user } = await startInTavern(aTavernScenario({ resources: { GOLD_PILE: 2499 } }))

      await selectHeroForHire(user, 'Orrin')

      expect(getHireButton().disabled).toBe(true)
    })

    test('recruit is disabled while a hero stands in the town', async () => {
      const { user } = await startInTavern(
        aTavernScenario({ heroes: [aHero().withName('Sir Christian').at(4, 3)] })
      )

      await selectHeroForHire(user, 'Orrin')

      expect(getHireButton().disabled).toBe(true)
    })

    test('recruit is disabled when the player already has 8 heroes', async () => {
      const eightHeroes = Array.from({ length: 8 }, (_, index) =>
        aHero()
          .withId(`hero-${index + 1}`)
          .withName(`Hero ${index + 1}`)
          .at(index, 6)
      )

      const { user } = await startInTavern(aTavernScenario({ heroes: eightHeroes }))

      await selectHeroForHire(user, 'Orrin')

      expect(getHireButton().disabled).toBe(true)
    })
  })

  describe('heroes for hire', () => {
    test('a hero already on the map is not offered', async () => {
      await startInTavern(aTavernScenario({ heroes: [aHero().withName('Orrin').at(0, 6)] }))

      expect(readHeroesForHire()).toEqual(['Valeska', 'Edric'])
    })

    test('a hero in a Prison is not offered', async () => {
      const orrin = aHero().withId('prisoner-1').withName('Orrin').withHeroClass('KNIGHT').build()

      await startInTavern(
        aTavernScenario({
          heroes: [aHero().withName('Sir Christian').at(0, 6), aPrison().holding(orrin).at(8, 6)]
        })
      )

      expect(readHeroesForHire()).toEqual(['Valeska', 'Edric'])
    })

    test('every tavern of the player offers the same two heroes', async () => {
      const { user } = await startInTavern(aTavernScenario({ towns: [aWhitemoon(), aGreywater()] }))
      await closeTavern(user)
      await leaveTown(user)

      await openTavernIn(user, 'Greywater')

      expect(readHeroesForHire()).toEqual(['Orrin', 'Valeska'])
    })

    test('a new week offers new heroes', async () => {
      let roll = 0
      const { user } = await startInTavern(aTavernScenario(), { random: () => roll })
      await closeTavern(user)
      await leaveTown(user)
      roll = 0.99

      await endTurns(user, 7)
      await openTavernIn(user)

      expect(readHeroesForHire()).toEqual(['Christian', 'Sorsha'])
    })

    test("given the heroes blue's Tavern offers this week when the player opens theirs then it offers others", async () => {
      const aBlueTown = aTown()
        .withId('town-2')
        .named('Greywater')
        .ownedBy('blue')
        .withBuildings(TAVERN)
        .at(12, 3)
      const { user } = await setupApp(
        aTavernScenario({
          heroes: [aHero().withName('Sir Christian').withArmy(ARMY_THAT_WINS).at(0, 6)],
          towns: [aWhitemoon().withGarrison(ARMY_THAT_WINS), aBlueTown]
        })
      )

      await endTurns(user, 1)
      await waitMs(COMPUTER_TURN_MS)
      await openTavernIn(user)

      expect(readHeroesForHire()).toEqual(['Sylvia', 'Lord Haart'])
    })
  })

  describe('after a reload', () => {
    test('the hired hero is still there with their army, and the gold stays spent', async () => {
      const scenario = aTavernScenario()
      const eventLog = createMemoryEventLog()
      const { user } = await setupApp(scenario, { eventLog })
      await hireHeroInTown(user, 'Orrin')

      await setupApp(scenario, { eventLog, random: HIGHEST_ROLLS })

      expect(readHeroList()).toEqual(['Sir Christian 1500', 'Orrin 1560'])
      expectResourceTotal('Gold', 7500)
      expect(readVisitingHeroArmy()).toEqual([
        'Pikemen 10',
        'Archers 4',
        'Griffins 2',
        '',
        '',
        '',
        ''
      ])
    })

    test('the tavern offers the same heroes as before the reload', async () => {
      const scenario = aTavernScenario()
      const eventLog = createMemoryEventLog()
      const { user } = await startInTavern(scenario, { eventLog })
      await closeTavern(user)
      await leaveTown(user)

      const reloaded = await setupApp(scenario, { eventLog, random: HIGHEST_ROLLS })
      await openTavernIn(reloaded.user)

      expect(readHeroesForHire()).toEqual(['Orrin', 'Valeska'])
    })

    test('given a hired hero when the page reloads then the tavern still offers the hero who took their place', async () => {
      const scenario = aTavernScenario()
      const eventLog = createMemoryEventLog()
      const { user } = await setupApp(scenario, { eventLog })
      await hireHeroInTown(user, 'Orrin')

      const reloaded = await setupApp(scenario, { eventLog, random: HIGHEST_ROLLS })
      await leaveTown(reloaded.user)
      await openTavernIn(reloaded.user)

      expect(readHeroesForHire()).toEqual(['Edric', 'Valeska'])
    })

    test('given a hero hired before the price changed when the page reloads then the gold is what was left after paying the old price', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await setupApp(aTavernScenario(), { eventLog })
      await hireHeroInTown(user, 'Orrin')

      await setupApp(aTavernScenario().withDefinitions(definitionsWithDearerHeroes), { eventLog })

      expectResourceTotal('Gold', 7500)
    })
  })

  describe("the week's first hero", () => {
    const WOODLAND = 'WOODLAND'
    const KNIGHT = gameDefinitions.heroClasses.KNIGHT
    const RANGER = { ...KNIGHT, name: 'Ranger', town: WOODLAND }
    const knight = (name) => ({ name, heroClass: 'KNIGHT' })
    const ranger = (name) => ({ name, heroClass: 'RANGER' })

    const woodlandDefinitions = {
      ...gameDefinitions,
      heroClasses: { KNIGHT, RANGER },
      heroes: {
        ORRIN: knight('Orrin'),
        VALESKA: knight('Valeska'),
        IVOR: ranger('Ivor'),
        MEPHALA: ranger('Mephala')
      },
      towns: {
        ...gameDefinitions.towns,
        [WOODLAND]: aTownDefinition()
          .withName('Woodland')
          .withPicture({ VILLAGE_HALL: { x: 100, y: 100 }, TAVERN: { x: 200, y: 100 } })
          .build()
      }
    }

    const anElmhollow = () =>
      aTown()
        .withId('town-3')
        .withType(WOODLAND)
        .named('Elmhollow')
        .ownedByPlayer()
        .withBuildings(TAVERN)
        .at(8, 3)

    const aWoodlandScenario = ({
      heroes = [aHero().withName('Sir Christian').at(0, 6)],
      towns = [anElmhollow()]
    } = {}) => aTavernScenario({ heroes, towns }).withDefinitions(woodlandDefinitions)

    test('on the first day the left-most hero is of the town type the player started as', async () => {
      const { user } = await setupApp(aWoodlandScenario())

      await openTavernIn(user, 'Elmhollow')

      expect(readHeroesForHire()).toEqual(['Ivor', 'Orrin'])
    })

    test('a tavern of another town type also offers a hero of the starting town type first', async () => {
      const { user } = await setupApp(aWoodlandScenario({ towns: [anElmhollow(), aWhitemoon()] }))

      await openTavernIn(user, 'Whitemoon')

      expect(readHeroesForHire()).toEqual(['Ivor', 'Orrin'])
    })

    test('a new week again offers a hero of the starting town type first', async () => {
      let roll = 0
      const { user } = await setupApp(aWoodlandScenario(), { random: () => roll })
      await openTavernIn(user, 'Elmhollow')
      await closeTavern(user)
      await leaveTown(user)
      roll = 0.5

      await endTurns(user, 7)
      await openTavernIn(user, 'Elmhollow')

      expect(readHeroesForHire()).toEqual(['Mephala', 'Ivor'])
    })

    test("the hero who takes the left-most hero's place may be of any town type", async () => {
      const { user } = await setupApp(aWoodlandScenario())
      await hireHeroInTown(user, 'Ivor', 'Elmhollow')

      await openTavern(user)

      expect(readHeroesForHire()).toEqual(['Valeska', 'Orrin'])
    })

    test('with every hero of the starting town type on the map, the left-most hero is of another', async () => {
      const { user } = await setupApp(
        aWoodlandScenario({
          heroes: [
            aHero().withName('Ivor').withHeroClass('RANGER').at(0, 6),
            aHero().withId('hero-2').withName('Mephala').withHeroClass('RANGER').at(1, 6)
          ]
        })
      )

      await openTavernIn(user, 'Elmhollow')

      expect(readHeroesForHire()).toEqual(['Orrin', 'Valeska'])
    })

    test("a player who starts with no town gets a hero of their first hero's class's town type first", async () => {
      const { user } = await setupApp(
        aWoodlandScenario({
          heroes: [aHero().withName('Gem').withHeroClass('RANGER').at(4, 4)],
          towns: [aTown().named('Whitemoon').withBuildings(TAVERN).at(4, 3)]
        })
      )
      await enterTownAt(4, 3)

      await openTavern(user)

      expect(readHeroesForHire()).toEqual(['Ivor', 'Orrin'])
    })

    test('after a reload, the tavern offers the same heroes', async () => {
      const scenario = aWoodlandScenario()
      const eventLog = createMemoryEventLog()
      const { user } = await setupApp(scenario, { eventLog })
      await openTavernIn(user, 'Elmhollow')
      await closeTavern(user)
      await leaveTown(user)

      const reloaded = await setupApp(scenario, { eventLog, random: HIGHEST_ROLLS })
      await openTavernIn(reloaded.user, 'Elmhollow')

      expect(readHeroesForHire()).toEqual(['Ivor', 'Orrin'])
    })
  })
  describe("the tavern's odds", () => {
    const WOODLAND = 'WOODLAND'
    const KNIGHT = gameDefinitions.heroClasses.KNIGHT
    const ELSEWHERE = 'ELSEWHERE'
    const aClass = ({ town = ELSEWHERE, tavernChances } = {}) => ({
      ...KNIGHT,
      town,
      ...(tavernChances ? { tavernChances } : {})
    })
    const ODDS_OF_SIX_AGAINST_TWO_IN_CASTLE = { CASTLE: 6, WOODLAND: 2 }
    const ODDS_OF_TWO_AGAINST_SIX_IN_CASTLE = { CASTLE: 2, WOODLAND: 6 }
    const EVEN_ODDS = { CASTLE: 4, WOODLAND: 4 }
    const ROLL_IN_THE_FIRST_CLASS_SHARE_OF_SIX_AGAINST_TWO = () => 0.7
    const ROLL_PAST_HALF = () => 0.6
    const ROLL_IN_THE_FIRST_CLASS_SHARE = () => 0.1
    const hero = (name, heroClass) => ({ name, heroClass })

    const definitionsWith = (heroClasses, heroes) => ({
      ...gameDefinitions,
      heroClasses,
      heroes: Object.fromEntries(heroes.map((entry) => [entry.name.toUpperCase(), entry])),
      towns: {
        ...gameDefinitions.towns,
        [WOODLAND]: aTownDefinition()
          .withName('Woodland')
          .withPicture({ VILLAGE_HALL: { x: 100, y: 100 }, TAVERN: { x: 200, y: 100 } })
          .build()
      }
    })

    const aWoodlandTown = () =>
      aTown().withType(WOODLAND).named('Whitemoon').ownedByPlayer().withBuildings(TAVERN).at(4, 3)

    const anOddsScenario = (definitions, { towns = [aWhitemoon()], heroes } = {}) =>
      aTavernScenario({ towns, ...(heroes ? { heroes } : {}) }).withDefinitions(definitions)

    const twoClassesOfThreeAndOneHeroes = (firstOdds, secondOdds) =>
      definitionsWith(
        {
          FIRST: aClass({ tavernChances: firstOdds }),
          SECOND: aClass({ tavernChances: secondOdds })
        },
        [hero('Ada', 'FIRST'), hero('Bea', 'FIRST'), hero('Cid', 'FIRST'), hero('Dax', 'SECOND')]
      )

    test("a roll in a class's share of the odds offers a hero of that class", async () => {
      await startInTavern(
        anOddsScenario(
          definitionsWith(
            {
              FIRST: aClass({ tavernChances: ODDS_OF_SIX_AGAINST_TWO_IN_CASTLE }),
              SECOND: aClass({ tavernChances: ODDS_OF_TWO_AGAINST_SIX_IN_CASTLE })
            },
            [hero('Ada', 'FIRST'), hero('Bea', 'FIRST'), hero('Dax', 'SECOND')]
          )
        ),
        { random: ROLL_IN_THE_FIRST_CLASS_SHARE_OF_SIX_AGAINST_TWO }
      )

      expect(readHeroesForHire()[0]).toBe('Bea')
    })

    test('the same roll offers a hero of another class in a game started as another town type', async () => {
      await startInTavern(
        anOddsScenario(
          twoClassesOfThreeAndOneHeroes(
            ODDS_OF_SIX_AGAINST_TWO_IN_CASTLE,
            ODDS_OF_TWO_AGAINST_SIX_IN_CASTLE
          ),
          { towns: [aWoodlandTown()] }
        ),
        { random: ROLL_IN_THE_FIRST_CLASS_SHARE_OF_SIX_AGAINST_TWO }
      )

      expect(readHeroesForHire()[0]).toBe('Dax')
    })

    test('a class with a single free hero is offered as often as a class with several', async () => {
      await startInTavern(anOddsScenario(twoClassesOfThreeAndOneHeroes(EVEN_ODDS, EVEN_ODDS)), {
        random: ROLL_PAST_HALF
      })

      expect(readHeroesForHire()[0]).toBe('Dax')
    })

    test('a class whose heroes are all on the map is skipped', async () => {
      await startInTavern(
        anOddsScenario(
          twoClassesOfThreeAndOneHeroes(
            ODDS_OF_SIX_AGAINST_TWO_IN_CASTLE,
            ODDS_OF_TWO_AGAINST_SIX_IN_CASTLE
          ),
          {
            heroes: [
              aHero().withName('Ada').withHeroClass('FIRST').at(0, 6),
              aHero().withId('hero-2').withName('Bea').withHeroClass('FIRST').at(1, 6),
              aHero().withId('hero-3').withName('Cid').withHeroClass('FIRST').at(2, 6)
            ]
          }
        ),
        { random: ROLL_IN_THE_FIRST_CLASS_SHARE }
      )

      expect(readHeroesForHire()[0]).toBe('Dax')
    })

    test("the week's left-most hero is picked by the odds of the starting town type's classes", async () => {
      await startInTavern(
        anOddsScenario(
          definitionsWith(
            {
              FIRST: aClass({ town: 'CASTLE', tavernChances: { CASTLE: 6 } }),
              SECOND: aClass({ town: 'CASTLE', tavernChances: { CASTLE: 2 } }),
              THIRD: aClass({ tavernChances: { CASTLE: 6 } })
            },
            [
              hero('Ada', 'FIRST'),
              hero('Bea', 'FIRST'),
              hero('Cid', 'SECOND'),
              hero('Eli', 'THIRD')
            ]
          )
        ),
        { random: ROLL_IN_THE_FIRST_CLASS_SHARE_OF_SIX_AGAINST_TWO }
      )

      expect(readHeroesForHire()[0]).toBe('Bea')
    })

    test('with no odds for the starting town type, every class is picked as often', async () => {
      await startInTavern(
        anOddsScenario(twoClassesOfThreeAndOneHeroes({ CASTLE: 6 }, { CASTLE: 2 }), {
          towns: [aWoodlandTown()]
        }),
        { random: ROLL_PAST_HALF }
      )

      expect(readHeroesForHire()[0]).toBe('Dax')
    })
  })

  describe("the barkeep's rumour", () => {
    const ROLL_OF_THE_GAMES_LIST = 0
    const ROLL_OF_THE_SCENARIOS_OWN = 0.5
    const ROLL_OF_A_HINT_ABOUT_THE_PLAYERS = 0.99

    const FIRST_OF_THE_GAMES_LIST = 'After a generous tip, the barkeep whispers: Blood is thick.'
    const LAST_OF_THE_GAMES_LIST = 'After a generous tip, the barkeep whispers: Swans swim.'
    const SCENARIOS_OWN = 'After a generous tip, the barkeep whispers: The bridge is out.'
    const RED_IS_STRONGEST =
      'After a generous tip, the barkeep whispers: Red has the most powerful forces.'
    const BLUE_IS_STRONGEST =
      'After a generous tip, the barkeep whispers: Blue has the most powerful forces.'
    const RED_EARNS_MOST = 'After a generous tip, the barkeep whispers: Red earns the most gold.'
    const RED_HAS_MOST_ARTIFACTS =
      'After a generous tip, the barkeep whispers: Red has found the most artifacts.'
    const RED_HAS_MOST_OBELISKS =
      'After a generous tip, the barkeep whispers: Red has found the most obelisks.'
    const GRAIL_IS_UNDER_SNOW =
      'After a generous tip, the barkeep whispers: The ultimate artifact may be found in the driven snow.'
    const grailIsIn = (region) =>
      `After a generous tip, the barkeep whispers: The Grail may be found in the ${region} regions of the world.`

    const ROLLS_OF_THE_GRAILS_TERRAIN = [ROLL_OF_A_HINT_ABOUT_THE_PLAYERS, 0.99, 0]
    const ROLLS_OF_THE_GRAILS_REGION = [ROLL_OF_A_HINT_ABOUT_THE_PLAYERS, 0.99, 0.99]
    const SNOW = 4
    const SNOW_EVERYWHERE = new Array(32 * 13).fill(SNOW)

    const SMALL_ARMY = [{ creature: 'PIKEMAN', count: 10 }]
    const BIGGER_ARMY = [{ creature: 'PIKEMAN', count: 11 }]

    const { VILLAGE_HALL, TAVERN: TAVERN_BUILDING } = gameDefinitions.buildings
    const noBuildingThatRaisesIncome = {
      buildings: { VILLAGE_HALL, TAVERN: TAVERN_BUILDING },
      towns: { CASTLE: { ...gameDefinitions.towns.CASTLE, buildings: {} } }
    }

    const rumourDefinitions = {
      ...gameDefinitions,
      ...noBuildingThatRaisesIncome,
      mines: readGameData('mines.json'),
      artifacts: {
        ...gameDefinitions.artifacts,
        TRINKET: anArtifactDefinition().withName('Trinket').build(),
        GRAIL: aGrailDefinition().build()
      },
      bonusObjects: {
        OBELISK: {
          name: 'Obelisk',
          visits: 'oncePerPlayerEach',
          messages: { gives: 'A piece of a map.', visited: 'Nothing new.' }
        }
      },
      tavern: { ...gameDefinitions.tavern, rumours: ['Blood is thick.', 'Swans swim.'] }
    }

    const aRedHero = () =>
      aHero().withName('Sir Christian').withArmy(SMALL_ARMY).at(RED_HERO_TILE.x, RED_HERO_TILE.y)
    const aBlueHero = () =>
      aHero().withId('hero-2').withName('Ada').ownedBy('blue').withArmy(SMALL_ARMY).at(8, 12)
    const aTanHero = () =>
      aHero().withId('hero-3').withName('Bea').ownedBy('tan').withArmy(SMALL_ARMY).at(12, 12)
    const aBlueTown = () => aTown().withId('town-3').named('Bluewater').ownedBy('blue').at(20, 3)
    const aTanTown = () => aTown().withId('town-4').named('Tanwater').ownedBy('tan').at(28, 3)
    const aRedMine = () => aMine().ownedByPlayer().at(4, 9)
    const aBlueMine = () => aMine().withId('mine-2').ownedBy('blue').at(20, 9)
    const RED_HERO_TILE = { x: 0, y: 12 }
    const OBELISK_TILE = { x: 1, y: 12 }
    const anObelisk = () => aBonusObject().withType('OBELISK').at(OBELISK_TILE.x, OBELISK_TILE.y)

    const aRumourScenario = ({ red = aRedHero(), blue = aBlueHero(), others = [] } = {}) =>
      aTavernScenario()
        .withSize(32, 13)
        .withEntities(red, blue, aWhitemoon(), aBlueTown(), ...others)
        .withRockAround(8, 12)
        .withRockAround(12, 12)
        .withDefinitions(rumourDefinitions)

    const aGrailScenario = (grail) => aRumourScenario({ others: [anObelisk()] }).withGrail(grail)

    async function startWithRoll(scenario, roll, { eventLog } = {}) {
      const rolls = { first: [], next: roll }
      const random = () => rolls.first.shift() ?? rolls.next
      const { user } = await setupApp(scenario, { random, eventLog })
      return { user, rolls }
    }

    async function hearInTheFirstWeek(scenario, roll) {
      const app = await startWithRoll(scenario, roll)
      await openTavernIn(app.user)
      return app
    }

    async function hearOfTheGrail(scenario, rollsOfTheRumour, options) {
      const app = await startWithRoll(scenario, ROLL_OF_THE_GAMES_LIST, options)
      app.rolls.first = [...rollsOfTheRumour]
      await openTavernIn(app.user)
      return app
    }

    async function visitObelisk(user) {
      confirmTileClickByDispatch(OBELISK_TILE.x, OBELISK_TILE.y)
      await flushMicrotasks()
      await closeInteractionModal(user)
      await closePuzzleMap(user)
    }

    async function digUpGrail(user) {
      await dig(user)
      await closeInteractionModal(user)
      await closeInteractionModal(user)
    }

    async function hearInTheSecondWeek(scenario, roll, options) {
      const app = await startWithRoll(scenario, roll, options)
      await endTurns(app.user, 7)
      await openTavernIn(app.user)
      return app
    }

    test("tells a rumour from the game's list", async () => {
      await hearInTheFirstWeek(aRumourScenario(), ROLL_OF_THE_GAMES_LIST)

      expect(readTavernRumour()).toBe(FIRST_OF_THE_GAMES_LIST)
    })

    test("tells one of the scenario's own rumours", async () => {
      await hearInTheFirstWeek(
        aRumourScenario().withRumours(['The bridge is out.']),
        ROLL_OF_THE_SCENARIOS_OWN
      )

      expect(readTavernRumour()).toBe(SCENARIOS_OWN)
    })

    test("tells one from the game's list when the scenario has none of its own", async () => {
      await hearInTheFirstWeek(aRumourScenario(), ROLL_OF_THE_SCENARIOS_OWN)

      expect(readTavernRumour()).toBe(LAST_OF_THE_GAMES_LIST)
    })

    test('tells which player has the most powerful forces', async () => {
      await hearInTheSecondWeek(
        aRumourScenario({ blue: aBlueHero().withArmy(BIGGER_ARMY) }),
        ROLL_OF_A_HINT_ABOUT_THE_PLAYERS
      )

      expect(readTavernRumour()).toBe(BLUE_IS_STRONGEST)
    })

    test('tells which player earns the most gold', async () => {
      await hearInTheSecondWeek(
        aRumourScenario({ others: [aRedMine()] }),
        ROLL_OF_A_HINT_ABOUT_THE_PLAYERS
      )

      expect(readTavernRumour()).toBe(RED_EARNS_MOST)
    })

    test('tells which player has found the most artifacts', async () => {
      await hearInTheSecondWeek(
        aRumourScenario({ red: aRedHero().withArtifacts(['TRINKET']) }),
        ROLL_OF_A_HINT_ABOUT_THE_PLAYERS
      )

      expect(readTavernRumour()).toBe(RED_HAS_MOST_ARTIFACTS)
    })

    test('tells which player has found the most obelisks', async () => {
      const { user } = await startWithRoll(
        aRumourScenario({ others: [anObelisk()] }),
        ROLL_OF_A_HINT_ABOUT_THE_PLAYERS
      )
      await visitObelisk(user)
      await endTurns(user, 7)

      await openTavernIn(user)

      expect(readTavernRumour()).toBe(RED_HAS_MOST_OBELISKS)
    })

    test('tells in the first week which terrain the Grail is buried in', async () => {
      await hearOfTheGrail(
        aGrailScenario({ x: 16, y: 6 }).withTiles(SNOW_EVERYWHERE),
        ROLLS_OF_THE_GRAILS_TERRAIN
      )

      expect(readTavernRumour()).toBe(GRAIL_IS_UNDER_SNOW)
    })

    test.each([
      ['northwestern', { x: 10, y: 4 }],
      ['northern', { x: 11, y: 4 }],
      ['northeastern', { x: 22, y: 4 }],
      ['western', { x: 10, y: 5 }],
      ['central', { x: 21, y: 8 }],
      ['eastern', { x: 22, y: 8 }],
      ['southwestern', { x: 10, y: 9 }],
      ['southern', { x: 21, y: 9 }],
      ['southeastern', { x: 22, y: 9 }]
    ])('tells that the Grail is buried in the %s part of the map', async (region, grail) => {
      await hearOfTheGrail(aGrailScenario(grail), ROLLS_OF_THE_GRAILS_REGION)

      expect(readTavernRumour()).toBe(grailIsIn(region))
    })

    test("tells one from the game's list once the Grail is dug up", async () => {
      const { user } = await startWithRoll(
        aGrailScenario(RED_HERO_TILE),
        ROLL_OF_A_HINT_ABOUT_THE_PLAYERS
      )
      await digUpGrail(user)

      await openTavernIn(user)

      expect(readTavernRumour()).toBe(LAST_OF_THE_GAMES_LIST)
    })

    test("tells one from the game's list, not the Grail's place, on a map with no obelisks", async () => {
      await hearInTheFirstWeek(
        aRumourScenario().withGrail({ x: 16, y: 6 }),
        ROLL_OF_A_HINT_ABOUT_THE_PLAYERS
      )

      expect(readTavernRumour()).toBe(LAST_OF_THE_GAMES_LIST)
    })

    test('tells no hint for which players are tied', async () => {
      const redAndBlueEarnTheSame = [aRedMine(), aBlueMine(), aTanHero(), aTanTown()]

      await hearInTheSecondWeek(
        aRumourScenario({
          red: aRedHero().withArmy(BIGGER_ARMY),
          others: redAndBlueEarnTheSame
        }),
        ROLL_OF_A_HINT_ABOUT_THE_PLAYERS
      )

      expect(readTavernRumour()).toBe(RED_IS_STRONGEST)
    })

    test("tells one from the game's list when the players are tied in everything", async () => {
      await hearInTheSecondWeek(aRumourScenario(), ROLL_OF_A_HINT_ABOUT_THE_PLAYERS)

      expect(readTavernRumour()).toBe(LAST_OF_THE_GAMES_LIST)
    })

    test('tells no hint about the players in the first week', async () => {
      await hearInTheFirstWeek(
        aRumourScenario({ others: [aRedMine()] }),
        ROLL_OF_A_HINT_ABOUT_THE_PLAYERS
      )

      expect(readTavernRumour()).toBe(LAST_OF_THE_GAMES_LIST)
    })

    test("is the same in the player's other tavern", async () => {
      const { user, rolls } = await hearInTheFirstWeek(
        aRumourScenario({ others: [aGreywater()] }),
        ROLL_OF_THE_GAMES_LIST
      )
      await closeTavern(user)
      await leaveTown(user)
      rolls.next = ROLL_OF_A_HINT_ABOUT_THE_PLAYERS

      await openTavernIn(user, 'Greywater')

      expect(readTavernRumour()).toBe(FIRST_OF_THE_GAMES_LIST)
    })

    test('stays the same after a hero is hired', async () => {
      const { user, rolls } = await hearInTheFirstWeek(aRumourScenario(), ROLL_OF_THE_GAMES_LIST)
      rolls.next = ROLL_OF_A_HINT_ABOUT_THE_PLAYERS

      await hireHero(user, 'Orrin')
      await openTavern(user)

      expect(readTavernRumour()).toBe(FIRST_OF_THE_GAMES_LIST)
    })

    test('is a new one in a new week', async () => {
      const { user, rolls } = await hearInTheFirstWeek(aRumourScenario(), ROLL_OF_THE_GAMES_LIST)
      await closeTavern(user)
      await leaveTown(user)
      rolls.next = ROLL_OF_THE_SCENARIOS_OWN

      await endTurns(user, 7)
      await openTavernIn(user)

      expect(readTavernRumour()).toBe(LAST_OF_THE_GAMES_LIST)
    })

    test("after a reload, is still the week's rumour, though the players' standing has changed", async () => {
      const scenario = aRumourScenario({ blue: aBlueHero().withArmy(BIGGER_ARMY) })
      const eventLog = createMemoryEventLog()
      const { user } = await hearInTheSecondWeek(scenario, ROLL_OF_A_HINT_ABOUT_THE_PLAYERS, {
        eventLog
      })
      const redOvertakesBlueByHiring = () => hireHero(user, 'Christian')
      await redOvertakesBlueByHiring()

      const reloaded = await startWithRoll(scenario, ROLL_OF_THE_GAMES_LIST, { eventLog })
      await openTavern(reloaded.user)

      expect(readTavernRumour()).toBe(BLUE_IS_STRONGEST)
    })

    test("after a reload, still tells the week's rumour about the Grail, though it has been dug up since", async () => {
      const scenario = aGrailScenario(RED_HERO_TILE)
      const eventLog = createMemoryEventLog()
      const { user } = await hearOfTheGrail(scenario, ROLLS_OF_THE_GRAILS_REGION, { eventLog })
      await closeTavern(user)
      await leaveTown(user)
      await clickHeroInHeroList(user, 'Sir Christian')
      await digUpGrail(user)

      const reloaded = await startWithRoll(scenario, ROLL_OF_THE_GAMES_LIST, { eventLog })
      await openTavernIn(reloaded.user)

      expect(readTavernRumour()).toBe(grailIsIn('southwestern'))
    })
  })
})
