import { describe, expect, test } from 'vitest'

import { createEventLog } from './eventlog.js'

describe('event log', () => {
  test('loads persisted entries and records new events with schema metadata', async () => {
    const storedEntries = [
      {
        id: 2,
        v: 1,
        type: 'fact.turn.ended',
        detail: { turnNumber: 2 },
        at: 1000
      }
    ]
    const addedEntries = []

    const eventLog = createEventLog({
      now: () => 12345,
      openDatabase: async () => ({}),
      getAll: async () => storedEntries,
      add: async (_db, _storeName, value) => {
        addedEntries.push(value)
        return 3
      },
      clear: async () => {}
    })

    await eventLog.init()

    expect(eventLog.hasExistingSession()).toBe(true)
    expect(eventLog.getAll()).toEqual(storedEntries)

    await eventLog.record({
      type: 'fact.hero.moved',
      detail: {
        from: { x: 0, y: 0 },
        to: { x: 1, y: 0 }
      }
    })

    expect(addedEntries).toEqual([
      {
        v: 1,
        type: 'fact.hero.moved',
        detail: {
          from: { x: 0, y: 0 },
          to: { x: 1, y: 0 }
        },
        at: 12345
      }
    ])
    expect(eventLog.getAll()).toEqual([
      ...storedEntries,
      {
        id: 3,
        ...addedEntries[0]
      }
    ])
  })

  test('falls back to in-memory mode when IndexedDB is unavailable', async () => {
    const eventLog = createEventLog({
      now: () => 222,
      openDatabase: async () => {
        throw new Error('no indexeddb')
      }
    })

    await eventLog.init()
    expect(eventLog.hasExistingSession()).toBe(false)

    await eventLog.record({ type: 'fact.turn.ended', detail: { turnNumber: 2 } })

    expect(eventLog.getAll()).toEqual([
      {
        id: 1,
        v: 1,
        type: 'fact.turn.ended',
        detail: { turnNumber: 2 },
        at: 222
      }
    ])
  })

  test('reset clears cached and persisted entries', async () => {
    let clearCalls = 0
    const eventLog = createEventLog({
      openDatabase: async () => ({}),
      getAll: async () => [
        {
          id: 1,
          v: 1,
          type: 'fact.hero.moved',
          detail: { from: { x: 0, y: 0 }, to: { x: 1, y: 0 } },
          at: 10
        }
      ],
      add: async () => 2,
      clear: async () => {
        clearCalls += 1
      }
    })

    await eventLog.init()
    await eventLog.reset()

    expect(clearCalls).toBe(1)
    expect(eventLog.getAll()).toEqual([])
    expect(eventLog.hasExistingSession()).toBe(false)
  })
})

const AT = 10
const MOVED = 'fact.hero.moved'
const TURN_ENDED = 'fact.turn.ended'
const aStoredFact = (id, type) => ({ id, v: 1, type, detail: {}, at: AT })
const types = (entries) => entries.map(({ type }) => type)

async function openedEventLog({ stored = [], ...options }) {
  const eventLog = createEventLog({
    now: () => AT,
    openDatabase: async () => ({}),
    getAll: async () => stored,
    ...options
  })
  await eventLog.init()
  return eventLog
}

describe('saving and loading the event log', () => {
  test('a save holds the steps still being written when it was made', async () => {
    const eventLog = await openedEventLog({ add: async () => 1 })

    eventLog.record({ type: MOVED })
    const saved = await eventLog.getAllWritten()

    expect(types(saved)).toEqual([MOVED])
  })

  test('a save does not hold steps recorded after it was asked for', async () => {
    let nextId = 0
    const eventLog = await openedEventLog({
      add: async () => {
        await new Promise(setImmediate)
        nextId += 1
        return nextId
      }
    })

    eventLog.record({ type: MOVED })
    const savedPromise = eventLog.getAllWritten()
    eventLog.record({ type: TURN_ENDED })

    expect(types(await savedPromise)).toEqual([MOVED])
  })

  test('replacing the current game waits for the steps still being written', async () => {
    const writes = []
    const eventLog = await openedEventLog({
      add: async () => {
        await new Promise(setImmediate)
        writes.push('step')
        return 1
      },
      replaceStored: async () => {
        writes.push('loaded game')
      }
    })

    eventLog.record({ type: MOVED })
    await eventLog.replaceAll([aStoredFact(1, TURN_ENDED)])

    expect(writes).toEqual(['step', 'loaded game'])
    expect(types(eventLog.getAll())).toEqual([TURN_ENDED])
  })

  test('when replacing the current game fails, the old one is kept', async () => {
    const eventLog = await openedEventLog({
      stored: [aStoredFact(1, MOVED)],
      replaceStored: () => Promise.reject(new Error('The storage is full'))
    })

    await expect(eventLog.replaceAll([aStoredFact(1, TURN_ENDED)])).rejects.toThrow(
      'The storage is full'
    )

    expect(types(eventLog.getAll())).toEqual([MOVED])
  })

  test('without a database the log says the game is not stored', async () => {
    const eventLog = await openedEventLog({
      openDatabase: () => Promise.reject(new Error('no indexeddb'))
    })

    expect(eventLog.isStored()).toBe(false)
  })
})
