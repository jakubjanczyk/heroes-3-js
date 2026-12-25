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
  closeInteractionModal,
  endTurns,
  expectInteractionModalClosed,
  expectResourceTotal,
  expectStatusBarText,
  readMessage,
  readMessageButtons,
  readMessagePictures
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aBonusObject, aHero, aScenario } from './builders.js'
import { questTexts } from './quest-objects.utils.js'
import { releaseRightButton } from './town-screen.utils.js'

const TOLL = { resources: { WOOD_PILE: 10 } }
const NOT_DONE = { level: 5 }
const DONE_AT_ONCE = { level: 1 }

const guardDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  bonusObjects: {
    GUARD: {
      name: 'Quest Guard',
      visits: 'always',
      holdsQuest: true,
      standsBeside: true,
      goneOnceDone: true,
      timeLimit: 'Return in {days} days.',
      rolls: { variant: { per: 'game', anyOf: [0, 1] } },
      quests: [
        { ...questTexts('First'), empty: 'First: too late.' },
        { ...questTexts('Second'), empty: 'Second: too late.' }
      ]
    }
  }
}

// The map is one row, so the guard at (3, 0) closes the only way from the hero to its far end.
function setupGuard({ quest, startingResources = {}, eventLog }) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(6, 1)
      .withEntities(
        aHero().at(1, 0),
        aBonusObject().withId('guard').withType('GUARD').withVariant(0).withQuest(quest).at(3, 0)
      )
      .withDefinitions(guardDefinitions)
      .withStartingResources(startingResources)
      .build(),
    eventLog
  })
}

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

const visitGuard = () => walkTo(3, 0)
const walkPastGuard = () => walkTo(5, 0)

async function visitAndClose(user) {
  await visitGuard()
  await closeInteractionModal(user)
}

async function answerGuard(user, answer) {
  await visitAndClose(user)
  await answerMessage(user, answer)
}

async function readPopupOnGuard(user) {
  await holdRightButtonOn(user, 3, 0)
  const lines = readInfoPopupLines()
  await releaseRightButton(user)
  return lines
}

describe('A Quest Guard', () => {
  test('stops the hero beside it and says what it wants, with a picture of it', async () => {
    await setupGuard({ quest: NOT_DONE })

    await visitGuard()

    expect(readMessage()).toBe('First: reach level 5.')
    expect(readMessagePictures()).toEqual(['Level 5'])
    expect(readMessageButtons()).toEqual(['OK'])
    expectHeroAt(2, 0)
  })

  test('still blocks the way after turning a hero away', async () => {
    const { user } = await setupGuard({ quest: NOT_DONE })
    await visitAndClose(user)

    await walkPastGuard()

    expectHeroAt(2, 0)
  })

  test('asks a hero with the quest done whether to pass, with no reward pictured', async () => {
    const { user } = await setupGuard({ quest: DONE_AT_ONCE })

    await visitAndClose(user)

    expect(readMessage()).toBe('First: level 1 reached. Accept?')
    expect(readMessagePictures()).toEqual([])
    expect(readMessageButtons()).toEqual(['Yes', 'No'])
  })

  test('stays when the player says no, and asks again on the next visit', async () => {
    const { user } = await setupGuard({ quest: DONE_AT_ONCE })
    await answerGuard(user, 'No')

    await visitGuard()

    expect(readMessage()).toBe('First: level 1 reached. Accept?')
    expectHeroAt(2, 0)
  })

  test('is gone when the player says yes, and the hero stays beside its tile', async () => {
    const { user } = await setupGuard({ quest: DONE_AT_ONCE })

    await answerGuard(user, 'Yes')

    expectInteractionModalClosed()
    expectHeroAt(2, 0)
    expect(await readPopupOnGuard(user)).not.toContain('Quest Guard')
  })

  test('takes the resources it asks for when the player says yes', async () => {
    const { user } = await setupGuard({ quest: TOLL, startingResources: { WOOD_PILE: 12 } })

    await answerGuard(user, 'Yes')

    expectResourceTotal('Wood', 2)
  })

  test('lets the hero walk across its tile once passed', async () => {
    const { user } = await setupGuard({ quest: DONE_AT_ONCE })
    await answerGuard(user, 'Yes')

    await walkPastGuard()

    expectHeroAt(5, 0)
  })

  test('stays gone after a reload', async () => {
    const session = { quest: DONE_AT_ONCE, eventLog: createMemoryEventLog() }
    const { user } = await setupGuard(session)
    await answerGuard(user, 'Yes')

    await setupGuard(session)
    await walkPastGuard()

    expectHeroAt(5, 0)
  })
})

describe('A Quest Guard with a time limit', () => {
  const EXPIRED_AFTER_TWO_TURNS = { ...DONE_AT_ONCE, lastDay: 2 }

  test('says time has run out the day after the last day, to a hero who has what it wants', async () => {
    const { user } = await setupGuard({ quest: EXPIRED_AFTER_TWO_TURNS })
    await endTurns(user, 2)

    await visitGuard()

    expect(readMessage()).toBe('First: too late.')
    expect(readMessageButtons()).toEqual(['OK'])
  })

  test('still blocks the way after the last day', async () => {
    const { user } = await setupGuard({ quest: EXPIRED_AFTER_TWO_TURNS })
    await endTurns(user, 2)
    await visitAndClose(user)

    await walkPastGuard()

    expectHeroAt(2, 0)
  })
})

describe('Status bar and popup', () => {
  test('say "Quest Guard" before the player has been told the quest', async () => {
    const { user } = await setupGuard({ quest: NOT_DONE })

    await hoverTile(user, 3, 0)

    expectStatusBarText('Quest Guard')
    expect(await readPopupOnGuard(user)).toEqual(['Quest Guard'])
  })

  test('add what it wants to its name afterwards', async () => {
    const { user } = await setupGuard({ quest: NOT_DONE })
    await visitAndClose(user)

    await hoverTile(user, 3, 0)

    expectStatusBarText('Quest Guard (reach level 5)')
    expect(await readPopupOnGuard(user)).toEqual(['Quest Guard', '(reach level 5)'])
  })

  test('say only "Quest Guard" again once the last day has passed', async () => {
    const { user } = await setupGuard({ quest: { ...NOT_DONE, lastDay: 2 } })
    await visitAndClose(user)
    await endTurns(user, 2)

    await hoverTile(user, 3, 0)

    expectStatusBarText('Quest Guard')
    expect(await readPopupOnGuard(user)).toEqual(['Quest Guard'])
  })
})
