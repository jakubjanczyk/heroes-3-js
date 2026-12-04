// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectHeroAt,
  holdRightButtonOn,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  closeInteractionModal,
  expectStatusBarText,
  readMessage,
  readMessagePictures
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aBonusObject, aHero, aScenario, aSpellDefinition } from './builders.js'
import { clickHeroInHeroList } from './hero-screen.utils.js'
import {
  clickSpellBookControl,
  openSpellBookFromMap,
  readSpellBookSpellNames
} from './spell-book.utils.js'
import { releaseRightButton } from './town-screen.utils.js'

const INCANTATION = (spell) =>
  `You come across a small shrine attended by a group of novice acolytes.  In exchange for your protection, they agree to teach you a simple spell - ${spell}.`
const THOUGHT = (spell) =>
  `You come across a lavish shrine attended by a group of high priests.  In exchange for your protection, they agree to teach you a sophisticated spell - ${spell}.`
const NO_SPELL_BOOK = 'Unfortunately, you have no Spell Book to record the spell with.'
const NO_WISDOM =
  'Unfortunately, you do not have the wisdom to understand the spell, and are unable to learn it.'
const ALREADY_KNOWN =
  'Unfortunately, you already have knowledge of this spell, so there is nothing more for them to teach you.'

const spell = (name, level) => aSpellDefinition().withName(name).withLevel(level).build()

const spells = {
  BLESS: spell('Bless', 1),
  HASTE: spell('Haste', 1),
  BLIND: spell('Blind', 2),
  FIREBALL: spell('Fireball', 3),
  PRAYER: spell('Prayer', 4)
}

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  resources: readGameData('resources.json'),
  bonusObjects: readGameData('bonus-objects.json'),
  spells
}

const aMage = () => aHero().withSecondarySkills([]).withSpellBook(true).withSpells([]).at(2, 2)
const WISE = [{ skill: 'WISDOM', level: 'BASIC' }]

function aShrine(type, spellId) {
  const shrine = aBonusObject().withType(type).at(2, 1)
  return spellId ? shrine.withSpell(spellId) : shrine
}

// The shrine's entrance is at (2, 1) and the hero stands right below it.
function setupShrine(
  { type = 'SHRINE_OF_MAGIC_INCANTATION', spellId = 'BLESS' } = {},
  { heroes = [aMage()], random = () => 0, eventLog } = {}
) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withEntities(...heroes, aShrine(type, spellId))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { random },
    eventLog
  })
}

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

const enterEntrance = () => walkTo(2, 1)
const stepOff = () => walkTo(2, 2)

async function visitShrine(user) {
  await enterEntrance()
  await closeInteractionModal(user)
  await stepOff()
}

async function readSelectedHeroSpells(user) {
  await openSpellBookFromMap(user)
  await clickSpellBookControl(user, 'Combat spells')
  const names = readSpellBookSpellNames()
  await clickSpellBookControl(user, 'Close')
  return names
}

async function readPopupOn(user) {
  await holdRightButtonOn(user, 2, 1)
  const lines = readInfoPopupLines()
  await releaseRightButton(user)
  return lines
}

