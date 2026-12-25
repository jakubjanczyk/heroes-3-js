import { PRIMARY_SKILLS } from './primary-skills.js'

function assertMonsterCounts(scenario) {
  for (const entity of scenario.entities ?? []) {
    if (entity.kind === 'MONSTER' && !(Number.isInteger(entity.count) && entity.count > 0)) {
      throw new Error(`Monster ${entity.id} must have a count that is a positive whole number`)
    }

    const { stacks } = entity
    if (entity.kind === 'MONSTER' && stacks !== undefined) {
      if (!(Number.isInteger(stacks) && stacks >= 1 && stacks <= 7)) {
        throw new Error(`Monster ${entity.id} must split into 1 to 7 stacks`)
      }
    }
  }
}

function assertStartingResources(scenario) {
  for (const [resourceType, amount] of Object.entries(scenario.startingResources ?? {})) {
    if (!(Number.isInteger(amount) && amount >= 0)) {
      throw new Error(`Starting resource ${resourceType} must be a whole number of at least 0`)
    }
  }
}

function assertHeroPrimarySkills(scenario) {
  for (const entity of scenario.entities ?? []) {
    if (entity.kind !== 'HERO') continue

    for (const [key, value] of Object.entries(entity.primarySkills ?? {})) {
      const skill = PRIMARY_SKILLS.find((primarySkill) => primarySkill.key === key)
      if (!skill) {
        throw new Error(`Hero ${entity.id} has an unknown primary skill ${key}`)
      }
      if (!(Number.isInteger(value) && value >= skill.minimum)) {
        throw new Error(
          `Hero ${entity.id} must have ${key} as a whole number of at least ${skill.minimum}`
        )
      }
    }
  }
}

// A town can have the buildings every town has (buildings.json) and its town type's own
// (`buildings` of its type in towns.json).
function assertTownBuildings(scenario, definitions) {
  for (const entity of scenario.entities ?? []) {
    if (entity.kind !== 'TOWN') continue

    const ownBuildings = definitions.towns?.[entity.type]?.buildings ?? {}
    const unknownBuilding = (entity.buildings ?? []).find(
      (buildingId) => !(definitions.buildings?.[buildingId] || ownBuildings[buildingId])
    )
    if (unknownBuilding) {
      throw new Error(`Town ${entity.id} has an unknown building ${unknownBuilding}`)
    }
  }
}

function assertTownGarrisons(scenario) {
  for (const entity of scenario.entities ?? []) {
    if (entity.kind !== 'TOWN' || !entity.garrison) continue

    if (entity.garrison.length > 7) {
      throw new Error(`Town ${entity.id} must have a garrison of at most 7 stacks`)
    }
  }
}

export function checkScenario(scenario, definitions) {
  assertMonsterCounts(scenario)
  assertStartingResources(scenario)
  assertHeroPrimarySkills(scenario)
  assertTownGarrisons(scenario)
  assertTownBuildings(scenario, definitions)
}
