// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  holdRightButtonOn,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  answerMessage,
  closeInteractionModal,
  expectResourceTotal,
  expectStatusBarText,
  getHeroInHeroList,
  getInteractionModal,
  getResourceBarItems,
  queryLevelUpPopup,
  readMessage,
  readMessageButtons,
  readMessagePictures,
  readMoraleAndLuck
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aBonusObject, aHero, anArtifactDefinition, aScenario } from './builders.js'
import {
  clickHeroInHeroList,
  closeHeroScreen,
  getHeroScreen,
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

const LEVEL_TWO_EXPERIENCE = 1000
const LEVEL_THREE_EXPERIENCE = 2000
const FULL_BACKPACK = new Array(65).fill('AXE')

const questTexts = (variant) => ({
  empty: `${variant}: {seer} is gone.`,
  level: {
    quest: `${variant}: reach level {wanted}.`,
    progress: `${variant}: not level {wanted} yet.`,
    complete: `${variant}: level {wanted} reached. Accept?`,
    rollover: '(reach level {wanted})'
  },
  primarySkills: {
    quest: `${variant}: master {wanted}.`,
    progress: `${variant}: not {wanted} yet.`,
    complete: `${variant}: {wanted} mastered. Accept?`,
    rollover: '(requires {wanted})'
  },
  resources: {
    quest: `${variant}: bring {wanted}.`,
    progress: `${variant}: that is not {wanted}.`,
    complete: `${variant}: give me {wanted}?`,
    rollover: '(seeks {wanted})'
  }
})

const hutDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  spells: readGameData('spells.json'),
  artifacts: {
    AXE: anArtifactDefinition().withName('Axe').withPrimarySkills({ attack: 2 }).build(),
    AMULET: anArtifactDefinition().withName('Amulet').withSlot('NECKLACE').build()
  },
  bonusObjects: {
    HUT: {
      name: "Seer's Hut",
      visits: 'always',
      holdsQuest: true,
      toldName: '{seer} the Seer',
      rolls: {
        seer: { per: 'game', anyOf: ['Abraham', 'Goldwyn'] },
        variant: { per: 'game', anyOf: [0, 1] }
      },
      quests: [questTexts('First'), questTexts('Second')]
    },
    CAMP: {
      name: 'Camp',
      visits: 'oncePerHero',
      rewards: [{ type: 'primarySkills', attack: 1 }],
      messages: { gives: 'You train.', visited: 'No more.' }
    }
  }
}

const aSeerHero = () =>
  aHero()
    .withName('Sir Christian')
    .withPrimarySkills({ attack: 2, defense: 2, power: 1, knowledge: 1 })
    .withArmy([
      { creature: 'PIKEMAN', count: 10 },
      { creature: 'CENTAUR', count: 10 }
    ])
    .withSecondarySkills([])
    .withSpellBook(true)
    .withSpells([])

const aHut = () =>
  aBonusObject().withId('hut').withType('HUT').withSeer('Abraham').withVariant(0).at(2, 1)

// The hut's entrance is at (2, 1) with the hero right below it; the camp at (4, 1) adds 1 Attack.
function setupHutMap({
  quest,
  reward,
  hut = aHut(),
  hero = aSeerHero(),
  otherHeroes = [],
  startingResources = {},
  random,
  eventLog
} = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(5, 3)
      .withEntities(
        hero.at(2, 2),
        ...otherHeroes,
        quest ? hut.withQuest(quest).withReward(reward ?? { experience: 500 }) : hut,
        aBonusObject().withId('camp').withType('CAMP').at(4, 1)
      )
      .withDefinitions(hutDefinitions)
      .withStartingResources(startingResources)
      .build(),
    appConfig: random ? { random } : {},
    eventLog
  })
}

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

const visitHut = () => walkTo(2, 1)
const stepOff = () => walkTo(2, 2)

async function visitAndLeave(user) {
  await visitHut()
  await closeInteractionModal(user)
  await stepOff()
}

async function trainAtTheCamp(user) {
  await walkTo(4, 1)
  await closeInteractionModal(user)
}

async function acceptReward(user) {
  await visitHut()
  await closeInteractionModal(user)
  await answerMessage(user, 'Yes')
}

