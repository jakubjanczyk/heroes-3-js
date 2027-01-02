// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  attackMonsterAt,
  confirmTileClickByDispatch,
  expectHeroAt,
  getBonusObjectEntity,
  holdRightButtonOn,
  hoverTile,
  readBonusObjectName,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  answerMessage,
  closeInteractionModal,
  expectResourceTotal,
  expectStatusBarText,
  getHeroInfoBox,
  getInteractionModal,
  queryLevelUpPopup,
  readMessage,
  readMessagePictures,
  readMessageRewards,
  readMessageTitle,
  readMoraleAndLuck,
  readPrimarySkills
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { LOWEST_ROLLS, queryBattleScreen, winBattle } from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aBonusObject,
  aHero,
  aMonster,
  anArtifactDefinition,
  aScenario
} from './builders.js'
import {
  killAMonkAndRetreat,
  MARKSMEN,
  NINE_MONKS,
  readGuardStacks,
  SURVIVING_MONKS
} from './guards.utils.js'
import {
  clickHeroInHeroList,
  closeHeroScreen,
  getHeroScreen,
  holdRightButtonOnHeroScreenBox,
  readHeroScreenArmy,
  readHeroScreenArtifacts,
  readHeroScreenBox,
  readHeroScreenPrimarySkills,
  readHeroScreenSecondarySkills
} from './hero-screen.utils.js'
import {
  clickSpellBookControl,
  openSpellBookFromMap,
  readSpellBookSpellNames
} from './spell-book.utils.js'
import { releaseRightButton } from './town-screen.utils.js'

const LEARNING_STONE_GIVES =
  'A smooth stone on the face of this pillar begins to swirl as you approach. Looking into it, you are amazed to see answers to questions you have pondered for years. The stone suddenly goes still, but you realize you have learned much.'
const MERCENARY_CAMP_GIVES =
  "You've come upon a camp of mercenaries practicing their combat tactics. They welcome you and your troops and invite you to train with them."
const MERCENARY_CAMP_VISITED =
  'You\'ve come upon a camp of mercenaries practicing their combat tactics. "You\'re too advanced for us," the mercenary captain says. "We can teach you nothing more."'
const MARLETTO_TOWER_GIVES =
  'The soldiers living in the tower teach you a few new defensive tricks.'
const STAR_AXIS_GIVES =
  "You've found several of the best astrologers of the land gathered at a Star Axis. Happy to have some company, they teach you how to use the Sun, Moon, and Stars to enhance your spell casting ability."
const GARDEN_OF_REVELATION_GIVES =
  'A monk sitting in the center of a garden invites you to meditate with him. You do, and after a short time you feel enlightened.'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  bonusObjects: readGameData('bonus-objects.json')
}

// The object's entrance is at (2, 1) and the hero, a Knight with Attack 2, Defense 2, Power 1
// and Knowledge 1, stands right below it, so entering it takes one step.
function setupMapWith(type, { heroes = [aHero().at(2, 2)], eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withEntities(...heroes, aBonusObject().withType(type).at(2, 1))
      .withDefinitions(gameDefinitions)
      .build(),
    eventLog
  })
}

const setupMercenaryCamp = (options) => setupMapWith('MERCENARY_CAMP', options)

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

const enterEntrance = () => walkTo(2, 1)

async function closeMessageAndStepOff(user) {
  await closeInteractionModal(user)
  await walkTo(2, 2)
}

async function readPopupOn(user, x, y) {
  await holdRightButtonOn(user, x, y)
  const lines = readInfoPopupLines()
  await releaseRightButton(user)
  return lines
}

describe('Learning Stone, Mercenary Camp, Marletto Tower, Star Axis and Garden of Revelation', () => {
  test.each([
    { type: 'LEARNING_STONE', name: 'Learning Stone' },
    { type: 'MERCENARY_CAMP', name: 'Mercenary Camp' },
    { type: 'MARLETTO_TOWER', name: 'Marletto Tower' },
    { type: 'STAR_AXIS', name: 'Star Axis' },
    { type: 'GARDEN_OF_REVELATION', name: 'Garden of Revelation' },
    { type: 'TREE_OF_KNOWLEDGE', name: 'Tree of Knowledge' }
  ])('shows the $name on the map', async ({ type, name }) => {
    await setupMapWith(type)

    expect(readBonusObjectName()).toBe(name)
  })

  test("the hero walks onto the Mercenary Camp's entrance", async () => {
    await setupMercenaryCamp()

    await enterEntrance()

    expectHeroAt(2, 1)
  })

  test.each([
    { side: 'left', x: 1 },
    { side: 'right', x: 3 }
  ])("the hero cannot walk onto the tile $side of the Mercenary Camp's entrance", async ({ x }) => {
    await setupMercenaryCamp({ heroes: [aHero().at(x, 2)] })

    await walkTo(x, 1)

    expectHeroAt(x, 2)
  })

  describe('Learning Stone', () => {
    test('entering shows its message with the 1000 experience it gives', async () => {
      await setupMapWith('LEARNING_STONE')

      await enterEntrance()

      expect(readMessage()).toBe(LEARNING_STONE_GIVES)
      expect(readMessageRewards()).toEqual(['1000 Experience'])
    })

    test('the hero has 1000 more experience on the hero screen', async () => {
      const { user } = await setupMapWith('LEARNING_STONE', {
        heroes: [aHero().withExperience(200).at(2, 2)]
      })
      await enterEntrance()
      await closeInteractionModal(user)

      await clickHeroInHeroList(user, 'Hero')

      expect(readHeroScreenBox('Experience')).toBe('Experience 1200')
    })

    // Level 2 takes 1000 experience.
    test('the experience levels the hero up after the message', async () => {
      const { user } = await setupMapWith('LEARNING_STONE')
      await enterEntrance()
      expect(queryLevelUpPopup()).toBeNull()

      await closeInteractionModal(user)

      expect(queryLevelUpPopup()).toBeTruthy()
    })
  })

  test.each([
    {
      name: 'Mercenary Camp',
      type: 'MERCENARY_CAMP',
      message: MERCENARY_CAMP_GIVES,
      reward: '+1 Attack',
      skills: ['Attack 3', 'Defense 2', 'Power 1', 'Knowledge 1']
    },
    {
      name: 'Marletto Tower',
      type: 'MARLETTO_TOWER',
      message: MARLETTO_TOWER_GIVES,
      reward: '+1 Defense',
      skills: ['Attack 2', 'Defense 3', 'Power 1', 'Knowledge 1']
    },
    {
      name: 'Star Axis',
      type: 'STAR_AXIS',
      message: STAR_AXIS_GIVES,
      reward: '+1 Power',
      skills: ['Attack 2', 'Defense 2', 'Power 2', 'Knowledge 1']
    },
    {
      name: 'Garden of Revelation',
      type: 'GARDEN_OF_REVELATION',
      message: GARDEN_OF_REVELATION_GIVES,
      reward: '+1 Knowledge',
      skills: ['Attack 2', 'Defense 2', 'Power 1', 'Knowledge 2']
    }
  ])('the $name gives $reward with its message', async ({ type, message, reward, skills }) => {
    await setupMapWith(type)

    await enterEntrance()

    expect(readMessage()).toBe(message)
    expect(readMessageRewards()).toEqual([reward])
    expect(readPrimarySkills(getHeroInfoBox())).toEqual(skills)
  })

  test('the raised skill shows on the hero screen', async () => {
    const { user } = await setupMercenaryCamp()
    await enterEntrance()
    await closeInteractionModal(user)

    await clickHeroInHeroList(user, 'Hero')

    expect(readHeroScreenPrimarySkills()[0]).toBe('Attack 3')
  })

  describe('visiting again', () => {
    test('the hero gets the second message and nothing', async () => {
      const { user } = await setupMercenaryCamp()
      await enterEntrance()

      await closeMessageAndStepOff(user)
      await enterEntrance()

      expect(readMessage()).toBe(MERCENARY_CAMP_VISITED)
      expect(readMessageRewards()).toEqual([])
      expect(readPrimarySkills(getHeroInfoBox())[0]).toBe('Attack 3')
    })

    test('another hero of the player still gets the bonus', async () => {
      const { user } = await setupMercenaryCamp({
        heroes: [
          aHero().withName('Sir Christian').at(2, 2),
          aHero().withId('hero-2').withName('Valeska').at(1, 2)
        ]
      })
      await enterEntrance()
      await closeInteractionModal(user)
      await walkTo(3, 2)

      await clickHeroInHeroList(user, 'Valeska')
      await enterEntrance()

      expect(readMessage()).toBe(MERCENARY_CAMP_GIVES)
      expect(readPrimarySkills(getHeroInfoBox())[0]).toBe('Attack 3')
    })
  })

  describe('right-click popup', () => {
    test('names the object, what it gives and that the selected hero has not visited it', async () => {
      const { user } = await setupMercenaryCamp()

      await holdRightButtonOn(user, 2, 1)

      expect(readInfoPopupLines()).toEqual(['Mercenary Camp', '+1 Attack', '(Not visited)'])
    })

    test('says what the Learning Stone gives', async () => {
      const { user } = await setupMapWith('LEARNING_STONE')

      await holdRightButtonOn(user, 2, 1)

      expect(readInfoPopupLines()).toEqual(['Learning Stone', '+1000 Experience', '(Not visited)'])
    })

    test('says visited once the selected hero has been there', async () => {
      const { user } = await setupMercenaryCamp()
      await enterEntrance()
      await closeMessageAndStepOff(user)

      expect(await readPopupOn(user, 2, 1)).toEqual(['Mercenary Camp', '+1 Attack', '(Visited)'])
    })

    test('says not visited when the selected hero is another who has not been there', async () => {
      const { user } = await setupMercenaryCamp({
        heroes: [
          aHero().withName('Sir Christian').at(2, 2),
          aHero().withId('hero-2').withName('Valeska').at(0, 0)
        ]
      })
      await enterEntrance()
      await closeMessageAndStepOff(user)

      await clickHeroInHeroList(user, 'Valeska')

      expect(await readPopupOn(user, 2, 1)).toEqual([
        'Mercenary Camp',
        '+1 Attack',
        '(Not visited)'
      ])
    })
  })

  describe('status bar', () => {
    test.each([
      { part: 'entrance', x: 2 },
      { part: 'blocked tile', x: 1 }
    ])('over its $part names the object and that the selected hero has not visited it', async ({
      x
    }) => {
      const { user } = await setupMercenaryCamp()

      await hoverTile(user, x, 1)

      expectStatusBarText('Mercenary Camp (Not visited)')
    })

    test('says visited once the selected hero has been there', async () => {
      const { user } = await setupMercenaryCamp()
      await enterEntrance()
      await closeMessageAndStepOff(user)

      await hoverTile(user, 2, 1)

      expectStatusBarText('Mercenary Camp (Visited)')
    })
  })

  describe('reload', () => {
    test('the bonus is kept and the hero has still visited the object', async () => {
      const session = { eventLog: createMemoryEventLog() }
      const { user } = await setupMercenaryCamp(session)
      await enterEntrance()
      await closeMessageAndStepOff(user)

      await setupMercenaryCamp(session)
      await enterEntrance()

      expect(readMessage()).toBe(MERCENARY_CAMP_VISITED)
      expect(readPrimarySkills(getHeroInfoBox())[0]).toBe('Attack 3')
    })
  })
})

