// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectHeroAt,
  getMapViewCentreTile,
  panCamera
} from './adventure-map.utils.js'
import {
  answerMessage,
  clickQuestGiverInQuestLog,
  clickWantedInQuestLog,
  closeInteractionModal,
  closeQuestLog,
  endTurns,
  getQuestLogButton,
  hoverInQuestLog,
  hoverQuestGiverInQuestLog,
  openQuestLog,
  queryQuestLog,
  readQuestLogCrossedOut,
  readQuestLogNames,
  readQuestLogStatusBar,
  readQuestLogWanted
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  pressKey,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { LOWEST_ROLLS, queryBattleScreen, winBattle } from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aBonusObject,
  aHero,
  aMonster,
  anArtifactDefinition,
  aResource,
  aScenario,
  aTown
} from './builders.js'
import {
  clickHeroInHeroList,
  getHeroScreenQuestLogButton,
  queryHeroScreen,
  readHeroScreenStatusBar
} from './hero-screen.utils.js'
import { aQuestGuardDefinition, aSeersHutDefinition } from './quest-objects.utils.js'
import { enterTownAt, getVisitingHero, queryTownScreen } from './town-screen.utils.js'

const NOT_DONE = { level: 5 }
const DONE_AT_ONCE = { level: 1 }
const STEP_MS = 100
const WALK_MS = 2000

const questDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  artifacts: {
    AXE: anArtifactDefinition().withName('Axe').build(),
    HELM: anArtifactDefinition().withName('Helm').withSlot('HELMET').build()
  },
  bonusObjects: { HUT: aSeersHutDefinition(), GUARD: aQuestGuardDefinition() }
}

const ABRAHAMS_HUT = { x: 2, y: 1 }
const GOLDWYNS_HUT = { x: 4, y: 1 }
const GUARD_POST = { x: 6, y: 1 }

const aHut = (id, seer, quest) =>
  aBonusObject()
    .withId(id)
    .withType('HUT')
    .withSeer(seer)
    .withVariant(0)
    .withQuest(quest)
    .withReward({ experience: 500 })
const abrahamsHut = (quest) =>
  aHut('abrahams-hut', 'Abraham', quest).at(ABRAHAMS_HUT.x, ABRAHAMS_HUT.y)
const goldwynsHut = (quest = NOT_DONE) =>
  aHut('goldwyns-hut', 'Goldwyn', quest).at(GOLDWYNS_HUT.x, GOLDWYNS_HUT.y)
const aGuard = (quest) =>
  aBonusObject()
    .withId('guard')
    .withType('GUARD')
    .withVariant(0)
    .withQuest(quest)
    .at(GUARD_POST.x, GUARD_POST.y)

const edric = () => aHero().withId('hero-3').withName('Edric').ownedBy('blue').at(11, 2)
const skeletons = () => aMonster().withId('skeletons').withType('SKELETON').withCount(10).at(9, 2)

function setupQuests(entities, { eventLog, movementStepDelayMs } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(12, 3)
      .withEntities(aHero().at(2, 2), ...entities)
      .withDefinitions(questDefinitions)
      .build(),
    eventLog,
    movementStepDelayMs
  })
}

async function hearQuest(user, { x, y }) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
  await closeInteractionModal(user)
}

async function answerQuest(user, place, answer) {
  await hearQuest(user, place)
  await answerMessage(user, answer)
}

const KINDS = [
  ['a level', { level: 5 }, ['Level 5']],
  ['primary skills', { primarySkills: { attack: 9, power: 7 } }, ['9 Attack', '7 Power']],
  ['resources', { resources: { WOOD_PILE: 5, ORE_PILE: 6 } }, ['5 Wood', '6 Ore']],
  ['an artifact', { artifacts: ['AXE'] }, ['Axe']],
  ['creatures', { creatures: [{ creature: 'CENTAUR', count: 40 }] }, ['40 Centaurs']],
  ['a hero', { hero: 'Gem' }, ['Gem']],
  ['beating a hero', { beatenHero: 'Edric' }, ['Edric']],
  ['beating monsters', { beatenMonster: 'skeletons' }, ['Skeletons']]
]

