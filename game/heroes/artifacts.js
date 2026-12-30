// A ring or misc artifact goes to the first free slot of its kind, in this order.
export const ARTIFACT_SLOTS = Object.freeze([
  { id: 'HELMET', kind: 'HELMET' },
  { id: 'CAPE', kind: 'CAPE' },
  { id: 'NECKLACE', kind: 'NECKLACE' },
  { id: 'WEAPON', kind: 'WEAPON' },
  { id: 'SHIELD', kind: 'SHIELD' },
  { id: 'TORSO', kind: 'TORSO' },
  { id: 'RIGHT_RING', kind: 'RING' },
  { id: 'LEFT_RING', kind: 'RING' },
  { id: 'FEET', kind: 'FEET' },
  { id: 'MISC_1', kind: 'MISC' },
  { id: 'MISC_2', kind: 'MISC' },
  { id: 'MISC_3', kind: 'MISC' },
  { id: 'MISC_4', kind: 'MISC' },
  { id: 'MISC_5', kind: 'MISC' },
  { id: 'BALLISTA', kind: 'BALLISTA' },
  { id: 'AMMO_CART', kind: 'AMMO_CART' },
  { id: 'FIRST_AID_TENT', kind: 'FIRST_AID_TENT' },
  { id: 'CATAPULT', kind: 'CATAPULT' }
])

export const BATTLE_DEFENDER_ARTIFACT_GUARDS = 'ARTIFACT_GUARDS'

export const GRAIL = 'GRAIL'

export const BACKPACK_CAPACITY = 64

export const hasFullBackpack = (artifacts) =>
  (artifacts?.backpack?.length ?? 0) >= BACKPACK_CAPACITY

export function randomArtifactOfClass(definitions, artifactClass, random) {
  const artifacts = Object.entries(definitions?.artifacts ?? {})
    .filter(([, artifact]) => artifact.class === artifactClass)
    .map(([artifactId]) => artifactId)
  return artifacts[Math.floor(random() * artifacts.length)] ?? null
}

export const NO_ARTIFACTS = Object.freeze({ worn: Object.freeze({}), backpack: Object.freeze([]) })

export const SPELL_SCROLL = 'SPELL_SCROLL'

export const spellScrollPickUpMessage = (spellName) =>
  `You find a spell scroll inscribed with the ${spellName} spell. You toss it into your backpack.`

export const spellScrollId = (spell) => `${SPELL_SCROLL}:${spell}`

const scrollSpellOf = (artifactId) =>
  typeof artifactId === 'string' && artifactId.startsWith(`${SPELL_SCROLL}:`)
    ? artifactId.slice(SPELL_SCROLL.length + 1)
    : null

function spellScrollDefinition(spell, definitions) {
  const scroll = definitions?.artifacts?.[SPELL_SCROLL]
  if (!scroll) {
    return undefined
  }
  const spellName = definitions?.spells?.[spell]?.name ?? spell
  return {
    ...scroll,
    scrollSpell: spell,
    description: scroll.description?.replace('[spell name]', spellName)
  }
}

export function artifactDefinition(artifactId, definitions) {
  const spell = scrollSpellOf(artifactId)
  return spell ? spellScrollDefinition(spell, definitions) : definitions?.artifacts?.[artifactId]
}

const definitionOf = artifactDefinition

const kindOf = (artifactId, definitions) => definitionOf(artifactId, definitions)?.slot

export const isWarMachine = (artifactId, definitions) =>
  Boolean(definitionOf(artifactId, definitions)?.warMachine)

const mustBeEquipped = (artifactId, definitions) =>
  Boolean(definitionOf(artifactId, definitions)?.mustBeEquipped)

// The worn artifact that can't be taken off that place, such as the Catapult.
export function equippedForGoodAt(artifacts, place, definitions) {
  const artifactId = place.slot ? artifacts?.worn?.[place.slot] : null
  return artifactId && mustBeEquipped(artifactId, definitions) ? artifactId : null
}