describe('Shrines of Magic', () => {
  describe('learning', () => {
    test("shows the shrine's message naming the spell, with the spell under it", async () => {
      await setupShrine()

      await enterEntrance()

      expect(readMessage()).toBe(INCANTATION('Bless'))
      expect(readMessagePictures()).toEqual(['Bless'])
    })

    test('the hero has the spell in the spell book', async () => {
      const { user } = await setupShrine()

      await visitShrine(user)

      expect(await readSelectedHeroSpells(user)).toEqual(['Bless'])
    })

    test('a hero with Basic Wisdom learns the spell of a Shrine of Magic Thought', async () => {
      const { user } = await setupShrine(
        { type: 'SHRINE_OF_MAGIC_THOUGHT', spellId: 'FIREBALL' },
        { heroes: [aMage().withSecondarySkills(WISE)] }
      )

      await enterEntrance()
      expect(readMessage()).toBe(THOUGHT('Fireball'))
      await closeInteractionModal(user)
      await stepOff()

      expect(await readSelectedHeroSpells(user)).toEqual(['Fireball'])
    })

    test('another hero of the player learns the same spell', async () => {
      const { user } = await setupShrine(
        {},
        { heroes: [aMage(), aMage().withId('hero-2').withName('Valeska').at(3, 1)] }
      )
      await visitShrine(user)
      await clickHeroInHeroList(user, 'Valeska')

      await enterEntrance()
      await closeInteractionModal(user)

      expect(await readSelectedHeroSpells(user)).toEqual(['Bless'])
    })

    test("the visit doesn't end the hero's move", async () => {
      const { user } = await setupShrine()
      await enterEntrance()
      await closeInteractionModal(user)

      await walkTo(3, 2)

      expectHeroAt(3, 2)
    })

    test('after a reload, the hero still has the spell', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupShrine({}, session)
      await visitShrine(user)

      const reloaded = await setupShrine({}, session)

      expect(await readSelectedHeroSpells(reloaded.user)).toEqual(['Bless'])
    })
  })

  describe("can't learn", () => {
    test('a hero without a spell book is told so and learns nothing', async () => {
      const { user } = await setupShrine({}, { heroes: [aMage().withSpellBook(false)] })

      await enterEntrance()

      expect(readMessage()).toBe(`${INCANTATION('Bless')} ${NO_SPELL_BOOK}`)
      expect(readMessagePictures()).toEqual([])
      await closeInteractionModal(user)
    })

    test('a hero without Wisdom is told so at a Shrine of Magic Thought', async () => {
      await setupShrine({ type: 'SHRINE_OF_MAGIC_THOUGHT', spellId: 'FIREBALL' })

      await enterEntrance()

      expect(readMessage()).toBe(`${THOUGHT('Fireball')} ${NO_WISDOM}`)
    })

    test('a hero without Wisdom learns nothing at a Shrine of Magic Thought', async () => {
      const { user } = await setupShrine({ type: 'SHRINE_OF_MAGIC_THOUGHT', spellId: 'FIREBALL' })

      await visitShrine(user)

      expect(await readSelectedHeroSpells(user)).toEqual([])
    })

    test('a hero visiting again is told they already know the spell', async () => {
      const { user } = await setupShrine()
      await visitShrine(user)

      await enterEntrance()

      expect(readMessage()).toBe(`${INCANTATION('Bless')} ${ALREADY_KNOWN}`)
    })
  })

  describe("the shrine's spell", () => {
    test('with none in the scenario, it is a spell of the shrine level', async () => {
      await setupShrine({ spellId: null }, { random: () => 0.99 })

      await enterEntrance()

      expect(readMessage()).toBe(INCANTATION('Haste'))
    })

    test('the drawn spell is kept after a reload', async () => {
      const session = { eventLog: createMemoryEventLog() }
      await setupShrine({ spellId: null }, { random: () => 0.99, ...session })

      await setupShrine({ spellId: null }, { random: () => 0, ...session })
      await enterEntrance()

      expect(readMessage()).toBe(INCANTATION('Haste'))
    })
  })

  describe('status bar and right-click popup', () => {
    test('before a visit, the status bar names only the level of the spell', async () => {
      const { user } = await setupShrine()

      await hoverTile(user, 2, 1)

      expectStatusBarText('Shrine of Magic Incantation (Learn level 1 spell)')
    })

    test('before a visit, the popup names only the level of the spell', async () => {
      const { user } = await setupShrine()

      expect(await readPopupOn(user)).toEqual([
        'Shrine of Magic Incantation',
        '(Learn level 1 spell)'
      ])
    })

    test('after a visit, the status bar says the selected hero has learned it', async () => {
      const { user } = await setupShrine()
      await visitShrine(user)

      await hoverTile(user, 2, 1)

      expectStatusBarText('Shrine of Magic Incantation (Already learned)')
    })

    test("after a visit, the popup names the spell for a hero who doesn't know it", async () => {
      const { user } = await setupShrine(
        {},
        {
          heroes: [
            aMage().withSpellBook(false),
            aMage().withId('hero-2').withName('Valeska').at(3, 1)
          ]
        }
      )
      await visitShrine(user)
      await clickHeroInHeroList(user, 'Valeska')

      expect(await readPopupOn(user)).toEqual(['Shrine of Magic Incantation', '(Learn Bless)'])
    })
  })
})
