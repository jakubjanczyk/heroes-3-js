// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectHeroAt,
  holdRightButtonOn,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  answerMessage,
  clickEndTurn,
  closeInteractionModal,
  expectInteractionModalClosed,
  expectStatusBarText,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { LOWEST_ROLLS, queryBattleScreen } from './battle.utils.js'
import { aBonusObject, aBorderGuard, aHero, aMonster, aScenario } from './builders.js'
import { clickHeroInHeroList } from './hero-screen.utils.js'
import { releaseRightButton } from './town-screen.utils.js'

const FIRST_VISIT = 'The caretaker sends word to the Border Guard.'
const KEY_ALREADY_GIVEN = 'The caretaker has already sent word. Begone.'
const PASS_QUESTION =
  'As you reign in your horse, a guard steps up to you, "Welcome.  I have received word of your arrival.  Do you wish to pass at this time?"'
const NO_KEY =
  '"No one told me of your coming," says the Border Guard.  "I cannot let you pass.  Perhaps you should first seek a Keymaster\'s Tent."'

const aTent = (key) => ({
  name: `${key} Tent`,
  key,
  visits: 'oncePerPlayer',
  messages: { gives: FIRST_VISIT, visited: KEY_ALREADY_GIVEN }
})

const GATE_SIDES = [
  { x: -1, y: 0 },
  { x: 1, y: 0 }
]

const definitions = {
  bonusObjects: { RED_TENT: aTent('Red'), GREEN_TENT: aTent('Green') },
  borderGuards: {
    RED_GUARD: { name: 'Red Border Guard', key: 'Red' },
    GREEN_GUARD: { name: 'Green Border Guard', key: 'Green' },
    RED_GATE: { name: 'Red Border Gate', key: 'Red', isGate: true, footprint: GATE_SIDES },
    GREEN_GATE: { name: 'Green Border Gate', key: 'Green', isGate: true, footprint: GATE_SIDES }
  }
}

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

async function readPopupOn(user, x, y) {
  await holdRightButtonOn(user, x, y)
  const lines = readInfoPopupLines()
  await releaseRightButton(user)
  return lines
}

function setupTents({ eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(7, 3)
      .withEntities(
        aHero().withName('Sir Christian').at(2, 2),
        aHero().withId('hero-2').withName('Valeska').at(0, 2),
        aBonusObject().withType('RED_TENT').at(2, 1),
        aBonusObject().withId('bonus-2').withType('RED_TENT').at(4, 1),
        aBonusObject().withId('bonus-3').withType('GREEN_TENT').at(6, 1)
      )
      .withDefinitions(definitions)
      .build(),
    eventLog
  })
}

async function visitFirstTent(user) {
  await walkTo(2, 1)
  await closeInteractionModal(user)
  await walkTo(2, 2)
}

