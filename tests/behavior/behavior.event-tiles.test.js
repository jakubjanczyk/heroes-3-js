// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmMove,
  expectHeroAt,
  expectMonsterNotPresent,
  expectPreviewTargetAt,
  expectResourceNotPresent,
  getEventEntity,
  getHeroEntity,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  clickEndTurn,
  closeInteractionModal,
  expectInteractionModalClosed,
  expectResourceTotal,
  expectStatusBarText,
  queryLevelUpPopup,
  readMessage,
  readMessagePictures,
  readMessageRewards
} from './adventure-panels.utils.js'
import { castSpellFromMap } from './adventure-spells.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  castSpellAt,
  closeBattleResults,
  LOWEST_ROLLS,
  moveActiveStackTo,
  queryBattleScreen,
  readBattleResultsSide,
  retreat,
  waitForBattleResults,
  winBattle
} from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aCreatureDefinition,
  aHero,
  aMonster,
  anEvent,
  aResource,
  aScenario,
  aSpellDefinition,
  aTown
} from './builders.js'
import {
  killAMonkAndRetreat,
  MARKSMEN,
  NINE_MONKS,
  readGuardStacks,
  SURVIVING_MONKS
} from './guards.utils.js'
import {
  clickHeroInHeroList,
  closeHeroScreen,
  holdRightButtonOnHeroScreenBox,
  readHeroScreenArmy,
  readHeroScreenBox,
  readHeroScreenPrimarySkills,
  readHeroScreenSecondarySkills
} from './hero-screen.utils.js'
import {
  clickSpellBookControl,
  openSpellBookFromMap,
  readSpellBookSpellNames
} from './spell-book.utils.js'
import { GRASS, ROCK } from './terrain-codes.js'
import {
  openThievesGuildOf,
  readThievesGuildRanking,
  releaseRightButton
} from './town-screen.utils.js'

const HERO = 'Sir Christian'
const OTHER_HERO = 'Edric'
const MESSAGE = 'An old man waves you over to his cart.'
const ATTACKED = 'You should have known better - you are attacked!'
const FOUND_TREASURE = 'Sir Christian has found treasure.'
const EVENT_TILE = { x: 2, y: 0 }
const STARTING_GOLD = 500
const COMPUTER_STARTING_WOOD_AND_ORE = 20
const COMPUTER_TURN_MS = 2000
const WOOD_GIFT = 5
const BLUES_WOOD_AND_ORE_WITH_THE_GIFT = COMPUTER_STARTING_WOOD_AND_ORE + WOOD_GIFT

const LEVEL_TWO_EXPERIENCE = 1000

const MONK_DEFENSE = 7
const MONK_HEALTH = 30
const MONK_HEALTH_DOUBLED_FOR_LONG_RANGE = 2 * MONK_HEALTH

const KILLS_ONE_MONK_THEN_DIES = aCreatureDefinition()
  .withName('Sharpshooter')
  .withNamePlural('Sharpshooters')
  .withAttack(MONK_DEFENSE)
  .withDefense(0)
  .withAbilities(['ranged'])
  .withShots(1)
  .withDamage({ min: MONK_HEALTH_DOUBLED_FOR_LONG_RANGE, max: MONK_HEALTH_DOUBLED_FOR_LONG_RANGE })
  .withHealth(1)
  .withSpeed(20)
  .withAiValue(10000)
  .build()

const DIMENSION_DOOR = aSpellDefinition()
  .withName('Dimension Door')
  .withLevel(5)
  .withSchools(['AIR'])
  .withKind('adventure')
  .withCosts([25, 20, 20, 20])
  .describedAs('Dimension Door description.')
  .withDimensionDoor({
    castsPerDay: [1, 2, 3, 4],
    movementPoints: [300, 300, 300, 200],
    range: { x: 9, y: 8 }
  })
  .build()