describe('The Quest Log button', () => {
  test('is greyed out before the player has been told a quest', async () => {
    await setupQuests([abrahamsHut(NOT_DONE)])

    expect(getQuestLogButton().disabled).toBe(true)
  })

  test('is enabled once a hero has been told one', async () => {
    const { user } = await setupQuests([abrahamsHut(NOT_DONE)])

    await hearQuest(user, ABRAHAMS_HUT)

    expect(getQuestLogButton().disabled).toBe(false)
  })

  test('is greyed out again once the only quest is done', async () => {
    const { user } = await setupQuests([abrahamsHut(DONE_AT_ONCE)])

    await answerQuest(user, ABRAHAMS_HUT, 'Yes')

    expect(getQuestLogButton().disabled).toBe(true)
  })

  test("is greyed out when the player knows only a quest for a colour's flag", async () => {
    const { user } = await setupQuests([abrahamsHut({ player: 'blue' })])

    await hearQuest(user, ABRAHAMS_HUT)

    expect(getQuestLogButton().disabled).toBe(true)
  })
})

describe('The Quest Log', () => {
  test("opens from the adventure map's button with a row for the quest the hero was told", async () => {
    const { user } = await setupQuests([abrahamsHut(NOT_DONE)])
    await hearQuest(user, ABRAHAMS_HUT)

    await openQuestLog(user)

    expect(readQuestLogNames()).toEqual(['Abraham the Seer'])
  })

  test('opens with Q', async () => {
    const { user } = await setupQuests([abrahamsHut(NOT_DONE)])
    await hearQuest(user, ABRAHAMS_HUT)

    await pressKey(user, 'q')

    expect(queryQuestLog()).toBeTruthy()
  })

  test('closes with its button', async () => {
    const { user } = await setupQuests([abrahamsHut(NOT_DONE)])
    await hearQuest(user, ABRAHAMS_HUT)
    await openQuestLog(user)

    await closeQuestLog(user)

    expect(queryQuestLog()).toBeNull()
  })

  test('closes with Escape', async () => {
    const { user } = await setupQuests([abrahamsHut(NOT_DONE)])
    await hearQuest(user, ABRAHAMS_HUT)
    await openQuestLog(user)

    await pressKey(user, '{Escape}')

    expect(queryQuestLog()).toBeNull()
  })

  test('closes when a battle starts at the end of the walk it was opened during', async () => {
    const { user } = await setupQuests([abrahamsHut(NOT_DONE), skeletons()], {
      movementStepDelayMs: STEP_MS
    })
    confirmTileClickByDispatch(ABRAHAMS_HUT.x, ABRAHAMS_HUT.y)
    await waitMs(WALK_MS)
    await closeInteractionModal(user)
    confirmTileClickByDispatch(9, 2)
    await waitMs(STEP_MS)
    await openQuestLog(user)

    await waitMs(WALK_MS)

    expect(queryBattleScreen()).toBeTruthy()
    expect(queryQuestLog()).toBeNull()
  })

  test.each(
    KINDS
  )("shows what a quest for %s wants, beside the seer's name", async (_, quest, wanted) => {
    const { user } = await setupQuests([abrahamsHut(quest), edric(), skeletons()])
    await hearQuest(user, ABRAHAMS_HUT)

    await openQuestLog(user)

    expect(readQuestLogNames()).toEqual(['Abraham the Seer'])
    expect(readQuestLogWanted()).toEqual([wanted])
  })

  test('shows every artifact a quest wants in the same row', async () => {
    const { user } = await setupQuests([abrahamsHut({ artifacts: ['AXE', 'HELM'] })])
    await hearQuest(user, ABRAHAMS_HUT)

    await openQuestLog(user)

    expect(readQuestLogWanted()).toEqual([['Axe', 'Helm']])
  })

  test('crosses out a hero to be beaten', async () => {
    const { user } = await setupQuests([abrahamsHut({ beatenHero: 'Edric' }), edric()])
    await hearQuest(user, ABRAHAMS_HUT)

    await openQuestLog(user)

    expect(readQuestLogCrossedOut()).toEqual(['Edric'])
  })

  test('crosses out monsters to be beaten', async () => {
    const { user } = await setupQuests([abrahamsHut({ beatenMonster: 'skeletons' }), skeletons()])
    await hearQuest(user, ABRAHAMS_HUT)

    await openQuestLog(user)

    expect(readQuestLogCrossedOut()).toEqual(['Skeletons'])
  })

  test("doesn't cross out a hero to be sent", async () => {
    const { user } = await setupQuests([abrahamsHut({ hero: 'Edric' })])
    await hearQuest(user, ABRAHAMS_HUT)

    await openQuestLog(user)

    expect(readQuestLogWanted()).toEqual([['Edric']])
    expect(readQuestLogCrossedOut()).toEqual([])
  })

  test('shows a Quest Guard by its name with what it wants', async () => {
    const { user } = await setupQuests([aGuard(NOT_DONE)])
    await hearQuest(user, GUARD_POST)

    await openQuestLog(user)

    expect(readQuestLogNames()).toEqual(['Quest Guard'])
    expect(readQuestLogWanted()).toEqual([['Level 5']])
  })

  test("lists Seer's Huts before Quest Guards", async () => {
    const { user } = await setupQuests([aGuard(NOT_DONE), abrahamsHut(NOT_DONE), goldwynsHut()])
    await hearQuest(user, GUARD_POST)
    await hearQuest(user, GOLDWYNS_HUT)
    await hearQuest(user, ABRAHAMS_HUT)

    await openQuestLog(user)

    expect(readQuestLogNames()).toEqual(['Abraham the Seer', 'Goldwyn the Seer', 'Quest Guard'])
  })

  test('names what is under the mouse in the status bar', async () => {
    const { user } = await setupQuests([abrahamsHut(NOT_DONE)])
    await hearQuest(user, ABRAHAMS_HUT)
    await openQuestLog(user)

    await hoverInQuestLog(user, 'Level 5')

    expect(readQuestLogStatusBar()).toBe('Level 5')
  })
})