// The held war machine that would be put in the backpack, which can't hold one.
export function tooLargeForBackpack(artifacts, place, definitions) {
  const held = place.backpack === undefined ? null : artifacts?.held
  return held && isWarMachine(held, definitions) ? held : null
}

export function withoutWornIn(artifacts, slotIds) {
  const worn = { ...artifacts.worn }
  for (const slotId of slotIds) {
    delete worn[slotId]
  }
  return { ...artifacts, worn }
}

export const carriesGrail = (artifacts) => artifacts?.backpack?.includes(GRAIL) ?? false

export const withoutGrail = (artifacts) => ({
  ...artifacts,
  backpack: artifacts.backpack.filter((artifactId) => artifactId !== GRAIL)
})

export function withoutWarMachines(artifacts, definitions) {
  const slotIds = Object.keys(artifacts.worn).filter((slotId) =>
    isWarMachine(artifacts.worn[slotId], definitions)
  )
  return withoutWornIn(artifacts, slotIds)
}

export const kindOfSlot = (slotId) => ARTIFACT_SLOTS.find((slot) => slot.id === slotId)?.kind

export const partsOf = (artifactId, definitions) =>
  definitionOf(artifactId, definitions)?.parts ?? []

const isCombination = (artifactId, definitions) => partsOf(artifactId, definitions).length > 0

// Where each part of a worn combination was put on, by the slot the combination is worn in.
const layoutsOf = (artifacts) => artifacts.combined ?? {}

export const layoutOf = (artifacts, slotId) => layoutsOf(artifacts)[slotId] ?? null

// The combination locking each slot its parts take besides its own.
export function lockedSlots(artifacts) {
  const locked = {}
  for (const [slotId, layout] of Object.entries(layoutsOf(artifacts ?? {}))) {
    for (const partSlotId of Object.keys(layout)) {
      if (partSlotId !== slotId) {
        locked[partSlotId] = artifacts.worn[slotId]
      }
    }
  }
  return locked
}

const isSlotFree = (artifacts, slotId) => !artifacts.worn[slotId] && !lockedSlots(artifacts)[slotId]

// The combination's own slot goes to a part of its kind; the other parts need free slots.
function layoutAt(artifacts, combinationId, slotId, definitions) {
  const parts = [...partsOf(combinationId, definitions)]
  const ownPart = parts.findIndex((part) => kindOf(part, definitions) === kindOfSlot(slotId))
  if (ownPart < 0) {
    return null
  }
  const layout = { [slotId]: parts.splice(ownPart, 1)[0] }
  for (const part of parts) {
    const slot = ARTIFACT_SLOTS.find(
      ({ id, kind }) =>
        kind === kindOf(part, definitions) && !layout[id] && isSlotFree(artifacts, id)
    )
    if (!slot) {
      return null
    }
    layout[slot.id] = part
  }
  return layout
}

function wearAt(artifacts, artifactId, slotId, definitions) {
  const worn = { ...artifacts.worn, [slotId]: artifactId }
  if (!isCombination(artifactId, definitions)) {
    return { ...artifacts, worn }
  }
  const layout = layoutAt(artifacts, artifactId, slotId, definitions)
  return layout && { ...artifacts, worn, combined: { ...layoutsOf(artifacts), [slotId]: layout } }
}

export function takeOff(artifacts, slotId) {
  const { [slotId]: _taken, ...worn } = artifacts.worn
  const { [slotId]: _layout, ...combined } = layoutsOf(artifacts)
  return { ...artifacts, worn, combined }
}

export function fitsSlot(artifactId, slotId, definitions) {
  const kind = kindOf(artifactId, definitions)
  return Boolean(kind) && kindOfSlot(slotId) === kind
}

// An empty slot the artifact can be put on, its parts' slots free too for a combination.
export function canPutOn(artifacts, artifactId, slotId, definitions) {
  return (
    fitsSlot(artifactId, slotId, definitions) &&
    isSlotFree(artifacts, slotId) &&
    Boolean(wearAt(artifacts, artifactId, slotId, definitions))
  )
}