const FIREBALL_THAT_KILLS_BOTH_LAST_STACKS = aSpellDefinition()
  .withName('Fireball')
  .withSchools(['FIRE'])
  .withCosts([15, 12, 12, 12])
  .withDamage({ base: [100, 100, 100, 100], perPower: 0 })
  .withArea({ from: 0, to: 1 })
  .describedAs('Fireball description.')
  .build()

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: { ...readGameData('monsters.json'), SHARPSHOOTER: KILLS_ONE_MONK_THEN_DIES },
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  spells: { DIMENSION_DOOR, FIREBALL: FIREBALL_THAT_KILLS_BOTH_LAST_STACKS }
}

const anEventOnTheWay = () => anEvent().withMessage(MESSAGE).at(EVENT_TILE.x, EVENT_TILE.y)
const aGiftOfGold = (gold = 1000) =>
  anEventOnTheWay().withContents({ resources: { GOLD_PILE: gold } })

const aGuardedGift = (guards = NINE_MONKS) => aGiftOfGold(1000).withGuards(guards)

const aWalkingHero = () => aHero().withName(HERO).withSecondarySkills([]).at(0, 0)

const aCorridor = ({ hero = aWalkingHero(), event = anEventOnTheWay(), others = [] } = {}) =>
  aScenario()
    .withSize(6, 1)
    .withEntities(hero, event, ...others)
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: STARTING_GOLD })

const aHeroThatWins = () => aWalkingHero().withArmy(ARMY_THAT_WINS)
const aHeroWithMarksmen = () => aWalkingHero().withArmy(MARKSMEN)

const aHeroWithFireballAndOneSwordsman = () =>
  aWalkingHero()
    .withPrimarySkills({ power: 1, knowledge: 3 })
    .withSpellBook(true)
    .withSpells(['FIREBALL'])
    .withArmy([{ creature: 'SWORDSMAN', count: 1 }])

const aCorridorWithTwoHeroes = (event, hero = aWalkingHero()) =>
  aCorridor({
    hero: hero.at(1, 0),
    event,
    others: [aHero().withId('hero-2').withName(OTHER_HERO).at(0, 0)]
  })

const aFieldWithAMonsterBesideTheEvent = ({ army, event = aGiftOfGold(1000) }) =>
  aScenario()
    .withSize(6, 3)
    .withEntities(
      aWalkingHero().withArmy(army).at(0, 2),
      aHero().withId('hero-2').withName(OTHER_HERO).at(0, 0),
      event.at(3, 2),
      aMonster().at(4, 1)
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: STARTING_GOLD })

const aTownWithTavern = (name) =>
  aTown().withId(name).named(name).ownedByPlayer().withBuildings(['TAVERN'])

const BLUE_START = { x: 40, y: 12 }
const ON_BLUES_WAY = { x: 38, y: 12 }
const BLUES_PILE = { x: 36, y: 12 }

const MAP_WITH_BLUE = { width: 60, height: 13 }

const isBesideBluesWay = (x, y) =>
  (y === BLUE_START.y - 1 && x >= BLUES_PILE.x - 1 && x <= BLUE_START.x + 1) ||
  (y === BLUE_START.y && (x === BLUES_PILE.x - 1 || x === BLUE_START.x + 1))

const tilesWithBluesWayWalledIn = () =>
  Array.from({ length: MAP_WITH_BLUE.width * MAP_WITH_BLUE.height }, (_, index) =>
    isBesideBluesWay(index % MAP_WITH_BLUE.width, Math.floor(index / MAP_WITH_BLUE.width))
      ? ROCK
      : GRASS
  )

const aHeroWalledInWithDimensionDoor = () =>
  aHero()
    .withName(HERO)
    .withPrimarySkills({ knowledge: 10 })
    .withSecondarySkills([])
    .withSpellBook(true)
    .withSpells(['DIMENSION_DOOR'])
    .at(32, 8)

const aBlueHero = () => aHero().withId('blue-hero').ownedBy('blue')
const aBlueHeroThatWins = () => aBlueHero().withArmy(ARMY_THAT_WINS)
const aBlueHeroThatLoses = () =>
  aBlueHero()
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
    .withArmy([{ creature: 'SHARPSHOOTER', count: 1 }])

const aGuardedGiftOfWood = () =>
  anEvent()
    .withMessage(MESSAGE)
    .withContents({ resources: { WOOD_PILE: WOOD_GIFT } })
    .withGuards(NINE_MONKS)

