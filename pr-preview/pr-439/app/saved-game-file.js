const FORMAT = 'heroes-3-js-saved-game'
const VERSION = 1
const NAME_LENGTH_MAX = 30
const LATEST_TIME_MS = 8.64e15
const NOT_IN_FILE_NAMES = /[/\\:*?"<>|]/g

const isText = (value) => typeof value === 'string'
const isName = (value) =>
  isText(value) && value.trim() !== '' && value.trim().length <= NAME_LENGTH_MAX
const isTurnNumber = (value) => Number.isSafeInteger(value) && value >= 1
const isTime = (value) => Number.isFinite(value) && Math.abs(value) <= LATEST_TIME_MS
// A replay emits whatever type an entry has, so a command in a file would run.
const isFact = (entry) => isText(entry?.type) && entry.type.startsWith('fact.')

export function savedGameFileName(name) {
  return `${name.replace(NOT_IN_FILE_NAMES, '_')}.json`
}

export function savedGameToText({ name, scenarioName, turnNumber, savedAt, facts }) {
  return JSON.stringify({
    format: FORMAT,
    version: VERSION,
    name,
    scenarioName,
    turnNumber,
    savedAt,
    facts
  })
}

export function savedGameFromText(text) {
  const { format, version, name, scenarioName, turnNumber, savedAt, facts } = JSON.parse(text) ?? {}
  const isSavedGame =
    format === FORMAT &&
    version === VERSION &&
    isName(name) &&
    isText(scenarioName) &&
    isTurnNumber(turnNumber) &&
    isTime(savedAt) &&
    Array.isArray(facts) &&
    facts.every(isFact)
  if (!isSavedGame) {
    throw new Error('The file is not a saved game')
  }
  return {
    name: name.trim(),
    scenarioName,
    turnNumber,
    savedAt,
    facts: facts.map((fact, index) => ({ ...fact, id: index + 1 }))
  }
}
