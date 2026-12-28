// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  cancelUniversityConfirm,
  clickUniversitySkill,
  closeUniversity,
  getResourceBarItems,
  getTownInTownList,
  getUniversityPurchaseButton,
  holdRightButtonOnUniversitySkill,
  hoverOnUniversitySkill,
  purchaseInUniversity,
  queryUniversity,
  queryUniversityConfirm,
  readUniversityConfirm,
  readUniversitySkills,
  readUniversitySpeech,
  readUniversityStatus,
  readUniversityTitle
} from './adventure-panels.utils.js'
import { createMemoryEventLog, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aHero, aScenario, aTown, aTownDefinition } from './builders.js'
import {
  clickHeroInHeroList,
  closeHeroScreen,
  readHeroScreenPopup,
  readHeroScreenSecondarySkills
} from './hero-screen.utils.js'
import { clickBuildingOnPicture, leaveTown } from './town-screen.utils.js'

const UNIVERSITY = 'Magic University'
const TUITION = 2000

const universityTownType = aTownDefinition()
  .withName('Elemental')
  .withBuildings({
    UNIVERSITY: {
      name: UNIVERSITY,
      cost: {},
      university: ['AIR_MAGIC', 'FIRE_MAGIC', 'EARTH_MAGIC', 'WATER_MAGIC']
    }
  })
  .withHall([[['VILLAGE_HALL'], ['UNIVERSITY']]])
  .withPicture({ VILLAGE_HALL: { x: 100, y: 100 }, UNIVERSITY: { x: 300, y: 100 } })
  .build()

const gameDefinitions = {
  hero: { name: 'Sir Christian' },
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  towns: { ELEMENTAL: universityTownType }
}

const basic = (skill) => ({ skill, level: 'BASIC' })
const EIGHT_SKILLS = [
  'PATHFINDING',
  'ARCHERY',
  'LOGISTICS',
  'SCOUTING',
  'DIPLOMACY',
  'LEADERSHIP',
  'WISDOM',
  'LUCK'
].map(basic)

const aUniversityScenario = ({
  heroClass = 'KNIGHT',
  skills = [basic('AIR_MAGIC')],
  gold = 5000,
  heroAt = 2
} = {}) =>
  aScenario()
    .withSize(12, 6)
    .withEntities(
      aHero().at(heroAt, 2).withHeroClass(heroClass).withSecondarySkills(skills),
      aTown()
        .withType('ELEMENTAL')
        .named('Elemia')
        .ownedByPlayer()
        .withBuildings(['UNIVERSITY'])
        .at(2, 2)
    )
    .withStartingResources({ GOLD_PILE: gold })
    .withDefinitions(gameDefinitions)

async function openUniversity(scenario = aUniversityScenario(), { eventLog } = {}) {
  const app = await setupMovementBehaviorApp({ loadGameOptions: scenario.build(), eventLog })
  await app.user.dblClick(getTownInTownList('Elemia'))
  await clickBuildingOnPicture(app.user, UNIVERSITY)
  return app
}

async function readHeroScreenSkills(user) {
  await leaveTown(user)
  await clickHeroInHeroList(user, 'Sir Christian')
  const skills = readHeroScreenSecondarySkills()
  await closeHeroScreen(user)
  return skills
}

async function buy(user, skillName) {
  await clickUniversitySkill(user, skillName)
  await purchaseInUniversity(user)
}