function wearInFirstFreeSlot(artifacts, artifactId, definitions) {
  for (const { id } of ARTIFACT_SLOTS) {
    if (canPutOn(artifacts, artifactId, id, definitions)) {
      return wearAt(artifacts, artifactId, id, definitions)
    }
  }
  return null
}

export const canWear = (artifacts, artifactId, definitions) =>
  Boolean(wearInFirstFreeSlot(artifacts, artifactId, definitions))

// A war machine whose slot is taken is left behind: the backpack can't hold one.
export function putOnArtifact(artifacts, artifactId, definitions) {
  const worn = wearInFirstFreeSlot(artifacts, artifactId, definitions)
  if (worn || isWarMachine(artifactId, definitions)) {
    return worn ?? artifacts
  }
  return { ...artifacts, backpack: [...artifacts.backpack, artifactId] }
}

// Puts the artifact on that slot, swapping out what is worn there; null when it can't go there.
export function swapIntoSlot(artifacts, artifactId, slotId, definitions) {
  if (!fitsSlot(artifactId, slotId, definitions) || lockedSlots(artifacts)[slotId]) {
    return null
  }
  const wearing = wearAt(takeOff(artifacts, slotId), artifactId, slotId, definitions)
  return wearing && { artifacts: wearing, swappedOut: artifacts.worn[slotId] ?? null }
}

const artifactsOfEveryHero = (definitions) =>
  Object.entries(definitions?.artifacts ?? {})
    .filter(([, artifact]) => artifact.everyHero)
    .map(([artifactId]) => artifactId)

export function startingArtifacts(artifactIds = [], definitions) {
  return [...artifactsOfEveryHero(definitions), ...artifactIds].reduce(
    (artifacts, artifactId) => putOnArtifact(artifacts, artifactId, definitions),
    NO_ARTIFACTS
  )
}

// A combination counts with its parts. Two of the same artifact count once, unless it is one that
// adds up.
function countedArtifacts(artifacts, definitions) {
  const worn = Object.values(artifacts?.worn ?? {}).flatMap((artifactId) => [
    artifactId,
    ...partsOf(artifactId, definitions)
  ])
  return worn.filter(
    (artifactId, index) =>
      definitionOf(artifactId, definitions)?.stacks || worn.indexOf(artifactId) === index
  )
}

const countedDefinitions = (artifacts, definitions) =>
  countedArtifacts(artifacts, definitions).map(
    (artifactId) => definitionOf(artifactId, definitions) ?? {}
  )

export function artifactPrimarySkills(artifacts, definitions) {
  const skills = {}
  for (const artifact of countedDefinitions(artifacts, definitions)) {
    for (const [key, value] of Object.entries(artifact.primarySkills ?? {})) {
      skills[key] = (skills[key] ?? 0) + value
    }
  }
  return skills
}

// What each worn artifact gives to one value, such as `morale` or `landMovementPoints`.
export function artifactBonuses(artifacts, key, definitions) {
  return countedDefinitions(artifacts, definitions)
    .filter((artifact) => artifact[key])
    .map((artifact) => ({ name: artifact.name, value: artifact[key] }))
}

export function artifactBonusTotal(artifacts, key, definitions) {
  return artifactBonuses(artifacts, key, definitions).reduce((sum, { value }) => sum + value, 0)
}

export function artifactTownsCountingAsOne(artifacts, definitions) {
  return new Set(
    countedDefinitions(artifacts, definitions).flatMap((artifact) => artifact.townsCountAsOne ?? [])
  )
}

export const artifactExpertSpells = (artifacts, definitions) =>
  countedDefinitions(artifacts, definitions).flatMap((artifact) => artifact.expertSpells ?? [])

export const artifactSpells = (artifacts, definitions) => [
  ...new Set([
    ...countedDefinitions(artifacts, definitions).flatMap((artifact) => artifact.spells ?? []),
    ...artifactExpertSpells(artifacts, definitions)
  ])
]

export const artifactScrollSpells = (artifacts, definitions) => [
  ...new Set(
    countedDefinitions(artifacts, definitions)
      .map((artifact) => artifact.scrollSpell)
      .filter(Boolean)
  )
]

