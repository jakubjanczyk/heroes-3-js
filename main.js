import { bootApp } from './app/boot-app.js'
import { getSessionDbName } from './app/session-db-name.js'
import { createEventLog } from './engine/eventlog.js'
import { createSavedGames } from './engine/saved-games.js'

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const dbName = getSessionDbName(window.location.pathname)
  await bootApp({
    busDebug: true,
    busLogger: new URLSearchParams(window.location.search).has('bus-log') ? undefined : null,
    eventLog: createEventLog({ dbName }),
    savedGames: createSavedGames({ dbName: `${dbName}-saves` })
  })
}
