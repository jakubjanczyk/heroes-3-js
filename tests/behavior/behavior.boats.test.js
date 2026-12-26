// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmMove,
  expectBoatAt,
  expectHeroAt,
  expectNoPreview,
  getBoatEntity,
  getHeroEntity,
  readOwnerFlags
} from './adventure-map.utils.js'
import { answerMessage, endTurns, expectMovementPoints } from './adventure-panels.utils.js'
import { castSpellFromMap } from './adventure-spells.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import {
  aBoat,
  aHero,
  aMonster,
  anEvent,
  aResource,
  aScenario,
  aSpellDefinition
} from './builders.js'
import { clickHeroInHeroList, clickHeroScreenDismissButton } from './hero-screen.utils.js'
import { readSpellBookMessage } from './spell-book.utils.js'
import { GRASS, WATER } from './terrain-codes.js'

const HERO = 'Christian'
const OTHER_HERO = 'Edric'

const anAdventureSpell = (name) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(5)
    .withSchools(['AIR'])
    .withKind('adventure')
    .withCosts([20, 20, 20, 20])
    .describedAs(`${name} description.`)

const movementPoints = [300, 300, 300, 300]

const spells = {
  FLY: anAdventureSpell('Fly')
    .withFly({ penalty: [40, 40, 20, 0] })
    .build(),
  DIMENSION_DOOR: anAdventureSpell('Dimension Door')
    .withDimensionDoor({ castsPerDay: [1, 1, 1, 1], movementPoints, range: { x: 9, y: 8 } })
    .build(),
  TOWN_PORTAL: anAdventureSpell('Town Portal')
    .withTownPortal({ choosesTown: [false, false, false, false], movementPoints })
    .build()
}

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  spells
}

const TERRAIN_BY_LETTER = { g: GRASS, w: WATER }

const aChristian = () => aHero().withName(HERO)
const anEdric = () => aHero().withId('hero-2').withName(OTHER_HERO)

const aShoreScenario = ({ rows = ['gwwg'], hero = aChristian(), others = [] } = {}) =>
  aScenario()
    .withSize(rows[0].length, rows.length)
    .withTiles(rows.flatMap((row) => [...row].map((letter) => TERRAIN_BY_LETTER[letter])))
    .withEntities(hero, aBoat().at(1, 0), ...others)
    .withDefinitions(gameDefinitions)

const setupApp = (scenario, { eventLog } = {}) =>
  setupMovementBehaviorApp({ loadGameOptions: scenario.build(), eventLog })

async function setupHeroAtSea(scenario = aShoreScenario(), options) {
  const app = await setupApp(scenario, options)
  await confirmMove(app.user, 1, 0)
  await endTurns(app.user, 1)
  return app
}

describe('boats behavior', () => {
  test('given a boat next to the hero when they board it then they have no movement points left', async () => {
    const { user } = await setupApp(aShoreScenario())

    await confirmMove(user, 1, 0)

    expectHeroAt(1, 0)
    expectMovementPoints(0)
  })

  test('given a hero who boarded a boat yesterday when they go to another water tile then they sail there in the boat', async () => {
    const { user } = await setupHeroAtSea()

    await confirmMove(user, 2, 0)

    expectHeroAt(2, 0)
    expectBoatAt(2, 0)
  })

  test('given a hero in a boat then the boat flies their flag and the hero is not drawn', async () => {
    await loadAppStyles()
    await setupHeroAtSea()

    expect(readOwnerFlags(getBoatEntity())).toEqual(['Red player flag'])
    expect(window.getComputedStyle(getHeroEntity()).visibility).toBe('hidden')
  })

  test('given a hero who landed then they are drawn again and the boat flies no flag', async () => {
    await loadAppStyles()
    const { user } = await setupHeroAtSea(aShoreScenario({ rows: ['gwg'] }))

    await confirmMove(user, 2, 0)

    expect(window.getComputedStyle(getHeroEntity()).visibility).toBe('visible')
    expect(readOwnerFlags(getBoatEntity())).toEqual([])
  })

  test('given a hero at sea when they land on a clear shore tile then they have no movement points left', async () => {
    const { user } = await setupHeroAtSea(aShoreScenario({ rows: ['gwg'] }))

    await confirmMove(user, 2, 0)

    expectHeroAt(2, 0)
    expectMovementPoints(0)
  })

  test('given a hero who landed when another hero goes to the boat they left then that hero boards it', async () => {
    const { user } = await setupHeroAtSea(
      aShoreScenario({ rows: ['gwg', 'gwg'], others: [anEdric().at(0, 1)] })
    )
    await confirmMove(user, 2, 0)
    await clickHeroInHeroList(user, OTHER_HERO)

    await confirmMove(user, 1, 0)

    expectHeroAt(1, 0, 'hero-2')
  })

  test.each([
    { what: 'a resource pile on the shore', rows: ['gwg'], other: aResource() },
    { what: 'a monster on the shore', rows: ['gwg'], other: aMonster() },
    { what: 'an unused event on the shore', rows: ['gwg'], other: anEvent() },
    { what: 'an empty boat', rows: ['gww'], other: aBoat().withId('boat-2') }
  ])('given $what when a hero at sea is sent there then there is no route', async ({
    rows,
    other
  }) => {
    const { user } = await setupHeroAtSea(aShoreScenario({ rows, others: [other.at(2, 0)] }))

    await clickTile(user, 2, 0)

    expectNoPreview()
  })

  test('given a hero at sea when the page reloads then they sail on in the boat', async () => {
    const eventLog = createMemoryEventLog()
    await setupHeroAtSea(aShoreScenario(), { eventLog })

    const { user } = await setupApp(aShoreScenario(), { eventLog })
    await confirmMove(user, 2, 0)

    expectHeroAt(2, 0)
    expectBoatAt(2, 0)
  })

  test('given a hero at sea when they are dismissed then their boat is gone', async () => {
    const { user } = await setupHeroAtSea(
      aShoreScenario({ rows: ['gwwg'], others: [anEdric().at(3, 0)] })
    )
    await clickHeroInHeroList(user, HERO)
    await clickHeroScreenDismissButton(user)

    await answerMessage(user, 'Yes')

    expect(getBoatEntity()).toBeNull()
  })

  test.each([
    'Fly',
    'Dimension Door',
    'Town Portal'
  ])('given a hero at sea when they click %s in the spell book then it only shows its description', async (spellName) => {
    const { user } = await setupHeroAtSea(
      aShoreScenario({
        hero: aChristian()
          .withPrimarySkills({ knowledge: 10 })
          .withSpellBook(true)
          .withSpells(Object.keys(spells))
      })
    )

    await castSpellFromMap(user, spellName)

    expect(readSpellBookMessage()).toEqual([spellName, `${spellName} description.`])
  })
})