describe('What is in the Quest Log', () => {
  test('leaves out a hut no hero of the player has visited', async () => {
    const { user } = await setupQuests([abrahamsHut(NOT_DONE), goldwynsHut()])
    await hearQuest(user, GOLDWYNS_HUT)

    await openQuestLog(user)

    expect(readQuestLogNames()).toEqual(['Goldwyn the Seer'])
  })

  test('keeps a quest whose reward the player refused', async () => {
    const { user } = await setupQuests([abrahamsHut(DONE_AT_ONCE)])
    await answerQuest(user, ABRAHAMS_HUT, 'No')

    await openQuestLog(user)

    expect(readQuestLogNames()).toEqual(['Abraham the Seer'])
  })

  test('leaves out a quest that is done', async () => {
    const { user } = await setupQuests([abrahamsHut(DONE_AT_ONCE), goldwynsHut()])
    await answerQuest(user, ABRAHAMS_HUT, 'Yes')
    await hearQuest(user, GOLDWYNS_HUT)

    await openQuestLog(user)

    expect(readQuestLogNames()).toEqual(['Goldwyn the Seer'])
  })

  test('leaves out a quest whose last day has passed', async () => {
    const { user } = await setupQuests([abrahamsHut({ level: 5, lastDay: 1 }), goldwynsHut()])
    await hearQuest(user, ABRAHAMS_HUT)
    await hearQuest(user, GOLDWYNS_HUT)
    await endTurns(user, 1)

    await openQuestLog(user)

    expect(readQuestLogNames()).toEqual(['Goldwyn the Seer'])
  })

  test('still shows the quests after a reload', async () => {
    const eventLog = createMemoryEventLog()
    const entities = [abrahamsHut(NOT_DONE), goldwynsHut()]
    const { user } = await setupQuests(entities, { eventLog })
    await hearQuest(user, ABRAHAMS_HUT)
    const { user: userAfterReload } = await setupQuests(entities, { eventLog })

    await openQuestLog(userAfterReload)

    expect(readQuestLogNames()).toEqual(['Abraham the Seer'])
    expect(readQuestLogWanted()).toEqual([['Level 5']])
  })
})

const HERO_NAME = 'Sir Christian'
const CLICK_TO_SHOW = 'Click to show on the map.'
const HUT_IN_THE_MIDDLE = { x: 20, y: 15 }
const GUARD_IN_THE_MIDDLE = { x: 22, y: 15 }
const SKELETONS_NEARBY = { x: 24, y: 18 }
const OUT_OF_SIGHT = { x: 38, y: 24 }
const EDRICS_START = { x: 36, y: 22 }
const GEMS = { x: 39, y: 22 }
const NEXT_TO_THE_GEMS = { x: 38, y: 22 }
const TOWN_GATE = { x: 20, y: 22 }
const COMPUTER_TURN_MS = 2000

const hutInTheMiddle = (quest = NOT_DONE) =>
  aHut('abrahams-hut', 'Abraham', quest).at(HUT_IN_THE_MIDDLE.x, HUT_IN_THE_MIDDLE.y)
const guardInTheMiddle = () => aGuard(NOT_DONE).at(GUARD_IN_THE_MIDDLE.x, GUARD_IN_THE_MIDDLE.y)
const skeletonsAt = ({ x, y }) => skeletons().at(x, y)
const edricAt = ({ x, y }) => edric().at(x, y)

