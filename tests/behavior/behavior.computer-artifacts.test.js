// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { aBoat, aHero, anArtifact, anArtifactDefinition } from './builders.js'
import {
  aBlueHero,
  aBlueSpellcaster,
  anObjectScenario,
  definitions,
  endTurn,
  readBluePrimarySkills,
  setupApp,
  startBlueTurn
} from './computer-objects.utils.js'
import {
  clickHeroInHeroList,
  readHeroScreenArtifacts,
  readHeroScreenBackpack
} from './hero-screen.utils.js'

const anArtifactOf = (slot, cost, primarySkills = {}) =>
  anArtifactDefinition().withSlot(slot).withCost(cost).withPrimarySkills(primarySkills)

const artifacts = {
  DAGGER: anArtifactOf('WEAPON', 1000, { attack: 1 }).withName('Dagger').build(),
  SWORD: anArtifactOf('WEAPON', 2000, { attack: 4 }).withName('Sword').build(),
  PLAIN_RING: anArtifactOf('RING', 1000, { attack: 1 }).build(),
  GOOD_RING: anArtifactOf('RING', 2000, { attack: 2 }).build(),
  BEST_RING: anArtifactOf('RING', 3000, { attack: 4 }).build(),
  FIGHTERS_HELM: anArtifactOf('HELMET', 2000, { defense: 2 }).build(),
  SCHOLARS_HELM: anArtifactOf('HELMET', 4000, { knowledge: 3 }).build(),
  SAILORS_HAT: anArtifactOf('HELMET', 15000).withSeaMovementPoints(500).build(),
  CHAMPIONS_SHIELD: anArtifactOf('SHIELD', 3000, { defense: 3 }).build(),
  OLD_SHIELD: anArtifactOf('SHIELD', 1000, { defense: 1 }).build(),
  GREAT_BLADE: anArtifactOf('WEAPON', 90000, { attack: 9 }).build(),
  CHAMPIONS_ARMS: anArtifactOf('WEAPON', 5000, { attack: 10 })
    .withParts(['SWORD', 'CHAMPIONS_SHIELD'])
    .build()
}

const SEA_AROUND_BLUE = [
  'gggggggggggggggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggggggggggggggg',
  'ggggggggwwwwwggggggggggggggggggggggggggg',
  'ggggggggwwwwwggggggggggggggggggggggggggg'
]
const SEER = { x: 35, y: 0 }

const aMapWith = (...entities) =>
  anObjectScenario(...entities).withDefinitions({ ...definitions, artifacts })

const aSeaWith = (...entities) =>
  aMapWith(...entities)
    .withTerrain(...SEA_AROUND_BLUE)
    .withRockAround(SEER.x, SEER.y)

async function blueSkillsAfterItsTurn(scenario) {
  const { user } = await startBlueTurn(scenario)
  return readBluePrimarySkills(user)
}

describe('computer heroes wearing their better artifacts behavior', () => {
  test("given a better weapon in blue's hero's backpack when blue's turn comes then the hero wears it", async () => {
    const skills = await blueSkillsAfterItsTurn(
      aMapWith(aBlueHero().withArtifacts(['DAGGER', 'SWORD']))
    )

    expect(skills).toContain('Attack 4')
  })

  test("given blue's hero picks up a better weapon than it wears then it wears it the same day", async () => {
    const skills = await blueSkillsAfterItsTurn(
      aMapWith(aBlueHero().withArtifacts(['DAGGER']), anArtifact().withType('SWORD').at(14, 3))
    )

    expect(skills).toContain('Attack 4')
  })

  test("given both of blue's hero's ring slots are taken when it has a better ring then the ring takes the place of the lesser one", async () => {
    const skills = await blueSkillsAfterItsTurn(
      aMapWith(aBlueHero().withArtifacts(['GOOD_RING', 'PLAIN_RING', 'BEST_RING']))
    )

    expect(skills).toContain('Attack 6')
  })

  test.each([
    ['a weapon worth less', ['SWORD', 'DAGGER'], 'Attack 4'],
    [
      "a costlier helmet of Knowledge, for a hero who can't cast in battle,",
      ['FIGHTERS_HELM', 'SCHOLARS_HELM'],
      'Defense 2'
    ],
    [
      'a costlier hat that only helps at sea, for a hero on land,',
      ['FIGHTERS_HELM', 'SAILORS_HAT'],
      'Defense 2'
    ]
  ])("given %s in the backpack when blue's turn comes then blue's hero keeps what it wears", async (_artifact, carried, kept) => {
    const skills = await blueSkillsAfterItsTurn(aMapWith(aBlueHero().withArtifacts(carried)))

    expect(skills).toContain(kept)
  })

  test('given a hero who casts in battle when a costlier helmet of Knowledge is in its backpack then it wears it', async () => {
    const skills = await blueSkillsAfterItsTurn(
      aMapWith(aBlueSpellcaster().withArtifacts(['FIGHTERS_HELM', 'SCHOLARS_HELM']))
    )

    expect(skills).toContain('Knowledge 4')
  })

  test("given blue's hero is in a boat when a costlier hat that helps at sea is in its backpack then it wears it", async () => {
    const skills = await blueSkillsAfterItsTurn(
      aSeaWith(aBlueHero().withArtifacts(['FIGHTERS_HELM', 'SAILORS_HAT']), aBoat().at(10, 3))
    )

    expect(skills).toContain('Defense 0')
  })

  test("given the better artifact is the last part of a combination when blue's hero puts it on then it has the whole combination's bonus", async () => {
    const skills = await blueSkillsAfterItsTurn(
      aMapWith(aBlueHero().withArtifacts(['SWORD', 'OLD_SHIELD', 'CHAMPIONS_SHIELD']))
    )

    expect(skills).toContain('Attack 14')
  })

  test("given blue's hero wears a combination when a costlier artifact for one of the slots it takes is in the backpack then it keeps the combination", async () => {
    const skills = await blueSkillsAfterItsTurn(
      aMapWith(aBlueHero().withArtifacts(['CHAMPIONS_ARMS', 'GREAT_BLADE']))
    )

    expect(skills).toContain('Attack 14')
  })

  test("given a better weapon in the player's hero's backpack when the day passes then the hero still wears what the player put on", async () => {
    const { user } = await setupApp(
      aMapWith().withEntities(
        aHero().withName('Hero').withArtifacts(['DAGGER', 'SWORD']).at(35, 0),
        aBlueHero()
      )
    )
    await endTurn(user)

    await clickHeroInHeroList(user, 'Hero')
    await clickHeroInHeroList(user, 'Hero')

    expect(readHeroScreenArtifacts().Weapon).toBe('Dagger')
    expect(readHeroScreenBackpack()).toContain('Sword')
  })
})
