import { dbGet, dbGetAll, dbWriteTogether, openDb } from './db.js'

const DEFAULT_DB_NAME = 'heroes-3-js-saves'
const DB_VERSION = 1
const GAMES_STORE = 'games'
// Apart from the games themselves, so listing them doesn't read every step of every game.
const FACTS_STORE = 'facts'

export function savedGameKey(name) {
  return name.trim().toLowerCase()
}

export function createSavedGames({ dbName = DEFAULT_DB_NAME, now = () => Date.now() } = {}) {
  let db = null

  async function openedDb() {
    db ??= await openDb({
      name: dbName,
      version: DB_VERSION,
      onUpgrade: (database) => {
        database.createObjectStore(GAMES_STORE, { keyPath: 'key' })
        database.createObjectStore(FACTS_STORE)
      }
    })
    return db
  }

  async function list() {
    return dbGetAll(await openedDb(), GAMES_STORE)
  }

  async function read(name) {
    const facts = await dbGet(await openedDb(), FACTS_STORE, savedGameKey(name))
    if (!facts) {
      throw new Error(`No game is saved as "${name}"`)
    }
    return facts
  }

  async function save({ facts, ...game }) {
    const key = savedGameKey(game.name)
    await dbWriteTogether(await openedDb(), [GAMES_STORE, FACTS_STORE], (transaction) => {
      transaction.objectStore(GAMES_STORE).put({ ...game, key, savedAt: now() })
      transaction.objectStore(FACTS_STORE).put(facts, key)
    })
  }

  async function remove(name) {
    const key = savedGameKey(name)
    await dbWriteTogether(await openedDb(), [GAMES_STORE, FACTS_STORE], (transaction) => {
      transaction.objectStore(GAMES_STORE).delete(key)
      transaction.objectStore(FACTS_STORE).delete(key)
    })
  }

  return { list, read, remove, save }
}