const CACHE_GIVES = 'You find a cache of ore.'
const CACHE_VISITED = 'The cache is empty.'
const PILE_GIVES = 'You pick up the pile.'
const LOWEST_ROLL = () => 0
const HIGHEST_ROLL = () => 0.99

const pickupDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  resources: readGameData('resources.json'),
  bonusObjects: {
    ORE_CACHE: {
      name: 'Ore Cache',
      visits: 'oncePerGame',
      rewards: [{ type: 'resources', anyOf: ['ORE_PILE'], amount: { min: 1, max: 5 } }],
      messages: { gives: CACHE_GIVES, visited: CACHE_VISITED }
    },
    GEMS_PILE_WITH_GOLD: {
      name: 'Gem Pile',
      footprint: [
        { x: -1, y: 0 },
        { x: 1, y: 0 }
      ],
      visits: 'always',
      pickedUp: true,
      rewards: [
        { type: 'resources', anyOf: ['GEMS_PILE'], amount: { min: 4, max: 6 }, goldPerUnit: 100 }
      ],
      messages: { gives: PILE_GIVES }
    }
  }
}

// The object stands at (2, 1); the first hero is right below it, the second at (0, 2).
function setupPickupMap(type, { random = LOWEST_ROLL, eventLog, heroTile = { x: 2, y: 2 } } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withEntities(
        aHero().withName('Sir Christian').at(heroTile.x, heroTile.y),
        aHero().withId('hero-2').withName('Valeska').at(0, 2),
        aBonusObject().withType(type).at(2, 1)
      )
      .withDefinitions(pickupDefinitions)
      .build(),
    appConfig: { random },
    eventLog
  })
}

const setupOreCache = (options) => setupPickupMap('ORE_CACHE', options)
const setupGemPile = (options) => setupPickupMap('GEMS_PILE_WITH_GOLD', options)

async function visitWithSecondHero(user) {
  await clickHeroInHeroList(user, 'Valeska')
  await walkTo(1, 2)
  await enterEntrance()
}

describe('An object used up once per game', () => {
  test('gives its resources to the first hero who visits it, with its message', async () => {
    await setupOreCache({ random: HIGHEST_ROLL })

    await enterEntrance()

    expect(readMessage()).toBe(CACHE_GIVES)
    expectResourceTotal('Ore', 5)
  })

  test('another hero of the player later gets the visited message and no resources', async () => {
    const { user } = await setupOreCache()
    await enterEntrance()
    await closeInteractionModal(user)
    await walkTo(3, 2)

    await visitWithSecondHero(user)

    expect(readMessage()).toBe(CACHE_VISITED)
    expectResourceTotal('Ore', 1)
  })

  test('says visited in the status bar once a hero of the player has been inside', async () => {
    const { user } = await setupOreCache()
    await enterEntrance()
    await closeInteractionModal(user)
    await walkTo(3, 2)
    await clickHeroInHeroList(user, 'Valeska')

    await hoverTile(user, 2, 1)

    expectStatusBarText('Ore Cache (Visited)')
  })

  test('stays used up after a reload', async () => {
    const session = { eventLog: createMemoryEventLog() }
    const { user } = await setupOreCache(session)
    await enterEntrance()
    await closeMessageAndStepOff(user)

    await setupOreCache(session)
    await enterEntrance()

    expect(readMessage()).toBe(CACHE_VISITED)
    expectResourceTotal('Ore', 1)
  })
})

describe('An object that is picked up', () => {
  test('the hero stops next to it and gets its resources with its message', async () => {
    await setupGemPile()

    await enterEntrance()

    expectHeroAt(2, 2)
    expect(readMessage()).toBe(PILE_GIVES)
    expectResourceTotal('Gems', 4)
  })

  test('a hero above it takes it too', async () => {
    await setupGemPile({ heroTile: { x: 2, y: 0 } })

    await enterEntrance()

    expectHeroAt(2, 0)
    expect(readMessage()).toBe(PILE_GIVES)
  })

  test('is gone from the map after the message', async () => {
    const { user } = await setupGemPile()
    await enterEntrance()

    await closeInteractionModal(user)

    expect(getBonusObjectEntity()).toBeNull()
  })

  test('is still gone after a reload', async () => {
    const session = { eventLog: createMemoryEventLog() }
    const { user } = await setupGemPile(session)
    await enterEntrance()
    await closeInteractionModal(user)

    await setupGemPile(session)

    expect(getBonusObjectEntity()).toBeNull()
  })

  test('gives gold for each unit of the rolled resource', async () => {
    await setupGemPile({ random: HIGHEST_ROLL })

    await enterEntrance()

    expectResourceTotal('Gems', 6)
    expectResourceTotal('Gold', 600)
  })
})