const aGameAgainstBlue = (
  event,
  { blueHero = aBlueHero(), redsWood = COMPUTER_STARTING_WOOD_AND_ORE + 1, others = [] } = {}
) =>
  aScenario()
    .withSize(MAP_WITH_BLUE.width, MAP_WITH_BLUE.height)
    .withTiles(tilesWithBluesWayWalledIn())
    .withRockAround(32, 8)
    .withEntities(
      aHeroWalledInWithDimensionDoor(),
      blueHero.at(BLUE_START.x, BLUE_START.y),
      aResource().withId('pile').at(BLUES_PILE.x, BLUES_PILE.y),
      event.at(ON_BLUES_WAY.x, ON_BLUES_WAY.y),
      aTownWithTavern('Whitemoon').at(4, 3),
      aTownWithTavern('Blackburn').at(12, 3),
      ...others
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources({ WOOD_PILE: redsWood })

function setupApp(scenario, { eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random: LOWEST_ROLLS, fadeOutMsByKind: { MONSTER: 0 } },
    eventLog
  })
}

async function walkTo(user, x, y) {
  await confirmMove(user, x, y)
  await waitMs()
}

async function closeMessage(user) {
  await closeInteractionModal(user)
  await flushMicrotasks()
}

async function playBluesTurn(user) {
  await clickEndTurn(user)
  await waitMs(COMPUTER_TURN_MS)
}

async function walkOntoTheEventOnBluesWay(user) {
  await castSpellFromMap(user, 'Dimension Door')
  await clickTile(user, ON_BLUES_WAY.x + 1, ON_BLUES_WAY.y)
  await walkTo(user, ON_BLUES_WAY.x, ON_BLUES_WAY.y)
}

async function readWoodAndOreRanking(user) {
  await openThievesGuildOf(user, 'Whitemoon')
  return readThievesGuildRanking('Wood & Ore')
}

async function closeResults(user) {
  await closeBattleResults(user)
  await flushMicrotasks()
}

async function setOffAndFight(user) {
  await walkTo(user, EVENT_TILE.x, EVENT_TILE.y)
  await closeMessage(user)
}

async function setOffAndWin(user) {
  await setOffAndFight(user)
  await winBattle(user)
  await flushMicrotasks()
}

async function killTheLastStacksOfBothSides(user) {
  await moveActiveStackTo(user, 6, 5)
  await waitMs(1000)
  await moveActiveStackTo(user, 6, 10)
  await waitMs(1000)
  await castSpellAt(user, 'Fireball', { row: 6, column: 11 })
  await waitForBattleResults()
}

