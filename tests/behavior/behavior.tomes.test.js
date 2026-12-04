// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { hoverTile } from './adventure-map.utils.js'
import { expectStatusBarText } from './adventure-panels.utils.js'
import { castSpellFromMap } from './adventure-spells.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { castSpellAt, readCombatMessages, startBattle } from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aHero,
  aMonster,
  anArtifactDefinition,
  aScenario,
  aSpellDefinition
} from './builders.js'
import {
  clickHeroInHeroList,
  clickHeroScreenArtifactSlot,
  clickHeroScreenBackpackFrame,
  closeHeroScreen
} from './hero-screen.utils.js'
import {
  clickSpellBookControl,
  getCastSpellButton,
  openSpellBookFromMap,
  readSpellBookSpellNames
} from './spell-book.utils.js'

const HERO = 'Lord Haart'

const AIR_TOME = 'AIR_TOME'
const FIRE_TOME = 'FIRE_TOME'

const aTome = (name, school) =>
  anArtifactDefinition().withName(name).withSlot('MISC').withSpellSchools([school]).build()

const aCombatSpell = ({ name, level = 1, schools, special = false }) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(level)
    .withSchools(schools)
    .withCosts([5, 5, 5, 5])
    .withDamage({ base: [10, 10, 20, 30], perPower: 0 })
    .withSpecial(special)
    .describedAs(`${name} description.`)
    .build()

const ABOVE_BASIC_WISDOM_LEVEL = 5

const spellDefinitions = {
  LIGHTNING: aCombatSpell({ name: 'Lightning', schools: ['AIR'] }),
  CHAIN: aCombatSpell({ name: 'Chain', level: ABOVE_BASIC_WISDOM_LEVEL, schools: ['AIR'] }),
  SPARK: aCombatSpell({ name: 'Spark', schools: ['AIR', 'FIRE'] }),
  ICE: aCombatSpell({ name: 'Ice', schools: ['WATER'] }),
  STORM: aCombatSpell({ name: 'Storm', schools: ['AIR'], special: true }),
  FLAME: aCombatSpell({ name: 'Flame', schools: ['FIRE'] }),
  VISIONS: aSpellDefinition()
    .withName('Visions')
    .withLevel(2)
    .withSchools(['AIR', 'EARTH', 'FIRE', 'WATER'])
    .withKind('adventure')
    .withCosts([4, 2, 2, 2])
    .describedAs('Visions description.')
    .withVisions({
      rangePerPower: [1, 1, 2, 3],
      minimumRange: 3,
      detailsFrom: { MONSTER: 0, HERO: 2, TOWN: 3 }
    })
    .build()
}

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  artifacts: {
    [AIR_TOME]: aTome('Tome of Air', 'AIR'),
    [FIRE_TOME]: aTome('Tome of Fire', 'FIRE')
  },
  spells: spellDefinitions
}

const aMage = ({ artifacts = [AIR_TOME], spells = [], spellBook = true } = {}) =>
  aHero()
    .withName(HERO)
    .withPrimarySkills({ power: 1, knowledge: 10 })
    .withSecondarySkills([{ skill: 'WISDOM', level: 'BASIC' }])
    .withSpellBook(spellBook)
    .withSpells(spells)
    .withArtifacts(artifacts)
    .withArmy(ARMY_THAT_WINS)

const aTomeScenario = ({ hero = aMage(), others = [] } = {}) =>
  aScenario()
    .withSize(9, 9)
    .withEntities(hero.at(0, 0), ...others)
    .withDefinitions(gameDefinitions)

const setupApp = (scenario, { eventLog } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0 },
    eventLog
  })

async function readCombatSpellsInBook(user) {
  await openSpellBookFromMap(user)
  await clickSpellBookControl(user, 'Combat spells')
  return readSpellBookSpellNames()
}

async function moveTomeToBackpack(user) {
  await clickHeroInHeroList(user, HERO)
  await clickHeroScreenArtifactSlot(user, 'Misc 1')
  await clickHeroScreenBackpackFrame(user, 1)
  await closeHeroScreen(user)
}

describe('Tomes of magic behavior', () => {
  describe('spell book', () => {
    test('given a hero wearing a Tome of Air when they open the spell book then every Air spell is there, also one above what their Wisdom allows', async () => {
      const { user } = await setupApp(aTomeScenario())

      const spells = await readCombatSpellsInBook(user)

      expect(spells).toContain('Lightning')
      expect(spells).toContain('Chain')
    })

    test('given a spell of Air and Fire when the hero wears a Tome of Fire then the spell is in the book', async () => {
      const { user } = await setupApp(aTomeScenario({ hero: aMage({ artifacts: [FIRE_TOME] }) }))

      expect(await readCombatSpellsInBook(user)).toContain('Spark')
    })

    test('given a Water spell when the hero wears a Tome of Air then the spell is not in the book', async () => {
      const { user } = await setupApp(aTomeScenario())

      expect(await readCombatSpellsInBook(user)).not.toContain('Ice')
    })

    test('given a special Air spell when the hero wears a Tome of Air then the spell is not in the book', async () => {
      const { user } = await setupApp(aTomeScenario())

      expect(await readCombatSpellsInBook(user)).not.toContain('Storm')
    })

    test('given a hero wearing a Tome of Air when the Tome goes to the backpack then its spells leave the book but a learnt one stays', async () => {
      const { user } = await setupApp(aTomeScenario({ hero: aMage({ spells: ['LIGHTNING'] }) }))

      await moveTomeToBackpack(user)

      expect(await readCombatSpellsInBook(user)).toEqual(['Lightning'])
    })

    test('given a hero without a spell book wearing a Tome then Cast spell is disabled', async () => {
      await setupApp(aTomeScenario({ hero: aMage({ spellBook: false }) }))

      expect(getCastSpellButton().disabled).toBe(true)
    })

    test('given a hero wearing a Tome of Air when the page reloads then its spells are still in the book', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aTomeScenario()
      await setupApp(scenario, { eventLog })

      const reloaded = await setupApp(scenario, { eventLog })

      expect(await readCombatSpellsInBook(reloaded.user)).toContain('Lightning')
    })
  })

  describe('casting', () => {
    test('given a hero wearing a Tome of Air who never learnt Visions when they cast it on the map then a nearby monster shows its exact count', async () => {
      const skeletons = aMonster().withType('SKELETON').withCount(12).at(2, 0)
      const { user } = await setupApp(aTomeScenario({ others: [skeletons] }))

      await castSpellFromMap(user, 'Visions')
      await hoverTile(user, 2, 0)

      expectStatusBarText('12 Skeletons')
    })

    test('given a hero wearing a Tome of Fire who never learnt Flame when they cast it in battle then it does damage', async () => {
      const fight = aScenario()
        .withSize(3)
        .withEntities(
          aMage({ artifacts: [FIRE_TOME] }).at(0, 0),
          aMonster().withType('PIKEMAN').withCount(50).withStacks(1).at(1, 0)
        )
        .withDefinitions(gameDefinitions)
      const { user } = await startBattle(fight)

      await castSpellAt(user, 'Flame', { row: 6, column: 15 })

      expect(readCombatMessages().at(-1)).toMatch(/^The Flame does 10 damage./)
    })
  })
})