const WAGON_ARTIFACT = "Searching inside, you find the '{artifact}'."
const WAGON_CARGO = 'You find some of the cargo still intact.'
const WAGON_EMPTY = 'The wagon is empty.'
const ARTIFACT_ROLL = () => 0
const RESOURCES_ROLL = () => 0.6
const NOTHING_ROLL = () => 0.99
const FULL_BACKPACK_GOLD = 1000

const chanceDefinitions = {
  ...pickupDefinitions,
  artifacts: {
    AXE: anArtifactDefinition().withName("Centaur's Axe").withClass('MINOR').build(),
    AMULET: anArtifactDefinition()
      .withName('Amulet of the Undertaker')
      .withSlot('NECKLACE')
      .withClass('TREASURE')
      .build()
  },
  bonusObjects: {
    WAGON: {
      name: 'Wagon',
      visits: 'oncePerGame',
      rewardChances: [
        {
          chance: 50,
          rewards: [{ type: 'artifact', class: 'TREASURE', fullBackpack: { GOLD_PILE: 1000 } }]
        },
        {
          chance: 30,
          rewards: [{ type: 'resources', anyOf: ['ORE_PILE'], amount: { min: 2, max: 5 } }]
        },
        { chance: 20, rewards: [] }
      ],
      messages: {
        'gives.artifact': WAGON_ARTIFACT,
        'gives.resources': WAGON_CARGO,
        gives: WAGON_EMPTY,
        visited: WAGON_EMPTY
      }
    }
  }
}
chanceDefinitions.bonusObjects.CORPSE = {
  ...chanceDefinitions.bonusObjects.WAGON,
  name: 'Corpse',
  standsBeside: true
}

const DRIFTWOOD_FEW = 'You find some wood.'
const DRIFTWOOD_MANY = 'You find plenty of wood.'
const FEW_ROLL = () => 0
const MANY_ROLL = () => 0.99
chanceDefinitions.bonusObjects.DRIFTWOOD = {
  name: 'Driftwood',
  visits: 'always',
  pickedUp: true,
  rewardChances: [
    {
      chance: 50,
      rewards: [{ type: 'resources', anyOf: ['WOOD_PILE'], amount: { min: 1, max: 1 } }]
    },
    {
      chance: 50,
      message: 'plenty',
      rewards: [{ type: 'resources', anyOf: ['WOOD_PILE'], amount: { min: 9, max: 9 } }]
    }
  ],
  messages: { gives: DRIFTWOOD_FEW, plenty: DRIFTWOOD_MANY }
}
chanceDefinitions.bonusObjects.STRONGBOX = {
  name: 'Strongbox',
  visits: 'always',
  pickedUp: true,
  rewards: [
    { type: 'artifact', class: 'TREASURE', fullBackpack: { GOLD_PILE: 500 } },
    { type: 'resources', anyOf: ['GOLD_PILE'], amount: { min: 1000, max: 1000 } }
  ],
  messages: { gives: 'You open the box.' }
}

const CASTAWAY_REWARDS = 'The castaway gives you the {artifact}.'
const CASTAWAY_NO_ROOM = 'You have no room for the reward.'
chanceDefinitions.bonusObjects.CASTAWAY = {
  name: 'Castaway',
  visits: 'always',
  pickedUp: true,
  rewardChances: [{ chance: 100, rewards: [{ type: 'artifact', class: 'TREASURE' }] }],
  messages: { 'gives.artifact': CASTAWAY_REWARDS, gives: CASTAWAY_NO_ROOM }
}

const foundMessage = (artifact) => WAGON_ARTIFACT.replace('{artifact}', artifact)

// The object stands at (2, 1); the first hero is right below it, the second at (0, 2).
function setupChanceMap(
  type,
  { random = ARTIFACT_ROLL, eventLog, hero = aHero().withName('Sir Christian') } = {}
) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withEntities(
        hero.at(2, 2),
        aHero().withId('hero-2').withName('Valeska').at(0, 2),
        aBonusObject().withType(type).at(2, 1)
      )
      .withDefinitions(chanceDefinitions)
      .build(),
    appConfig: { random },
    eventLog
  })
}

const setupWagon = (options) => setupChanceMap('WAGON', options)

async function readWornArtifacts(user) {
  await clickHeroInHeroList(user, 'Sir Christian')
  const worn = readHeroScreenArtifacts()
  await closeHeroScreen(user)
  return worn
}

describe('An object with a chance of what it holds', () => {
  test('rolled to its artifact, gives the hero an artifact of its class and names it', async () => {
    await setupWagon({ random: ARTIFACT_ROLL })

    await enterEntrance()

    expect(readMessage()).toBe(foundMessage('Amulet of the Undertaker'))
  })

  test('the artifact found is on the hero screen, also after a reload', async () => {
    const session = { eventLog: createMemoryEventLog() }
    const { user } = await setupWagon(session)
    await enterEntrance()
    await closeMessageAndStepOff(user)

    const { user: reloadedUser } = await setupWagon(session)

    expect((await readWornArtifacts(reloadedUser)).Necklace).toBe('Amulet of the Undertaker')
  })

  test('rolled to its resources, gives them with that message and their pictures', async () => {
    await setupWagon({ random: RESOURCES_ROLL })

    await enterEntrance()

    expect(readMessage()).toBe(WAGON_CARGO)
    expect(readMessageRewards()).toEqual(['4 Ore'])
    expectResourceTotal('Ore', 4)
  })

  test('rolled to nothing, gives nothing and says visited in the status bar', async () => {
    const { user } = await setupWagon({ random: NOTHING_ROLL })

    await enterEntrance()
    expect(readMessage()).toBe(WAGON_EMPTY)
    expectResourceTotal('Ore', 0)
    await closeInteractionModal(user)
    await walkTo(3, 2)
    await hoverTile(user, 2, 1)

    expectStatusBarText('Wagon (Visited)')
  })

  test('another hero visiting it later gets the visited message and nothing', async () => {
    const { user } = await setupWagon({ random: RESOURCES_ROLL })
    await enterEntrance()
    await closeInteractionModal(user)
    await walkTo(3, 2)

    await visitWithSecondHero(user)

    expect(readMessage()).toBe(WAGON_EMPTY)
    expectResourceTotal('Ore', 4)
  })

  test('a hero with a full backpack gets its gold instead of the artifact', async () => {
    await setupWagon({
      hero: aHero().withName('Sir Christian').withArtifacts(new Array(65).fill('AXE'))
    })

    await enterEntrance()

    expectResourceTotal('Gold', FULL_BACKPACK_GOLD)
  })

  test.each([
    { chance: 'a chance with a message of its own', random: MANY_ROLL, message: DRIFTWOOD_MANY },
    { chance: 'a chance without one', random: FEW_ROLL, message: DRIFTWOOD_FEW }
  ])("rolled to $chance, shows that message or the object's", async ({ random, message }) => {
    await setupChanceMap('DRIFTWOOD', { random })

    await enterEntrance()

    expect(readMessage()).toBe(message)
  })

  test('gold in place of an artifact and other gold from the same object show as one amount', async () => {
    await setupChanceMap('STRONGBOX', {
      hero: aHero().withName('Sir Christian').withArtifacts(new Array(65).fill('AXE'))
    })

    await enterEntrance()

    expect(readMessageRewards()).toEqual(['1500 Gold'])
    expectResourceTotal('Gold', 1500)
  })

  test("a hero with a full backpack gets the object's own message in place of an artifact that comes with no gold", async () => {
    await setupChanceMap('CASTAWAY', {
      hero: aHero().withName('Sir Christian').withArtifacts(new Array(65).fill('AXE'))
    })

    await enterEntrance()

    expect(readMessage()).toBe(CASTAWAY_NO_ROOM)
    expect(readMessageRewards()).toEqual([])
  })

  test("a picked-up object is gone even when its artifact didn't fit the backpack", async () => {
    const { user } = await setupChanceMap('CASTAWAY', {
      hero: aHero().withName('Sir Christian').withArtifacts(new Array(65).fill('AXE'))
    })
    await enterEntrance()

    await closeInteractionModal(user)

    expect(getBonusObjectEntity()).toBeNull()
  })

  test('one the hero stands beside: the hero stops next to it and it stays', async () => {
    const { user } = await setupChanceMap('CORPSE')

    await enterEntrance()
    expectHeroAt(2, 2)
    expect(readMessage()).toBe(foundMessage('Amulet of the Undertaker'))
    await closeInteractionModal(user)

    expect(getBonusObjectEntity()).not.toBeNull()
  })

  test('is still empty after a reload', async () => {
    const session = { eventLog: createMemoryEventLog() }
    const { user } = await setupWagon(session)
    await enterEntrance()
    await closeMessageAndStepOff(user)

    await setupWagon(session)
    await enterEntrance()

    expect(readMessage()).toBe(WAGON_EMPTY)
  })
})

