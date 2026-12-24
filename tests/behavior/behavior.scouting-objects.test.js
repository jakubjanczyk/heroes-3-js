// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { confirmTileClickByDispatch, isTileExplored } from './adventure-map.utils.js'
import { closeInteractionModal, readMessage } from './adventure-panels.utils.js'
import { createMemoryEventLog, flushMicrotasks, setupMovementBehaviorApp } from './app.utils.js'
import { aBonusObject, aHero, aScenario } from './builders.js'

const WATCHTOWER = {
  name: 'Watchtower',
  visits: 'always',
  reveals: { radius: 8 },
  messages: { gives: 'You see distant lands.' }
}
const WATCHTOWER_TILE = { x: 2, y: 1 }
const FARTHEST_REVEALED = { x: 10, y: 1 }
const JUST_BEYOND_IT = { x: 11, y: 1 }

const isExplored = ({ x, y }) => isTileExplored(x, y)

async function setupWatchtowerApp() {
  const session = {
    eventLog: createMemoryEventLog(),
    loadGameOptions: aScenario()
      .withFogOfWar(true)
      .withSize(30, 3)
      .withEntities(
        aHero().at(2, 2),
        aBonusObject().withType('WATCHTOWER').at(WATCHTOWER_TILE.x, WATCHTOWER_TILE.y)
      )
      .withDefinitions({ bonusObjects: { WATCHTOWER } })
      .build()
  }
  const { user } = await setupMovementBehaviorApp(session)
  return { user, reload: () => setupMovementBehaviorApp(session) }
}

async function visitTheWatchtower() {
  confirmTileClickByDispatch(WATCHTOWER_TILE.x, WATCHTOWER_TILE.y)
  await flushMicrotasks()
}

describe('objects that reveal the map', () => {
  test("a visit reveals the tiles within the object's radius and none beyond it", async () => {
    const { user } = await setupWatchtowerApp()

    await visitTheWatchtower()
    await closeInteractionModal(user)

    expect(isExplored(FARTHEST_REVEALED)).toBe(true)
    expect(isExplored(JUST_BEYOND_IT)).toBe(false)
  })

  test("the tiles are revealed while the visit's message is still open", async () => {
    await setupWatchtowerApp()

    await visitTheWatchtower()

    expect(readMessage()).toBe('You see distant lands.')
    expect(isExplored(FARTHEST_REVEALED)).toBe(true)
  })

  test('the revealed tiles are still explored after a reload', async () => {
    const { user, reload } = await setupWatchtowerApp()
    await visitTheWatchtower()
    await closeInteractionModal(user)

    await reload()

    expect(isExplored(FARTHEST_REVEALED)).toBe(true)
    expect(isExplored(JUST_BEYOND_IT)).toBe(false)
  })
})
