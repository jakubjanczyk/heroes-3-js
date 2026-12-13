// @vitest-environment jsdom
import { expect, test } from 'vitest'
import { gameOptions } from '../../app/heroes/creator/recipe.js'
import { readInfoBoxArmy } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario } from './builders.js'

test('the starting army keeps the custom griffin on reload', async () => {
  const scenario = aScenario()
    .withSize(8, 7)
    .withEntities(
      aHero()
        .at(4, 5)
        .withArmy([{ creature: 'GRIFFIN', count: 3 }])
    )
    .withDefinitions({ hero: readGameData('hero.json'), monsters: readGameData('monsters.json') })
  const eventLog = createMemoryEventLog()
  const start = () =>
    setupMovementBehaviorApp({
      loadGameOptions: scenario.build(),
      eventLog,
      appConfig: gameOptions({ prefix: 'Frost', health: 36, attack: 10, defense: 9 })
    })
  await start()
  expect(readInfoBoxArmy()[0]).toBe('Frost Griffins 3')
  await start()
  expect(readInfoBoxArmy()[0]).toBe('Frost Griffins 3')
})
