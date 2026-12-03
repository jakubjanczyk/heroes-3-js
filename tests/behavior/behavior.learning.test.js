// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { queryLevelUpPopup, takeFromTreasureChest } from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import {
  clickBattleButton,
  closeBattleResults,
  readBattleResultsMessage,
  startBattle,
  waitForBattleResults
} from './battle.utils.js'
import { ARMY_THAT_WINS, aHero, aMonster, aScenario, aTreasureChest } from './builders.js'
import { clickHeroInHeroList, readHeroScreenBox } from './hero-screen.utils.js'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  resources: readGameData('resources.json'),
  monsters: readGameData('monsters.json'),
  secondarySkills: readGameData('secondary-skills.json')
}

const CHEST = { x: 1, y: 0 }
const TIER_2_CHEST_EXPERIENCE = 1000
const TWO_SWORDSMEN_EXPERIENCE = 70

const learning = (level) => [{ skill: 'LEARNING', level }]

const aLearner = ({ level = 'BASIC', experience = 0 } = {}) =>
  aHero()
    .withName('Hero')
    .withExperience(experience)
    .withSecondarySkills(level ? learning(level) : [])

const aChestScenario = (hero, chest = aTreasureChest()) =>
  aScenario().withSize(3).withEntities(hero, chest.at(1, 0)).withDefinitions(gameDefinitions)

const aFight = (hero) =>
  aScenario()
    .withSize(3)
    .withEntities(
      hero.withArmy(ARMY_THAT_WINS),
      aMonster().withType('SWORDSMAN').withCount(2).withStacks(1).at(1, 0)
    )
    .withDefinitions(gameDefinitions)

async function setupApp(scenario, { eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random: () => 0 },
    eventLog
  })
}

async function winByAutoCombat(user) {
  await clickBattleButton(user, 'Auto combat')
  await waitForBattleResults()
}

describe('Learning behavior', () => {
  test.each([
    { level: 'BASIC', experience: 1050 },
    { level: 'ADVANCED', experience: 1100 },
    { level: 'EXPERT', experience: 1150 }
  ])('a hero with $level Learning taking 1000 experience from a chest has $experience', async ({
    level,
    experience
  }) => {
    const { user } = await setupApp(aChestScenario(aLearner({ level })))

    await takeFromTreasureChest(user, CHEST, 'experience')

    await clickHeroInHeroList(user, 'Hero')
    expect(readHeroScreenBox('Experience')).toBe(`Experience ${experience}`)
  })

  test('a hero without Learning gets the experience the chest offers', async () => {
    const { user } = await setupApp(aChestScenario(aLearner({ level: null })))

    await takeFromTreasureChest(user, CHEST, 'experience')

    await clickHeroInHeroList(user, 'Hero')
    expect(readHeroScreenBox('Experience')).toBe(`Experience ${TIER_2_CHEST_EXPERIENCE}`)
  })

  test('a hero with Basic Learning winning a battle gets 5% more, rounded down', async () => {
    const { user } = await startBattle(aFight(aLearner()))
    await winByAutoCombat(user)
    await closeBattleResults(user)

    await clickHeroInHeroList(user, 'Hero')

    expect(readHeroScreenBox('Experience')).toBe('Experience 73')
  })

  test('the battle results window names the experience before Learning', async () => {
    const { user } = await startBattle(aFight(aLearner()))

    await winByAutoCombat(user)

    expect(readBattleResultsMessage()[1]).toBe(
      `For valor in combat, Hero receives ${TWO_SWORDSMEN_EXPERIENCE} experience`
    )
  })

  test('the extra experience can take the hero up a level the chest alone would not', async () => {
    const hero = aLearner({ level: 'EXPERT', experience: 1450 })
    const { user } = await setupApp(aChestScenario(hero, aTreasureChest().withTier(1)))

    await takeFromTreasureChest(user, CHEST, 'experience')

    expect(queryLevelUpPopup()).toBeTruthy()
  })

  test('after a reload the hero keeps the raised experience', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aChestScenario(aLearner())
    const { user: firstUser } = await setupApp(scenario, { eventLog })
    await takeFromTreasureChest(firstUser, CHEST, 'experience')

    const { user } = await setupApp(scenario, { eventLog })

    await clickHeroInHeroList(user, 'Hero')
    expect(readHeroScreenBox('Experience')).toBe('Experience 1050')
  })
})
