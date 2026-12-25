// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import {
  answerMessage,
  closeInteractionModal,
  closeQuestLog,
  endTurns,
  getQuestLogButton,
  hoverInQuestLog,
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
import { queryBattleScreen } from './battle.utils.js'
import { aBonusObject, aHero, aMonster, anArtifactDefinition, aScenario } from './builders.js'
import { aQuestGuardDefinition, aSeersHutDefinition } from './quest-objects.utils.js'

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