function setupLargeMap(entities, { fogOfWar = false } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(60, 40)
      .withFogOfWar(fogOfWar)
      .withEntities(aHero().withName(HERO_NAME).withArmy(ARMY_THAT_WINS).at(20, 16), ...entities)
      .withDefinitions(questDefinitions)
      .build(),
    viewportSize: { width: 1000, height: 700 },
    appConfig: { fadeOutMsByKind: { MONSTER: 0 }, random: LOWEST_ROLLS }
  })
}

async function hearQuestThenLookAway(user, place) {
  await hearQuest(user, place)
  panCamera('ArrowLeft', 40)
}

async function beatSkeletonsNearby(user) {
  confirmTileClickByDispatch(SKELETONS_NEARBY.x, SKELETONS_NEARBY.y)
  await waitMs()
  await winBattle(user)
  await waitMs()
}

async function openQuestLogFromHeroScreen(user) {
  await clickHeroInHeroList(user, HERO_NAME)
  await user.click(getHeroScreenQuestLogButton())
}

describe('Showing a quest on the map', () => {
  test("clicking a Seer's Hut closes the log", async () => {
    const { user } = await setupLargeMap([hutInTheMiddle()])
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await openQuestLog(user)

    await clickQuestGiverInQuestLog(user, 'Abraham the Seer')

    expect(queryQuestLog()).toBeNull()
  })

  test("clicking a Seer's Hut centres the map on it", async () => {
    const { user } = await setupLargeMap([hutInTheMiddle()])
    await hearQuestThenLookAway(user, HUT_IN_THE_MIDDLE)
    await openQuestLog(user)

    await clickQuestGiverInQuestLog(user, 'Abraham the Seer')

    expect(getMapViewCentreTile()).toEqual({ x: 20, y: 15 })
  })

  test('clicking a Quest Guard centres the map on it', async () => {
    const { user } = await setupLargeMap([guardInTheMiddle()])
    await hearQuestThenLookAway(user, GUARD_IN_THE_MIDDLE)
    await openQuestLog(user)

    await clickQuestGiverInQuestLog(user, 'Quest Guard')

    expect(getMapViewCentreTile()).toEqual({ x: 22, y: 15 })
  })

  test('clicking monsters to be beaten centres the map on them', async () => {
    const { user } = await setupLargeMap([
      hutInTheMiddle({ beatenMonster: 'skeletons' }),
      skeletonsAt(OUT_OF_SIGHT)
    ])
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await openQuestLog(user)

    await clickWantedInQuestLog(user, 'Skeletons')

    expect(getMapViewCentreTile()).toEqual({ x: 38, y: 24 })
  })

  test('clicking a hero to be beaten centres the map on where they stand now', async () => {
    const { user } = await setupLargeMap([
      hutInTheMiddle({ beatenHero: 'Edric' }),
      edricAt(EDRICS_START),
      aResource().withId('pile').withType('GEMS_PILE').at(GEMS.x, GEMS.y)
    ])
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await endTurns(user, 1)
    await waitMs(COMPUTER_TURN_MS)
    expectHeroAt(NEXT_TO_THE_GEMS.x, NEXT_TO_THE_GEMS.y, 'hero-3')
    await openQuestLog(user)

    await clickWantedInQuestLog(user, 'Edric')

    expect(getMapViewCentreTile()).toEqual({ x: 38, y: 22 })
  })

  test("monsters to be beaten on unexplored land can't be clicked", async () => {
    const { user } = await setupLargeMap(
      [hutInTheMiddle({ beatenMonster: 'skeletons' }), skeletonsAt(OUT_OF_SIGHT)],
      { fogOfWar: true }
    )
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await openQuestLog(user)

    await clickWantedInQuestLog(user, 'Skeletons')

    expect(queryQuestLog()).toBeTruthy()
  })

  test("a hero to be beaten on unexplored land can't be clicked", async () => {
    const { user } = await setupLargeMap(
      [hutInTheMiddle({ beatenHero: 'Edric' }), edricAt(OUT_OF_SIGHT)],
      { fogOfWar: true }
    )
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await openQuestLog(user)

    await clickWantedInQuestLog(user, 'Edric')

    expect(queryQuestLog()).toBeTruthy()
  })

  test("monsters already beaten can't be clicked", async () => {
    const { user } = await setupLargeMap([
      hutInTheMiddle({ beatenMonster: 'skeletons' }),
      skeletonsAt(SKELETONS_NEARBY)
    ])
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await beatSkeletonsNearby(user)
    await openQuestLog(user)

    await clickWantedInQuestLog(user, 'Skeletons')

    expect(queryQuestLog()).toBeTruthy()
  })

  test("a hero to be sent can't be clicked", async () => {
    const { user } = await setupLargeMap([hutInTheMiddle({ hero: 'Edric' }), edricAt(OUT_OF_SIGHT)])
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await openQuestLog(user)

    await clickWantedInQuestLog(user, 'Edric')

    expect(queryQuestLog()).toBeTruthy()
  })

  test('the status bar says "Click to show on the map." over what can be clicked', async () => {
    const { user } = await setupLargeMap([
      hutInTheMiddle({ beatenMonster: 'skeletons' }),
      skeletonsAt(OUT_OF_SIGHT)
    ])
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await openQuestLog(user)

    await hoverInQuestLog(user, 'Skeletons')
    expect(readQuestLogStatusBar()).toBe(`Skeletons. ${CLICK_TO_SHOW}`)

    await hoverQuestGiverInQuestLog(user, 'Abraham the Seer')
    expect(readQuestLogStatusBar()).toBe(`Abraham the Seer. ${CLICK_TO_SHOW}`)
  })
})