async function readHeroScreen(user, read) {
  await clickHeroInHeroList(user, 'Sir Christian')
  const value = read()
  await closeHeroScreen(user)
  return value
}

const readExperience = (user) => readHeroScreen(user, () => readHeroScreenBox('Experience'))

async function readCombatSpells(user) {
  await openSpellBookFromMap(user)
  await clickSpellBookControl(user, 'Combat spells')
  const spells = readSpellBookSpellNames()
  await clickSpellBookControl(user, 'Close')
  return spells
}

async function readPopupOnHut(user) {
  await holdRightButtonOn(user, 2, 1)
  const lines = readInfoPopupLines()
  await releaseRightButton(user)
  return lines
}

const ATTACK_THREE = { primarySkills: { attack: 3 } }
const DONE_AT_ONCE = { level: 1 }

describe("A Seer's Hut", () => {
  test('tells the first hero who visits what the seer wants, with a picture of it', async () => {
    await setupHutMap({ quest: { level: 5 } })

    await visitHut()

    expect(readMessage()).toBe('First: reach level 5.')
    expect(readMessagePictures()).toEqual(['Level 5'])
    expect(readMessageButtons()).toEqual(['OK'])
  })

  test('reminds the hero on a later visit that the quest is not done', async () => {
    const { user } = await setupHutMap({ quest: ATTACK_THREE })
    await visitAndLeave(user)

    await visitHut()

    expect(readMessage()).toBe('First: not 3 Attack yet.')
    expect(readMessagePictures()).toEqual(['3 Attack'])
  })

  test("reminds another of the player's heroes too, without telling the quest again", async () => {
    const { user } = await setupHutMap({
      quest: { level: 5 },
      otherHeroes: [aHero().withId('hero-2').withName('Valeska').at(1, 2)]
    })
    await visitAndLeave(user)

    await user.click(getHeroInHeroList('Valeska'))
    await visitHut()

    expect(readMessage()).toBe('First: not level 5 yet.')
  })

  test('offers the reward, pictured, to a hero who comes back with the quest done', async () => {
    const { user } = await setupHutMap({ quest: ATTACK_THREE, reward: { experience: 500 } })
    await visitAndLeave(user)
    await trainAtTheCamp(user)

    await visitHut()

    expect(readMessage()).toBe('First: 3 Attack mastered. Accept?')
    expect(readMessagePictures()).toEqual(['500 Experience'])
    expect(readMessageButtons()).toEqual(['Yes', 'No'])
  })

  test('tells the quest and then offers the reward when the first visitor already fulfils it', async () => {
    const { user } = await setupHutMap({ quest: DONE_AT_ONCE })

    await visitHut()
    expect(readMessage()).toBe('First: reach level 1.')
    await closeInteractionModal(user)

    expect(readMessage()).toBe('First: level 1 reached. Accept?')
  })

  test('gives nothing when the player says no, and offers the reward again on the next visit', async () => {
    const { user } = await setupHutMap({ quest: DONE_AT_ONCE })
    await visitHut()
    await closeInteractionModal(user)

    await answerMessage(user, 'No')
    expect(await readExperience(user)).toBe('Experience 0')
    await stepOff()
    await visitHut()

    expect(readMessage()).toBe('First: level 1 reached. Accept?')
  })

  test('gives the reward when the player says yes', async () => {
    const { user } = await setupHutMap({ quest: DONE_AT_ONCE, reward: { experience: 500 } })

    await acceptReward(user)

    expect(getInteractionModal()).toBeFalsy()
    expect(await readExperience(user)).toBe('Experience 500')
  })

  test('says it is abandoned, naming the seer, once its quest is done', async () => {
    const { user } = await setupHutMap({ quest: DONE_AT_ONCE })
    await acceptReward(user)
    await stepOff()

    await visitHut()

    expect(readMessage()).toBe('First: Abraham is gone.')
    expect(readMessageButtons()).toEqual(['OK'])
  })

  test('says it is abandoned when the scenario gives it no quest', async () => {
    await setupHutMap()

    await visitHut()

    expect(readMessage()).toBe('First: Abraham is gone.')
  })

  test('keeps a told quest, its seer and its texts after a reload', async () => {
    const HIGHEST_ROLL = 0.99
    const LOWEST_ROLL = 0
    const drawnHut = () => aBonusObject().withId('hut').withType('HUT').at(2, 1)
    const session = { quest: { level: 5 }, eventLog: createMemoryEventLog() }
    const { user } = await setupHutMap({ ...session, hut: drawnHut(), random: () => HIGHEST_ROLL })
    await visitAndLeave(user)

    const { user: reloadedUser } = await setupHutMap({
      ...session,
      hut: drawnHut(),
      random: () => LOWEST_ROLL
    })

    await hoverTile(reloadedUser, 2, 1)
    expectStatusBarText('Goldwyn the Seer (reach level 5)')
    await visitHut()
    expect(readMessage()).toBe('Second: not level 5 yet.')
  })

  test('stays abandoned after a reload, and the hero keeps the reward', async () => {
    const session = { quest: DONE_AT_ONCE, eventLog: createMemoryEventLog() }
    const { user } = await setupHutMap(session)
    await acceptReward(user)
    await stepOff()

    const { user: reloadedUser } = await setupHutMap(session)

    expect(await readExperience(reloadedUser)).toBe('Experience 500')
    await visitHut()
    expect(readMessage()).toBe('First: Abraham is gone.')
  })
})

