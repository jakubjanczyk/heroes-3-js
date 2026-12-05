// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  confirmTileClickByDispatch,
  getArtifactEntity,
  hoverTile,
  readArtifactName
} from './adventure-map.utils.js'
import {
  answerQuestion,
  closeInteractionModal,
  expectStatusBarText,
  readMessage,
  readMessagePictures
} from './adventure-panels.utils.js'
import { castSpellFromMap } from './adventure-spells.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import {
  castSpellAt,
  LOWEST_ROLLS,
  readCombatMessages,
  startBattle,
  winBattle
} from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aHero,
  aMonster,
  anArtifact,
  anArtifactDefinition,
  aScenario,
  aSpellDefinition
} from './builders.js'
import {
  clickHeroInHeroList,
  clickHeroScreenArtifactSlot,
  clickHeroScreenBackpackFrame,
  closeHeroScreen,
  holdRightButtonOnHeroScreenArtifactSlot,
  readHeroScreenArtifacts,
  readHeroScreenBackpack,
  readHeroScreenPopup
} from './hero-screen.utils.js'
import {
  clickSpellBookControl,
  getCastSpellButton,
  openSpellBookFromMap,
  readSpellBookSpellNames
} from './spell-book.utils.js'

const HERO = 'Lord Haart'

const SCROLL_DESCRIPTION =
  'This scroll contains the [spell name] spell which is added into your spell book for as long as you carry the scroll.'

const aCombatSpell = ({ name, level = 1, schools = ['FIRE'] }) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(level)
    .withSchools(schools)
    .withCosts([5, 5, 5, 5])
    .withDamage({ base: [10, 10, 20, 30], perPower: 0 })
    .describedAs(`${name} description.`)
    .build()

const LEVEL_FIVE = 5

const spellDefinitions = {
  FLAME: aCombatSpell({ name: 'Flame' }),
  ICE: aCombatSpell({ name: 'Ice', schools: ['WATER'] }),
  DOOM: aCombatSpell({ name: 'Doom', level: LEVEL_FIVE }),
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

const TRINKET = 'TRINKET'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  artifacts: {
    SPELL_SCROLL: anArtifactDefinition()
      .withName('Spell Scroll')
      .withSlot('MISC')
      .withClass('SCROLL')
      .withDescription(SCROLL_DESCRIPTION)
      .build(),
    [TRINKET]: anArtifactDefinition().withName('Trinket').withSlot('MISC').build()
  },
  spells: spellDefinitions
}

const scrollOf = (spell) => `SPELL_SCROLL:${spell}`

const aMage = ({
  artifacts = [],
  spellBook = true,
  secondarySkills = [{ skill: 'WISDOM', level: 'BASIC' }]
} = {}) =>
  aHero()
    .withName(HERO)
    .withPrimarySkills({ power: 1, knowledge: 10 })
    .withSecondarySkills(secondarySkills)
    .withSpellBook(spellBook)
    .withArtifacts(artifacts)
    .withArmy(ARMY_THAT_WINS)

const aScrollOnTheMap = (spell) => anArtifact().withType('SPELL_SCROLL').withSpell(spell)

const aScrollScenario = ({ hero = aMage(), others = [] } = {}) =>
  aScenario()
    .withSize(9, 9)
    .withEntities(hero.at(0, 0), ...others)
    .withDefinitions(gameDefinitions)

const setupApp = (scenario, { eventLog, appConfig = {} } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0, ...appConfig },
    eventLog
  })