const OWN_MESSAGE = 'Turn back, traveller.'
const FIRST_RANDOM_TEXT = 'Do Not Enter'
const LAST_RANDOM_TEXT = 'Keep Out'
const FIRST_TEXT_ROLL = () => 0
const LAST_TEXT_ROLL = () => 0.99

const signDefinitions = {
  ...pickupDefinitions,
  bonusObjects: {
    SIGN: {
      name: 'Sign',
      visits: 'always',
      standsBeside: true,
      rolls: { message: { per: 'game', anyOf: [FIRST_RANDOM_TEXT, LAST_RANDOM_TEXT] } },
      messages: { gives: '{message}' }
    }
  }
}

// The sign stands at (2, 1); the first hero is right below it, the second at (0, 2).
function setupSignMap({ message, random = FIRST_TEXT_ROLL, eventLog } = {}) {
  const sign = aBonusObject().withType('SIGN').at(2, 1)
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withEntities(
        aHero().withName('Sir Christian').at(2, 2),
        aHero().withId('hero-2').withName('Valeska').at(0, 2),
        message === undefined ? sign : sign.withMessage(message)
      )
      .withDefinitions(signDefinitions)
      .build(),
    appConfig: { random },
    eventLog
  })
}

describe('Sign', () => {
  test('the hero stops beside it and reads its message, untitled', async () => {
    await setupSignMap({ message: OWN_MESSAGE })

    await enterEntrance()

    expectHeroAt(2, 2)
    expect(readMessage()).toBe(OWN_MESSAGE)
    expect(readMessageTitle()).toBeNull()
  })

  test('shows its message again on the next visit', async () => {
    const { user } = await setupSignMap({ message: OWN_MESSAGE })
    await enterEntrance()
    await closeInteractionModal(user)

    await enterEntrance()

    expect(readMessage()).toBe(OWN_MESSAGE)
  })

  test("shows another of the player's heroes the same message", async () => {
    const { user } = await setupSignMap({ message: OWN_MESSAGE })
    await enterEntrance()
    await closeInteractionModal(user)
    await walkTo(3, 2)

    await visitWithSecondHero(user)

    expect(readMessage()).toBe(OWN_MESSAGE)
  })

  test('one with no message shows the random text drawn for it', async () => {
    await setupSignMap({ random: LAST_TEXT_ROLL })

    await enterEntrance()

    expect(readMessage()).toBe(LAST_RANDOM_TEXT)
  })

  test('its random text is the same after a reload', async () => {
    const eventLog = createMemoryEventLog()
    await setupSignMap({ random: LAST_TEXT_ROLL, eventLog })

    await setupSignMap({ random: FIRST_TEXT_ROLL, eventLog })
    await enterEntrance()

    expect(readMessage()).toBe(LAST_RANDOM_TEXT)
  })

  test('gives nothing and stays on the map', async () => {
    const { user } = await setupSignMap({ message: OWN_MESSAGE })

    await enterEntrance()
    expect(readMessageRewards()).toEqual([])
    await closeInteractionModal(user)

    expect(getBonusObjectEntity()).not.toBeNull()
    expectResourceTotal('Gold', 0)
  })

  test('the status bar names it without saying visited, also after visits', async () => {
    const { user } = await setupSignMap({ message: OWN_MESSAGE })
    await enterEntrance()
    await closeInteractionModal(user)
    await enterEntrance()
    await closeInteractionModal(user)

    await hoverTile(user, 2, 1)

    expectStatusBarText('Sign')
  })

  test('the right-click popup says only its name', async () => {
    const { user } = await setupSignMap({ message: OWN_MESSAGE })
    await enterEntrance()
    await closeInteractionModal(user)

    expect(await readPopupOn(user, 2, 1)).toEqual(['Sign'])
  })
})

const TOMB_OFFER = 'You have come upon the resting place of a nameless warrior.'
const TOMB_FINDS = 'Your troops find the {artifact}, but their morale is ruined.'
const TOMB_EMPTY = 'Your troops find nothing of value, and their morale is ruined.'
const TREASURE_ROLL = () => 0
const MINOR_ROLL = () => 0.99
const MORALE_PENALTY = -3
const NO_MORALE_FROM_THE_ARMY = [
  { creature: 'PIKEMAN', count: 10 },
  { creature: 'CENTAUR', count: 10 }
]
// Ten Angels: +1 for an army of one town and +1 for Angels.
const ANGELS_MORALE = 2

const tombDefinitions = {
  ...chanceDefinitions,
  monsters: readGameData('monsters.json'),
  bonusObjects: {
    TOMB: {
      name: 'Tomb',
      visits: 'oncePerGame',
      asksFirst: 'always',
      rewards: [{ type: 'battleBonus', morale: MORALE_PENALTY, everyVisit: true }],
      rewardChances: [
        { chance: 60, rewards: [{ type: 'artifact', class: 'TREASURE' }] },
        { chance: 40, rewards: [{ type: 'artifact', class: 'MINOR' }] }
      ],
      messages: {
        offer: TOMB_OFFER,
        'gives.artifact': TOMB_FINDS,
        gives: TOMB_EMPTY,
        visited: TOMB_EMPTY
      }
    }
  }
}

const tombFinds = (artifact) => TOMB_FINDS.replace('{artifact}', artifact)
const moraleText = (value) => `Morale ${value > 0 ? '+' : ''}${value}`

const aTombHero = (army = NO_MORALE_FROM_THE_ARMY) =>
  aHero().withName('Sir Christian').withArmy(army)

// The tomb stands at (2, 1); the first hero is right below it, the second at (0, 2) and the
// monster, when there is one, at (4, 2).
function setupTombMap({ random = TREASURE_ROLL, eventLog, hero = aTombHero(), monster } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withEntities(
        hero.at(2, 2),
        aHero()
          .withId('hero-2')
          .withName('Valeska')
          .withArmy(NO_MORALE_FROM_THE_ARMY)
          .withSecondarySkills([])
          .at(0, 2),
        aBonusObject().withType('TOMB').at(2, 1),
        ...(monster ? [monster.at(4, 2)] : [])
      )
      .withDefinitions(tombDefinitions)
      .build(),
    appConfig: { random, fadeOutMsByKind: { MONSTER: 0 } },
    eventLog
  })
}

async function searchTomb(user) {
  await enterEntrance()
  await answerMessage(user, 'Yes')
}

async function searchAndStepOff(user) {
  await searchTomb(user)
  await closeMessageAndStepOff(user)
}

async function readMorale(user, heroName = 'Sir Christian') {
  await clickHeroInHeroList(user, heroName)
  const [morale] = readMoraleAndLuck(getHeroScreen())
  await closeHeroScreen(user)
  return morale
}