describe('What a seer asks for', () => {
  test('a level: is done by a hero above that level', async () => {
    const { user } = await setupHutMap({
      quest: { level: 2 },
      hero: aSeerHero().withExperience(LEVEL_THREE_EXPERIENCE)
    })

    await visitHut()
    await closeInteractionModal(user)

    expect(readMessage()).toBe('First: level 2 reached. Accept?')
  })

  test('primary skills: is not done while one of several is too low', async () => {
    const { user } = await setupHutMap({ quest: { primarySkills: { attack: 2, knowledge: 4 } } })
    await visitAndLeave(user)

    await visitHut()

    expect(readMessage()).toBe('First: not 2 Attack and 4 Knowledge yet.')
  })

  test('primary skills: counts what a worn artifact adds', async () => {
    const { user } = await setupHutMap({
      quest: { primarySkills: { attack: 4 } },
      hero: aSeerHero().withArtifacts(['AXE'])
    })

    await visitHut()
    await closeInteractionModal(user)

    expect(readMessage()).toBe('First: 4 Attack mastered. Accept?')
  })

  const WOOD_AND_ORE = { resources: { WOOD_PILE: 10, ORE_PILE: 5 } }

  test('resources: is not done while the player is short of one of them', async () => {
    const { user } = await setupHutMap({
      quest: WOOD_AND_ORE,
      startingResources: { WOOD_PILE: 10, ORE_PILE: 4 }
    })
    await visitAndLeave(user)

    await visitHut()

    expect(readMessage()).toBe('First: that is not 10 Wood and 5 Ore.')
    expect(readMessagePictures()).toEqual(['10 Wood', '5 Ore'])
  })

  test('resources: takes them when the player says yes', async () => {
    const { user } = await setupHutMap({
      quest: WOOD_AND_ORE,
      startingResources: { WOOD_PILE: 12, ORE_PILE: 5 }
    })

    await acceptReward(user)

    expectResourceTotal('Wood', 2)
    expectResourceTotal('Ore', 0)
  })

  test('resources: takes nothing when the player says no', async () => {
    const { user } = await setupHutMap({
      quest: WOOD_AND_ORE,
      startingResources: { WOOD_PILE: 12, ORE_PILE: 5 }
    })
    await visitHut()
    await closeInteractionModal(user)

    await answerMessage(user, 'No')

    expectResourceTotal('Wood', 12)
    expectResourceTotal('Ore', 5)
  })
})