describe("The hero screen's Quest Log button", () => {
  test('is greyed out while the log is empty', async () => {
    const { user } = await setupLargeMap([hutInTheMiddle()])

    await clickHeroInHeroList(user, HERO_NAME)

    expect(getHeroScreenQuestLogButton().disabled).toBe(true)
  })

  test('says "View Quest Log" in the status bar', async () => {
    const { user } = await setupLargeMap([hutInTheMiddle()])
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await clickHeroInHeroList(user, HERO_NAME)

    await user.hover(getHeroScreenQuestLogButton())

    expect(readHeroScreenStatusBar()).toBe('View Quest Log')
  })

  test('opens the log', async () => {
    const { user } = await setupLargeMap([hutInTheMiddle()])
    await hearQuest(user, HUT_IN_THE_MIDDLE)

    await openQuestLogFromHeroScreen(user)

    expect(readQuestLogNames()).toEqual(['Abraham the Seer'])
  })

  test('opens the log with Q', async () => {
    const { user } = await setupLargeMap([hutInTheMiddle()])
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await clickHeroInHeroList(user, HERO_NAME)

    await pressKey(user, 'q')

    expect(queryQuestLog()).toBeTruthy()
  })

  test('goes back to the hero screen when the log closes, with the map still behind it', async () => {
    const { user } = await setupLargeMap([hutInTheMiddle()])
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await openQuestLogFromHeroScreen(user)
    const centreBehindTheLog = getMapViewCentreTile()

    await closeQuestLog(user)
    panCamera('ArrowRight', 20)

    expect(queryQuestLog()).toBeNull()
    expect(queryHeroScreen()).toBeTruthy()
    expect(getMapViewCentreTile()).toEqual(centreBehindTheLog)
  })

  test("closes the hero screen too and centres the map when a Seer's Hut is clicked", async () => {
    const { user } = await setupLargeMap([hutInTheMiddle()])
    await hearQuestThenLookAway(user, HUT_IN_THE_MIDDLE)
    await openQuestLogFromHeroScreen(user)

    await clickQuestGiverInQuestLog(user, 'Abraham the Seer')

    expect(queryQuestLog()).toBeNull()
    expect(queryHeroScreen()).toBeNull()
    expect(getMapViewCentreTile()).toEqual({ x: 20, y: 15 })
  })

  test('shows a log over a town in which nothing can be clicked', async () => {
    const { user } = await setupLargeMap([
      hutInTheMiddle({ beatenMonster: 'skeletons' }),
      skeletonsAt(OUT_OF_SIGHT),
      aTown().ownedByPlayer().at(TOWN_GATE.x, TOWN_GATE.y)
    ])
    await hearQuest(user, HUT_IN_THE_MIDDLE)
    await enterTownAt(TOWN_GATE.x, TOWN_GATE.y)
    await user.dblClick(getVisitingHero(HERO_NAME))
    await user.click(getHeroScreenQuestLogButton())

    await clickQuestGiverInQuestLog(user, 'Abraham the Seer')
    await clickWantedInQuestLog(user, 'Skeletons')

    expect(queryQuestLog()).toBeTruthy()
    expect(queryTownScreen()).toBeTruthy()
  })
})