export const artifactSpellSchools = (artifacts, definitions) =>
  new Set(
    countedDefinitions(artifacts, definitions).flatMap((artifact) => artifact.spellSchools ?? [])
  )

export const artifactSpellDamagePercent = (artifacts, schools, definitions) =>
  Math.max(
    0,
    ...countedDefinitions(artifacts, definitions).flatMap((artifact) =>
      schools.map((school) => artifact.spellDamagePercent?.[school] ?? 0)
    )
  )

export const artifactGrantsSpellBook = (artifacts, definitions) =>
  countedDefinitions(artifacts, definitions).some((artifact) => artifact.grantsSpellBook)

export const artifactLandMovementPoints = (artifacts, definitions) =>
  artifactBonusTotal(artifacts, 'landMovementPoints', definitions)

export const artifactSeaMovementPoints = (artifacts, definitions) =>
  artifactBonusTotal(artifacts, 'seaMovementPoints', definitions)

export function artifactBattleImmunities(artifacts, definitions) {
  const immunities = countedDefinitions(artifacts, definitions).map(
    (artifact) => artifact.battleImmunities ?? {}
  )
  return {
    mindSpells: immunities.some(({ mindSpells }) => mindSpells),
    spellLevel: Math.max(0, ...immunities.map(({ spellLevel }) => spellLevel ?? 0))
  }
}

// `kind` is morale or luck.
export function artifactsCancelInBattle(artifacts, kind, definitions) {
  return countedDefinitions(artifacts, definitions).some((artifact) =>
    (artifact.cancelsInBattle ?? []).includes(kind)
  )
}

// A place is a worn slot, `{ slot: 'WEAPON' }`, or a backpack frame, `{ backpack: 0 }`.
export function takeArtifact(artifacts, place, definitions) {
  if (artifacts.held || equippedForGoodAt(artifacts, place, definitions)) {
    return null
  }
  if (place.slot) {
    const held = artifacts.worn[place.slot]
    return held ? { ...takeOff(artifacts, place.slot), held } : null
  }
  const held = artifacts.backpack[place.backpack]
  if (!held) {
    return null
  }
  return {
    ...artifacts,
    backpack: artifacts.backpack.filter((_artifact, index) => index !== place.backpack),
    held
  }
}

function putOnSlot(artifacts, slotId, definitions) {
  const swapped = swapIntoSlot({ ...artifacts, held: null }, artifacts.held, slotId, definitions)
  return swapped && { ...swapped.artifacts, held: swapped.swappedOut }
}

function putInBackpack(artifacts, frame, definitions) {
  if (isWarMachine(artifacts.held, definitions)) {
    return null
  }
  const backpack = [...artifacts.backpack]
  backpack.splice(frame, 0, artifacts.held)
  return { ...artifacts, backpack, held: null }
}

export function putHeldArtifact(artifacts, place, definitions) {
  if (!artifacts.held) {
    return null
  }
  return place.slot
    ? putOnSlot(artifacts, place.slot, definitions)
    : putInBackpack(artifacts, place.backpack, definitions)
}

export function putBackHeldArtifact(artifacts, definitions) {
  if (!artifacts.held) {
    return null
  }
  return putOnArtifact({ ...artifacts, held: null }, artifacts.held, definitions)
}

export const BACKPACK_FRAMES = 5

export function scrollBackpack(artifacts, direction) {
  const { backpack } = artifacts
  if (backpack.length <= BACKPACK_FRAMES) {
    return null
  }
  return {
    ...artifacts,
    backpack:
      direction === 'left'
        ? [backpack.at(-1), ...backpack.slice(0, -1)]
        : [...backpack.slice(1), backpack[0]]
  }
}

// War machines don't count.
export function countArtifacts(artifacts, definitions) {
  const worn = Object.values(artifacts?.worn ?? {}).filter(
    (artifactId) => !isWarMachine(artifactId, definitions)
  )
  return worn.length + (artifacts?.backpack?.length ?? 0)
}
