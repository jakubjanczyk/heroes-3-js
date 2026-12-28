// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  dispatchTileClick,
  expectHeroAt,
  expectNoPreview,
  holdRightButtonOn,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  clickUniversitySkill,
  closeUniversity,
  expectResourceTotal,
  expectStatusBarText,
  getUniversityPurchaseButton,
  purchaseInUniversity,
  queryUniversity,
  readUniversitySkills,
  readUniversitySpeech,
  readUniversityTitle
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aHero, aScenario, aUniversity } from './builders.js'
import {
  clickHeroInHeroList,
  closeHeroScreen,
  readHeroScreenSecondarySkills
} from './hero-screen.utils.js'

const TUITION = 2000

const gameDefinitions = {
  hero: { name: 'Sir Christian' },
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  universities: {
    UNIVERSITY: {
      name: 'University',
      description: '(Learn secondary skills for 2000 gold)',
      footprint: [
        { x: -2, y: 0 },
        { x: -1, y: 0 },
        { x: 1, y: 0 },
        { x: -2, y: -1 },
        { x: -1, y: -1 },
        { x: 0, y: -1 },
        { x: 1, y: -1 },
        { x: -2, y: -2 },
        { x: -1, y: -2 },
        { x: 0, y: -2 }
      ],
      skillCount: 4,
      neverOffers: ['NECROMANCY']
    }
  }
}

const ENTRANCE = { x: 4, y: 4 }
const BELOW_THE_ENTRANCE = { x: 4, y: 5 }
const BLOCKED_TILE = { x: 3, y: 4 }
const LEFT_OF_THE_BLOCK = { x: 1, y: 4 }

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

const SET_SKILLS = ['WISDOM', 'WATER_MAGIC', 'ARCHERY', 'SCHOLAR']
const ROLL_LANDING_ON_NECROMANCY_IN_THE_FULL_LIST = () => 0.45

const aUniversityScenario = ({
  heroClass = 'KNIGHT',
  heroSkills = [basic('WISDOM')],
  gold = 5000,
  offered = SET_SKILLS
} = {}) => {
  const university = aUniversity().at(ENTRANCE.x, ENTRANCE.y)
  if (offered) {
    university.offering(...offered)
  }
  return aScenario()
    .withSize(10, 7)
    .withEntities(
      aHero()
        .withHeroClass(heroClass)
        .withSecondarySkills(heroSkills)
        .at(BELOW_THE_ENTRANCE.x, BELOW_THE_ENTRANCE.y),
      university
    )
    .withStartingResources({ GOLD_PILE: gold })
    .withDefinitions(gameDefinitions)
}

function setupApp(scenario = aUniversityScenario(), { eventLog, random } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0, ...(random ? { random } : {}) },
    eventLog
  })
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

async function startInUniversity(scenario, options) {
  const app = await setupApp(scenario, options)
  await walkTo(ENTRANCE)
  return app
}

async function buy(user, skillName) {
  await clickUniversitySkill(user, skillName)
  await purchaseInUniversity(user)
}

async function readHeroScreenSkills(user) {
  await clickHeroInHeroList(user, 'Sir Christian')
  const skills = readHeroScreenSecondarySkills()
  await closeHeroScreen(user)
  return skills
}

const skillNames = () => readUniversitySkills().map((skill) => skill.split(',')[0])

