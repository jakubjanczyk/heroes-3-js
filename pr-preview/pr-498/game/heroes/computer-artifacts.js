import {
  ARTIFACT_SLOTS,
  artifactDefinition,
  fitsSlot,
  isWarMachine,
  layoutOf,
  lockedSlots,
  partsOf,
  swapIntoSlot
} from './artifacts.js'
import { castsInBattle } from './computer-strength.js'
import { hasSpellBook } from './spell-book.js'

const FIGHTING_SKILLS = Object.freeze(['attack', 'defense'])

const gainedPoints = (skills) => skills.reduce((sum, [, value]) => sum + Math.max(0, value), 0)

function usableShareOfSkills(skills, casts) {
  const usable = casts ? skills : skills.filter(([key]) => FIGHTING_SKILLS.includes(key))
  return gainedPoints(usable) / gainedPoints(skills)
}

function usableShare(artifactId, { definitions, casts, hasBook, aboard }) {
  const artifact = artifactDefinition(artifactId, definitions)
  const skills = [artifactId, ...partsOf(artifactId, definitions)].flatMap((id) =>
    Object.entries(artifactDefinition(id, definitions)?.primarySkills ?? {})
  )
  if (gainedPoints(skills) > 0) {
    return usableShareOfSkills(skills, casts)
  }
  if (artifact.cancelsInBattle) {
    return 0
  }
  if (artifact.seaMovementPoints) {
    return Number(aboard)
  }
  if (artifact.spellPointsBackADay || artifact.spellDamagePercent) {
    return Number(casts)
  }
  if (artifact.spellSchools || artifact.scrollSpell) {
    return Number(hasBook)
  }
  return 1
}

const isWornElsewhere = (artifacts, artifactId, slotId, definitions) =>
  Object.entries(artifacts.worn).some(
    ([id, worn]) =>
      id !== slotId && (worn === artifactId || partsOf(worn, definitions).includes(artifactId))
  )

// The places an artifact may be put on: a worn combination stays together.
const placesFor = (artifacts, artifactId, definitions) =>
  ARTIFACT_SLOTS.filter(
    ({ id }) =>
      fitsSlot(artifactId, id, definitions) &&
      !lockedSlots(artifacts)[id] &&
      !layoutOf(artifacts, id)
  )

// The artifacts with the better ones of the backpack worn, and which were put on; null when the
// hero already wears the best.
export function wearBestArtifacts(hero, { definitions, aboard }) {
  const context = {
    definitions,
    aboard,
    casts: castsInBattle(hero, definitions),
    hasBook: hasSpellBook(hero)
  }
  const fullWorth = (artifactId) =>
    (artifactDefinition(artifactId, definitions)?.cost ?? 0) * usableShare(artifactId, context)

  function worthIn(artifacts, artifactId, slotId) {
    const addsNothing =
      !artifactId ||
      (!artifactDefinition(artifactId, definitions)?.stacks &&
        isWornElsewhere(artifacts, artifactId, slotId, definitions))
    return addsNothing ? 0 : fullWorth(artifactId)
  }

  function wearIfBetter(artifacts, artifactId) {
    const [place] = placesFor(artifacts, artifactId, definitions)
      .map(({ id }) => ({ id, worth: worthIn(artifacts, artifacts.worn[id], id) }))
      .sort((a, b) => a.worth - b.worth)
    if (!place || worthIn(artifacts, artifactId, place.id) <= place.worth) {
      return null
    }
    const swapped = swapIntoSlot(artifacts, artifactId, place.id, definitions)
    if (!swapped) {
      return null
    }
    const backpack = [...artifacts.backpack]
    backpack.splice(backpack.indexOf(artifactId), 1, ...[swapped.swappedOut].filter(Boolean))
    return { ...swapped.artifacts, backpack }
  }

  const candidates = (hero.artifacts?.backpack ?? [])
    .filter((id) => artifactDefinition(id, definitions)?.slot && !isWarMachine(id, definitions))
    .sort((a, b) => fullWorth(b) - fullWorth(a))

  let { artifacts } = hero
  const putOn = []
  for (const artifactId of candidates) {
    const better = wearIfBetter(artifacts, artifactId)
    if (better) {
      artifacts = better
      putOn.push(artifactId)
    }
  }
  return putOn.length > 0 ? { artifacts, putOn } : null
}