describe('An object that asks before every search', () => {
  test('visiting it asks first and gives nothing yet', async () => {
    const { user } = await setupTombMap()

    await enterEntrance()

    expect(readMessage()).toBe(TOMB_OFFER)
    await answerMessage(user, 'No')
    expect((await readWornArtifacts(user)).Necklace).toBeUndefined()
  })

  test('saying no leaves morale as it was and the next hero finds the artifact', async () => {
    const { user } = await setupTombMap()
    await enterEntrance()
    await answerMessage(user, 'No')
    await walkTo(3, 2)
    expect(await readMorale(user)).toBe(moraleText(0))

    await visitWithSecondHero(user)
    await answerMessage(user, 'Yes')

    expect(readMessage()).toBe(tombFinds('Amulet of the Undertaker'))
  })

  test('saying yes gives an artifact of the rolled class and names it', async () => {
    const { user } = await setupTombMap({ random: MINOR_ROLL })

    await searchTomb(user)

    expect(readMessage()).toBe(tombFinds("Centaur's Axe"))
  })

  test('the message shows only the artifact found, not the penalty', async () => {
    const { user } = await setupTombMap({ random: MINOR_ROLL })

    await searchTomb(user)

    expect(readMessagePictures()).toEqual(["Centaur's Axe"])
  })

  test("the penalty lowers the hero's morale, with the tomb's line in the morale popup", async () => {
    const { user } = await setupTombMap()
    await searchAndStepOff(user)

    expect(await readMorale(user)).toBe(moraleText(MORALE_PENALTY))
    await clickHeroInHeroList(user, 'Sir Christian')
    await holdRightButtonOnHeroScreenBox(user, 'Morale')
    expect(readInfoPopupLines()).toContain(`Tomb Visit ${MORALE_PENALTY}`)
  })

  test("the penalty is gone after the hero's next battle", async () => {
    const { user } = await setupTombMap({
      hero: aTombHero(ARMY_THAT_WINS),
      monster: aMonster().withType('SKELETON').withCount(1).withStacks(1)
    })
    await searchAndStepOff(user)

    await attackMonsterAt(4, 2)
    await winBattle(user)

    expect(await readMorale(user)).toBe(moraleText(ANGELS_MORALE))
  })

  test('a second hero searching it later finds nothing and gets only the penalty', async () => {
    const { user } = await setupTombMap()
    await searchTomb(user)
    await closeInteractionModal(user)
    await walkTo(3, 2)

    await visitWithSecondHero(user)
    expect(readMessage()).toBe(TOMB_OFFER)
    await answerMessage(user, 'Yes')

    expect(readMessage()).toBe(TOMB_EMPTY)
    expect(readMessageRewards()).toEqual([`${MORALE_PENALTY} Morale`])
    await closeInteractionModal(user)
    expect(await readMorale(user, 'Valeska')).toBe(moraleText(MORALE_PENALTY))
  })

  test('searching it twice before a battle lowers morale only once', async () => {
    const { user } = await setupTombMap()
    await searchAndStepOff(user)

    await searchAndStepOff(user)

    expect(await readMorale(user)).toBe(moraleText(MORALE_PENALTY))
  })

  test('a hero with a full backpack finds nothing and the next hero finds the artifact', async () => {
    const { user } = await setupTombMap({
      hero: aTombHero().withArtifacts(new Array(65).fill('AXE'))
    })

    await searchTomb(user)
    expect(readMessage()).toBe(TOMB_EMPTY)
    expect(readMessageRewards()).toEqual([`${MORALE_PENALTY} Morale`])
    await closeMessageAndStepOff(user)
    await walkTo(3, 2)
    await visitWithSecondHero(user)
    await answerMessage(user, 'Yes')

    expect(readMessage()).toBe(tombFinds('Amulet of the Undertaker'))
  })

  test('after a reload the artifact, the penalty and the searched tomb are all kept', async () => {
    const session = { eventLog: createMemoryEventLog() }
    const { user } = await setupTombMap(session)
    await searchAndStepOff(user)

    const { user: reloadedUser } = await setupTombMap(session)

    expect((await readWornArtifacts(reloadedUser)).Necklace).toBe('Amulet of the Undertaker')
    expect(await readMorale(reloadedUser)).toBe(moraleText(MORALE_PENALTY))
    await searchTomb(reloadedUser)
    expect(readMessage()).toBe(TOMB_EMPTY)
  })

  test('the status bar says not visited, also after a no, and visited after a search', async () => {
    const { user } = await setupTombMap()
    await hoverTile(user, 2, 1)
    expectStatusBarText('Tomb (Not visited)')
    await enterEntrance()
    await answerMessage(user, 'No')
    await walkTo(3, 2)
    await hoverTile(user, 2, 1)
    expectStatusBarText('Tomb (Not visited)')

    await walkTo(2, 2)
    await searchAndStepOff(user)
    await walkTo(3, 2)
    await hoverTile(user, 2, 1)

    expectStatusBarText('Tomb (Visited)')
  })
})

const BOX_OFFER = 'Do you wish to open the box?'
const BOX_EMPTY = 'You peek inside.  Relieved, you discover the box is empty.'
const SMALL_EXPERIENCE = 500
const BOX_ATTACKED = 'You should have known better - you are attacked!'
const WISDOM_TOO_LOW =
  ' Unfortunately, you do not have the wisdom to understand the spell, and you are unable to learn it.'
const NO_SPELL_BOOK = 'Unfortunately, you have no Spell Book to record the spell with.'
const LEVEL_THREE_SPELL = 'FIREBALL'
const MAX_SPELL_POINTS = 10

const boxDefinitions = {
  ...chanceDefinitions,
  monsters: readGameData('monsters.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  spells: readGameData('spells.json'),
  bonusObjects: {
    BOX: {
      name: 'Box',
      visits: 'oncePerGame',
      asksFirst: 'always',
      holdsContents: true,
      messages: {
        offer: BOX_OFFER,
        empty: BOX_EMPTY
      }
    }
  }
}

const aBoxHero = () =>
  aHero()
    .withName('Sir Christian')
    .withArmy(NO_MORALE_FROM_THE_ARMY)
    .withSecondarySkills([])
    .withSpellBook(true)
    .withSpells([])

// The box stands at (2, 1), the hero right below it and the monster, when there is one, at (4, 2).
function setupBoxMap({
  contents = {},
  hero = aBoxHero(),
  monster,
  guards = [],
  random,
  otherHeroes = [],
  startingResources = {},
  eventLog
} = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withEntities(
        hero.at(2, 2),
        ...otherHeroes,
        aBonusObject().withType('BOX').withContents(contents).withGuards(guards).at(2, 1),
        ...(monster ? [monster.at(4, 2)] : [])
      )
      .withDefinitions(boxDefinitions)
      .withStartingResources(startingResources)
      .build(),
    appConfig: { ...(random ? { random } : {}), fadeOutMsByKind: { MONSTER: 0 } },
    eventLog
  })
}

async function openBox(user) {
  await enterEntrance()
  await answerMessage(user, 'Yes')
}

async function readCombatSpells(user) {
  await openSpellBookFromMap(user)
  await clickSpellBookControl(user, 'Combat spells')
  const spells = readSpellBookSpellNames()
  await clickSpellBookControl(user, 'Close')
  return spells
}

async function readHeroScreen(user, read) {
  await clickHeroInHeroList(user, 'Sir Christian')
  const value = read()
  await closeHeroScreen(user)
  return value
}