describe('event tiles behavior', () => {
  describe('an event tile', () => {
    test('is not drawn on the map', async () => {
      await setupApp(aCorridor())

      expect(getEventEntity()).toBeNull()
    })

    test('reads as any other clear ground in the status bar', async () => {
      const { user } = await setupApp(aCorridor())

      await hoverTile(user, EVENT_TILE.x, EVENT_TILE.y)

      expectStatusBarText('Grass (digging ok)')
    })

    test('stops a hero walking over it and shows its message', async () => {
      const { user } = await setupApp(aCorridor())

      await walkTo(user, 5, 0)

      expectHeroAt(EVENT_TILE.x, EVENT_TILE.y)
      expect(readMessage()).toBe(MESSAGE)
    })

    test('leaves the rest of the route to walk with one more click', async () => {
      const { user } = await setupApp(aCorridor())
      await walkTo(user, 5, 0)
      await closeMessage(user)
      expectPreviewTargetAt(5, 0)

      await clickTile(user, 5, 0)
      await waitMs()

      expectHeroAt(5, 0)
    })

    test('gives what it holds, one message for each kind of thing, after its own message', async () => {
      const { user } = await setupApp(
        aCorridor({
          event: anEventOnTheWay().withContents({
            primarySkills: { attack: 2 },
            resources: { GOLD_PILE: 1000 }
          })
        })
      )

      await walkTo(user, 5, 0)

      expect(readMessage()).toBe(MESSAGE)
      expect(readMessagePictures()).toEqual([])
      await closeMessage(user)
      expect(readMessage()).toBe('Sir Christian learns something.')
      expect(readMessageRewards()).toEqual(['+2 Attack'])
      await closeMessage(user)
      expect(readMessage()).toBe('Sir Christian has found treasure.')
      expect(readMessageRewards()).toEqual(['1000 Gold'])
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test('shows only its message when it holds nothing', async () => {
      const { user } = await setupApp(aCorridor())

      await walkTo(user, 5, 0)
      expect(readMessage()).toBe(MESSAGE)
      await closeMessage(user)

      expectInteractionModalClosed()
    })

    test('shows only the messages for what it gives when it has none of its own', async () => {
      const { user } = await setupApp(
        aCorridor({ event: aGiftOfGold(1000).withMessage(undefined) })
      )

      await walkTo(user, 5, 0)
      expect(readMessage()).toBe('Sir Christian has found treasure.')
      await closeMessage(user)

      expectInteractionModalClosed()
    })

    test('is listed as an Event Visit among what changes the morale of a hero it cheered', async () => {
      const { user } = await setupApp(
        aCorridor({ event: anEventOnTheWay().withContents({ morale: 1 }) })
      )
      await walkTo(user, 5, 0)
      await closeMessage(user)
      await closeMessage(user)

      await clickHeroInHeroList(user, HERO)
      await holdRightButtonOnHeroScreenBox(user, 'Morale')

      expect(readInfoPopupLines()).toContain('Event Visit +1')
    })
  })

  describe('an event tile that changes the hero', () => {
    test('given an event with enough experience for a level when its messages are closed then the hero levels up', async () => {
      const { user } = await setupApp(
        aCorridor({
          event: anEventOnTheWay().withContents({ experience: LEVEL_TWO_EXPERIENCE })
        })
      )
      await walkTo(user, 5, 0)
      await closeMessage(user)
      expect(queryLevelUpPopup(HERO)).toBeNull()

      await closeMessage(user)

      expect(queryLevelUpPopup(HERO)).toBeTruthy()
    })

    test('given an event that gave skills, a spell, creatures, morale and spell points when the page reloads then the hero still has each of them', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aCorridor({
        hero: aWalkingHero()
          .withPrimarySkills({ attack: 1, defense: 1, power: 1, knowledge: 2 })
          .withSpellBook(true)
          .withSpells([])
          .withArmy([{ creature: 'PIKEMAN', count: 5 }]),
        event: anEventOnTheWay().withContents({
          primarySkills: { attack: 2 },
          secondarySkills: [{ skill: 'ARCHERY', level: 'BASIC' }],
          spellPoints: 7,
          morale: 1,
          spells: ['FIREBALL'],
          creatures: [{ creature: 'ARCHER', count: 3 }]
        })
      })
      const { user } = await setupApp(scenario, { eventLog })
      await walkTo(user, 5, 0)

      const reloaded = await setupApp(scenario, { eventLog })

      await clickHeroInHeroList(reloaded.user, HERO)
      expect(readHeroScreenPrimarySkills()).toContain('Attack 3')
      expect(readHeroScreenSecondarySkills()).toContain('Basic Archery')
      expect(readHeroScreenBox('Spell Points')).toBe('Spell Points 27/20')
      expect(readHeroScreenArmy()).toContain('Archers 3')
      await holdRightButtonOnHeroScreenBox(reloaded.user, 'Morale')
      expect(readInfoPopupLines()).toContain('Event Visit +1')
      await releaseRightButton(reloaded.user)
      await closeHeroScreen(reloaded.user)
      await openSpellBookFromMap(reloaded.user)
      await clickSpellBookControl(reloaded.user, 'Combat spells')
      expect(readSpellBookSpellNames()).toContain('Fireball')
    })
  })

  describe('a guarded event tile', () => {
    test('shows its message, and gives nothing yet', async () => {
      const { user } = await setupApp(aCorridor({ event: aGuardedGift() }))

      await walkTo(user, 5, 0)

      expectHeroAt(EVENT_TILE.x, EVENT_TILE.y)
      expect(readMessage()).toBe(MESSAGE)
      expectResourceTotal('Gold', STARTING_GOLD)
    })

    test('starts a battle against each guard stack the scenario sets once the message is closed', async () => {
      const { user } = await setupApp(
        aCorridor({
          hero: aHeroWithMarksmen(),
          event: aGuardedGift([
            { creature: 'MONK', count: 9 },
            { creature: 'SWORDSMAN', count: 4 }
          ])
        })
      )

      await walkTo(user, 5, 0)
      expect(queryBattleScreen()).toBeNull()
      await closeMessage(user)

      expect(readGuardStacks().sort()).toEqual(['Monks 9', 'Swordsmen 4'])
    })

    test('says the hero is attacked when it has no message of its own', async () => {
      const { user } = await setupApp(aCorridor({ event: aGuardedGift().withMessage(undefined) }))

      await walkTo(user, 5, 0)

      expect(readMessage()).toBe(ATTACKED)
    })

    test('gives what it holds once the battle is won, without its own message again', async () => {
      const { user } = await setupApp(aCorridor({ hero: aHeroThatWins(), event: aGuardedGift() }))

      await setOffAndWin(user)
      expect(readMessage()).toBe(FOUND_TREASURE)
      expect(readMessageRewards()).toEqual(['1000 Gold'])
      await closeMessage(user)

      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test('says nothing after the battle when it holds nothing', async () => {
      const { user } = await setupApp(
        aCorridor({ hero: aHeroThatWins(), event: anEventOnTheWay().withGuards(NINE_MONKS) })
      )

      await setOffAndWin(user)

      expect(queryBattleScreen()).toBeNull()
      expectInteractionModalClosed()
    })

    test('is over after the win: the next hero walks over it', async () => {
      const { user } = await setupApp(aCorridorWithTwoHeroes(aGuardedGift(), aHeroThatWins()))
      await setOffAndWin(user)
      await closeMessage(user)
      await walkTo(user, 5, 0)

      await clickHeroInHeroList(user, OTHER_HERO)
      await walkTo(user, 4, 0)

      expectHeroAt(4, 0, 'hero-2')
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })
  })

  describe('when the guards win', () => {
    test('a hero who retreats gets nothing it holds', async () => {
      const { user } = await setupApp(aCorridorWithTwoHeroes(aGuardedGift(), aHeroWithMarksmen()))

      await setOffAndFight(user)
      await killAMonkAndRetreat(user)

      expect(getHeroEntity()).toBeNull()
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD)
    })

    test('the next hero fights only the guards that survived', async () => {
      const { user } = await setupApp(aCorridorWithTwoHeroes(aGuardedGift(), aHeroWithMarksmen()))
      await setOffAndFight(user)
      await killAMonkAndRetreat(user)

      await walkTo(user, 5, 0)
      expect(readMessage()).toBe(MESSAGE)
      await closeMessage(user)

      expect(readGuardStacks()).toEqual([SURVIVING_MONKS])
    })

    test('a one-time event is gone when the last stacks of both sides die', async () => {
      const { user } = await setupApp(
        aCorridorWithTwoHeroes(
          aGuardedGift([{ creature: 'PIKEMAN', count: 3 }]),
          aHeroWithFireballAndOneSwordsman()
        )
      )
      await setOffAndFight(user)
      await killTheLastStacksOfBothSides(user)
      expect(readBattleResultsSide('Attacker')).toEqual([HERO, 'Defeated'])
      await closeResults(user)

      await walkTo(user, 5, 0)

      expectHeroAt(5, 0, 'hero-2')
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD)
    })
  })

  describe('how often it happens', () => {
    test('a one-time event lets the next hero walk over it', async () => {
      const { user } = await setupApp(aCorridorWithTwoHeroes(aGiftOfGold(1000)))
      await walkTo(user, EVENT_TILE.x, EVENT_TILE.y)
      await closeMessage(user)
      await closeMessage(user)
      await walkTo(user, 5, 0)

      await clickHeroInHeroList(user, OTHER_HERO)
      await walkTo(user, 4, 0)

      expectHeroAt(4, 0, 'hero-2')
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test('an event for every visit happens again when a hero comes back', async () => {
      const { user } = await setupApp(aCorridor({ event: anEventOnTheWay().onEveryVisit() }))
      await walkTo(user, EVENT_TILE.x, EVENT_TILE.y)
      await closeMessage(user)
      await walkTo(user, 4, 0)
      expectInteractionModalClosed()

      await walkTo(user, 0, 0)

      expectHeroAt(EVENT_TILE.x, EVENT_TILE.y)
      expect(readMessage()).toBe(MESSAGE)
    })
  })

  describe('a guarded event for every visit', () => {
    test("its guards don't come back: the next visit shows the message and gives what it holds, with no battle", async () => {
      const { user } = await setupApp(
        aCorridor({ hero: aHeroThatWins(), event: aGuardedGift().onEveryVisit() })
      )
      await setOffAndWin(user)
      await closeMessage(user)
      await walkTo(user, 4, 0)

      await walkTo(user, 0, 0)
      expect(readMessage()).toBe(MESSAGE)
      await closeMessage(user)

      expect(queryBattleScreen()).toBeNull()
      expect(readMessage()).toBe(FOUND_TREASURE)
      expectResourceTotal('Gold', STARTING_GOLD + 2000)
    })
  })

  describe('who it is for', () => {
    test("a hero of a player it doesn't name walks over it", async () => {
      const { user } = await setupApp(aCorridor({ event: anEventOnTheWay().forPlayers('blue') }))

      await walkTo(user, 5, 0)

      expectHeroAt(5, 0)
      expectInteractionModalClosed()
    })

    test('a computer hero gets what it holds, and the player sees no message', async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(anEventOnTheWay().withContents({ resources: { WOOD_PILE: 5 } }))
      )

      await playBluesTurn(user)

      expectInteractionModalClosed()
      expectResourceNotPresent('pile')
      expect(await readWoodAndOreRanking(user)).toEqual({ '1st': ['blue'], '2nd': ['red'] })
    })

    test("a one-time event a computer hero set off is gone for the player's heroes", async () => {
      const { user } = await setupApp(aGameAgainstBlue(anEventOnTheWay()))
      await playBluesTurn(user)

      await walkOntoTheEventOnBluesWay(user)

      expectHeroAt(ON_BLUES_WAY.x, ON_BLUES_WAY.y)
      expectInteractionModalClosed()
    })
  })

  describe('a computer hero on a guarded event tile', () => {
    test('gets what it holds after a win', async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(aGuardedGiftOfWood(), { blueHero: aBlueHeroThatWins() })
      )

      await playBluesTurn(user)

      expect(await readWoodAndOreRanking(user)).toEqual({ '1st': ['blue'], '2nd': ['red'] })
    })

    test('goes on after a win and picks up the pile behind it the same day', async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(aGuardedGiftOfWood(), { blueHero: aBlueHeroThatWins() })
      )

      await playBluesTurn(user)

      expectHeroAt(BLUES_PILE.x + 1, BLUES_PILE.y, 'blue-hero')
      expectResourceNotPresent('pile')
    })

    test("leaves nothing of a one-time event for the player's heroes after a win", async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(aGuardedGiftOfWood(), { blueHero: aBlueHeroThatWins() })
      )
      await playBluesTurn(user)

      await walkOntoTheEventOnBluesWay(user)

      expectHeroAt(ON_BLUES_WAY.x, ON_BLUES_WAY.y)
      expectInteractionModalClosed()
    })

    test('is gone from the map after a loss, and its player gets nothing the event holds', async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(aGuardedGiftOfWood(), { blueHero: aBlueHeroThatLoses() })
      )

      await playBluesTurn(user)

      expect(getHeroEntity('blue-hero')).toBeNull()
      expect(await readWoodAndOreRanking(user)).toEqual({ '1st': ['red'], '2nd': ['blue'] })
    })

    test("leaves the guards that survived it to the player's hero, who sees the message", async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(aGuardedGiftOfWood(), { blueHero: aBlueHeroThatLoses() })
      )
      await playBluesTurn(user)

      await walkOntoTheEventOnBluesWay(user)
      expect(readMessage()).toBe(MESSAGE)
      await closeMessage(user)

      expect(readGuardStacks()).toEqual([SURVIVING_MONKS])
    })

    test('opens no message, battle or other window for the player', async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(aGuardedGiftOfWood(), { blueHero: aBlueHeroThatWins() })
      )

      await playBluesTurn(user)

      expect(getHeroEntity('blue-hero')).toBeTruthy()
      expect(queryBattleScreen()).toBeNull()
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    test('fights a monster guarding the tile, then the guards, and gets what the event holds', async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(aGuardedGiftOfWood(), {
          blueHero: aBlueHeroThatWins(),
          others: [aMonster().at(ON_BLUES_WAY.x - 1, ON_BLUES_WAY.y)]
        })
      )

      await playBluesTurn(user)

      expectMonsterNotPresent()
      expect(await readWoodAndOreRanking(user)).toEqual({ '1st': ['blue'], '2nd': ['red'] })
    })

    test('keeps what it gave, once, after a reload', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aGameAgainstBlue(aGuardedGiftOfWood(), {
        blueHero: aBlueHeroThatWins(),
        redsWood: BLUES_WOOD_AND_ORE_WITH_THE_GIFT
      })
      const { user } = await setupApp(scenario, { eventLog })
      await playBluesTurn(user)

      const reloaded = await setupApp(scenario, { eventLog })

      expect(await readWoodAndOreRanking(reloaded.user)).toEqual({ '1st': ['red', 'blue'] })
    })
  })

  describe('on a tile a monster guards', () => {
    test("the guards' battle comes after the monster's", async () => {
      const { user } = await setupApp(
        aFieldWithAMonsterBesideTheEvent({ army: ARMY_THAT_WINS, event: aGuardedGift() })
      )

      await walkTo(user, 3, 2)
      expect(readGuardStacks()).not.toContain('Monks 9')
      await winBattle(user)
      await flushMicrotasks()
      expect(readMessage()).toBe(MESSAGE)
      await closeMessage(user)

      expect(readGuardStacks()).toEqual(['Monks 9'])
    })

    test('the event comes after the battle is won', async () => {
      const { user } = await setupApp(aFieldWithAMonsterBesideTheEvent({ army: ARMY_THAT_WINS }))

      await walkTo(user, 3, 2)
      expect(queryBattleScreen()).toBeTruthy()
      expectInteractionModalClosed()
      await winBattle(user)
      await flushMicrotasks()

      expect(readMessage()).toBe(MESSAGE)
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test("the event doesn't happen when the hero retreats", async () => {
      const { user } = await setupApp(
        aFieldWithAMonsterBesideTheEvent({ army: [{ creature: 'MARKSMAN', count: 20 }] })
      )

      await walkTo(user, 3, 2)
      await retreat(user)
      await closeResults(user)

      expect(getHeroEntity()).toBeNull()
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD)
    })
  })

  describe('after a reload', () => {
    test("the hero keeps what it gave, and it doesn't happen again", async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aCorridor({ event: aGiftOfGold(1000) })
      const { user } = await setupApp(scenario, { eventLog })
      await walkTo(user, 3, 0)

      const reloaded = await setupApp(scenario, { eventLog })
      await walkTo(reloaded.user, 4, 0)
      await walkTo(reloaded.user, 1, 0)

      expectHeroAt(1, 0)
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test('the guards that survived are still there', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aCorridorWithTwoHeroes(aGuardedGift(), aHeroWithMarksmen())
      const { user } = await setupApp(scenario, { eventLog })
      await setOffAndFight(user)
      await killAMonkAndRetreat(user)

      const reloaded = await setupApp(scenario, { eventLog })
      await setOffAndFight(reloaded.user)

      expect(readGuardStacks()).toEqual([SURVIVING_MONKS])
    })

    test("after a win against its guards, the hero keeps what it gave and it doesn't happen again", async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aCorridor({ hero: aHeroThatWins(), event: aGuardedGift() })
      const { user } = await setupApp(scenario, { eventLog })
      await setOffAndWin(user)
      await closeMessage(user)

      const reloaded = await setupApp(scenario, { eventLog })
      await walkTo(reloaded.user, 4, 0)
      await walkTo(reloaded.user, 1, 0)

      expectHeroAt(1, 0)
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })
  })
})
