// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectMonsterNotPresent,
  holdRightButtonOn,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  answerMessage,
  clickEndTurn,
  closeInteractionModal,
  endTurns,
  expectResourceTotal,
  expectStatusBarText,
  getHeroInfoBox,
  getHeroInHeroList,
  getInteractionModal,
  getResourceBarItems,
  queryLevelUpPopup,
  readHeroListSpellPoints,
  readMessage,
  readMessageButtons,
  readMessageDetails,
  readMessagePictures,
  readMoraleAndLuck,
  readMovementPointsOf,
  readPrimarySkills
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  closeBattleResults,
  LOWEST_ROLLS,
  pickSpell,
  shootAt,
  waitForBattleResults,
  winBattle
} from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aBonusObject,
  aCreatureDefinition,
  aHero,
  aMonster,
  anArtifactDefinition,
  aScenario,
  aTown
} from './builders.js'
import {
  clickHeroInHeroList,
  closeHeroScreen,
  getHeroScreen,
  readHeroScreenArmy,
  readHeroScreenArtifacts,
  readHeroScreenBackpack,
  readHeroScreenBox,
  readHeroScreenPrimarySkills,
  readHeroScreenSecondarySkills
} from './hero-screen.utils.js'
import { aSeersHutDefinition } from './quest-objects.utils.js'
import {
  clickSpellBookControl,
  getCastSpellButton,
  openSpellBookFromMap,
  readSpellBookSpellNames
} from './spell-book.utils.js'
import { releaseRightButton } from './town-screen.utils.js'

const LEVEL_TWO_EXPERIENCE = 1000
const LEVEL_THREE_EXPERIENCE = 2000
const FULL_BACKPACK = new Array(65).fill('AXE')
const FULL_BACKPACK_BUT_ONE = new Array(64).fill('AXE')

// Shoots before anything else moves, and is worth so much that what it leaves of a weak army flees.
const CRUSHER = aCreatureDefinition()
  .withName('Crusher')
  .withNamePlural('Crushers')
  .withAttack(0)
  .withDamage({ min: 10, max: 10 })
  .withSpeed(20)
  .withAbilities(['ranged'])
  .withShots(12)
  .withAiValue(10000)
  .build()

const SPRINTER = aCreatureDefinition()
  .withName('Sprinter')
  .withNamePlural('Sprinters')
  .withAttack(0)
  .withDefense(0)
  .withDamage({ min: 1, max: 1 })
  .withHealth(10)
  .withSpeed(10)
  .withAiValue(10)
  .build()

const COMPUTER_TURN_MS = 2000

const hutDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  monsters: { ...readGameData('monsters.json'), CRUSHER, SPRINTER },
  resources: readGameData('resources.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  spells: readGameData('spells.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  artifacts: {
    AXE: anArtifactDefinition().withName('Axe').withPrimarySkills({ attack: 2 }).build(),
    AMULET: anArtifactDefinition().withName('Amulet').withSlot('NECKLACE').build(),
    HELM: anArtifactDefinition().withName('Helm').withSlot('HELMET').build(),
    CLOAK: anArtifactDefinition().withName('Cloak').withSlot('CAPE').build(),
    BOOTS: anArtifactDefinition().withName('Boots').withSlot('FEET').build(),
    OTHER_CLOAK: anArtifactDefinition().withName('Other Cloak').withSlot('CAPE').build(),
    TOME: anArtifactDefinition()
      .withName('Tome')
      .withSlot('MISC')
      .withGrantsSpellBook(true)
      .build(),
    SPELL_SCROLL: anArtifactDefinition()
      .withName('Spell Scroll')
      .withSlot('MISC')
      .withClass('SCROLL')
      .build(),
    REGALIA: anArtifactDefinition()
      .withName('Regalia')
      .withSlot('CAPE')
      .withParts(['HELM', 'CLOAK', 'BOOTS'])
      .build()
  },
  bonusObjects: {
    HUT: aSeersHutDefinition(),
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

const stack = (creature, count) => ({ creature, count })

// The hut's entrance is at (2, 1) with the hero right below it; the camp at (4, 1) adds 1 Attack.
function setupHutMap({
  quest,
  reward,
  hut = aHut(),
  hero = aSeerHero(),
  others = [],
  size = [5, 3],
  startingResources = {},
  random,
  eventLog
} = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: aScenario()
      .withSize(...size)
      .withEntities(
        hero.at(2, 2),
        ...others,
        quest ? hut.withQuest(quest).withReward(reward ?? { experience: 500 }) : hut,
        aBonusObject().withId('camp').withType('CAMP').at(4, 1)
      )
      .withDefinitions(hutDefinitions)
      .withStartingResources(startingResources)
      .build(),
    appConfig: { fadeOutMsByKind: { MONSTER: 0 }, ...(random ? { random } : {}) },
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

async function refuseReward(user) {
  await visitHut()
  await closeInteractionModal(user)
  await answerMessage(user, 'No')
}

async function readHeroScreen(user, read) {
  await clickHeroInHeroList(user, 'Sir Christian')
  const value = read()
  await closeHeroScreen(user)
  return value
}

const readWorn = (user) => readHeroScreen(user, readHeroScreenArtifacts)
const readBackpack = (user) => readHeroScreen(user, readHeroScreenBackpack)
const readArmy = (user) => readHeroScreen(user, readHeroScreenArmy)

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

const anEnemyHero = (army = [stack('PIKEMAN', 1)]) =>
  aHero().withId('hero-3').withName('Edric').ownedBy('blue').withArmy(army).at(3, 2)

// A computer's hero retreats only when a tavern can take it in.
const aTavernTown = () =>
  aTown().withId('blue-town').ownedBy('blue').withBuildings(['TAVERN']).at(9, 8)

const skeletons = () => aMonster().withId('skeletons').withType('SKELETON').withCount(10).at(3, 2)

const aHunt = (quest, others) => ({
  quest,
  hero: aSeerHero().withArmy(ARMY_THAT_WINS),
  others,
  size: [12, 12],
  random: LOWEST_ROLLS
})
const aHeroHunt = (enemy = anEnemyHero(), ...others) =>
  aHunt({ beatenHero: 'Edric' }, [enemy, ...others])
const aMonsterHunt = (monster, ...others) =>
  aHunt({ beatenMonster: 'skeletons' }, [monster, ...others])

async function beatTheTarget(user) {
  await walkTo(3, 2)
  await waitMs()
  await winBattle(user)
  await waitMs()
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
      others: [aHero().withId('hero-2').withName('Valeska').at(1, 2)]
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

  test("shows a primary skill gained as the reward in the hero's box at once", async () => {
    const { user } = await setupHutMap({
      quest: DONE_AT_ONCE,
      reward: { primarySkills: { attack: 2 } }
    })

    await acceptReward(user)

    expect(readPrimarySkills(getHeroInfoBox())[0]).toBe('Attack 4')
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

  test('artifacts: names and pictures the artifacts the seer wants', async () => {
    await setupHutMap({ quest: { artifacts: ['AXE', 'AMULET'] } })

    await visitHut()

    expect(readMessage()).toBe('First: find the Axe and Amulet.')
    expect(readMessagePictures()).toEqual(['Axe', 'Amulet'])
  })

  test('artifacts: is not done while the hero lacks one of several', async () => {
    const { user } = await setupHutMap({
      quest: { artifacts: ['AXE', 'AMULET'] },
      hero: aSeerHero().withArtifacts(['AXE'])
    })
    await visitAndLeave(user)

    await visitHut()

    expect(readMessage()).toBe('First: no Axe and Amulet yet?')
  })

  test('artifacts: takes a worn artifact when the player says yes', async () => {
    const { user } = await setupHutMap({
      quest: { artifacts: ['AXE'] },
      hero: aSeerHero().withArtifacts(['AXE', 'AMULET'])
    })

    await acceptReward(user)

    expect(await readWorn(user)).toEqual({ Necklace: 'Amulet' })
  })

  test('artifacts: takes an artifact from the backpack when the player says yes', async () => {
    const { user } = await setupHutMap({
      quest: { artifacts: ['CLOAK'] },
      hero: aSeerHero().withArtifacts(['OTHER_CLOAK', 'CLOAK', 'OTHER_CLOAK'])
    })

    await acceptReward(user)

    expect(await readBackpack(user)).toEqual(['Other Cloak'])
  })

  test('artifacts: takes nothing when the player says no', async () => {
    const { user } = await setupHutMap({
      quest: { artifacts: ['AXE'] },
      hero: aSeerHero().withArtifacts(['AXE'])
    })

    await refuseReward(user)

    expect(await readWorn(user)).toEqual({ Weapon: 'Axe' })
  })

  test('artifacts: takes the loose copy and leaves the assembled combination whole', async () => {
    const { user } = await setupHutMap({
      quest: { artifacts: ['HELM'] },
      hero: aSeerHero().withArtifacts(['REGALIA', 'HELM'])
    })

    await acceptReward(user)

    expect(await readWorn(user)).toEqual({ Cape: 'Regalia', Helmet: 'Locked', Feet: 'Locked' })
    expect(await readBackpack(user)).toEqual([])
  })

  test('artifacts: takes a part out of a worn combination and leaves the other parts worn', async () => {
    const { user } = await setupHutMap({
      quest: { artifacts: ['HELM'] },
      hero: aSeerHero().withArtifacts(['REGALIA'])
    })

    await acceptReward(user)

    expect(await readWorn(user)).toEqual({ Cape: 'Cloak', Feet: 'Boots' })
  })

  test('artifacts: takes a part out of a combination in the backpack and leaves the other parts there', async () => {
    const { user } = await setupHutMap({
      quest: { artifacts: ['HELM'] },
      hero: aSeerHero().withArtifacts(['OTHER_CLOAK', 'REGALIA'])
    })

    await acceptReward(user)

    expect(await readWorn(user)).toEqual({ Cape: 'Other Cloak' })
    expect(await readBackpack(user)).toEqual(['Cloak', 'Boots'])
  })

  test("artifacts: is not done when the backpack has no room for the combination's other parts", async () => {
    const { user } = await setupHutMap({
      quest: { artifacts: ['HELM'] },
      hero: aSeerHero().withArtifacts(['OTHER_CLOAK', ...FULL_BACKPACK_BUT_ONE, 'REGALIA'])
    })
    await visitAndLeave(user)

    await visitHut()

    expect(readMessage()).toBe('First: no Helm yet?')
  })

  const TEN_PIKEMEN = { creatures: [{ creature: 'PIKEMAN', count: 10 }] }

  test('creatures: names the creatures the seer wants, with their number under the picture', async () => {
    await setupHutMap({
      quest: {
        creatures: [
          { creature: 'PIKEMAN', count: 20 },
          { creature: 'ARCHER', count: 1 }
        ]
      }
    })

    await visitHut()

    expect(readMessage()).toBe('First: send me Pikemen and Archer.')
    expect(readMessagePictures()).toEqual(['20 Pikemen', '1 Archer'])
  })

  test('creatures: is not done while the hero has too few', async () => {
    const { user } = await setupHutMap({
      quest: { creatures: [{ creature: 'PIKEMAN', count: 11 }] }
    })
    await visitAndLeave(user)

    await visitHut()

    expect(readMessage()).toBe('First: too few Pikemen.')
  })

  test('creatures: does not count upgraded creatures', async () => {
    const { user } = await setupHutMap({
      quest: TEN_PIKEMEN,
      hero: aSeerHero().withArmy([
        { creature: 'PIKEMAN', count: 9 },
        { creature: 'HALBERDIER', count: 10 }
      ])
    })
    await visitAndLeave(user)

    await visitHut()

    expect(readMessage()).toBe('First: too few Pikemen.')
  })

  test('creatures: takes them from several stacks when the player says yes', async () => {
    const { user } = await setupHutMap({
      quest: TEN_PIKEMEN,
      hero: aSeerHero().withArmy([
        { creature: 'PIKEMAN', count: 6 },
        { creature: 'CENTAUR', count: 10 },
        { creature: 'PIKEMAN', count: 7 }
      ])
    })

    await acceptReward(user)

    expect(await readArmy(user)).toEqual(['', 'Centaurs 10', 'Pikemen 3', '', '', '', ''])
  })

  test('creatures: takes nothing when the player says no', async () => {
    const { user } = await setupHutMap({ quest: TEN_PIKEMEN })

    await refuseReward(user)

    expect(await readArmy(user)).toEqual(['Pikemen 10', 'Centaurs 10', '', '', '', '', ''])
  })

  test("creatures: is not done when it would take the hero's whole army", async () => {
    const { user } = await setupHutMap({
      quest: TEN_PIKEMEN,
      hero: aSeerHero().withArmy([{ creature: 'PIKEMAN', count: 10 }])
    })
    await visitAndLeave(user)

    await visitHut()

    expect(readMessage()).toBe('First: too few Pikemen.')
  })

  test('creatures: takes the whole army when the reward brings creatures', async () => {
    const { user } = await setupHutMap({
      quest: TEN_PIKEMEN,
      hero: aSeerHero().withArmy([{ creature: 'PIKEMAN', count: 10 }]),
      reward: { creatures: [{ creature: 'ARCHER', count: 6 }] }
    })

    await acceptReward(user)

    expect(await readArmy(user)).toEqual(['Archers 6', '', '', '', '', '', ''])
  })

  const aSecondHero = () => aHero().withId('hero-2').withName('Valeska').at(1, 2)

  test('a hero: names and pictures the hero the seer wants', async () => {
    await setupHutMap({ quest: { hero: 'Gem' } })

    await visitHut()

    expect(readMessage()).toBe('First: this is for Gem alone.')
    expect(readMessagePictures()).toEqual(['Gem'])
  })

  test("a hero: turns away another of the player's heroes", async () => {
    const { user } = await setupHutMap({
      quest: { hero: 'Valeska' },
      others: [aSecondHero()]
    })
    await visitAndLeave(user)

    await visitHut()

    expect(readMessage()).toBe('First: you are not Valeska.')
    expect(readMessageButtons()).toEqual(['OK'])
  })

  test('a hero: offers the reward to the hero the seer wants', async () => {
    const { user } = await setupHutMap({
      quest: { hero: 'Valeska' },
      others: [aSecondHero()]
    })
    await visitAndLeave(user)

    await user.click(getHeroInHeroList('Valeska'))
    await visitHut()

    expect(readMessage()).toBe('First: it is you, Valeska. Accept?')
    expect(readMessageButtons()).toEqual(['Yes', 'No'])
  })

  test('a flag: names the colour and pictures its flag', async () => {
    await setupHutMap({ quest: { player: 'blue' } })

    await visitHut()

    expect(readMessage()).toBe('First: a prize for the blue flag.')
    expect(readMessagePictures()).toEqual(['Blue flag'])
  })

  test('a flag: turns away a hero of another colour', async () => {
    const { user } = await setupHutMap({ quest: { player: 'blue' } })
    await visitAndLeave(user)

    await visitHut()

    expect(readMessage()).toBe('First: your flag is not blue.')
    expect(readMessageButtons()).toEqual(['OK'])
  })

  test('a flag: offers the reward to a hero of that colour', async () => {
    const { user } = await setupHutMap({ quest: { player: 'red' } })

    await visitHut()
    await closeInteractionModal(user)

    expect(readMessage()).toBe('First: you bear the red flag. Accept?')
    expect(readMessageButtons()).toEqual(['Yes', 'No'])
  })

  test('beating a hero: names and pictures the hero the seer wants beaten', async () => {
    await setupHutMap(aHeroHunt())

    await visitHut()

    expect(readMessage()).toBe('First: bring Edric to justice.')
    expect(readMessagePictures()).toEqual(['Edric'])
  })

  test('beating a hero: offers the reward once the player has beaten them', async () => {
    const { user } = await setupHutMap(aHeroHunt())
    await visitAndLeave(user)
    await beatTheTarget(user)

    await visitHut()

    expect(readMessage()).toBe('First: Edric is no more. Accept?')
    expect(readMessageButtons()).toEqual(['Yes', 'No'])
  })

  test('beating a hero: offers the reward once they have retreated from the player', async () => {
    const { user } = await setupHutMap({
      ...aHeroHunt(anEnemyHero([stack('SPRINTER', 15)]), aTavernTown()),
      hero: aSeerHero().withArmy([stack('CRUSHER', 10)])
    })
    await visitAndLeave(user)
    await walkTo(3, 2)
    await waitMs()
    await shootAt(user, 6, 15)
    await waitForBattleResults()
    await closeBattleResults(user)

    await visitHut()

    expect(readMessage()).toBe('First: Edric is no more. Accept?')
  })

  test('beating monsters: names and pictures the creatures, with no number', async () => {
    await setupHutMap(aMonsterHunt(skeletons().at(4, 4)))

    await visitHut()

    expect(readMessage()).toBe('First: rid the central region of the Skeletons.')
    expect(readMessagePictures()).toEqual(['Skeletons'])
  })

  test.each([
    { region: 'northern', x: 7, y: 3 },
    { region: 'northeastern', x: 8, y: 3 },
    { region: 'eastern', x: 8, y: 4 },
    { region: 'southeastern', x: 8, y: 8 },
    { region: 'southern', x: 4, y: 8 },
    { region: 'southwestern', x: 3, y: 8 },
    { region: 'western', x: 3, y: 7 },
    { region: 'northwestern', x: 0, y: 3 },
    { region: 'central', x: 7, y: 7 }
  ])('beating monsters: says they are in the $region part of the map', async ({ region, x, y }) => {
    await setupHutMap(aMonsterHunt(skeletons().at(x, y)))

    await visitHut()

    expect(readMessage()).toBe(`First: rid the ${region} region of the Skeletons.`)
  })

  test('beating monsters: offers the reward once the player has beaten them', async () => {
    const { user } = await setupHutMap(aMonsterHunt(skeletons()))
    await beatTheTarget(user)

    await visitHut()
    await closeInteractionModal(user)

    expect(readMessage()).toBe('First: the Skeletons are gone. Accept?')
    expect(readMessageButtons()).toEqual(['Yes', 'No'])
  })

  test('beating monsters: offers the reward once they have fled from the player', async () => {
    const { user } = await setupHutMap(
      aMonsterHunt(skeletons().withNeverFlees(false).withDisposition('HOSTILE'))
    )
    await walkTo(3, 2)
    await answerMessage(user, 'No')
    await waitMs()

    await visitHut()
    await closeInteractionModal(user)

    expect(readMessage()).toBe('First: the Skeletons are gone. Accept?')
  })

  test('beating monsters: offers the reward once they have joined the player', async () => {
    const { user } = await setupHutMap(
      aMonsterHunt(skeletons().withNeverFlees(false).withDisposition('COMPLIANT'))
    )
    await walkTo(3, 2)
    await answerMessage(user, 'Yes')
    await waitMs()

    await visitHut()
    await closeInteractionModal(user)

    expect(readMessage()).toBe('First: the Skeletons are gone. Accept?')
  })

  test("beating monsters: offers the reward when they fell together with the hero's last stack", async () => {
    const { user } = await setupHutMap({
      ...aMonsterHunt(skeletons(), aSecondHero()),
      hero: aSeerHero()
        .withPrimarySkills({ attack: 0, defense: 0, power: 10, knowledge: 10 })
        .withArmy([stack('PIKEMAN', 1)])
        .withSpells(['ARMAGEDDON'])
    })
    await walkTo(3, 2)
    await waitMs()
    await pickSpell(user, 'Armageddon')
    await waitForBattleResults()
    await closeBattleResults(user)

    await visitHut()
    await closeInteractionModal(user)

    expect(readMessage()).toBe('First: the Skeletons are gone. Accept?')
  })

  test('beating monsters: is not done when another player beat them', async () => {
    const { user } = await setupHutMap({
      ...aMonsterHunt(skeletons().at(27, 2), anEnemyHero([stack('ANGEL', 1)]).at(24, 2)),
      size: [30, 3]
    })
    await visitAndLeave(user)
    await clickEndTurn(user)
    await waitMs(COMPUTER_TURN_MS)
    expectMonsterNotPresent('skeletons')

    await visitHut()

    expect(readMessage()).toBe('First: the Skeletons are still there.')
    expect(readMessageButtons()).toEqual(['OK'])
  })
})

describe('A quest with a time limit', () => {
  test('says how many days are left when the seer tells the quest', async () => {
    await setupHutMap({ quest: { level: 5, lastDay: 7 } })

    await visitHut()

    expect(readMessage()).toBe('First: reach level 5. Return in 6 days.')
  })

  test.each([
    { when: 'the day before the last', turns: 1, reminder: 'Return in 1 days.' },
    { when: 'the last day', turns: 2, reminder: 'Return in 0 days.' }
  ])('says how many days are left when the seer reminds the hero on $when', async ({
    turns,
    reminder
  }) => {
    const { user } = await setupHutMap({ quest: { level: 5, lastDay: 3 } })
    await visitAndLeave(user)
    await endTurns(user, turns)

    await visitHut()

    expect(readMessage()).toBe(`First: not level 5 yet. ${reminder}`)
  })

  test('says how many days are left before offering the reward to a first visitor who already fulfils it', async () => {
    const { user } = await setupHutMap({ quest: { ...DONE_AT_ONCE, lastDay: 3 } })

    await visitHut()
    expect(readMessage()).toBe('First: reach level 1. Return in 2 days.')
    await closeInteractionModal(user)

    expect(readMessage()).toBe('First: level 1 reached. Accept?')
  })

  test('offers the reward on the last day', async () => {
    const { user } = await setupHutMap({ quest: { ...ATTACK_THREE, lastDay: 3 } })
    await visitAndLeave(user)
    await trainAtTheCamp(user)
    await endTurns(user, 2)

    await visitHut()

    expect(readMessage()).toBe('First: 3 Attack mastered. Accept?')
    expect(readMessageButtons()).toEqual(['Yes', 'No'])
  })

  test('says it is abandoned the day after, to a hero who has done what the seer asked', async () => {
    const { user } = await setupHutMap({ quest: { ...ATTACK_THREE, lastDay: 3 } })
    await visitAndLeave(user)
    await trainAtTheCamp(user)
    await endTurns(user, 3)

    await visitHut()

    expect(readMessage()).toBe('First: Abraham is gone.')
    expect(readMessageButtons()).toEqual(['OK'])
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

describe('More on the reward', () => {
  test.each([
    {
      kind: 'Knowledge',
      reward: { primarySkills: { knowledge: 2 } },
      shown: 'the higher maximum on the spell points bar in the hero list',
      read: () => readHeroListSpellPoints().max,
      value: '30'
    },
    {
      kind: 'Logistics',
      reward: { secondarySkills: [{ skill: 'LOGISTICS', level: 'BASIC' }] },
      shown: 'the higher maximum on the movement bar',
      read: () => readMovementPointsOf('Sir Christian').max,
      value: '1716'
    },
    {
      kind: 'an artifact that gives a spell book',
      hero: aSeerHero().withSpellBook(false),
      reward: { artifacts: ['TOME'] },
      shown: 'Cast spell enabled',
      read: () => getCastSpellButton().disabled,
      value: false
    },
    {
      kind: 'a Spell Scroll',
      reward: { artifacts: ['SPELL_SCROLL:MAGIC_ARROW'] },
      shown: 'a message naming its spell',
      read: readMessage,
      value:
        'You find a spell scroll inscribed with the Magic Arrow spell. You toss it into your backpack.'
    }
  ])('given a reward of $kind when the player says yes then they see $shown', async ({
    hero,
    reward,
    read,
    value
  }) => {
    const { user } = await setupHutMap({ quest: DONE_AT_ONCE, hero, reward })

    await acceptReward(user)

    expect(read()).toBe(value)
  })

  test('given a hero missing two parts of a combination when the reward is both then the question to assemble it is asked once', async () => {
    const { user } = await setupHutMap({
      quest: DONE_AT_ONCE,
      hero: aSeerHero().withArtifacts(['HELM']),
      reward: { artifacts: ['CLOAK', 'BOOTS'] }
    })

    await acceptReward(user)

    expect(readMessageDetails()).toEqual([
      'You possess all of the components needed to assemble the Regalia.  Do you wish to assemble this artifact?'
    ])
    await answerMessage(user, 'No')
    expect(readMessage()).toBeNull()
  })

  test('given a hero with Basic Learning when the reward is experience then they get it raised by Learning', async () => {
    const { user } = await setupHutMap({
      quest: DONE_AT_ONCE,
      hero: aSeerHero().withSecondarySkills([{ skill: 'LEARNING', level: 'BASIC' }]),
      reward: { experience: 500 }
    })

    await acceptReward(user)

    expect(await readExperience(user)).toBe('Experience 525')
  })

  test('an artifact fits in the backpack place the one handed over leaves', async () => {
    const { user } = await setupHutMap({
      quest: { artifacts: ['CLOAK'] },
      hero: aSeerHero().withArtifacts(['OTHER_CLOAK', ...FULL_BACKPACK_BUT_ONE, 'CLOAK']),
      reward: { artifacts: ['AMULET'] }
    })

    await visitHut()
    await closeInteractionModal(user)
    expect(readMessagePictures()).toEqual(['Amulet'])
    await answerMessage(user, 'Yes')

    expect((await readWorn(user)).Necklace).toBe('Amulet')
  })

  test('creatures fit in the army slot the ones handed over leave', async () => {
    const OTHER_SIX = ['CENTAUR', 'GRIFFIN', 'SWORDSMAN', 'MONK', 'CAVALIER', 'ANGEL']
    const { user } = await setupHutMap({
      quest: { creatures: [{ creature: 'PIKEMAN', count: 10 }] },
      hero: aSeerHero().withArmy([
        { creature: 'PIKEMAN', count: 10 },
        ...OTHER_SIX.map((creature) => ({ creature, count: 1 }))
      ]),
      reward: { creatures: [{ creature: 'ARCHER', count: 6 }] }
    })

    await visitHut()
    await closeInteractionModal(user)
    expect(readMessagePictures()).toEqual(['6 Archers'])
    await answerMessage(user, 'Yes')

    expect((await readArmy(user))[0]).toBe('Archers 6')
  })
})

describe('After a reload', () => {
  test('a beaten hero still counts', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupHutMap({ ...aHeroHunt(), eventLog })
    await beatTheTarget(user)

    const { user: reloadedUser } = await setupHutMap({ ...aHeroHunt(), eventLog })
    await visitHut()
    await closeInteractionModal(reloadedUser)

    expect(readMessage()).toBe('First: Edric is no more. Accept?')
  })

  test('beaten monsters still count', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupHutMap({ ...aMonsterHunt(skeletons()), eventLog })
    await beatTheTarget(user)

    const { user: reloadedUser } = await setupHutMap({ ...aMonsterHunt(skeletons()), eventLog })
    await visitHut()
    await closeInteractionModal(reloadedUser)

    expect(readMessage()).toBe('First: the Skeletons are gone. Accept?')
  })

  test.each([
    {
      handedOver: 'artifacts',
      quest: { artifacts: ['AXE'] },
      read: readWorn,
      left: { Necklace: 'Amulet' }
    },
    {
      handedOver: 'creatures',
      quest: { creatures: [{ creature: 'PIKEMAN', count: 4 }] },
      read: readArmy,
      left: ['Pikemen 6', 'Centaurs 10', '', '', '', '', '']
    }
  ])('the $handedOver handed over are still gone', async ({ quest, read, left }) => {
    const session = { quest, eventLog: createMemoryEventLog() }
    const aCarrier = () => aSeerHero().withArtifacts(['AXE', 'AMULET'])
    const { user } = await setupHutMap({ ...session, hero: aCarrier() })
    await acceptReward(user)

    const { user: reloadedUser } = await setupHutMap({ ...session, hero: aCarrier() })

    expect(await read(reloadedUser)).toEqual(left)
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

  test('say "Seer\'s Hut" again once the last day has passed', async () => {
    const { user } = await setupHutMap({ quest: { level: 5, lastDay: 3 } })
    await visitAndLeave(user)
    await endTurns(user, 3)

    await hoverTile(user, 2, 1)

    expectStatusBarText("Seer's Hut")
    expect(await readPopupOnHut(user)).toEqual(["Seer's Hut"])
  })
})