describe("Pandora's Box", () => {
  test('asks before opening; saying no gives nothing and the box stays', async () => {
    const { user } = await setupBoxMap({ contents: { experience: SMALL_EXPERIENCE } })

    await enterEntrance()
    expect(readMessage()).toBe(BOX_OFFER)
    await answerMessage(user, 'No')

    expect(getBonusObjectEntity()).toBeTruthy()
    expect(await readHeroScreen(user, () => readHeroScreenBox('Experience'))).toBe('Experience 0')
  })

  test('an empty box says so and is gone', async () => {
    const { user } = await setupBoxMap()

    await openBox(user)
    expect(readMessage()).toBe(BOX_EMPTY)
    await closeInteractionModal(user)
    await walkTo(3, 2)

    expect(getBonusObjectEntity()).toBeFalsy()
  })

  test('experience: the hero learns something and gains it', async () => {
    const { user } = await setupBoxMap({ contents: { experience: SMALL_EXPERIENCE } })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian learns something.')
    expect(readMessageRewards()).toEqual([`${SMALL_EXPERIENCE} Experience`])
    await closeInteractionModal(user)

    expect(await readHeroScreen(user, () => readHeroScreenBox('Experience'))).toBe(
      `Experience ${SMALL_EXPERIENCE}`
    )
  })

  test('primary and secondary skills are learned and on the hero screen', async () => {
    const { user } = await setupBoxMap({
      contents: {
        primarySkills: { attack: 2 },
        secondarySkills: [{ skill: 'ARCHERY', level: 'ADVANCED' }]
      }
    })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian learns something.')
    expect(readMessageRewards()).toEqual(['+2 Attack'])
    expect(readMessagePictures()).toContain('Advanced Archery')
    await closeInteractionModal(user)

    expect(await readHeroScreen(user, () => readHeroScreenSecondarySkills()[0])).toBe(
      'Advanced Archery'
    )
  })

  test('a skill the hero has is raised to the box level, and a higher one stays', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHero().withSecondarySkills([
        { skill: 'ARCHERY', level: 'BASIC' },
        { skill: 'LOGISTICS', level: 'EXPERT' }
      ]),
      contents: {
        secondarySkills: [
          { skill: 'ARCHERY', level: 'ADVANCED' },
          { skill: 'LOGISTICS', level: 'BASIC' }
        ]
      }
    })

    await openBox(user)
    await closeInteractionModal(user)

    const skills = await readHeroScreen(user, () => readHeroScreenSecondarySkills())
    expect(skills[0]).toBe('Advanced Archery')
    expect(skills[1]).toBe('Expert Logistics')
  })

  test('spell points gained go above the maximum', async () => {
    const { user } = await setupBoxMap({ contents: { spellPoints: 15 } })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian gains magical energy.')
    await closeInteractionModal(user)

    expect(await readHeroScreen(user, () => readHeroScreenBox('Spell Points'))).toBe(
      `Spell Points ${MAX_SPELL_POINTS + 15}/${MAX_SPELL_POINTS}`
    )
  })

  test('spell points taken stop at none', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHero().withSpellPoints(5),
      contents: { spellPoints: -20 }
    })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian loses magical energy.')
    await closeInteractionModal(user)

    expect(await readHeroScreen(user, () => readHeroScreenBox('Spell Points'))).toBe(
      `Spell Points 0/${MAX_SPELL_POINTS}`
    )
  })

  test('morale up and luck down: the luck message, both shown under it', async () => {
    const { user } = await setupBoxMap({ contents: { morale: 2, luck: -1 } })

    await openBox(user)

    expect(readMessage()).toBe("Sir Christian's luck takes a turn for the worse.")
    expect(readMessageRewards()).toEqual(['+2 Morale', '-1 Luck'])
  })

  test('morale down alone says the spirits drop', async () => {
    const { user } = await setupBoxMap({ contents: { morale: -2 } })

    await openBox(user)

    expect(readMessage()).toBe("Sir Christian's spirits drop.")
  })

  test('morale and luck are on the hero screen with the box line in the popup', async () => {
    const { user } = await setupBoxMap({ contents: { morale: 2, luck: 1 } })
    await openBox(user)
    await closeInteractionModal(user)

    const [morale, luck] = await readHeroScreen(user, () => readMoraleAndLuck(getHeroScreen()))
    expect(morale).toBe('Morale +2')
    expect(luck).toBe('Luck +1')
    await clickHeroInHeroList(user, 'Sir Christian')
    await holdRightButtonOnHeroScreenBox(user, 'Morale')
    expect(readInfoPopupLines()).toContain('Box Visit +2')
  })

  test('morale and luck are gone after the next battle', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHero().withArmy(ARMY_THAT_WINS),
      monster: aMonster().withType('SKELETON').withCount(1).withStacks(1),
      contents: { luck: 1 }
    })
    await openBox(user)
    await closeInteractionModal(user)

    await attackMonsterAt(4, 2)
    await winBattle(user)

    expect(await readHeroScreen(user, () => readMoraleAndLuck(getHeroScreen())[1])).toBe('Luck 0')
  })

  test('resources found go to the resource bar', async () => {
    const { user } = await setupBoxMap({ contents: { resources: { GOLD_PILE: 500 } } })

    await openBox(user)

    expect(readMessage()).toBe('Sir Christian has found treasure.')
    expect(readMessageRewards()).toEqual(['500 Gold'])
    expectResourceTotal('Gold', 500)
  })

  test('resources taken stop at none', async () => {
    const { user } = await setupBoxMap({
      startingResources: { GOLD_PILE: 300 },
      contents: { resources: { GOLD_PILE: -500 } }
    })

    await openBox(user)

    expect(readMessage()).toBe('Sir Christian has lost treasure.')
    expect(readMessageRewards()).toEqual(['-300 Gold'])
    expectResourceTotal('Gold', 0)
  })

  test('an artifact is found and is on the hero screen', async () => {
    const { user } = await setupBoxMap({ contents: { artifacts: ['AMULET'] } })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian has found treasure.')
    expect(readMessagePictures()).toEqual(['Amulet of the Undertaker'])
    await closeInteractionModal(user)

    expect((await readWornArtifacts(user)).Necklace).toBe('Amulet of the Undertaker')
  })

  test('several kinds come one message per group, in order', async () => {
    const { user } = await setupBoxMap({
      contents: {
        primarySkills: { defense: 1 },
        resources: { GOLD_PILE: 500 },
        artifacts: ['AXE']
      }
    })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian learns something.')
    await closeInteractionModal(user)
    expect(readMessage()).toBe('Sir Christian has found treasure.')
    expect(readMessageRewards()).toEqual(['500 Gold'])
    await closeInteractionModal(user)
    expect(readMessage()).toBe('Sir Christian has found treasure.')

    expect(readMessagePictures()).toEqual(["Centaur's Axe"])
  })

  test('with a full backpack the artifact is lost and the rest is given', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHero().withArtifacts(new Array(65).fill('AXE')),
      contents: { resources: { GOLD_PILE: 500 }, artifacts: ['AMULET'] }
    })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian has found treasure.')
    await closeInteractionModal(user)

    expect(getInteractionModal()).toBeFalsy()
    expectResourceTotal('Gold', 500)
  })

  test('after a reload the box is gone and the hero keeps what it gave', async () => {
    const session = { eventLog: createMemoryEventLog() }
    const contents = { experience: SMALL_EXPERIENCE }
    const { user } = await setupBoxMap({ ...session, contents })
    await openBox(user)
    await closeInteractionModal(user)

    const { user: reloadedUser } = await setupBoxMap({ ...session, contents })

    expect(getBonusObjectEntity()).toBeFalsy()
    expect(await readHeroScreen(reloadedUser, () => readHeroScreenBox('Experience'))).toBe(
      `Experience ${SMALL_EXPERIENCE}`
    )
  })
  test('one spell: the hero learns a spell and it is in the spell book', async () => {
    const { user } = await setupBoxMap({ contents: { spells: ['MAGIC_ARROW'] } })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian learns a spell.')
    expect(readMessagePictures()).toEqual(['Magic Arrow'])
    await closeInteractionModal(user)

    expect(await readCombatSpells(user)).toEqual(['Magic Arrow'])
  })

  test('two spells: the hero learns spells and both are shown', async () => {
    const { user } = await setupBoxMap({ contents: { spells: ['MAGIC_ARROW', 'LIGHTNING_BOLT'] } })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian learns spells.')
    expect(readMessagePictures()).toEqual(['Magic Arrow', 'Lightning Bolt'])
  })

  test("a spell above the hero's Wisdom is not learnt and the message says so", async () => {
    const { user } = await setupBoxMap({ contents: { spells: ['MAGIC_ARROW', LEVEL_THREE_SPELL] } })

    await openBox(user)
    expect(readMessage()).toBe(`Sir Christian learns a spell.${WISDOM_TOO_LOW}`)
    expect(readMessagePictures()).toEqual(['Magic Arrow'])
    await closeInteractionModal(user)

    expect(await readCombatSpells(user)).toEqual(['Magic Arrow'])
  })

  test("only spells above the hero's Wisdom: the Wisdom sentence alone", async () => {
    const { user } = await setupBoxMap({ contents: { spells: [LEVEL_THREE_SPELL] } })

    await openBox(user)

    expect(readMessage()).toBe(WISDOM_TOO_LOW.trim())
  })

  test('a level 3 spell is learnt with Basic Wisdom', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHero().withSecondarySkills([{ skill: 'WISDOM', level: 'BASIC' }]),
      contents: { spells: [LEVEL_THREE_SPELL] }
    })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian learns a spell.')
    await closeInteractionModal(user)

    expect(await readCombatSpells(user)).toEqual(['Fireball'])
  })

  test('with no spell book the hero is told so and learns nothing', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHero().withSpellBook(false),
      contents: { spells: ['MAGIC_ARROW'] }
    })

    await openBox(user)
    expect(readMessage()).toBe(NO_SPELL_BOOK)
    await closeInteractionModal(user)

    expect(getInteractionModal()).toBeFalsy()
  })

  test('a spell the hero knows gives no message, and the rest is given', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHero().withSpells(['MAGIC_ARROW']),
      contents: { spells: ['MAGIC_ARROW'], resources: { GOLD_PILE: 500 } }
    })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian has found treasure.')
    await closeInteractionModal(user)

    expect(getInteractionModal()).toBeFalsy()
  })

  test('one creature joins the army and is on the hero screen', async () => {
    const { user } = await setupBoxMap({
      contents: { creatures: [{ creature: 'GRIFFIN', count: 1 }] }
    })

    await openBox(user)
    expect(readMessage()).toBe("A Griffin joins Sir Christian's army.")
    expect(readMessageRewards()).toEqual(['1 Griffin'])
    await closeInteractionModal(user)

    expect(await readHeroScreen(user, readHeroScreenArmy)).toEqual([
      'Pikemen 10',
      'Centaurs 10',
      'Griffin 1',
      '',
      '',
      '',
      ''
    ])
  })

  test('creatures the hero has join that stack', async () => {
    const { user } = await setupBoxMap({
      contents: { creatures: [{ creature: 'PIKEMAN', count: 5 }] }
    })

    await openBox(user)
    expect(readMessage()).toBe("Pikemen join Sir Christian's army.")
    await closeInteractionModal(user)

    expect((await readHeroScreen(user, readHeroScreenArmy))[0]).toBe('Pikemen 15')
  })

  test('two kinds join with both named', async () => {
    const { user } = await setupBoxMap({
      contents: {
        creatures: [
          { creature: 'ARCHER', count: 4 },
          { creature: 'GRIFFIN', count: 2 }
        ]
      }
    })

    await openBox(user)
    expect(readMessage()).toBe("Archers and Griffins join Sir Christian's army.")
    expect(readMessageRewards()).toEqual(['4 Archers', '2 Griffins'])
    await closeInteractionModal(user)

    expect((await readHeroScreen(user, readHeroScreenArmy)).slice(2, 4)).toEqual([
      'Archers 4',
      'Griffins 2'
    ])
  })

  test('with a full army only the kind the hero has joins', async () => {
    const fullArmy = [
      'PIKEMAN',
      'CENTAUR',
      'ARCHER',
      'GRIFFIN',
      'SWORDSMAN',
      'MONK',
      'CAVALIER'
    ].map((creature) => ({ creature, count: 1 }))
    const { user } = await setupBoxMap({
      hero: aBoxHero().withArmy(fullArmy),
      contents: {
        creatures: [
          { creature: 'ANGEL', count: 1 },
          { creature: 'ARCHER', count: 3 }
        ]
      }
    })

    await openBox(user)
    expect(readMessage()).toBe("Archers join Sir Christian's army.")
    await closeInteractionModal(user)

    expect(await readHeroScreen(user, readHeroScreenArmy)).not.toContain('Angel 1')
    expect((await readHeroScreen(user, readHeroScreenArmy))[2]).toBe('Archers 4')
  })

  test('artifacts, spells and creatures come in that order', async () => {
    const { user } = await setupBoxMap({
      contents: {
        artifacts: ['AXE'],
        spells: ['MAGIC_ARROW'],
        creatures: [{ creature: 'ARCHER', count: 2 }]
      }
    })

    await openBox(user)
    expect(readMessage()).toBe('Sir Christian has found treasure.')
    await closeInteractionModal(user)
    expect(readMessage()).toBe('Sir Christian learns a spell.')
    await closeInteractionModal(user)

    expect(readMessage()).toBe("Archers join Sir Christian's army.")
  })

  test('after a reload the spells are in the book and the creatures in the army', async () => {
    const session = { eventLog: createMemoryEventLog() }
    const contents = { spells: ['MAGIC_ARROW'], creatures: [{ creature: 'ARCHER', count: 2 }] }
    const { user } = await setupBoxMap({ ...session, contents })
    await openBox(user)
    await closeInteractionModal(user)
    await closeInteractionModal(user)

    const { user: reloadedUser } = await setupBoxMap({ ...session, contents })

    expect(await readCombatSpells(reloadedUser)).toEqual(['Magic Arrow'])
    expect((await readHeroScreen(reloadedUser, readHeroScreenArmy))[2]).toBe('Archers 2')
  })
})