describe('Magic University', () => {
  test("clicking it with a hero in the town opens the University with the clerk's words and the four schools in order", async () => {
    await openUniversity()

    expect(readUniversityTitle()).toBe(UNIVERSITY)
    expect(readUniversitySpeech()).toBe(
      "Your hero's footsteps echo through the quiet halls of this ancient university.  A clerk informs you that while here, your hero may receive instruction on the following subjects."
    )
    expect(readUniversitySkills().map((skill) => skill.split(',')[0])).toEqual([
      'Air Magic',
      'Fire Magic',
      'Earth Magic',
      'Water Magic'
    ])
  })

  test("a school the hero has is known, one their class doesn't allow can't be learned and the others can", async () => {
    await openUniversity(aUniversityScenario({ heroClass: 'BARBARIAN' }))

    expect(readUniversitySkills()).toEqual([
      'Air Magic, known',
      'Fire Magic, can learn',
      'Earth Magic, can learn',
      'Water Magic, cannot learn'
    ])
  })

  test('a hero with eight skills can learn none of the schools', async () => {
    await openUniversity(aUniversityScenario({ skills: EIGHT_SKILLS }))

    expect(readUniversitySkills()).toEqual([
      'Air Magic, cannot learn',
      'Fire Magic, cannot learn',
      'Earth Magic, cannot learn',
      'Water Magic, cannot learn'
    ])
  })

  test('hovering a school says whether the hero can learn it', async () => {
    const { user } = await openUniversity(
      aUniversityScenario({ heroClass: 'BARBARIAN', skills: [basic('AIR_MAGIC')] })
    )

    await hoverOnUniversitySkill(user, 'Air Magic')
    expect(readUniversityStatus()).toBe('Your hero already knows this skill.')
    await hoverOnUniversitySkill(user, 'Water Magic')
    expect(readUniversityStatus()).toBe('Your hero cannot learn this skill.')
    await hoverOnUniversitySkill(user, 'Fire Magic')
    expect(readUniversityStatus()).toBe('Purchase Basic Fire Magic')
  })

  test('hovering a school a hero with eight skills lacks says they cannot learn any more', async () => {
    const { user } = await openUniversity(aUniversityScenario({ skills: EIGHT_SKILLS }))

    await hoverOnUniversitySkill(user, 'Fire Magic')

    expect(readUniversityStatus()).toBe('Your hero cannot learn any more skills.')
  })

  test('clicking a school the hero can learn asks to pay the tuition', async () => {
    const { user } = await openUniversity()

    await clickUniversitySkill(user, 'Fire Magic')

    const confirm = readUniversityConfirm()
    expect(confirm.title).toBe('Basic Fire Magic')
    expect(confirm.cost).toBe(String(TUITION))
    expect(confirm.speech).toBe(
      'With a subtle smile and a raised eyebrow, the clerk informs you, "Tuition for learning Basic Fire Magic is 2000 gold."'
    )
  })

  test('purchasing takes the gold, teaches the school at Basic and shows it as known', async () => {
    const { user } = await openUniversity(aUniversityScenario({ gold: 5000 }))

    await buy(user, 'Fire Magic')

    expect(queryUniversityConfirm()).toBeNull()
    expect(readUniversitySkills()[1]).toBe('Fire Magic, known')
    expect(getResourceBarItems()).toContain(`Gold ${5000 - TUITION}`)
    expect(await readHeroScreenSkills(user)).toContain('Basic Fire Magic')
  })

  test('with less than the tuition Purchase cannot be clicked', async () => {
    const { user } = await openUniversity(aUniversityScenario({ gold: TUITION - 1 }))

    await clickUniversitySkill(user, 'Fire Magic')

    expect(getUniversityPurchaseButton().disabled).toBe(true)
  })

  test('cancelling leaves the gold and the skills as they were', async () => {
    const { user } = await openUniversity(aUniversityScenario({ gold: 5000 }))

    await clickUniversitySkill(user, 'Fire Magic')
    await cancelUniversityConfirm(user)

    expect(queryUniversityConfirm()).toBeNull()
    expect(readUniversitySkills()[1]).toBe('Fire Magic, can learn')
    expect(getResourceBarItems()).toContain('Gold 5000')
  })

  test("clicking a school the hero knows or can't learn asks nothing", async () => {
    const { user } = await openUniversity(aUniversityScenario({ heroClass: 'BARBARIAN' }))

    await clickUniversitySkill(user, 'Air Magic')
    expect(queryUniversityConfirm()).toBeNull()
    await clickUniversitySkill(user, 'Water Magic')
    expect(queryUniversityConfirm()).toBeNull()
  })

  test('the learned school and the spent gold are still there after a reload', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await openUniversity(aUniversityScenario({ gold: 5000 }), { eventLog })
    await buy(user, 'Earth Magic')

    await openUniversity(aUniversityScenario({ gold: 5000 }), { eventLog })

    expect(readUniversitySkills()[2]).toBe('Earth Magic, known')
    expect(getResourceBarItems()).toContain(`Gold ${5000 - TUITION}`)
  })

  test('OK closes the University', async () => {
    const { user } = await openUniversity()

    await closeUniversity(user)

    expect(queryUniversity()).toBeNull()
  })

  test('holding the right button on a school shows what it does at Basic', async () => {
    const { user } = await openUniversity()

    await holdRightButtonOnUniversitySkill(user, 'Air Magic')

    expect(readHeroScreenPopup().title).toBe('Basic Air Magic')
    expect(readHeroScreenPopup().lines).toEqual(['Air spells cost less and work better.'])
  })

  test('with no hero in the town clicking it opens nothing', async () => {
    await openUniversity(aUniversityScenario({ heroAt: 8 }))

    expect(queryUniversity()).toBeNull()
  })
})
