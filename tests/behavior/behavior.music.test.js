// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest'

import { attackMonsterAt, confirmMove, expectMonsterNotPresent } from './adventure-map.utils.js'
import {
  clickEndTurn,
  expectCalendarDate,
  getHeroInHeroList,
  getTownInTownList,
  openSystemOptions,
  queryMusicButton,
  queryMusicVolume,
  readMusicVolume
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { LOWEST_ROLLS, queryBattleScreen, winBattle } from './battle.utils.js'
import { ARMY_THAT_WINS, aBoat, aHero, aMonster, aResource, aScenario, aTown } from './builders.js'
import { RIGGED_CREATURES } from './computer-attack.utils.js'
import {
  clickMusicButton,
  createSpeakers,
  FADE_MS,
  MUSIC,
  moveVolumeTo,
  setMusicVolume,
  switchMusicOn,
  waitForFade
} from './music.utils.js'
import { GRASS, SAND, WATER } from './terrain-codes.js'
import { getTownInTownScreenList, leaveTown } from './town-screen.utils.js'

const WIDTH = 30
const HEIGHT = 7
const SHORE_X = 8

const HERO = 'Lord Haart'
const OTHER_HERO = 'Edric'
const GRASS_TOWN = 'Whitemoon'
const SAND_TOWN = 'Kirkwall'

const NO_SKILLS = { attack: 0, defense: 0, power: 1, knowledge: 1 }

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  resources: readGameData('resources.json'),
  monsters: { ...readGameData('monsters.json'), ...RIGGED_CREATURES },
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json')
}

const grassThen = (terrain) =>
  Array.from({ length: WIDTH * HEIGHT }, (_, index) => (index % WIDTH < SHORE_X ? GRASS : terrain))

const aRedHero = () => aHero().withName(HERO).withArmy(ARMY_THAT_WINS).at(6, 0)

const aMapWith = (...entities) =>
  aScenario()
    .withSize(WIDTH, HEIGHT)
    .withTiles(grassThen(SAND))
    .withEntities(...entities)
    .withDefinitions(definitions)

const aCastleOnGrass = () => aTown().ownedByPlayer().named(GRASS_TOWN).at(4, 4)
const anInfernoOnSand = () =>
  aTown().withId('town-2').withType('INFERNO').ownedByPlayer().named(SAND_TOWN).at(13, 4)

const aBlueHero = (creature, count) =>
  aHero()
    .withId('hero-2')
    .withName('Valeska')
    .ownedBy('blue')
    .withPrimarySkills(NO_SKILLS)
    .withArmy([{ creature, count }])
    .at(15, 6)

const aGemsPile = () => aResource().withId('pile').withType('GEMS_PILE')

const STEP_MS = 400

async function setupApp(scenario, { speakers = createSpeakers(), ...options } = {}) {
  const { user } = await setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    musicTracks: MUSIC,
    AudioCtor: speakers.AudioCtor,
    ...options,
    appConfig: {
      random: LOWEST_ROLLS,
      musicRandom: () => 0,
      fadeOutMsByKind: { MONSTER: 0 },
      ...options.appConfig
    }
  })
  return { user, speakers }
}

async function setupAppWithMusicOn(scenario, options) {
  const app = await setupApp(scenario, options)
  await switchMusicOn(app.user)
  return app
}

async function openTownFromList(user, name) {
  await user.dblClick(getTownInTownList(name))
  await waitForFade()
}

async function attackMonster({ x, y }) {
  await attackMonsterAt(x, y)
  await waitForFade()
}

afterEach(() => {
  window.localStorage.clear()
})

