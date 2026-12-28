// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { confirmTileClickByDispatch, expectHeroAt } from './adventure-map.utils.js'
import {
  clickAltarButton,
  closeLevelUpPopup,
  getAltarButton,
  holdRightButtonOnArtifactBesideAltar,
  liftFinger,
  pressArtifactBesideAltar,
  putOnAltar,
  queryAltar,
  queryLevelUpPopup,
  readAltarTotal,
  readArtifactsBesideAltar,
  readArtifactsOnAltar,
  readExperienceToNextLevelAtAltar,
  readMessage,
  takeOffAltar
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  pressKey,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  aHero,
  aMarket,
  anArtifactDefinition,
  aScenario,
  aWarMachineDefinition
} from './builders.js'
import {
  clickHeroInHeroList,
  closeHeroScreen,
  readHeroScreenArtifacts,
  readHeroScreenBackpack,
  readHeroScreenPopup
} from './hero-screen.utils.js'

const anArtifactOf = (artifactClass, name, slot) =>
  anArtifactDefinition().withName(name).withSlot(slot).withClass(artifactClass)

const ARTIFACTS = {
  DAGGER: anArtifactOf('TREASURE', 'Dagger', 'WEAPON')
    .withDescription('A dagger, small but sharp.')
    .build(),
  COPPER_RING: anArtifactOf('TREASURE', 'Copper Ring', 'RING').build(),
  HELM: anArtifactOf('MINOR', 'Helm', 'HELMET').build(),
  CLOAK: anArtifactOf('MAJOR', 'Cloak', 'CAPE').build(),
  RELIC_BOOTS: anArtifactOf('RELIC', 'Relic Boots', 'FEET').build(),
  ONE_RING: anArtifactOf('RELIC', 'One Ring', 'RING').withParts(['COPPER_RING', 'DAGGER']).build(),
  SPELL_SCROLL: anArtifactOf('SCROLL', 'Spell Scroll', 'MISC').build(),
  BALLISTA: aWarMachineDefinition().withName('Ballista').build()
}

const SCROLL = 'SPELL_SCROLL:BLESS'

const heroClasses = readGameData('hero-classes.json')
const aClassOf = (town) => ({ ...heroClasses.KNIGHT, town })

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: {
    KNIGHT: aClassOf('GOOD_TOWN'),
    EVIL_CLASS: aClassOf('EVIL_TOWN'),
    NEUTRAL_CLASS: aClassOf('NEUTRAL_TOWN'),
    LEARNER: { ...aClassOf('GOOD_TOWN'), secondarySkillWeights: { LEARNING: 1 } }
  },
  secondarySkills: readGameData('secondary-skills.json'),
  resources: readGameData('resources.json'),
  factions: {
    GOOD_TOWN: { alignment: 'good' },
    EVIL_TOWN: { alignment: 'evil' },
    NEUTRAL_TOWN: { alignment: 'neutral' }
  },
  artifacts: ARTIFACTS,
  markets: {
    ALTAR: { name: 'Altar of Sacrifice', footprint: [{ x: -1, y: 0 }], sacrifices: true }
  }
}

const HERO = 'Sir Christian'
const ENTRANCE = { x: 2, y: 5 }
const BELOW_THE_ENTRANCE = { x: 2, y: 6 }
const ALTAR_CAPACITY = 22
const LONG_PRESS_MS = 600
const YOU_CANNOT_SACRIFICE_THAT = 'You cannot sacrifice that'
const EXPERIENCE_FOR_LEVEL_2 = 1000
const HIGH_LEVEL_EXPERIENCE = 20600
const JUST_BEFORE_THE_NEXT_LEVEL = { experience: 14600, toNextLevel: '100' }

function aVisitor(artifacts) {
  return aHero()
    .withName(HERO)
    .withExperience(HIGH_LEVEL_EXPERIENCE)
    .withArtifacts(artifacts)
    .at(BELOW_THE_ENTRANCE.x, BELOW_THE_ENTRANCE.y)
}

