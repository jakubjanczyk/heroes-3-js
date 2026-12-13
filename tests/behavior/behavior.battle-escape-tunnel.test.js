// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { getHeroEntity, getTownEntity, readOwnerFlags } from './adventure-map.utils.js'
import { clickEndTurn, getTownInTownList, readTownList } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  clickBattleButton,
  closeBattleResults,
  getBattleButton,
  LOWEST_ROLLS,
  readBattleResultsMessage,
  readBattleResultsSide,
  readBattleStacks,
  retreat,
  startBattle,
  waitForBattleResults
} from './battle.utils.js'
import { aCreatureDefinition, aHero, aScenario, aTown, aTownDefinition } from './builders.js'
import { openTavern, readGarrison, readHeroesForHire } from './town-screen.utils.js'

const WEAKLING = aCreatureDefinition()
  .withName('Weakling')
  .withNamePlural('Weaklings')
  .withAttack(0)
  .withDefense(0)
  .withDamage({ min: 1, max: 1 })
  .withHealth(1)
  .withSpeed(1)
  .withAiValue(60)
  .build()

const PAPER_TIGER = aCreatureDefinition()
  .withName('Paper Tiger')
  .withNamePlural('Paper Tigers')
  .withAttack(50)
  .withDefense(50)
  .withDamage({ min: 100, max: 100 })
  .withHealth(1000)
  .withSpeed(20)
  .withAiValue(1)
  .build()

const MITE = aCreatureDefinition()
  .withName('Mite')
  .withNamePlural('Mites')
  .withAttack(0)
  .withDefense(0)
  .withDamage({ min: 1, max: 1 })
  .withHealth(1)
  .withSpeed(1)
  .withAiValue(1)
  .build()

const CRUSHER = aCreatureDefinition()
  .withName('Crusher')
  .withNamePlural('Crushers')
  .withAttack(0)
  .withDefense(0)
  .withDamage({ min: 10, max: 10 })
  .withHealth(100)
  .withSpeed(2)
  .withAbilities(['ranged'])
  .withShots(12)
  .withAiValue(1000)
  .build()

const BURROW = 'BURROW'

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  resources: readGameData('resources.json'),
  monsters: { ...readGameData('monsters.json'), WEAKLING, PAPER_TIGER, MITE, CRUSHER },
  heroes: readGameData('heroes.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  towns: {
    ...readGameData('towns.json'),
    [BURROW]: aTownDefinition()
      .withName('Burrow')
      .withBuildings({
        TUNNEL: { name: 'Tunnel', cost: { GOLD_PILE: 2000 }, defenderMayRetreat: true }
      })
      .build()
  }
}

const COMPUTER_TURN_MS = 2000

const HERO = 'Lord Haart'
const BLUE_HERO = 'Valeska'
const TOWN = 'Whitemoon'
const OTHER_TOWN = 'Greenvale'

const NO_SKILLS = { attack: 0, defense: 0, power: 1, knowledge: 1 }

const FORT_CAPTURE_EXPERIENCE = 500

const stack = (creature, count) => ({ creature, count })

const GATE = { x: 20, y: 2 }

const aWhitemoonWithTheTunnel = () =>
  aTown()
    .withId('town-1')
    .withType(BURROW)
    .named(TOWN)
    .ownedByPlayer()
    .withBuildings(['TUNNEL'])
    .withGarrison([stack('WEAKLING', 2)])
    .at(GATE.x, GATE.y)

const aGreenvaleWithATavern = () =>
  aTown().withId('town-2').named(OTHER_TOWN).ownedByPlayer().withBuildings(['TAVERN']).at(8, 2)

const aRedHeroInTown = () =>
  aHero()
    .withName(HERO)
    .withPrimarySkills(NO_SKILLS)
    .withArmy([stack('PAPER_TIGER', 1)])
    .at(GATE.x, GATE.y)

const aBlueAttacker = () =>
  aHero()
    .withId('hero-2')
    .withName(BLUE_HERO)
    .ownedBy('blue')
    .withPrimarySkills(NO_SKILLS)
    .withArmy([stack('WEAKLING', 10)])
    .at(20, 5)

const aSiegeOfTheRedTown = () =>
  aScenario()
    .withSize(30, 6)
    .withEntities(
      aWhitemoonWithTheTunnel(),
      aGreenvaleWithATavern(),
      aRedHeroInTown(),
      aBlueAttacker()
    )
    .withDefinitions(definitions)

const setupApp = (scenario, options = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random: LOWEST_ROLLS, interactionModalTransitionMs: 0 },
    ...options
  })

async function startBlueSiege(options) {
  const app = await setupApp(aSiegeOfTheRedTown(), options)
  await clickEndTurn(app.user)
  await waitMs(COMPUTER_TURN_MS)
  return app
}

async function retreatFromTheSiege(options) {
  const app = await startBlueSiege(options)
  await retreat(app.user)
  return app
}

async function retreatAndCloseResults(options) {
  const app = await retreatFromTheSiege(options)
  await closeBattleResults(app.user)
  await waitMs(COMPUTER_TURN_MS)
  return app
}

const readTownFlags = () => readOwnerFlags(getTownEntity('town-1'))