describe('music behavior', () => {
  describe('the volume', () => {
    test('given a first visit when the player opens System options then Music Volume is Off', async () => {
      const { user } = await setupApp(aMapWith(aRedHero()))

      await openSystemOptions(user)

      expect(readMusicVolume()).toBe('Off')
    })

    test('given music is off when the player sets the volume to 5 then the grass theme plays at five ninths', async () => {
      const { user, speakers } = await setupApp(aMapWith(aRedHero()))

      await setMusicVolume(user, 5)

      expect(speakers.readTheme()).toBe('grass')
      expect(speakers.readVolume()).toBeCloseTo(5 / 9)
    })

    test('given the grass theme plays at volume 5 when the player sets the volume to 3 then it goes on, quieter at once', async () => {
      const { user, speakers } = await setupApp(aMapWith(aRedHero()))
      await setMusicVolume(user, 5)
      speakers.playFor(30)

      await setMusicVolume(user, 3)

      expect(speakers.readVolume()).toBeCloseTo(3 / 9)
      expect(speakers.readSecondsIn()).toBe(30)
    })

    test('given the grass theme plays when the player sets the volume to Off then it stops', async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWith(aRedHero()))

      await setMusicVolume(user, 0)

      expect(speakers.readTheme()).toBeNull()
    })

    test('given the volume is 3 when the hero walks onto sand then the sand theme plays at the same volume', async () => {
      const { user, speakers } = await setupApp(aMapWith(aRedHero()))
      await setMusicVolume(user, 3)

      await confirmMove(user, 8, 0)
      await waitForFade()

      expect(speakers.readTheme()).toBe('sand')
      expect(speakers.readVolume()).toBeCloseTo(3 / 9)
    })

    test('given a theme is fading out when the player changes the volume then the next theme plays at the new volume', async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWith(aRedHero()))
      await confirmMove(user, 8, 0)
      await waitMs(FADE_MS / 2)

      await setMusicVolume(user, 3)
      await waitForFade()

      expect(speakers.readTheme()).toBe('sand')
      expect(speakers.readVolume()).toBeCloseTo(3 / 9)
    })

    test('given the browser blocks playing when the player sets the volume to 5 then Music Volume goes back to Off', async () => {
      const speakers = createSpeakers({ playback: () => Promise.reject(new Error('blocked')) })
      const { user } = await setupApp(aMapWith(aRedHero()), { speakers })
      await openSystemOptions(user)

      moveVolumeTo(5)
      await waitMs()

      expect(readMusicVolume()).toBe('Off')
    })
  })

  describe('remembering the volume', () => {
    async function reloadAfterSettingVolumeTo(volume) {
      const beforeReload = await setupApp(aMapWith(aRedHero()))
      await setMusicVolume(beforeReload.user, volume)
      return setupApp(aMapWith(aRedHero()))
    }

    test('given the volume was set to 3 when the page is reloaded then System options shows 3', async () => {
      const { user } = await reloadAfterSettingVolumeTo(3)

      await openSystemOptions(user)

      expect(readMusicVolume()).toBe('3')
    })

    test('given the volume was set to 3 and the page was reloaded when the player first clicks then the music plays at that volume', async () => {
      const { user, speakers } = await reloadAfterSettingVolumeTo(3)

      await user.click(getHeroInHeroList(HERO))

      expect(speakers.readTheme()).toBe('grass')
      expect(speakers.readVolume()).toBeCloseTo(3 / 9)
    })

    test('given the volume was set to 3 and the page was reloaded when the player first presses a key then the music plays at that volume', async () => {
      const { user, speakers } = await reloadAfterSettingVolumeTo(3)

      await user.keyboard('{ArrowRight}')

      expect(speakers.readTheme()).toBe('grass')
      expect(speakers.readVolume()).toBeCloseTo(3 / 9)
    })

    test("given the volume was set to 3 and the page was reloaded when the player hasn't clicked yet then nothing plays", async () => {
      const { speakers } = await reloadAfterSettingVolumeTo(3)

      await waitForFade()

      expect(speakers.readPlayedThemes()).toEqual([])
    })

    test("given the browser doesn't let the first key press start the remembered music when the player then clicks then the music plays", async () => {
      const beforeReload = await setupApp(aMapWith(aRedHero()))
      await setMusicVolume(beforeReload.user, 3)
      let isBlocked = true
      const speakers = createSpeakers({
        playback: () => (isBlocked ? Promise.reject(new Error('blocked')) : Promise.resolve())
      })
      const { user } = await setupApp(aMapWith(aRedHero()), { speakers })
      await user.keyboard('{Escape}')
      isBlocked = false

      await user.click(getHeroInHeroList(HERO))

      expect(speakers.readTheme()).toBe('grass')
      expect(speakers.readVolume()).toBeCloseTo(3 / 9)
    })

    test('given music was turned off when the page is reloaded and the player clicks then nothing plays', async () => {
      const beforeReload = await setupAppWithMusicOn(aMapWith(aRedHero()))
      await setMusicVolume(beforeReload.user, 0)
      const { user, speakers } = await setupApp(aMapWith(aRedHero()))

      await user.click(getHeroInHeroList(HERO))

      expect(speakers.readPlayedThemes()).toEqual([])
    })
  })

  describe("where the volume can't be changed", () => {
    const setupAppOnAnIphone = () =>
      setupApp(aMapWith(aRedHero()), { speakers: createSpeakers({ isVolumeFixed: true }) })

    test('given such a device when the player opens System options then it has a Music On/Off button and no volume bar', async () => {
      const { user } = await setupAppOnAnIphone()

      await openSystemOptions(user)

      expect(queryMusicButton().textContent).toBe('Music: Off')
      expect(queryMusicVolume()).toBeNull()
    })

    test('given such a device and music was switched on when the page is reloaded and the player taps then the music plays', async () => {
      const beforeReload = await setupAppOnAnIphone()
      await clickMusicButton(beforeReload.user)
      const { user, speakers } = await setupAppOnAnIphone()

      await user.click(getHeroInHeroList(HERO))

      expect(speakers.readTheme()).toBe('grass')
    })
  })

  describe('on the map', () => {
    test('given the selected hero stands on grass when music is switched on then the grass theme plays', async () => {
      const { user, speakers } = await setupApp(aMapWith(aRedHero()))

      await switchMusicOn(user)

      expect(speakers.readTheme()).toBe('grass')
    })

    test('given the grass theme plays when the hero walks onto sand then the sand theme plays', async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWith(aRedHero()))

      await confirmMove(user, 8, 0)
      await waitForFade()

      expect(speakers.readTheme()).toBe('sand')
    })

    test('given the grass theme plays when the hero walks on over grass then the theme goes on without starting again', async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWith(aRedHero()))
      speakers.playFor(30)

      await confirmMove(user, 4, 0)
      await waitForFade()

      expect(speakers.readTheme()).toBe('grass')
      expect(speakers.readSecondsIn()).toBe(30)
      expect(speakers.readPlayedThemes()).toEqual(['grass'])
    })

    test('given the hero gets into a boat then the water theme plays', async () => {
      const { user, speakers } = await setupAppWithMusicOn(
        aMapWith(aRedHero(), aBoat().at(SHORE_X, 0)).withTiles(grassThen(WATER))
      )

      await confirmMove(user, SHORE_X, 0)
      await waitForFade()

      expect(speakers.readTheme()).toBe('water')
    })

    test('given another hero stands on sand when the player selects them then the sand theme plays', async () => {
      const { user, speakers } = await setupAppWithMusicOn(
        aMapWith(aRedHero(), aHero().withId('hero-2').withName(OTHER_HERO).at(12, 0))
      )

      await user.click(getHeroInHeroList(OTHER_HERO))
      await waitForFade()

      expect(speakers.readTheme()).toBe('sand')
    })

    test('given a town stands on sand when the player selects it then the sand theme plays', async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWith(aRedHero(), anInfernoOnSand()))

      await user.click(getTownInTownList(SAND_TOWN))
      await waitForFade()

      expect(speakers.readTheme()).toBe('sand')
    })

    test('given the grass theme plays when it ends then it plays again', async () => {
      const { speakers } = await setupAppWithMusicOn(aMapWith(aRedHero()))
      speakers.playFor(180)

      await speakers.endTheme()

      expect(speakers.readTheme()).toBe('grass')
      expect(speakers.readSecondsIn()).toBe(0)
    })
  })

  describe('in a town', () => {
    test("given a Castle when the player opens it then the Castle's theme plays", async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWith(aRedHero(), aCastleOnGrass()))

      await openTownFromList(user, GRASS_TOWN)

      expect(speakers.readTheme()).toBe('castle')
    })

    test("given the town screen is open when the player goes to a town of another faction then that faction's theme plays", async () => {
      const { user, speakers } = await setupAppWithMusicOn(
        aMapWith(aRedHero(), aCastleOnGrass(), anInfernoOnSand())
      )
      await openTownFromList(user, GRASS_TOWN)

      await user.click(getTownInTownScreenList(SAND_TOWN))
      await waitForFade()

      expect(speakers.readTheme()).toBe('inferno')
    })

    test('given the grass theme was cut off by a town when the player leaves the town then it goes on from where it stopped', async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWith(aRedHero(), aCastleOnGrass()))
      speakers.playFor(30)
      await openTownFromList(user, GRASS_TOWN)

      await leaveTown(user)
      await waitForFade()

      expect(speakers.readTheme()).toBe('grass')
      expect(speakers.readSecondsIn()).toBe(30)
    })
  })

  describe('in a battle', () => {
    const MONSTER = { x: 7, y: 0 }
    const OTHER_MONSTER = { x: 5, y: 2 }

    const aMapWithMonsters = () =>
      aMapWith(
        aRedHero(),
        aMonster().at(MONSTER.x, MONSTER.y),
        aMonster().withId('monster-2').at(OTHER_MONSTER.x, OTHER_MONSTER.y)
      )

    test('given the grass theme plays when the hero attacks a monster then a combat theme plays', async () => {
      const { speakers } = await setupAppWithMusicOn(aMapWithMonsters())

      await attackMonster(MONSTER)

      expect(speakers.readTheme()).toBe('combat-1')
    })

    test('given a combat theme plays when it ends then another combat theme plays', async () => {
      const { speakers } = await setupAppWithMusicOn(aMapWithMonsters())
      await attackMonster(MONSTER)

      await speakers.endTheme()

      expect(speakers.readTheme()).toBe('combat-2')
    })

    test('given a battle is won when the player closes the results then the grass theme goes on from where it stopped', async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWithMonsters())
      speakers.playFor(30)
      await attackMonster(MONSTER)

      await winBattle(user)
      await waitForFade()

      expect(speakers.readTheme()).toBe('grass')
      expect(speakers.readSecondsIn()).toBe(30)
    })

    test('given a combat theme was cut off when it is drawn for the next battle then it plays from the beginning', async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWithMonsters())
      await attackMonster(MONSTER)
      speakers.playFor(30)
      await winBattle(user)
      await waitForFade()

      await attackMonster(OTHER_MONSTER)

      expect(speakers.readTheme()).toBe('combat-1')
      expect(speakers.readSecondsIn()).toBe(0)
    })
  })

  describe("in a computer player's turn", () => {
    const LONG_TURN = { movementStepDelayMs: STEP_MS }
    const FAR_PILE = { x: 25, y: 6 }
    const PART_OF_THE_TURN_MS = 2 * FADE_MS
    const THE_REST_OF_THE_TURN_MS = 20 * STEP_MS

    const aMapWithABlueWalk = () =>
      aMapWith(aRedHero(), aBlueHero('WEAKLING', 1), aGemsPile().at(FAR_PILE.x, FAR_PILE.y))

    const aRedHeroThatLooksWeak = () =>
      aHero()
        .withName(HERO)
        .withPrimarySkills(NO_SKILLS)
        .withArmy([{ creature: 'PAPER_TIGER', count: 1 }])

    const aMapWithABlueAttack = (...others) =>
      aMapWith(aRedHeroThatLooksWeak().at(19, 6), aBlueHero('WEAKLING', 10), ...others)

    const aSecondBlueHero = () =>
      aHero()
        .withId('hero-3')
        .ownedBy('blue')
        .withArmy([{ creature: 'WEAKLING', count: 1 }])
        .at(1, 0)

    test('given the player ends their turn when a computer player moves then an AI theme plays', async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWithABlueWalk(), LONG_TURN)

      await clickEndTurn(user)
      await waitMs(PART_OF_THE_TURN_MS)

      expect(speakers.readTheme()).toBe('ai-1')
    })

    test("given an AI theme plays when the player's turn comes then the grass theme plays", async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWithABlueWalk(), LONG_TURN)
      await clickEndTurn(user)
      await waitMs(PART_OF_THE_TURN_MS)

      await waitMs(THE_REST_OF_THE_TURN_MS)

      expectCalendarDate({ month: 1, week: 1, day: 2 })
      expect(speakers.readTheme()).toBe('grass')
    })

    test("given a computer hero attacks the player's hero then a combat theme plays", async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWithABlueAttack(), LONG_TURN)

      await clickEndTurn(user)
      await waitMs(THE_REST_OF_THE_TURN_MS)

      expect(queryBattleScreen()).not.toBeNull()
      expect(speakers.readTheme()).toBe('combat-1')
    })

    test("given a computer hero's battle against the player is over when its turn goes on then an AI theme plays", async () => {
      const { user, speakers } = await setupAppWithMusicOn(
        aMapWithABlueAttack(aSecondBlueHero(), aGemsPile().at(7, 0)),
        LONG_TURN
      )
      await clickEndTurn(user)
      await waitMs(THE_REST_OF_THE_TURN_MS)

      await winBattle(user)
      await waitForFade()

      expect(speakers.readTheme()).toBe('ai-1')
    })

    test("given a computer hero fights a battle the player doesn't see then the AI theme goes on", async () => {
      const { user, speakers } = await setupAppWithMusicOn(
        aMapWith(
          aRedHero(),
          aBlueHero('KNIGHT', 10),
          aMonster().withType('WEAKLING').withCount(1).at(20, 6)
        ),
        LONG_TURN
      )

      await clickEndTurn(user)
      await waitMs(6 * STEP_MS)

      expectMonsterNotPresent()
      expect(speakers.readTheme()).toBe('ai-1')
      expect(speakers.readPlayedThemes()).toEqual(['grass', 'ai-1'])
    })

    test("given a computer player's turn is over before the fade is then the grass theme goes on and no AI theme starts", async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWithABlueWalk())
      speakers.playFor(30)

      await clickEndTurn(user)
      await waitMs(2 * FADE_MS)

      expectCalendarDate({ month: 1, week: 1, day: 2 })
      expect(speakers.readPlayedThemes()).toEqual(['grass'])
      expect(speakers.readSecondsIn()).toBe(30)
      expect(speakers.readVolume()).toBe(1)
    })
  })

  describe('switching and starting', () => {
    test('given the grass theme plays when the hero walks onto sand then the grass theme fades out over a second before the sand theme starts', async () => {
      const { user, speakers } = await setupAppWithMusicOn(aMapWith(aRedHero()))

      await confirmMove(user, 8, 0)
      await waitMs(FADE_MS / 2)

      expect(speakers.readTheme()).toBe('grass')
      expect(speakers.readVolume()).toBeCloseTo(0.5)

      await waitMs(FADE_MS / 2)

      expect(speakers.readTheme()).toBe('sand')
      expect(speakers.readVolume()).toBe(1)
    })

    test('given music is off when the hero walks onto sand and music is switched on then the sand theme plays', async () => {
      const { user, speakers } = await setupApp(aMapWith(aRedHero()))
      await confirmMove(user, 8, 0)

      await switchMusicOn(user)

      expect(speakers.readTheme()).toBe('sand')
    })

    test('given the hero walked onto sand and the page was reloaded when music is switched on then the sand theme plays', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aMapWith(aRedHero())
      const beforeReload = await setupApp(scenario, { eventLog })
      await confirmMove(beforeReload.user, 8, 0)
      const { user, speakers } = await setupApp(scenario, { eventLog })

      await switchMusicOn(user)

      expect(speakers.readTheme()).toBe('sand')
    })
  })
})
