// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickEndTurn,
  getInteractionModalOkButton,
  readInfoBoxArmy,
  readMessage,
  readMessagePictures
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { LOWEST_ROLLS, reloadBattle, retreat, startBattle, winBattle } from './battle.utils.js'
import {
  aCreatureDefinition,
  aHero,
  aMonster,
  aScenario,
  aSkillSpecialist,
  aTown,
  aTownDefinition
} from './builders.js'

const HERO = 'Sandro'
const COMPUTER_TURN_MS = 2000

const REAPER = aCreatureDefinition()
  .withName('Reaper')
  .withNamePlural('Reapers')
  .withAttack(50)
  .withDefense(50)
  .withDamage({ min: 100000, max: 100000 })
  .withHealth(100000)
  .withSpeed(20)
  .withAiValue(1)
  .build()

const TEN_HEALTH_VICTIM = aCreatureDefinition()
  .withName('Victim')
  .withNamePlural('Victims')
  .withAttack(0)
  .withDefense(0)
  .withDamage({ min: 1, max: 1 })
  .withHealth(10)
  .withSpeed(1)
  .withAiValue(1)
  .build()

const ONE_HEALTH_WEAKLING = aCreatureDefinition()
  .withName('Weakling')
  .withNamePlural('Weaklings')
  .withAttack(0)
  .withDefense(0)
  .withDamage({ min: 1, max: 1 })
  .withHealth(1)
  .withSpeed(1)
  .withAiValue(1)
  .build()

const BRUTE = aCreatureDefinition()
  .withName('Brute')
  .withNamePlural('Brutes')
  .withAttack(50)
  .withDefense(50)
  .withDamage({ min: 100000, max: 100000 })
  .withHealth(100000)
  .withSpeed(30)
  .withAiValue(1000000)
  .build()

const NECROMANCER = 'Gravecaller'
const LEVEL_10_EXPERIENCE = 14700

const definitions = {
  heroes: { GRAVECALLER: aSkillSpecialist(NECROMANCER, 'NECROMANCY') },
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  towns: readGameData('towns.json'),
  monsters: {
    ...readGameData('monsters.json'),
    REAPER,
    VICTIM: TEN_HEALTH_VICTIM,
    WEAKLING: ONE_HEALTH_WEAKLING,
    BRUTE
  }
}

const necromancy = (level) => ({ skill: 'NECROMANCY', level })
const BASIC_NECROMANCY = [necromancy('BASIC')]
const EXPERT_NECROMANCY = [necromancy('EXPERT')]
const REAPERS = { creature: 'REAPER', count: 1 }
const OTHERS = { creature: 'IMP', count: 1 }

const aNecromancer = ({ skills = BASIC_NECROMANCY, army = [REAPERS] } = {}) =>
  aHero().withName(HERO).withSecondarySkills(skills).withArmy(army)

const victims = (count, type = 'VICTIM') => aMonster().withType(type).withCount(count).at(1, 0)

const UNDER_A_LEVEL_UP = 50

const aFight = ({ hero = aNecromancer(), monster = victims(100), others = [] } = {}) =>
  aScenario()
    .withSize(4, 2)
    .withEntities(hero.at(0, 0), monster, ...others)
    .withDefinitions(definitions)

async function fight(scenario, options = {}) {
  const app = await startBattle(scenario, options)
  await waitMs(1000)
  await winBattle(app.user)
  await waitMs()
  return app
}

async function closeMessage(user) {
  if (readMessage() !== null) {
    await user.click(getInteractionModalOkButton())
    await waitMs()
  }
}

const raisedMessage = (count, creatures) =>
  `Practicing the dark arts of necromancy, your hero is able to raise ${count} of the enemy's dead to return under their service as ${creatures}.`