describe('the Escape Tunnel', () => {
  describe("the player's hero defends a town with the tunnel", () => {
    test('Retreat is enabled for the red hero', async () => {
      await startBlueSiege()

      expect(getBattleButton('Retreat').disabled).toBe(false)
    })

    test('Surrender stays disabled for the red hero', async () => {
      await startBlueSiege()

      expect(getBattleButton('Surrender').disabled).toBe(true)
    })

    test('given the red hero retreats then the results window says the hero fled', async () => {
      await retreatFromTheSiege()

      expect(readBattleResultsMessage()).toEqual([`The cowardly ${HERO} flees from battle.`])
    })

    test("given the red hero retreated then the town flies blue's flag", async () => {
      await retreatAndCloseResults()

      expect(readTownFlags()).toEqual(['Blue player flag'])
    })

    test("given the red hero retreated then the town is gone from the player's town list", async () => {
      await retreatAndCloseResults()

      expect(readTownList()).toEqual([OTHER_TOWN])
    })

    test('given the red hero retreated then the hero is gone from the map', async () => {
      await retreatAndCloseResults()

      expect(getHeroEntity('hero-1')).toBeNull()
    })

    test("given the red hero retreated then another red town's tavern offers the hero", async () => {
      const { user } = await retreatAndCloseResults()

      await user.dblClick(getTownInTownList(OTHER_TOWN))
      await openTavern(user)

      expect(readHeroesForHire()).toContain(HERO)
    })

    test("given the red hero retreated when the page reloads then the town is still blue's", async () => {
      const eventLog = createMemoryEventLog()
      await retreatAndCloseResults({ eventLog })

      await setupApp(aSiegeOfTheRedTown(), { eventLog })
      await waitMs()

      expect(readTownFlags()).toEqual(['Blue player flag'])
    })

    test('given the red hero retreated when the page reloads then the hero is still gone', async () => {
      const eventLog = createMemoryEventLog()
      await retreatAndCloseResults({ eventLog })

      await setupApp(aSiegeOfTheRedTown(), { eventLog })
      await waitMs()

      expect(getHeroEntity('hero-1')).toBeNull()
    })
  })

  describe('the player attacks a blue hero in a town with the tunnel', () => {
    const MITES = 600
    const CRUSHERS = 10
    const BLUE_ENTRANCE = { x: 4, y: 3 }

    const aBlueTownWithTheTunnel = () =>
      aTown()
        .withId('blue-town')
        .withType(BURROW)
        .named('Rockland')
        .ownedBy('blue')
        .withBuildings(['TUNNEL', 'FORT', 'TAVERN'])
        .withGarrison([stack('MITE', 1)])
        .at(BLUE_ENTRANCE.x, BLUE_ENTRANCE.y)

    const aBlueTownWithATavern = () =>
      aTown()
        .withId('blue-town-2')
        .named('Stonehill')
        .ownedBy('blue')
        .withBuildings(['TAVERN'])
        .at(14, 3)

    const aBlueDefender = () =>
      aHero()
        .withId('hero-2')
        .withName(BLUE_HERO)
        .ownedBy('blue')
        .withPrimarySkills(NO_SKILLS)
        .withArmy([stack('MITE', MITES)])
        .at(BLUE_ENTRANCE.x, BLUE_ENTRANCE.y)

    const aRedAttacker = () =>
      aHero()
        .withName(HERO)
        .withPrimarySkills(NO_SKILLS)
        .withArmy([stack('CRUSHER', CRUSHERS)])
        .at(4, 5)

    const aSiegeOfTheBlueTown = (others = [aBlueTownWithATavern()]) =>
      aScenario()
        .withSize(18, 7)
        .withEntities(aRedAttacker(), aBlueTownWithTheTunnel(), aBlueDefender(), ...others)
        .withDefinitions(definitions)
        .withFogOfWar(false)

    async function crushTheMites(scenario = aSiegeOfTheBlueTown()) {
      const app = await startBattle(scenario, {
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await clickBattleButton(app.user, 'Defend')
      await waitMs(1000)
      return app
    }

    async function crushTheMitesAndCloseResults() {
      const app = await crushTheMites()
      await waitForBattleResults()
      await closeBattleResults(app.user)
      await waitMs()
      return app
    }

    test("given blue's hero is crushed below a tenth of red's army then it retreats and the player is victorious", async () => {
      await crushTheMites()
      await waitForBattleResults()

      expect(readBattleResultsSide('Attacker')).toEqual([HERO, 'Victorious'])
    })

    test('given blue’s hero retreated then the town flies red’s flag', async () => {
      await crushTheMitesAndCloseResults()

      expect(readOwnerFlags(getTownEntity('blue-town'))).toEqual(['Red player flag'])
    })

    test('given blue’s hero retreated then the town’s garrison is empty', async () => {
      const { user } = await crushTheMitesAndCloseResults()

      await user.dblClick(getTownInTownList('Rockland'))
      await waitMs()

      expect(readGarrison()).toEqual(['', '', '', '', '', '', ''])
    })

    test("given blue's hero retreated then the red hero gets 500 for the town's Fort and nothing for the hero", async () => {
      await crushTheMites()
      await waitForBattleResults()

      expect(readBattleResultsMessage()).toEqual([
        'A glorious victory!',
        `For valor in combat, ${HERO} receives ${FORT_CAPTURE_EXPERIENCE} experience`
      ])
    })

    test("given the town is blue's only town with a Tavern then blue's crushed hero fights on", async () => {
      await crushTheMites(aSiegeOfTheBlueTown([]))

      expect(readBattleStacks().map(({ stack }) => stack)).toContain(`Mites ${MITES}`)
    })
  })
})