describe("A Keymaster's Tent", () => {
  test('tells the first hero of the player who visits it that word was sent', async () => {
    await setupTents()

    await walkTo(2, 1)

    expect(readMessage()).toBe(FIRST_VISIT)
  })

  test('tells the same hero on a second visit that word was already sent', async () => {
    const { user } = await setupTents()
    await visitFirstTent(user)

    await walkTo(2, 1)

    expect(readMessage()).toBe(KEY_ALREADY_GIVEN)
  })

  test("tells another of the player's heroes that word was already sent", async () => {
    const { user } = await setupTents()
    await visitFirstTent(user)
    await walkTo(3, 2)
    await clickHeroInHeroList(user, 'Valeska')

    await walkTo(2, 1)

    expect(readMessage()).toBe(KEY_ALREADY_GIVEN)
  })

  test('another tent of the same colour says word was already sent', async () => {
    const { user } = await setupTents()
    await visitFirstTent(user)

    await walkTo(4, 1)

    expect(readMessage()).toBe(KEY_ALREADY_GIVEN)
  })

  test('a tent of another colour sends word for its own colour', async () => {
    const { user } = await setupTents()
    await visitFirstTent(user)

    await walkTo(6, 1)

    expect(readMessage()).toBe(FIRST_VISIT)
  })

  test('says not visited in the status bar before a visit', async () => {
    const { user } = await setupTents()

    await hoverTile(user, 4, 1)

    expectStatusBarText('Red Tent (Not visited)')
  })

  test('says visited in the status bar once a tent of its colour was visited', async () => {
    const { user } = await setupTents()
    await visitFirstTent(user)

    await hoverTile(user, 4, 1)

    expectStatusBarText('Red Tent (Visited)')
  })

  test('shows its name and whether it was visited in its popup', async () => {
    const { user } = await setupTents()
    await visitFirstTent(user)

    const lines = await readPopupOn(user, 4, 1)

    expect(lines).toEqual(['Red Tent', '(Visited)'])
  })

  test('stays visited after a reload', async () => {
    const session = { eventLog: createMemoryEventLog() }
    const { user } = await setupTents(session)
    await visitFirstTent(user)

    await setupTents(session)
    await walkTo(4, 1)

    expect(readMessage()).toBe(KEY_ALREADY_GIVEN)
  })
})

function setupGuard({ guard = 'RED_GUARD', eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(6, 1)
      .withEntities(
        aBonusObject().withType('RED_TENT').at(0, 0),
        aHero().at(1, 0),
        aBorderGuard().withType(guard).at(3, 0)
      )
      .withDefinitions(definitions)
      .build(),
    eventLog
  })
}

async function takeTheKey(user) {
  await walkTo(0, 0)
  await closeInteractionModal(user)
}

describe('A Border Guard', () => {
  test('turns away a hero whose player has no key, who stops beside it', async () => {
    await setupGuard()

    await walkTo(3, 0)

    expect(readMessage()).toBe(NO_KEY)
    expectHeroAt(2, 0)
  })

  test('still blocks the way after turning a hero away', async () => {
    const { user } = await setupGuard()
    await walkTo(3, 0)
    await closeInteractionModal(user)

    await walkTo(5, 0)

    expectHeroAt(2, 0)
  })

  test('asks a hero whose player has the key whether to pass', async () => {
    const { user } = await setupGuard()
    await takeTheKey(user)

    await walkTo(3, 0)

    expect(readMessage()).toBe(PASS_QUESTION)
  })

  test('stays when the player answers no', async () => {
    const { user } = await setupGuard()
    await takeTheKey(user)
    await walkTo(3, 0)
    await answerMessage(user, 'No')

    await walkTo(5, 0)

    expectHeroAt(2, 0)
  })

  test('is gone when the player answers yes, and the hero stays beside its tile', async () => {
    const { user } = await setupGuard()
    await takeTheKey(user)
    await walkTo(3, 0)

    await answerMessage(user, 'Yes')

    expectInteractionModalClosed()
    expectHeroAt(2, 0)
  })

  test('lets the hero walk across its tile once passed', async () => {
    const { user } = await setupGuard()
    await takeTheKey(user)
    await walkTo(3, 0)
    await answerMessage(user, 'Yes')

    await walkTo(5, 0)

    expectHeroAt(5, 0)
  })

  test('of another colour does not open for the key', async () => {
    const { user } = await setupGuard({ guard: 'GREEN_GUARD' })
    await takeTheKey(user)

    await walkTo(3, 0)

    expect(readMessage()).toBe(NO_KEY)
  })

  test('stays gone after a reload', async () => {
    const session = { eventLog: createMemoryEventLog() }
    const { user } = await setupGuard(session)
    await takeTheKey(user)
    await walkTo(3, 0)
    await answerMessage(user, 'Yes')

    await setupGuard(session)
    await walkTo(5, 0)

    expectHeroAt(5, 0)
  })

  test('says not visited in the status bar while the player has no key', async () => {
    const { user } = await setupGuard()

    await hoverTile(user, 3, 0)

    expectStatusBarText('Red Border Guard (Not visited)')
  })

  test('says visited in the status bar once the player has the key', async () => {
    const { user } = await setupGuard()
    await takeTheKey(user)

    await hoverTile(user, 3, 0)

    expectStatusBarText('Red Border Guard (Visited)')
  })

  test('shows its name and whether the player has the key in its popup', async () => {
    const { user } = await setupGuard()
    await takeTheKey(user)

    const lines = await readPopupOn(user, 3, 0)

    expect(lines).toEqual(['Red Border Guard', '(Visited)'])
  })
})

