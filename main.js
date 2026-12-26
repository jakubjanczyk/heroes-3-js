import { bootApp } from './app/boot-app.js'
import { getSessionDbName } from './app/session-db-name.js'
import { createEventLog } from './engine/eventlog.js'

async function start() {
  const dbName = getSessionDbName(window.location.pathname)
  const query = new URLSearchParams(window.location.search)
  const text = query.get('griffin')
  let options = { dbName }
  if (text !== null) {
    try {
      const { customGame } = await import('./app/heroes/creator/play.js')
      options = await customGame(text, dbName)
    } catch (error) {
      const message = document.createElement('p')
      message.textContent = error.message
      const link = document.createElement('a')
      link.href = './app/heroes/creator/'
      link.textContent = 'Open Griffin Studio'
      document.body.replaceChildren(message, link)
      return
    }
  }
  if (query.has('castle-test')) {
    const { castleTestConfig } = await import('./app/heroes/castle-test.js')
    options.dbName += '/castle-test'
    options.config = { ...options.config, ...castleTestConfig }
  }
  try {
    await bootApp({
      busDebug: true,
      busLogger: query.has('bus-log') ? undefined : null,
      config: options.config,
      eventLog: createEventLog({ dbName: options.dbName })
    })
  } finally {
    document.getElementById('griffin-loading')?.remove()
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') await start()