async function visitAltar(hero, { eventLog } = {}) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(16, 7)
      .withEntities(hero, aMarket().withType('ALTAR').at(ENTRANCE.x, ENTRANCE.y))
      .withDefinitions(gameDefinitions)
      .build(),
    appConfig: { interactionModalTransitionMs: 0, random: () => 0 },
    eventLog
  })
  confirmTileClickByDispatch(ENTRANCE.x, ENTRANCE.y)
  await flushMicrotasks()
  return app
}

async function readHeroArtifacts(user) {
  await clickHeroInHeroList(user, HERO)
  const artifacts = { worn: readHeroScreenArtifacts(), backpack: readHeroScreenBackpack() }
  await closeHeroScreen(user)
  return artifacts
}

describe('altar of sacrifice behavior', () => {
  describe('visiting', () => {
    test('a good hero gets the window with their worn and backpack artifacts', async () => {
      await visitAltar(aVisitor(['DAGGER', 'DAGGER', 'HELM']))

      expect(readArtifactsBesideAltar()).toEqual([
        'Helm, 1500 exp',
        'Dagger, 1000 exp',
        'Dagger, 1000 exp'
      ])
      expect(readArtifactsOnAltar()).toEqual([])
    })

    test('a neutral hero gets the artifacts window too', async () => {
      await visitAltar(aVisitor(['DAGGER']).withHeroClass('NEUTRAL_CLASS'))

      expect(readArtifactsBesideAltar()).toEqual(['Dagger, 1000 exp'])
    })

    test('an evil hero gets no artifacts window', async () => {
      await visitAltar(aVisitor(['DAGGER']).withHeroClass('EVIL_CLASS'))

      expectHeroAt(ENTRANCE.x, ENTRANCE.y)
      expect(queryAltar()).toBeNull()
    })

    test("war machines aren't listed", async () => {
      await visitAltar(aVisitor(['BALLISTA', 'DAGGER']))

      expect(readArtifactsBesideAltar()).toEqual(['Dagger, 1000 exp'])
    })

    test('Done closes the window, with the hero on the entrance', async () => {
      const { user } = await visitAltar(aVisitor(['DAGGER']))

      await clickAltarButton(user, 'Done')

      expect(queryAltar()).toBeNull()
      expectHeroAt(ENTRANCE.x, ENTRANCE.y)
    })

    test('Escape closes the window', async () => {
      const { user } = await visitAltar(aVisitor(['DAGGER']))
      await putOnAltar(user, 'Dagger')

      await pressKey(user, '{Escape}')

      expect(queryAltar()).toBeNull()
    })
  })

  describe('experience shown', () => {
    test('a treasure, minor, major and relic artifact show 1000, 1500, 3000 and 6000', async () => {
      await visitAltar(aVisitor(['DAGGER', 'HELM', 'CLOAK', 'RELIC_BOOTS']))

      expect(readArtifactsBesideAltar()).toEqual([
        'Helm, 1500 exp',
        'Cloak, 3000 exp',
        'Dagger, 1000 exp',
        'Relic Boots, 6000 exp'
      ])
    })

    test('a hero with Basic Learning sees 5% more on each artifact', async () => {
      await visitAltar(
        aVisitor(['DAGGER', 'HELM']).withSecondarySkills([{ skill: 'LEARNING', level: 'BASIC' }])
      )

      expect(readArtifactsBesideAltar()).toEqual(['Helm, 1575 exp', 'Dagger, 1050 exp'])
    })

    test('a combination artifact counts as one relic', async () => {
      await visitAltar(aVisitor(['ONE_RING']))

      expect(readArtifactsBesideAltar()).toEqual(['One Ring, 6000 exp'])
    })

    test('the window shows the experience the hero needs for the next level', async () => {
      const { experience, toNextLevel } = JUST_BEFORE_THE_NEXT_LEVEL

      await visitAltar(aVisitor(['DAGGER']).withExperience(experience))

      expect(readExperienceToNextLevelAtAltar()).toBe(toNextLevel)
    })
  })

  describe('placing artifacts', () => {
    test('clicking an artifact moves it to the altar and adds its experience to the total', async () => {
      const { user } = await visitAltar(aVisitor(['DAGGER', 'HELM', 'CLOAK']))

      await putOnAltar(user, 'Dagger')
      await putOnAltar(user, 'Helm')

      expect(readArtifactsBesideAltar()).toEqual(['Cloak, 3000 exp'])
      expect(readArtifactsOnAltar()).toEqual(['Dagger, 1000 exp', 'Helm, 1500 exp'])
      expect(readAltarTotal()).toBe('2500')
    })

    test('clicking an artifact on the altar gives it back and lowers the total', async () => {
      const { user } = await visitAltar(aVisitor(['DAGGER', 'HELM']))
      await putOnAltar(user, 'Dagger')
      await putOnAltar(user, 'Helm')

      await takeOffAltar(user, 'Dagger')

      expect(readArtifactsBesideAltar()).toEqual(['Dagger, 1000 exp'])
      expect(readArtifactsOnAltar()).toEqual(['Helm, 1500 exp'])
      expect(readAltarTotal()).toBe('1500')
    })

    test('the button for all artifacts places the worn ones and the backpack', async () => {
      const { user } = await visitAltar(aVisitor(['DAGGER', 'DAGGER', 'HELM']))

      await clickAltarButton(user, 'All artifacts')

      expect(readArtifactsBesideAltar()).toEqual([])
      expect(readAltarTotal()).toBe('3500')
    })

    test('the backpack button leaves the worn artifacts with the hero', async () => {
      const { user } = await visitAltar(aVisitor(['HELM', 'DAGGER', 'DAGGER']))

      await clickAltarButton(user, 'Backpack')

      expect(readArtifactsBesideAltar()).toEqual(['Helm, 1500 exp', 'Dagger, 1000 exp'])
      expect(readArtifactsOnAltar()).toEqual(['Dagger, 1000 exp'])
    })

    test('clicking a spell scroll says it cannot be sacrificed', async () => {
      const { user } = await visitAltar(aVisitor([SCROLL]))

      await putOnAltar(user, 'Spell Scroll')

      expect(readMessage()).toBe(YOU_CANNOT_SACRIFICE_THAT)
      expect(readArtifactsOnAltar()).toEqual([])
    })

    test('the button for all artifacts leaves spell scrolls with the hero', async () => {
      const { user } = await visitAltar(aVisitor([SCROLL, 'DAGGER']))

      await clickAltarButton(user, 'All artifacts')

      expect(readArtifactsBesideAltar()).toEqual(['Spell Scroll'])
      expect(readArtifactsOnAltar()).toEqual(['Dagger, 1000 exp'])
    })

    test('with 22 artifacts on the altar, one more stays with the hero', async () => {
      const { user } = await visitAltar(aVisitor(new Array(ALTAR_CAPACITY + 1).fill('DAGGER')))
      await clickAltarButton(user, 'All artifacts')

      await putOnAltar(user, 'Dagger')

      expect(readArtifactsBesideAltar()).toEqual(['Dagger, 1000 exp'])
      expect(readAltarTotal()).toBe('22000')
    })

    test('Sacrifice is off while the altar is empty', async () => {
      await visitAltar(aVisitor(['DAGGER']))

      expect(getAltarButton('Sacrifice').disabled).toBe(true)
    })

    test('right-clicking an artifact shows its description', async () => {
      const { user } = await visitAltar(aVisitor(['DAGGER']))

      await holdRightButtonOnArtifactBesideAltar(user, 'Dagger')

      expect(readHeroScreenPopup()).toEqual({
        title: 'Dagger',
        lines: ['A dagger, small but sharp.']
      })
    })

    test('holding a finger on an artifact shows its description and leaves it with the hero', async () => {
      const { user } = await visitAltar(aVisitor(['DAGGER']))

      await pressArtifactBesideAltar(user, 'Dagger')
      await waitMs(LONG_PRESS_MS)
      const popup = readHeroScreenPopup()
      await liftFinger(user)

      expect(popup.lines).toEqual(['A dagger, small but sharp.'])
      expect(readArtifactsBesideAltar()).toEqual(['Dagger, 1000 exp'])
    })
  })

  describe('sacrificing', () => {
    test('the hero loses the artifacts on the altar and keeps the others', async () => {
      const { user } = await visitAltar(
        aVisitor(['DAGGER', 'HELM', 'HELM', 'CLOAK', 'CLOAK', 'DAGGER'])
      )
      await clickAltarButton(user, 'Backpack')
      await takeOffAltar(user, 'Cloak')
      await putOnAltar(user, 'Dagger')

      await clickAltarButton(user, 'Sacrifice')

      expect(readArtifactsOnAltar()).toEqual([])
      await clickAltarButton(user, 'Done')
      expect(await readHeroArtifacts(user)).toEqual({
        worn: { Helmet: 'Helm', Cape: 'Cloak' },
        backpack: ['Cloak']
      })
    })

    test('the hero gains the total shown', async () => {
      const { user } = await visitAltar(
        aVisitor(['DAGGER'])
          .withExperience(0)
          .withSecondarySkills([{ skill: 'LEARNING', level: 'BASIC' }])
      )
      await putOnAltar(user, 'Dagger')
      expect(readAltarTotal()).toBe('1050')

      await clickAltarButton(user, 'Sacrifice')
      await closeLevelUpPopup(user, HERO)

      expect(readExperienceToNextLevelAtAltar()).toBe('950')
    })

    test('enough experience for a level opens the level-up window', async () => {
      const { user } = await visitAltar(aVisitor(['DAGGER']).withExperience(0))
      await putOnAltar(user, 'Dagger')

      await clickAltarButton(user, 'Sacrifice')

      expect(queryLevelUpPopup(HERO)).toBeTruthy()
    })

    test('Enter on the level-up window leaves the altar open', async () => {
      const { user } = await visitAltar(aVisitor(['DAGGER']).withExperience(0))
      await putOnAltar(user, 'Dagger')
      await clickAltarButton(user, 'Sacrifice')

      await pressKey(user, '{Enter}')

      expect(queryAltar()).toBeTruthy()
    })

    test('learning Learning on the level-up raises what the other artifacts give', async () => {
      const { user } = await visitAltar(
        aVisitor(['DAGGER', 'HELM'])
          .withHeroClass('LEARNER')
          .withExperience(EXPERIENCE_FOR_LEVEL_2 - 1)
      )
      await putOnAltar(user, 'Dagger')
      await clickAltarButton(user, 'Sacrifice')

      await closeLevelUpPopup(user, HERO)

      expect(readArtifactsBesideAltar()).toEqual(['Helm, 1575 exp'])
    })

    test('sacrificing a worn combination artifact frees the slots its parts took', async () => {
      const { user } = await visitAltar(aVisitor(['ONE_RING']))
      await putOnAltar(user, 'One Ring')

      await clickAltarButton(user, 'Sacrifice')
      await clickAltarButton(user, 'Done')

      expect((await readHeroArtifacts(user)).worn).toEqual({})
    })

    test('closing the window without sacrificing leaves every artifact where it was', async () => {
      const { user } = await visitAltar(aVisitor(['DAGGER', 'DAGGER']))
      await clickAltarButton(user, 'All artifacts')

      await clickAltarButton(user, 'Done')

      expect(await readHeroArtifacts(user)).toEqual({
        worn: { Weapon: 'Dagger' },
        backpack: ['Dagger']
      })
    })

    test('after a reload the artifacts are still gone and the experience is kept', async () => {
      const eventLog = createMemoryEventLog()
      const hero = () => aVisitor(['DAGGER', 'HELM'])
      const { user } = await visitAltar(hero(), { eventLog })
      await putOnAltar(user, 'Dagger')
      await clickAltarButton(user, 'Sacrifice')
      const toNextLevel = readExperienceToNextLevelAtAltar()

      const reloaded = await visitAltar(hero(), { eventLog })

      expect(queryAltar()).toBeNull()
      expect((await readHeroArtifacts(reloaded.user)).worn).toEqual({ Helmet: 'Helm' })
      confirmTileClickByDispatch(BELOW_THE_ENTRANCE.x, BELOW_THE_ENTRANCE.y)
      await flushMicrotasks()
      confirmTileClickByDispatch(ENTRANCE.x, ENTRANCE.y)
      await flushMicrotasks()
      expect(readExperienceToNextLevelAtAltar()).toBe(toNextLevel)
    })
  })
})
