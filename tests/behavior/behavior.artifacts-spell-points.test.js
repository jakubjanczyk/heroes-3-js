// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import { endTurns } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aHero, anArtifact, anArtifactDefinition, aScenario } from './builders.js'
import { clickHeroInHeroList, closeHeroScreen, readHeroScreenBox } from './hero-screen.utils.js'

const definitionWith = (name, spellPointsBackADay, slot = 'MISC') => ({
  ...anArtifactDefinition().withName(name).withSlot(slot).build(),
  spellPointsBackADay
})

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  artifacts: {
    TOME: anArtifactDefinition()
      .withName('Tome')
      .withSlot('MISC')
      .withPrimarySkills({ knowledge: 2 })
      .build(),
    ONE_BACK: definitionWith('One Back', 1),
    TWO_BACK: definitionWith('Two Back', 2),
    THREE_BACK: definitionWith('Three Back', 3),
    ONE_BACK_ON_THE_NECK: definitionWith('One Back On The Neck', 1, 'NECK'),
    PENDANT: anArtifactDefinition().withName('Pendant').withSlot('NECK').build()
  }
}

const HERO = 'Christian'

const aSpellHero = (artifacts = []) =>
  aHero().withName(HERO).withSecondarySkills([]).withArtifacts(artifacts)

const aSpellScenario = (hero) =>
  aScenario()
    .withSize(8, 4)
    .withEntities(hero.at(3, 3), anArtifact().withType('TOME').at(4, 3))
    .withDefinitions(gameDefinitions)

async function setupApp(hero, { eventLog } = {}) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aSpellScenario(hero).build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })
  confirmTileClickByDispatch(4, 3)
  await flushMicrotasks()
  return app
}

async function readHeroScreenSpellPoints(user) {
  await clickHeroInHeroList(user, HERO)
  await clickHeroInHeroList(user, HERO)
  const spellPoints = readHeroScreenBox('Spell Points')
  await closeHeroScreen(user)
  return spellPoints
}

describe('spell points back from artifacts', () => {
  test('given a hero under their maximum wearing an artifact giving 1 a day when the next day starts then they get 2 back', async () => {
    const { user } = await setupApp(aSpellHero(['ONE_BACK']))

    await endTurns(user, 1)

    expect(await readHeroScreenSpellPoints(user)).toBe('Spell Points 12/30')
  })

  test('given a hero with Expert Mysticism wearing an artifact giving 3 a day when the next day starts then they get 7 back', async () => {
    const { user } = await setupApp(
      aSpellHero(['THREE_BACK']).withSecondarySkills([{ skill: 'MYSTICISM', level: 'EXPERT' }])
    )

    await endTurns(user, 1)

    expect(await readHeroScreenSpellPoints(user)).toBe('Spell Points 17/30')
  })

  test('given a hero wearing three different artifacts giving 1, 2 and 3 a day when the next day starts then they get 7 back', async () => {
    const { user } = await setupApp(aSpellHero(['ONE_BACK', 'TWO_BACK', 'THREE_BACK']))

    await endTurns(user, 1)

    expect(await readHeroScreenSpellPoints(user)).toBe('Spell Points 17/30')
  })

  test('given a hero wearing the same artifact giving 1 a day twice when the next day starts then it counts once', async () => {
    const { user } = await setupApp(aSpellHero(['ONE_BACK', 'ONE_BACK']))

    await endTurns(user, 1)

    expect(await readHeroScreenSpellPoints(user)).toBe('Spell Points 12/30')
  })

  test('given the artifact giving 1 a day is in the backpack when the next day starts then the hero gets 1 back', async () => {
    const { user } = await setupApp(aSpellHero(['PENDANT', 'ONE_BACK_ON_THE_NECK']))

    await endTurns(user, 1)

    expect(await readHeroScreenSpellPoints(user)).toBe('Spell Points 11/30')
  })

  test('given a hero 2 short of their maximum wearing an artifact giving 2 a day when the next day starts then they are at their maximum', async () => {
    const { user } = await setupApp(aSpellHero(['TWO_BACK']))
    await endTurns(user, 6)

    await endTurns(user, 1)

    expect(await readHeroScreenSpellPoints(user)).toBe('Spell Points 30/30')
  })

  test('given a hero got spell points back from an artifact when the page reloads then the hero screen still shows them', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupApp(aSpellHero(['ONE_BACK']), { eventLog })
    await endTurns(user, 1)

    const reloaded = await setupMovementBehaviorApp({
      loadGameOptions: aSpellScenario(aSpellHero(['ONE_BACK'])).build(),
      appConfig: { interactionModalTransitionMs: 0 },
      eventLog
    })

    expect(await readHeroScreenSpellPoints(reloaded.user)).toBe('Spell Points 12/30')
  })
})