const aBoxHeroThatWins = () => aBoxHero().withArmy(ARMY_THAT_WINS)

const aBoxHeroWithMarksmen = () => aBoxHero().withArmy(MARKSMEN)

const SECOND_HERO = () => aBoxHero().withId('hero-2').withName('Lord Haart').at(3, 2)

async function fightBoxGuards(user) {
  await openBox(user)
  await closeInteractionModal(user)
  await flushMicrotasks()
}

async function beatBoxGuards(user) {
  await fightBoxGuards(user)
  await winBattle(user)
  await flushMicrotasks()
}

async function killSomeBoxGuardsAndRetreat(user) {
  await fightBoxGuards(user)
  await killAMonkAndRetreat(user)
}

describe("guarded Pandora's Box", () => {
  test('saying yes to a guarded box says the hero is attacked', async () => {
    const { user } = await setupBoxMap({ guards: NINE_MONKS })

    await openBox(user)

    expect(readMessage()).toBe(BOX_ATTACKED)
  })

  test('closing that message starts a battle against each guard stack the scenario sets', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHeroWithMarksmen(),
      guards: [
        { creature: 'MONK', count: 9 },
        { creature: 'SWORDSMAN', count: 4 }
      ]
    })

    await fightBoxGuards(user)

    expect(readGuardStacks().sort()).toEqual(['Monks 9', 'Swordsmen 4'])
  })

  test('saying no gives nothing, starts no battle and leaves the box', async () => {
    const { user } = await setupBoxMap({
      guards: NINE_MONKS,
      contents: { experience: SMALL_EXPERIENCE }
    })

    await enterEntrance()
    await answerMessage(user, 'No')
    await flushMicrotasks()

    expect(queryBattleScreen()).toBeNull()
    expect(getBonusObjectEntity()).toBeTruthy()
    expect(await readHeroScreen(user, () => readHeroScreenBox('Experience'))).toBe('Experience 0')
  })

  test('winning, then closing the results, shows the box messages one after another and the box is gone', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHeroThatWins(),
      guards: NINE_MONKS,
      contents: { primarySkills: { attack: 2 }, resources: { GOLD_PILE: 1000 } }
    })

    await beatBoxGuards(user)
    expect(readMessage()).toBe('Sir Christian learns something.')
    expect(readMessageRewards()).toEqual(['+2 Attack'])
    await closeInteractionModal(user)
    expect(readMessage()).toBe('Sir Christian has found treasure.')
    await closeInteractionModal(user)

    expect(getBonusObjectEntity()).toBeFalsy()
    expectResourceTotal('Gold', 1000)
  })

  test('winning against the guards of an empty box says it is empty and the box is gone', async () => {
    const { user } = await setupBoxMap({ hero: aBoxHeroThatWins(), guards: NINE_MONKS })

    await beatBoxGuards(user)
    expect(readMessage()).toBe(BOX_EMPTY)
    await closeInteractionModal(user)

    expect(getBonusObjectEntity()).toBeFalsy()
  })

  // The battle gives the health of the creatures killed, 9 Monks of 30 each.
  test('winning gives the battle experience as well as the box experience', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHeroThatWins(),
      guards: NINE_MONKS,
      contents: { experience: SMALL_EXPERIENCE }
    })

    await beatBoxGuards(user)
    await closeInteractionModal(user)

    expect(await readHeroScreen(user, () => readHeroScreenBox('Experience'))).toBe(
      `Experience ${270 + SMALL_EXPERIENCE}`
    )
  })

  test('retreating leaves the box on the map and the hero without its contents', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHeroWithMarksmen(),
      random: LOWEST_ROLLS,
      otherHeroes: [SECOND_HERO()],
      guards: NINE_MONKS,
      contents: { resources: { GOLD_PILE: 1000 } }
    })

    await killSomeBoxGuardsAndRetreat(user)

    expect(getBonusObjectEntity()).toBeTruthy()
    expectResourceTotal('Gold', 0)
  })

  test('after a retreat, another hero opening it fights only the guards that survived', async () => {
    const { user } = await setupBoxMap({
      hero: aBoxHeroWithMarksmen(),
      random: LOWEST_ROLLS,
      otherHeroes: [SECOND_HERO()],
      guards: NINE_MONKS
    })
    await killSomeBoxGuardsAndRetreat(user)

    await fightBoxGuards(user)

    expect(readGuardStacks()).toEqual([SURVIVING_MONKS])
  })

  test('the guards that survived are still there after a reload', async () => {
    const session = {
      hero: aBoxHeroWithMarksmen(),
      random: LOWEST_ROLLS,
      otherHeroes: [SECOND_HERO()],
      guards: NINE_MONKS,
      eventLog: createMemoryEventLog()
    }
    const { user } = await setupBoxMap(session)
    await killSomeBoxGuardsAndRetreat(user)

    const reloaded = await setupBoxMap(session)
    await fightBoxGuards(reloaded.user)

    expect(readGuardStacks()).toEqual([SURVIVING_MONKS])
  })

  test('after a win, a reload shows the box gone and the hero keeping what it held', async () => {
    const session = {
      hero: aBoxHeroThatWins(),
      guards: NINE_MONKS,
      contents: { resources: { GOLD_PILE: 1000 } },
      eventLog: createMemoryEventLog()
    }
    const { user } = await setupBoxMap(session)
    await beatBoxGuards(user)
    await closeInteractionModal(user)

    await setupBoxMap(session)

    expect(getBonusObjectEntity()).toBeFalsy()
    expectResourceTotal('Gold', 1000)
  })
})