async function pickUpAt(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

async function readCombatSpellsInBook(user) {
  await openSpellBookFromMap(user)
  await clickSpellBookControl(user, 'Combat spells')
  return readSpellBookSpellNames()
}

async function readArtifactsOnHeroScreen(user) {
  await clickHeroInHeroList(user, HERO)
  const seen = { worn: readHeroScreenArtifacts(), backpack: readHeroScreenBackpack() }
  await closeHeroScreen(user)
  return seen
}

describe('Spell scrolls behavior', () => {
  describe('on the map', () => {
    test('given a scroll on the map then it is shown with the name Spell Scroll', async () => {
      await setupApp(aScrollScenario({ others: [aScrollOnTheMap('FLAME').at(1, 0)] }))

      expect(readArtifactName()).toBe('Spell Scroll')
    })
  })

  describe('picking up', () => {
    test('given a scroll of Flame when the hero picks it up then a message names the spell with its picture', async () => {
      await setupApp(aScrollScenario({ others: [aScrollOnTheMap('FLAME').at(1, 0)] }))

      await pickUpAt(1, 0)

      expect(readMessage()).toBe(
        'You find a spell scroll inscribed with the Flame spell. You toss it into your backpack.'
      )
      expect(readMessagePictures()).toEqual(['Flame'])
    })

    test('given a hero with nothing worn when they pick up a scroll then it is worn in the first misc slot', async () => {
      const { user } = await setupApp(
        aScrollScenario({ others: [aScrollOnTheMap('FLAME').at(1, 0)] })
      )
      await pickUpAt(1, 0)
      await closeInteractionModal(user)

      expect((await readArtifactsOnHeroScreen(user)).worn).toEqual({ 'Misc 1': 'Spell Scroll' })
    })

    test('given every misc slot taken when the hero picks up a scroll then it goes to the backpack', async () => {
      const trinkets = [TRINKET, TRINKET, TRINKET, TRINKET, TRINKET]
      const { user } = await setupApp(
        aScrollScenario({
          hero: aMage({ artifacts: trinkets }),
          others: [aScrollOnTheMap('FLAME').at(1, 0)]
        })
      )
      await pickUpAt(1, 0)
      await closeInteractionModal(user)

      expect((await readArtifactsOnHeroScreen(user)).backpack).toEqual(['Spell Scroll'])
    })

    test('given a scroll of Flame when the hero picks it up then Flame is in the spell book', async () => {
      const { user } = await setupApp(
        aScrollScenario({ others: [aScrollOnTheMap('FLAME').at(1, 0)] })
      )
      await pickUpAt(1, 0)
      await closeInteractionModal(user)

      expect(await readCombatSpellsInBook(user)).toEqual(['Flame'])
    })

    test('given a guarded scroll when the hero beats the guards then the message names the spell', async () => {
      const { user } = await setupApp(
        aScrollScenario({
          others: [
            aScrollOnTheMap('FLAME')
              .withGuards([{ creature: 'MONK', count: 1 }])
              .at(1, 0)
          ]
        }),
        { appConfig: { random: LOWEST_ROLLS, fadeOutMsByKind: { MONSTER: 0 } } }
      )
      await pickUpAt(1, 0)
      await answerQuestion(user, 'Artifact', 'Yes')
      await flushMicrotasks()

      await winBattle(user)
      await flushMicrotasks()

      expect(readMessage()).toBe(
        'You find a spell scroll inscribed with the Flame spell. You toss it into your backpack.'
      )
      expect(getArtifactEntity()).toBeNull()
    })
  })

  describe('spell book', () => {
    test('given a scroll of Flame in the backpack then Flame is not in the spell book', async () => {
      const trinkets = [TRINKET, TRINKET, TRINKET, TRINKET, TRINKET]
      const { user } = await setupApp(
        aScrollScenario({ hero: aMage({ artifacts: [...trinkets, scrollOf('FLAME')] }) })
      )

      expect(await readCombatSpellsInBook(user)).toEqual([])
    })

    test('given a worn scroll of Flame when it goes to the backpack then Flame leaves the spell book', async () => {
      const { user } = await setupApp(
        aScrollScenario({ hero: aMage({ artifacts: [scrollOf('FLAME')] }) })
      )
      await clickHeroInHeroList(user, HERO)
      await clickHeroScreenArtifactSlot(user, 'Misc 1')
      await clickHeroScreenBackpackFrame(user, 1)
      await closeHeroScreen(user)

      expect(await readCombatSpellsInBook(user)).toEqual([])
    })

    test('given a hero without Wisdom wearing a scroll of a level 5 spell then the spell is in the book', async () => {
      const { user } = await setupApp(
        aScrollScenario({
          hero: aMage({ artifacts: [scrollOf('DOOM')], secondarySkills: [] })
        })
      )

      expect(await readCombatSpellsInBook(user)).toEqual(['Doom'])
    })

    test('given a hero without a spell book wearing a scroll then Cast spell is disabled', async () => {
      await setupApp(
        aScrollScenario({ hero: aMage({ artifacts: [scrollOf('FLAME')], spellBook: false }) })
      )

      expect(getCastSpellButton().disabled).toBe(true)
    })

    test('given a hero wearing scrolls of Flame and Ice then both spells are in the book', async () => {
      const { user } = await setupApp(
        aScrollScenario({ hero: aMage({ artifacts: [scrollOf('FLAME'), scrollOf('ICE')] }) })
      )

      const spells = await readCombatSpellsInBook(user)

      expect(spells).toContain('Flame')
      expect(spells).toContain('Ice')
    })

    test('given a hero wearing a scroll of Flame when the page reloads then the scroll and Flame are still there', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aScrollScenario({ others: [aScrollOnTheMap('FLAME').at(1, 0)] })
      const first = await setupApp(scenario, { eventLog })
      await pickUpAt(1, 0)
      await closeInteractionModal(first.user)

      const { user } = await setupApp(scenario, { eventLog })

      expect(readMessage()).toBeNull()
      expect((await readArtifactsOnHeroScreen(user)).worn).toEqual({ 'Misc 1': 'Spell Scroll' })
      expect(await readCombatSpellsInBook(user)).toEqual(['Flame'])
    })
  })

  describe('hero screen', () => {
    test('given a worn scroll of Flame when the player holds the right button on it then the popup names the scroll and its spell', async () => {
      const { user } = await setupApp(
        aScrollScenario({ hero: aMage({ artifacts: [scrollOf('FLAME')] }) })
      )
      await clickHeroInHeroList(user, HERO)

      await holdRightButtonOnHeroScreenArtifactSlot(user, 'Misc 1')

      expect(readHeroScreenPopup().title).toBe('Spell Scroll')
      expect(readHeroScreenPopup().lines).toEqual([
        'This scroll contains the Flame spell which is added into your spell book for as long as you carry the scroll.'
      ])
    })
  })

  describe('casting', () => {
    test('given a hero wearing a scroll of Flame with Expert Fire Magic when they cast it in battle then it does the Expert damage', async () => {
      const fight = aScenario()
        .withSize(3)
        .withEntities(
          aMage({
            artifacts: [scrollOf('FLAME')],
            secondarySkills: [{ skill: 'FIRE_MAGIC', level: 'EXPERT' }]
          }).at(0, 0),
          aMonster().withType('PIKEMAN').withCount(50).withStacks(1).at(1, 0)
        )
        .withDefinitions(gameDefinitions)
      const { user } = await startBattle(fight)

      await castSpellAt(user, 'Flame', { row: 6, column: 15 })

      expect(readCombatMessages().at(-1)).toMatch(/^The Flame does 30 damage./)
    })

    test('given a hero wearing a scroll of Visions when they cast it on the map then a nearby monster shows its exact count', async () => {
      const skeletons = aMonster().withType('SKELETON').withCount(12).at(2, 0)
      const { user } = await setupApp(
        aScrollScenario({ hero: aMage({ artifacts: [scrollOf('VISIONS')] }), others: [skeletons] })
      )

      await castSpellFromMap(user, 'Visions')
      await hoverTile(user, 2, 0)

      expectStatusBarText('12 Skeletons')
    })
  })
})
