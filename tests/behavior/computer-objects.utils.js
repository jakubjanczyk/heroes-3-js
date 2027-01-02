import { screen } from '@testing-library/dom'
import { getHeroEntity, holdRightButtonOn } from './adventure-map.utils.js'
import { clickEndTurn, readPrimarySkills } from './adventure-panels.utils.js'
import { castSpellFromMap } from './adventure-spells.utils.js'
import { readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { LOWEST_ROLLS } from './battle.utils.js'
import { aHero, anArtifactDefinition, aScenario, aSpellDefinition } from './builders.js'

const VISIONS = aSpellDefinition()
  .withName('Visions')
  .withLevel(2)
  .withSchools(['AIR', 'EARTH', 'FIRE', 'WATER'])
  .withKind('adventure')
  .withCosts([4, 2, 2, 2])
  .describedAs('Visions description.')
  .withVisions({
    rangePerPower: [1, 1, 2, 3],
    minimumRange: 3,
    detailsFrom: { MONSTER: 0, HERO: 2, TOWN: 3 }
  })
  .build()

const USUAL_SKILL_WORTH = 500
const SKILL_WORTHS = { OFFENSE: 2000, LUCK: 1000, EAGLE_EYE: 0 }

const secondarySkills = Object.fromEntries(
  Object.entries(readGameData('secondary-skills.json')).map(([skill, definition]) => [
    skill,
    { ...definition, worth: SKILL_WORTHS[skill] ?? USUAL_SKILL_WORTH }
  ])
)

export const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills,
  resources: readGameData('resources.json'),
  monsters: readGameData('monsters.json'),
  bonusObjects: readGameData('bonus-objects.json'),
  resourceGenerators: readGameData('resource-generators.json'),
  artifacts: {
    AXE: anArtifactDefinition()
      .withName("Centaur's Axe")
      .withSlot('WEAPON')
      .withPrimarySkills({ attack: 3 })
      .build(),
    HELM: anArtifactDefinition().withName('Helm').withSlot('HELMET').build(),
    CROWN: anArtifactDefinition().withName('Crown').withSlot('HELMET').withCost(2500).build()
  },
  spells: {
    VISIONS,
    COMBAT_SPELL: aSpellDefinition().withName('Combat Spell').withKind('combat').build()
  }
}

const COMPUTER_TURN_MS = 2000

export const NO_SKILLS = { attack: 0, defense: 0, power: 1, knowledge: 1 }

const ONE_ANGEL_AT_PEASANT_PACE = [
  { creature: 'ANGEL', count: 1 },
  { creature: 'PEASANT', count: 1 }
]

const aSeerWalledInByRock = () =>
  aHero()
    .withArmy([{ creature: 'ANGEL', count: 10 }])
    .withPrimarySkills({ attack: 0, defense: 0, power: 15, knowledge: 10 })
    .withSecondarySkills([{ skill: 'AIR_MAGIC', level: 'ADVANCED' }])
    .withSpellBook(true)
    .withSpells(['VISIONS'])
    .at(35, 0)

export const aBlueHero = ({ army = ONE_ANGEL_AT_PEASANT_PACE, primarySkills = NO_SKILLS } = {}) =>
  aHero()
    .withId('hero-2')
    .ownedBy('blue')
    .withPrimarySkills(primarySkills)
    .withSecondarySkills([])
    .withArmy(army)
    .at(10, 3)

export const aBlueSpellcaster = ({ primarySkills, spellPoints = 0 } = {}) =>
  aBlueHero({ primarySkills })
    .withSpellBook(true)
    .withSpells(['COMBAT_SPELL'])
    .withSpellPoints(spellPoints)

export const anObjectScenario = (...entities) =>
  aScenario()
    .withSize(40, 4)
    .withRockAround(35, 0)
    .withEntities(aSeerWalledInByRock(), ...entities)
    .withDefinitions(definitions)

export const setupApp = (scenario) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random: LOWEST_ROLLS, fadeOutMsByKind: { MONSTER: 0 } }
  })

export async function endTurn(user) {
  await clickEndTurn(user)
  await waitMs(COMPUTER_TURN_MS)
}

export async function startBlueTurn(scenario) {
  const app = await setupApp(scenario)
  await endTurn(app.user)
  return app
}

export function blueHeroTile() {
  const { tileX, tileY } = getHeroEntity('hero-2').dataset
  return { x: Number(tileX), y: Number(tileY) }
}

export async function readBlueHeroBox(user) {
  const { x, y } = blueHeroTile()
  await castSpellFromMap(user, 'Visions')
  await holdRightButtonOn(user, x, y)
  return screen.getByRole('tooltip')
}

export const readBluePrimarySkills = async (user) => readPrimarySkills(await readBlueHeroBox(user))