const SONG_DROWNS = 'Many of your crew drown. You gain {experience} experience.'
const SONG_DROWNS_NOBODY = 'Your army resists the song.'
const SONG_VISITED = 'Your crew stop up their ears.'

const songDefinitions = {
  ...gameDefinitions,
  monsters: {
    PIKEMAN: { ...readGameData('monsters.json').PIKEMAN, health: 10 },
    ARCHER: { ...readGameData('monsters.json').ARCHER, health: 7 },
    ANGEL: { ...readGameData('monsters.json').ANGEL, health: 200 }
  },
  bonusObjects: {
    SINGERS: {
      name: 'Singers',
      visits: 'whileBonusLasts',
      rewards: [{ type: 'drownsCreatures', percent: 30 }, { type: 'battleBonus' }],
      messages: {
        'gives.drownsCreatures': SONG_DROWNS,
        gives: SONG_DROWNS_NOBODY,
        visited: SONG_VISITED
      }
    }
  }
}

const ARMY_BEFORE_THE_SONG = [
  { creature: 'PIKEMAN', count: 20 },
  { creature: 'ARCHER', count: 11 },
  { creature: 'ANGEL', count: 1 }
]
const ARMY_AFTER_THE_SONG = ['Pikemen 14', 'Archers 7', 'Angel 1']
const DROWNED_HEALTH = 6 * 10 + 4 * 7
const TENTH_FROM_LEARNING = 8
const SONG_EXPERIENCE = DROWNED_HEALTH + TENTH_FROM_LEARNING
const EXPERIENCE_BEFORE = 200

const ARMY_OF_SINGLE_CREATURES = [
  { creature: 'PIKEMAN', count: 1 },
  { creature: 'ANGEL', count: 1 }
]

function setupSingersMap({ army = ARMY_BEFORE_THE_SONG, eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withEntities(
        aHero()
          .withName('Sir Christian')
          .withExperience(EXPERIENCE_BEFORE)
          .withSecondarySkills([{ skill: 'LEARNING', level: 'ADVANCED' }])
          .withArmy(army)
          .at(2, 2),
        aBonusObject().withType('SINGERS').at(2, 1)
      )
      .withDefinitions(songDefinitions)
      .build(),
    eventLog
  })
}

const readArmy = async (user) =>
  (await readHeroScreen(user, readHeroScreenArmy)).filter((slot) => slot !== '')

describe('An object that drowns part of the army', () => {
  test('three in ten of each stack drown, rounded up, and a stack of one loses nobody, also after a reload', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupSingersMap({ eventLog })

    await enterEntrance()
    await closeInteractionModal(user)

    expect(await readArmy(user)).toEqual(ARMY_AFTER_THE_SONG)
    const reloaded = await setupSingersMap({ eventLog })
    expect(await readArmy(reloaded.user)).toEqual(ARMY_AFTER_THE_SONG)
  })

  test("its message says the experience gained, the drowned creatures' health raised by Learning", async () => {
    await setupSingersMap()

    await enterEntrance()

    expect(readMessage()).toBe(SONG_DROWNS.replace('{experience}', SONG_EXPERIENCE))
  })

  test('the hero has gained the experience the message said', async () => {
    const { user } = await setupSingersMap()

    await enterEntrance()
    await closeInteractionModal(user)

    expect(await readHeroScreen(user, () => readHeroScreenBox('Experience'))).toBe(
      `Experience ${EXPERIENCE_BEFORE + SONG_EXPERIENCE}`
    )
  })

  test('an army of single creatures loses nobody and gets the message for that', async () => {
    const { user } = await setupSingersMap({ army: ARMY_OF_SINGLE_CREATURES })

    await enterEntrance()

    expect(readMessage()).toBe(SONG_DROWNS_NOBODY)
    await closeInteractionModal(user)
    expect(await readArmy(user)).toEqual(['Pikeman 1', 'Angel 1'])
  })

  test('given a hero who lost nobody to the song when they come again before a battle then they get the visited message', async () => {
    const { user } = await setupSingersMap({ army: ARMY_OF_SINGLE_CREATURES })
    await enterEntrance()
    await closeMessageAndStepOff(user)

    await enterEntrance()

    expect(readMessage()).toBe(SONG_VISITED)
  })

  test('a hero who comes again before a battle gets the visited message and loses nobody', async () => {
    const { user } = await setupSingersMap()
    await enterEntrance()
    await closeMessageAndStepOff(user)

    await enterEntrance()

    expect(readMessage()).toBe(SONG_VISITED)
    await closeInteractionModal(user)
    expect(await readArmy(user)).toEqual(ARMY_AFTER_THE_SONG)
  })
})