const COMPUTER_TURN_MS = 2000

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  resources: readGameData('resources.json'),
  monsters: readGameData('monsters.json'),
  borderGuards: definitions.borderGuards,
  bonusObjects: {
    RED_TENT: definitions.bonusObjects.RED_TENT,
    RED_TENT_WORTH_A_VISIT: {
      ...definitions.bonusObjects.RED_TENT,
      rewards: [{ type: 'primarySkills', attack: 3 }]
    }
  }
}

const aBlueHero = (creature) =>
  aHero()
    .withId('hero-2')
    .ownedBy('blue')
    .withArmy([{ creature, count: 10 }])

function setupTwoPlayers(...entities) {
  return setupPlayersOnMap({ width: 8, height: 1 }, entities)
}

function setupPlayersOnMap({ width, height }, entities) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(width, height)
      .withEntities(...entities)
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { random: LOWEST_ROLLS }
  })
}

async function endTurn(user) {
  await clickEndTurn(user)
  await waitMs(COMPUTER_TURN_MS)
}

describe('A Border Guard between two players', () => {
  const setupStrongBlueBehindTheGuard = () =>
    setupTwoPlayers(
      aBonusObject().withType('RED_TENT').at(0, 0),
      aHero()
        .withArmy([{ creature: 'PEASANT', count: 1 }])
        .at(1, 0),
      aBorderGuard().withType('RED_GUARD').at(3, 0),
      aBlueHero('ANGEL').at(6, 0)
    )

  test('keeps the other player out while it stands', async () => {
    const { user } = await setupStrongBlueBehindTheGuard()

    await endTurn(user)

    expectHeroAt(6, 0, 'hero-2')
  })

  test('is gone for the other player too once passed', async () => {
    const { user } = await setupStrongBlueBehindTheGuard()
    await takeTheKey(user)
    await walkTo(3, 0)
    await answerMessage(user, 'Yes')

    await endTurn(user)

    expectHeroAt(3, 0, 'hero-2')
  })

  test("does not open for another player's key", async () => {
    const { user } = await setupTwoPlayers(
      aHero()
        .withArmy([{ creature: 'ANGEL', count: 10 }])
        .at(0, 0),
      aBorderGuard().withType('RED_GUARD').at(2, 0),
      aBlueHero('PEASANT').at(4, 0),
      aBonusObject().withType('RED_TENT_WORTH_A_VISIT').at(6, 0)
    )
    await endTurn(user)
    expectHeroAt(6, 0, 'hero-2')

    await walkTo(2, 0)

    expect(readMessage()).toBe(NO_KEY)
  })
})

const aRedTent = () => aBonusObject().withType('RED_TENT').at(1, 0)
const aGate = (type = 'RED_GATE') => aBorderGuard().withType(type).at(1, 3)

function setupGate({ gate = 'RED_GATE', others = [], eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(3, 7)
      .withEntities(aRedTent(), aHero().withName('Sir Christian').at(1, 1), aGate(gate), ...others)
      .withDefinitions(gameDefinitions)
      .build(),
    eventLog
  })
}

async function takeTheKeyToTheGate(user) {
  await walkTo(1, 0)
  await closeInteractionModal(user)
}

