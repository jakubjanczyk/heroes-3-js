// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { confirmTileClickByDispatch, expectHeroAt } from './adventure-map.utils.js'
import {
  clickAltarButton,
  closeLevelUpPopup,
  getAltarButton,
  holdRightButtonOnArtifactBesideAltar,
  holdRightButtonOnStackAtAltar,
  liftFinger,
  pickStackAtAltar,
  pressArtifactBesideAltar,
  pressStackAtAltar,
  putCreaturesOnAltar,
  putOnAltar,
  queryAltar,
  queryAltarButton,
  queryLevelUpPopup,
  readAltarTotal,
  readArtifactsBesideAltar,
  readArtifactsOnAltar,
  readCreaturesBesideAltar,
  readCreaturesOnAltar,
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
  aCreatureDefinition,
  aHero,
  aMarket,
  anArtifactDefinition,
  aScenario,
  aWarMachineDefinition,
  WALKER,
  WALKER_DEFINITION
} from './builders.js'
import { readCreatureWindowCount, readCreatureWindowTitle } from './creature-window.utils.js'
import {
  clickHeroInHeroList,
  closeHeroScreen,
  readHeroScreenArmy,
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

const aCreatureWorth = (aiValue, name) =>
  aCreatureDefinition().withName(name).withNamePlural(`${name}s`).withAiValue(aiValue).build()

const CREATURES = {
  [WALKER]: WALKER_DEFINITION,
  PEASANT: aCreatureWorth(15, 'Peasant'),
  SCOUT: aCreatureWorth(115, 'Scout'),
  GUARD: aCreatureWorth(400, 'Guard')
}

const TEN_SCOUTS = { creature: 'SCOUT', count: 10 }
const FIVE_GUARDS = { creature: 'GUARD', count: 5 }
const TWENTY_PEASANTS = { creature: 'PEASANT', count: 20 }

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
  monsters: CREATURES,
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

const anEvilVisitor = (...army) => aVisitor([]).withHeroClass('EVIL_CLASS').withArmy(army)

const aNeutralVisitor = (artifacts, ...army) =>
  aVisitor(artifacts).withHeroClass('NEUTRAL_CLASS').withArmy(army)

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

async function readHeroArmy(user) {
  await clickHeroInHeroList(user, HERO)
  const army = readHeroScreenArmy().filter(Boolean)
  await closeHeroScreen(user)
  return army
}

async function leaveAltarAndComeBack() {
  confirmTileClickByDispatch(BELOW_THE_ENTRANCE.x, BELOW_THE_ENTRANCE.y)
  await flushMicrotasks()
  confirmTileClickByDispatch(ENTRANCE.x, ENTRANCE.y)
  await flushMicrotasks()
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

    test('an evil hero gets the creatures window with their army', async () => {
      await visitAltar(anEvilVisitor(TEN_SCOUTS, null, FIVE_GUARDS))

      expect(readCreaturesBesideAltar()).toEqual(['Scouts 10', 'Guards 5'])
      expect(readCreaturesOnAltar()).toEqual([])
    })

    test("an evil hero can't switch to the artifacts", async () => {
      await visitAltar(anEvilVisitor(TEN_SCOUTS))

      expect(queryAltarButton('Artifacts')).toBeNull()
    })

    test('a neutral hero can switch from the artifacts to the creatures', async () => {
      const { user } = await visitAltar(aNeutralVisitor(['DAGGER'], TEN_SCOUTS))

      await clickAltarButton(user, 'Creatures')

      expect(readCreaturesBesideAltar()).toEqual(['Scouts 10'])
    })

    test('a neutral hero can switch back to the artifacts', async () => {
      const { user } = await visitAltar(aNeutralVisitor(['DAGGER'], TEN_SCOUTS))
      await clickAltarButton(user, 'Creatures')

      await clickAltarButton(user, 'Artifacts')

      expect(readArtifactsBesideAltar()).toEqual(['Dagger, 1000 exp'])
    })

    test("a good hero can't switch to the creatures", async () => {
      await visitAltar(aVisitor(['DAGGER']))

      expect(queryAltarButton('Creatures')).toBeNull()
    })

    test('switching gives back what was on the altar', async () => {
      const { user } = await visitAltar(aNeutralVisitor(['DAGGER'], TEN_SCOUTS, FIVE_GUARDS))
      await clickAltarButton(user, 'Creatures')
      await putCreaturesOnAltar(user, 'Scouts', 10)

      await clickAltarButton(user, 'Artifacts')
      await clickAltarButton(user, 'Creatures')

      expect(readCreaturesBesideAltar()).toEqual(['Scouts 10', 'Guards 5'])
      expect(readCreaturesOnAltar()).toEqual([])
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
      await leaveAltarAndComeBack()
      expect(readExperienceToNextLevelAtAltar()).toBe(toNextLevel)
    })
  })

  describe('placing creatures', () => {
    test('choosing a number puts that many of the stack on the altar, with their experience', async () => {
      const { user } = await visitAltar(anEvilVisitor(TEN_SCOUTS, FIVE_GUARDS))

      await putCreaturesOnAltar(user, 'Scouts', 4)

      expect(readCreaturesBesideAltar()).toEqual(['Scouts 6', 'Guards 5'])
      expect(readCreaturesOnAltar()).toEqual(['Scouts 4, 40 exp'])
    })

    test('lowering the number takes creatures back off the altar', async () => {
      const { user } = await visitAltar(anEvilVisitor(TEN_SCOUTS, FIVE_GUARDS))
      await putCreaturesOnAltar(user, 'Scouts', 4)

      await putCreaturesOnAltar(user, 'Scouts', 1)

      expect(readCreaturesBesideAltar()).toEqual(['Scouts 9', 'Guards 5'])
      expect(readCreaturesOnAltar()).toEqual(['Scouts 1, 10 exp'])
    })

    test('Max puts the whole stack on the altar', async () => {
      const { user } = await visitAltar(anEvilVisitor(TEN_SCOUTS, FIVE_GUARDS))
      await pickStackAtAltar(user, 'Scouts')

      await clickAltarButton(user, 'Max')

      expect(readCreaturesBesideAltar()).toEqual(['Guards 5'])
      expect(readCreaturesOnAltar()).toEqual(['Scouts 10, 100 exp'])
    })

    test('several stacks add up in the total', async () => {
      const { user } = await visitAltar(anEvilVisitor(TEN_SCOUTS, FIVE_GUARDS))

      await putCreaturesOnAltar(user, 'Scouts', 4)
      await putCreaturesOnAltar(user, 'Guards', 2)

      expect(readAltarTotal()).toBe('140')
    })

    test('Learning raises the total', async () => {
      const { user } = await visitAltar(
        anEvilVisitor(TEN_SCOUTS, FIVE_GUARDS).withSecondarySkills([
          { skill: 'LEARNING', level: 'BASIC' }
        ])
      )

      await putCreaturesOnAltar(user, 'Scouts', 3)
      await putCreaturesOnAltar(user, 'Guards', 1)

      expect(readAltarTotal()).toBe('84')
    })

    test("the last stack left with the hero can't go whole", async () => {
      const { user } = await visitAltar(anEvilVisitor(TEN_SCOUTS, FIVE_GUARDS))
      await putCreaturesOnAltar(user, 'Scouts', 10)
      await pickStackAtAltar(user, 'Guards')

      await clickAltarButton(user, 'Max')

      expect(readCreaturesBesideAltar()).toEqual(['Guards 1'])
    })

    test('the button for all creatures leaves one creature with the hero', async () => {
      const { user } = await visitAltar(anEvilVisitor(TEN_SCOUTS, FIVE_GUARDS))
      await putCreaturesOnAltar(user, 'Scouts', 10)

      await clickAltarButton(user, 'All creatures')

      expect(readCreaturesBesideAltar()).toEqual(['Guards 1'])
      expect(readCreaturesOnAltar()).toEqual(['Scouts 10, 100 exp', 'Guards 4, 200 exp'])
    })

    test('Sacrifice is off while the altar is empty', async () => {
      await visitAltar(anEvilVisitor(TEN_SCOUTS))

      expect(getAltarButton('Sacrifice').disabled).toBe(true)
    })

    test('Sacrifice is off with only Peasants on the altar', async () => {
      const { user } = await visitAltar(anEvilVisitor(TWENTY_PEASANTS, TEN_SCOUTS))

      await putCreaturesOnAltar(user, 'Peasants', 20)

      expect(readCreaturesOnAltar()).toEqual(['Peasants 20, 0 exp'])
      expect(getAltarButton('Sacrifice').disabled).toBe(true)
    })

    test('Peasants can go along with other creatures', async () => {
      const { user } = await visitAltar(anEvilVisitor(TWENTY_PEASANTS, TEN_SCOUTS))
      await putCreaturesOnAltar(user, 'Peasants', 20)
      await putCreaturesOnAltar(user, 'Scouts', 1)

      await clickAltarButton(user, 'Sacrifice')

      expect(readCreaturesBesideAltar()).toEqual(['Scouts 9'])
    })

    test('right-clicking a stack shows its creature window', async () => {
      const { user } = await visitAltar(anEvilVisitor(TEN_SCOUTS))

      await holdRightButtonOnStackAtAltar(user, 'Scouts')

      expect(readCreatureWindowTitle()).toBe('Scout')
      expect(readCreatureWindowCount()).toBe('10')
    })

    test('holding a finger on a stack shows its creature window', async () => {
      const { user } = await visitAltar(anEvilVisitor(TEN_SCOUTS))

      await pressStackAtAltar(user, 'Scouts')
      await waitMs(LONG_PRESS_MS)

      expect(readCreatureWindowTitle()).toBe('Scout')
      await liftFinger(user)
    })
  })

  describe('sacrificing creatures', () => {
    test('the hero loses the creatures on the altar and keeps the rest', async () => {
      const { user } = await visitAltar(anEvilVisitor(TEN_SCOUTS, FIVE_GUARDS, TWENTY_PEASANTS))
      await putCreaturesOnAltar(user, 'Scouts', 10)
      await putCreaturesOnAltar(user, 'Guards', 2)

      await clickAltarButton(user, 'Sacrifice')

      expect(readCreaturesOnAltar()).toEqual([])
      await clickAltarButton(user, 'Done')
      expect(await readHeroArmy(user)).toEqual(['Guards 3', 'Peasants 20'])
    })

    test('the hero gains the total shown', async () => {
      const { user } = await visitAltar(
        anEvilVisitor(TEN_SCOUTS)
          .withExperience(0)
          .withSecondarySkills([{ skill: 'LEARNING', level: 'BASIC' }])
      )
      await putCreaturesOnAltar(user, 'Scouts', 4)
      expect(readAltarTotal()).toBe('42')

      await clickAltarButton(user, 'Sacrifice')

      expect(readExperienceToNextLevelAtAltar()).toBe('958')
    })

    test('enough experience for a level opens the level-up window', async () => {
      const { user } = await visitAltar(
        anEvilVisitor(TEN_SCOUTS).withExperience(EXPERIENCE_FOR_LEVEL_2 - 10)
      )
      await putCreaturesOnAltar(user, 'Scouts', 1)

      await clickAltarButton(user, 'Sacrifice')

      expect(queryLevelUpPopup(HERO)).toBeTruthy()
    })

    test('a neutral hero stays on the creatures after a sacrifice', async () => {
      const { user } = await visitAltar(aNeutralVisitor(['DAGGER'], TEN_SCOUTS))
      await clickAltarButton(user, 'Creatures')
      await putCreaturesOnAltar(user, 'Scouts', 4)

      await clickAltarButton(user, 'Sacrifice')

      expect(readCreaturesBesideAltar()).toEqual(['Scouts 6'])
    })

    test('closing without sacrificing leaves the army as it was', async () => {
      const { user } = await visitAltar(anEvilVisitor(TEN_SCOUTS, FIVE_GUARDS))
      await putCreaturesOnAltar(user, 'Scouts', 10)

      await clickAltarButton(user, 'Done')

      expect(await readHeroArmy(user)).toEqual(['Scouts 10', 'Guards 5'])
    })

    test('after a reload the creatures are still gone', async () => {
      const eventLog = createMemoryEventLog()
      const hero = () => anEvilVisitor(TEN_SCOUTS, FIVE_GUARDS)
      const { user } = await visitAltar(hero(), { eventLog })
      await putCreaturesOnAltar(user, 'Scouts', 10)
      await clickAltarButton(user, 'Sacrifice')

      const reloaded = await visitAltar(hero(), { eventLog })

      expect(await readHeroArmy(reloaded.user)).toEqual(['Guards 5'])
    })

    test('after a reload the experience is kept', async () => {
      const eventLog = createMemoryEventLog()
      const hero = () => anEvilVisitor(TEN_SCOUTS).withExperience(0)
      const { user } = await visitAltar(hero(), { eventLog })
      await putCreaturesOnAltar(user, 'Scouts', 4)
      await clickAltarButton(user, 'Sacrifice')

      const reloaded = await visitAltar(hero(), { eventLog })
      await clickHeroInHeroList(reloaded.user, HERO)
      await closeHeroScreen(reloaded.user)
      await leaveAltarAndComeBack()

      expect(readExperienceToNextLevelAtAltar()).toBe('960')
    })
  })
})