describe('What a seer gives', () => {
  test.each([
    {
      kind: 'experience',
      reward: { experience: 500 },
      picture: '500 Experience',
      read: readExperience,
      gained: 'Experience 500'
    },
    {
      kind: 'spell points',
      reward: { spellPoints: 15 },
      picture: '+15 Spell Points',
      read: (user) => readHeroScreen(user, () => readHeroScreenBox('Spell Points')),
      gained: 'Spell Points 25/10'
    },
    {
      kind: 'morale',
      reward: { morale: 2 },
      picture: '+2 Morale',
      read: (user) => readHeroScreen(user, () => readMoraleAndLuck(getHeroScreen())[0]),
      gained: 'Morale +2'
    },
    {
      kind: 'luck',
      reward: { luck: 1 },
      picture: '+1 Luck',
      read: (user) => readHeroScreen(user, () => readMoraleAndLuck(getHeroScreen())[1]),
      gained: 'Luck +1'
    },
    {
      kind: 'resources',
      reward: { resources: { GOLD_PILE: 500 } },
      picture: '500 Gold',
      read: () => getResourceBarItems().at(-1),
      gained: 'Gold 500'
    },
    {
      kind: 'a primary skill',
      reward: { primarySkills: { attack: 2 } },
      picture: '+2 Attack',
      read: (user) => readHeroScreen(user, () => readHeroScreenPrimarySkills()[0]),
      gained: 'Attack 4'
    },
    {
      kind: 'a secondary skill',
      reward: { secondarySkills: [{ skill: 'ARCHERY', level: 'ADVANCED' }] },
      picture: 'Advanced Archery',
      read: (user) => readHeroScreen(user, () => readHeroScreenSecondarySkills()[0]),
      gained: 'Advanced Archery'
    },
    {
      kind: 'an artifact',
      reward: { artifacts: ['AMULET'] },
      picture: 'Amulet',
      read: (user) => readHeroScreen(user, () => readHeroScreenArtifacts().Necklace),
      gained: 'Amulet'
    },
    {
      kind: 'a spell',
      reward: { spells: ['MAGIC_ARROW'] },
      picture: 'Magic Arrow',
      read: async (user) => (await readCombatSpells(user))[0],
      gained: 'Magic Arrow'
    },
    {
      kind: 'creatures',
      reward: { creatures: [{ creature: 'ARCHER', count: 6 }] },
      picture: '6 Archers',
      read: (user) => readHeroScreen(user, () => readHeroScreenArmy()[2]),
      gained: 'Archers 6'
    }
  ])('$kind', async ({ reward, picture, read, gained }) => {
    const { user } = await setupHutMap({ quest: DONE_AT_ONCE, reward })

    await visitHut()
    await closeInteractionModal(user)
    expect(readMessagePictures()).toEqual([picture])
    await answerMessage(user, 'Yes')

    expect(await read(user)).toBe(gained)
  })

  test('experience that brings a level opens the level-up window', async () => {
    const { user } = await setupHutMap({
      quest: DONE_AT_ONCE,
      reward: { experience: LEVEL_TWO_EXPERIENCE }
    })

    await acceptReward(user)

    expect(queryLevelUpPopup('Sir Christian')).toBeTruthy()
  })

  test('an artifact is lost to a hero with a full backpack, and the quest is done', async () => {
    const { user } = await setupHutMap({
      quest: DONE_AT_ONCE,
      hero: aSeerHero().withArtifacts(FULL_BACKPACK),
      reward: { artifacts: ['AMULET'] }
    })

    await visitHut()
    await closeInteractionModal(user)
    expect(readMessagePictures()).toEqual([])
    await answerMessage(user, 'Yes')

    expect(await readHeroScreen(user, () => readHeroScreenArtifacts().Necklace)).not.toBe('Amulet')
    await stepOff()
    await visitHut()
    expect(readMessage()).toBe('First: Abraham is gone.')
  })
})

describe('Status bar and popup', () => {
  test('say "Seer\'s Hut" before the player has been told the quest', async () => {
    const { user } = await setupHutMap({ quest: { level: 5 } })

    await hoverTile(user, 2, 1)

    expectStatusBarText("Seer's Hut")
    expect(await readPopupOnHut(user)).toEqual(["Seer's Hut"])
  })

  test('name the seer and what they want afterwards', async () => {
    const { user } = await setupHutMap({ quest: { level: 5 } })
    await visitAndLeave(user)

    await hoverTile(user, 2, 1)

    expectStatusBarText('Abraham the Seer (reach level 5)')
    expect(await readPopupOnHut(user)).toEqual(['Abraham the Seer', '(reach level 5)'])
  })

  test('say "Seer\'s Hut" again once the quest is done', async () => {
    const { user } = await setupHutMap({ quest: DONE_AT_ONCE })
    await acceptReward(user)
    await stepOff()

    await hoverTile(user, 2, 1)

    expectStatusBarText("Seer's Hut")
    expect(await readPopupOnHut(user)).toEqual(["Seer's Hut"])
  })
})