describe('A Border Gate', () => {
  test('turns away a hero whose player has no key, who stops beside it', async () => {
    await setupGate()

    await walkTo(1, 3)

    expect(readMessage()).toBe(NO_KEY)
    expectHeroAt(1, 2)
  })

  test('still blocks the way after turning a hero away', async () => {
    const { user } = await setupGate()
    await walkTo(1, 3)
    await closeInteractionModal(user)

    await walkTo(1, 5)

    expectHeroAt(1, 2)
  })

  test.each([
    ['left', 0],
    ['right', 2]
  ])('blocks the tile on its %s side, also for a player with the key', async (_side, x) => {
    const { user } = await setupGate()
    await takeTheKeyToTheGate(user)
    await walkTo(1, 2)

    await walkTo(x, 3)

    expectHeroAt(1, 2)
  })

  test('lets a hero whose player has the key walk through it, with no message', async () => {
    const { user } = await setupGate()
    await takeTheKeyToTheGate(user)

    await walkTo(1, 5)

    expectHeroAt(1, 5)
    expectInteractionModalClosed()
  })

  test('lets a hero whose player has the key stop in it', async () => {
    const { user } = await setupGate()
    await takeTheKeyToTheGate(user)

    await walkTo(1, 3)

    expectHeroAt(1, 3)
    expectInteractionModalClosed()
  })

  test("lets another of the player's heroes through with the same key", async () => {
    const { user } = await setupGate({
      others: [aHero().withId('hero-2').withName('Valeska').at(2, 2)]
    })
    await takeTheKeyToTheGate(user)
    await clickHeroInHeroList(user, 'Valeska')

    await walkTo(1, 5)

    expectHeroAt(1, 5, 'hero-2')
  })

  test('stays after a hero has passed, and lets them back through from the other side', async () => {
    const { user } = await setupGate()
    await takeTheKeyToTheGate(user)
    await walkTo(1, 5)
    expectHeroAt(1, 5)

    await hoverTile(user, 1, 3)
    expectStatusBarText('Red Border Gate (Visited)')
    await walkTo(1, 2)

    expectHeroAt(1, 2)
  })

  test('of another colour does not open for the key', async () => {
    const { user } = await setupGate({ gate: 'GREEN_GATE' })
    await takeTheKeyToTheGate(user)

    await walkTo(1, 3)

    expect(readMessage()).toBe(NO_KEY)
  })

  test("still lets the player's heroes through after a reload", async () => {
    const session = { eventLog: createMemoryEventLog() }
    const { user } = await setupGate(session)
    await takeTheKeyToTheGate(user)

    await setupGate(session)
    await walkTo(1, 5)

    expectHeroAt(1, 5)
  })

  test('a monster next to an open gate still fights the hero who steps into it', async () => {
    const { user } = await setupGate({ others: [aMonster().at(1, 4)] })
    await takeTheKeyToTheGate(user)

    await walkTo(1, 3)

    expect(queryBattleScreen()).toBeTruthy()
  })
})

describe('A Border Gate between two players', () => {
  const aWeakRedHero = () => aHero().withArmy([{ creature: 'PEASANT', count: 1 }])

  test('stays closed to the other player after the first has passed', async () => {
    const { user } = await setupPlayersOnMap({ width: 3, height: 9 }, [
      aRedTent(),
      aWeakRedHero().at(1, 1),
      aGate(),
      aBlueHero('ANGEL').at(1, 8)
    ])
    await takeTheKeyToTheGate(user)
    await walkTo(1, 4)
    expectHeroAt(1, 4)
    await walkTo(1, 2)

    await endTurn(user)

    expectHeroAt(1, 8, 'hero-2')
  })

  test('lets a computer hero through once its own player has the key', async () => {
    const { user } = await setupPlayersOnMap({ width: 3, height: 9 }, [
      aWeakRedHero().at(1, 0),
      aGate(),
      aBlueHero('ANGEL').at(1, 5),
      aBonusObject().withType('RED_TENT_WORTH_A_VISIT').at(1, 7)
    ])

    await endTurn(user)
    await endTurn(user)

    expectHeroAt(1, 1, 'hero-2')
  })
})