describe('university behavior', () => {
  describe('visiting', () => {
    test("stepping onto the entrance opens the University with the clerk's words", async () => {
      await startInUniversity()

      expect(readUniversityTitle()).toBe('University')
      expect(readUniversitySpeech()).toBe(
        "Your hero's footsteps echo through the quiet halls of this ancient university.  A clerk informs you that while here, your hero may receive instruction on the following subjects."
      )
    })

    test("it lists its four skills in the skills' order, each marked for the hero", async () => {
      await startInUniversity(aUniversityScenario({ heroClass: 'BARBARIAN' }))

      expect(readUniversitySkills()).toEqual([
        'Archery, can learn',
        'Wisdom, known',
        'Water Magic, cannot learn',
        'Scholar, can learn'
      ])
    })

    test('OK closes the window, with the hero on the entrance', async () => {
      const { user } = await startInUniversity()

      await closeUniversity(user)

      expect(queryUniversity()).toBeNull()
      expectHeroAt(ENTRANCE.x, ENTRANCE.y)
    })

    test('a hero with eight skills sees every skill they lack as one they cannot learn', async () => {
      await startInUniversity(aUniversityScenario({ heroSkills: EIGHT_SKILLS }))

      expect(readUniversitySkills()).toEqual([
        'Archery, known',
        'Wisdom, known',
        'Water Magic, cannot learn',
        'Scholar, cannot learn'
      ])
    })
  })

  describe('learning', () => {
    test('buying a skill takes 2000 gold, teaches it at Basic and marks it known', async () => {
      const { user } = await startInUniversity()

      await buy(user, 'Scholar')

      expect(readUniversitySkills()[3]).toBe('Scholar, known')
      expectResourceTotal('Gold', 5000 - TUITION)
      await closeUniversity(user)
      expect(await readHeroScreenSkills(user)).toContain('Basic Scholar')
    })

    test('Purchase is disabled when the kingdom has less than 2000 gold', async () => {
      const { user } = await startInUniversity(aUniversityScenario({ gold: TUITION - 1 }))

      await clickUniversitySkill(user, 'Scholar')

      expect(getUniversityPurchaseButton().disabled).toBe(true)
    })

    test('a learned skill is still learned after a reload', async () => {
      const scenario = aUniversityScenario()
      const eventLog = createMemoryEventLog()
      const { user } = await startInUniversity(scenario, { eventLog })
      await buy(user, 'Scholar')

      const reloaded = await setupApp(scenario, { eventLog })

      expect(await readHeroScreenSkills(reloaded.user)).toContain('Basic Scholar')
      expectResourceTotal('Gold', 5000 - TUITION)
    })
  })

  describe('its skills', () => {
    test('a University with none set offers four different skills, never Necromancy', async () => {
      await startInUniversity(aUniversityScenario({ offered: null }), {
        random: ROLL_LANDING_ON_NECROMANCY_IN_THE_FULL_LIST
      })

      const names = skillNames()
      expect(names).toHaveLength(4)
      expect(new Set(names).size).toBe(4)
      expect(names).not.toContain('Necromancy')
    })

    test('the skills it rolled stay the same on a second visit and after a reload', async () => {
      const scenario = aUniversityScenario({ offered: null })
      const eventLog = createMemoryEventLog()
      const { user } = await startInUniversity(scenario, { eventLog })
      const firstVisit = skillNames()
      await closeUniversity(user)
      await walkTo(BELOW_THE_ENTRANCE)

      const reloaded = await setupApp(scenario, { eventLog, random: () => 0.99 })
      await walkTo(ENTRANCE)

      expect(skillNames()).toEqual(firstVisit)
      await closeUniversity(reloaded.user)
    })
  })

  describe('on the map', () => {
    test('shows no route to a tile it blocks', async () => {
      await setupApp()

      dispatchTileClick(BLOCKED_TILE.x, BLOCKED_TILE.y)

      expectNoPreview()
    })

    test('a hero beside the block reaches it only through the entrance', async () => {
      const scenario = aUniversityScenario()
      scenario.withEntities(
        aHero().withHeroClass('KNIGHT').at(LEFT_OF_THE_BLOCK.x, LEFT_OF_THE_BLOCK.y),
        aUniversity()
          .offering(...SET_SKILLS)
          .at(ENTRANCE.x, ENTRANCE.y)
      )
      await setupApp(scenario)

      await walkTo(ENTRANCE)

      expect(readUniversityTitle()).toBe('University')
    })

    test('the status bar names it', async () => {
      const { user } = await setupApp()

      await hoverTile(user, ENTRANCE.x, ENTRANCE.y)

      expectStatusBarText('University')
    })

    test('the right-click popup shows its name and what it does before a visit', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, ENTRANCE.x, ENTRANCE.y)

      expect(readInfoPopupLines()).toEqual(['University', '(Learn secondary skills for 2000 gold)'])
    })

    test('after a visit the right-click popup also lists its four skills', async () => {
      const { user } = await startInUniversity()
      await closeUniversity(user)

      await holdRightButtonOn(user, BLOCKED_TILE.x, BLOCKED_TILE.y)

      expect(readInfoPopupLines()).toEqual([
        'University',
        '(Learn secondary skills for 2000 gold)',
        'Archery, Wisdom, Water Magic, Scholar'
      ])
    })
  })
})