describe('Necromancy behavior', () => {
  describe('raising Skeletons after a won battle', () => {
    test('given Basic Necromancy when the hero beats 100 ten-health creatures then a message says 10 are raised as Skeletons', async () => {
      await fight(aFight())

      expect(readMessage()).toBe(raisedMessage(10, 'Skeletons'))
    })

    test('the message shows the Skeletons with their count', async () => {
      await fight(aFight())

      expect(readMessagePictures()).toEqual(['Skeletons'])
    })

    test('the raised Skeletons take the first free slot', async () => {
      const { user } = await fight(aFight())

      await closeMessage(user)

      expect(readInfoBoxArmy().slice(0, 2)).toEqual(['Reaper 1', 'Skeletons 10'])
    })

    test('the raised Skeletons join the Skeletons the hero leads', async () => {
      const { user } = await fight(
        aFight({
          hero: aNecromancer({ army: [REAPERS, null, { creature: 'SKELETON', count: 5 }] })
        })
      )

      await closeMessage(user)

      expect(readInfoBoxArmy().slice(0, 3)).toEqual(['Reaper 1', '', 'Skeletons 15'])
    })

    test('given Expert Necromancy then 30 of 100 are raised', async () => {
      await fight(aFight({ hero: aNecromancer({ skills: EXPERT_NECROMANCY }) }))

      expect(readMessage()).toBe(raisedMessage(30, 'Skeletons'))
    })

    test('given Expert Necromancy when 100 one-health creatures are killed then 5 are raised', async () => {
      await fight(
        aFight({
          hero: aNecromancer({ skills: EXPERT_NECROMANCY }),
          monster: victims(100, 'WEAKLING')
        })
      )

      expect(readMessage()).toBe(raisedMessage(5, 'Skeletons'))
    })

    test('given Basic Necromancy when 3 are killed then one Skeleton rises, and the message says so', async () => {
      await fight(aFight({ monster: victims(3) }))

      expect(readMessage()).toBe(
        "Practicing the dark arts of necromancy, your hero is able to raise one of the enemy's dead to return under their service as a Skeleton."
      )
    })

    test('after a reload the hero still leads the raised Skeletons', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aFight()
      const { user } = await fight(scenario, { eventLog })
      await closeMessage(user)

      await reloadBattle(scenario, { eventLog })

      expect(readInfoBoxArmy()[1]).toBe('Skeletons 10')
    })
  })

  describe('a full army', () => {
    const fullOf = (...last) => [REAPERS, ...Array(6 - last.length).fill(OTHERS), ...last]

    test('given no free slot and no Skeletons then nothing rises and no message shows', async () => {
      await fight(
        aFight({ hero: aNecromancer({ army: fullOf(OTHERS) }), monster: victims(UNDER_A_LEVEL_UP) })
      )

      expect(readMessage()).toBeNull()
    })

    test('given no free slot but Skeleton Warriors then two thirds as many Skeleton Warriors rise', async () => {
      const { user } = await fight(
        aFight({
          hero: aNecromancer({
            skills: EXPERT_NECROMANCY,
            army: fullOf({ creature: 'SKELETON_WARRIOR', count: 2 })
          })
        })
      )

      expect(readMessage()).toBe(raisedMessage(20, 'Skeleton Warriors'))
      await closeMessage(user)
      expect(readInfoBoxArmy()[6]).toBe('Skeleton Warriors 22')
    })
  })

  describe('the Necromancy Amplifier', () => {
    const aNecropolisWithAmplifier = () =>
      aTown()
        .withType('NECROPOLIS')
        .ownedByPlayer()
        .withBuildings(['NECROMANCY_AMPLIFIER'])
        .at(3, 1)

    test('given Basic Necromancy and an Amplifier in one of the player towns then 20 of 100 are raised', async () => {
      await fight(aFight({ others: [aNecropolisWithAmplifier()] }))

      expect(readMessage()).toBe(raisedMessage(20, 'Skeletons'))
    })

    test('given a hero without Necromancy then an Amplifier raises nothing', async () => {
      await fight(
        aFight({
          hero: aNecromancer({ skills: [] }),
          monster: victims(UNDER_A_LEVEL_UP),
          others: [aNecropolisWithAmplifier()]
        })
      )

      expect(readMessage()).toBeNull()
    })
  })

  describe('a town building that adds to Necromancy', () => {
    const aNecromancyBuilding = (name, necromancy) => ({
      name,
      description: name,
      heroBonuses: { necromancy }
    })

    const withNecromancyBuildings = {
      ...definitions,
      towns: {
        CASTLE: {
          ...definitions.towns.CASTLE,
          ...aTownDefinition().build(),
          buildings: {
            SHRINE: aNecromancyBuilding('Shrine', 10),
            CRYPT: aNecromancyBuilding('Crypt', 20)
          }
        }
      }
    }

    const aTownWith = (building) => aTown().ownedByPlayer().withBuildings([building]).at(3, 1)

    const fightWithTowns = (...others) =>
      fight(aFight({ others }).withDefinitions(withNecromancyBuildings))

    test('given Basic Necromancy and a building that adds 20% in one of the player towns then 30 of 100 are raised', async () => {
      await fightWithTowns(aTownWith('CRYPT'))

      expect(readMessage()).toBe(raisedMessage(30, 'Skeletons'))
    })

    test('given two towns whose buildings add 10% and 20% then 40 of 100 are raised', async () => {
      await fightWithTowns(aTownWith('SHRINE'), aTownWith('CRYPT').withId('town-2').at(0, 1))

      expect(readMessage()).toBe(raisedMessage(40, 'Skeletons'))
    })

    test("given the building in another player's town then only the hero's own 10 of 100 are raised", async () => {
      await fightWithTowns(aTownWith('CRYPT').ownedBy('blue'))

      expect(readMessage()).toBe(raisedMessage(10, 'Skeletons'))
    })
  })

  describe('no Skeletons', () => {
    test('given a hero without Necromancy then nothing rises', async () => {
      const { user } = await fight(
        aFight({ hero: aNecromancer({ skills: [] }), monster: victims(UNDER_A_LEVEL_UP) })
      )

      expect(readMessage()).toBeNull()
      await closeMessage(user)
      expect(readInfoBoxArmy()[1]).toBe('')
    })

    test('given the hero retreats then nothing rises', async () => {
      const { user } = await startBattle(
        aFight({
          hero: aNecromancer({ army: [REAPERS, { creature: 'SKELETON', count: 1 }] }),
          monster: victims(100),
          others: [aHero().withId('hero-2').withName('Other').at(3, 0)]
        })
      )
      await waitMs(1000)

      await retreat(user)
      await waitMs()

      expect(readMessage()).toBeNull()
    })
  })

  describe('the enemy hero', () => {
    const aBlueHero = (army) =>
      aHero().withId('hero-2').withName('Valeska').ownedBy('blue').withArmy(army).at(1, 0)

    test('given the player hero beats an enemy hero then it raises Skeletons from the creatures killed', async () => {
      await fight(
        aScenario()
          .withSize(4, 2)
          .withEntities(aNecromancer().at(0, 0), aBlueHero([{ creature: 'VICTIM', count: 100 }]))
          .withDefinitions(definitions)
      )

      expect(readMessage()).toBe(raisedMessage(10, 'Skeletons'))
    })
  })

  describe('defending against a computer hero', () => {
    test('given a computer hero attacks the player hero when the player hero wins then it raises Skeletons', async () => {
      const scenario = aScenario()
        .withSize(4, 2)
        .withEntities(
          aNecromancer().at(0, 0),
          aHero()
            .withId('hero-2')
            .withName('Valeska')
            .ownedBy('blue')
            .withArmy([{ creature: 'VICTIM', count: 100 }])
            .at(2, 0)
        )
        .withDefinitions(definitions)
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: scenario.build(),
        appConfig: { random: LOWEST_ROLLS }
      })
      await clickEndTurn(user)
      await waitMs(COMPUTER_TURN_MS)

      await winBattle(user)
      await waitMs()

      expect(readMessage()).toBe(raisedMessage(10, 'Skeletons'))
    })
  })

  describe('a hero who specialises in Necromancy', () => {
    test('given a Necromancy specialist at level 10 with Basic Necromancy when the hero beats 100 ten-health creatures then 15 are raised', async () => {
      const hero = aNecromancer().withName(NECROMANCER).withExperience(LEVEL_10_EXPERIENCE)

      await fight(aFight({ hero }))

      expect(readMessage()).toBe(raisedMessage(15, 'Skeletons'))
    })
  })
})
