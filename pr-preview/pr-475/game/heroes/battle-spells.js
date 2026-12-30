import {
  fightsFor,
  getSpellLevelImmunity,
  isBerserk,
  isHypnotized,
  isImmuneToSchools
} from './battle-stats.js'

const EXPERT = 3

const reachesAllAtExpert = ({ allAtExpert }, skillLevel) =>
  Boolean(allAtExpert) && skillLevel === EXPERT

// Who a spell goes on, by the field that names its effect; `targetMust` adds to its targeting.
const EFFECTS = {
  damage: {
    side: ({ targets }) => (targets ? 'any' : 'enemy'),
    reachesAll: ({ targets }) => Boolean(targets),
    resistible: () => true
  },
  lasting: {
    side: ({ lasting }) => lasting.target ?? 'enemy',
    reachesAll: ({ lasting }, skillLevel) => reachesAllAtExpert(lasting, skillLevel),
    resistible: ({ lasting }) => lasting.target !== 'own',
    // A lasting spell needs a stack in its area; a damage spell may hit nothing.
    targetMust: ({ lasting, area }) => ({
      areaNeedsTarget: Boolean(area),
      shootersOnly: Boolean(lasting.shootersOnly)
    })
  },
  removesSpells: {
    side: ({ removesSpells }, skillLevel) => removesSpells.targets[skillLevel],
    reachesAll: ({ removesSpells }, skillLevel) => reachesAllAtExpert(removesSpells, skillLevel),
    targetMust: () => ({ withRemovableSpellOnly: true })
  },
  heals: {
    side: ({ heals }) => heals.target ?? 'enemy',
    reachesAll: ({ heals }, skillLevel) => reachesAllAtExpert(heals, skillLevel),
    targetMust: ({ heals }) => ({
      hurtOnly: true,
      orWithHarmfulSpell: Boolean(heals.removesHarmfulSpells)
    })
  },
  teleports: {
    side: () => 'own',
    targetMust: ({ teleports }, skillLevel) => ({
      teleports: true,
      teleportsAcrossWalls: teleports.acrossWalls?.[skillLevel] ?? false,
      teleportsAcrossMoat: teleports.acrossMoat?.[skillLevel] ?? false
    })
  },
  clones: {
    side: () => 'own',
    targetMust: ({ clones }, skillLevel) => ({ highestTierCloned: clones.highestTier[skillLevel] })
  },
  sacrifices: {
    side: () => 'own',
    targetMust: () => ({ sacrifices: true })
  },
  earthquake: {
    side: () => 'enemy',
    reachesAll: () => true
  }
}

export const spellEffectOf = (spell) =>
  Object.keys(EFFECTS).find((effect) => spell?.[effect]) ?? null

const ruleOf = (spell) => EFFECTS[spellEffectOf(spell)]

const highestOf = (stacks, trait) => Math.max(0, ...stacks.map((stack) => stack[trait] ?? 0))

// Dead stacks count too, and a hypnotized one for the side it came with.
export function battleSpellCostChange(stacks, casterSide) {
  const ownStacks = stacks.filter(({ side }) => side === casterSide)
  const enemyStacks = stacks.filter(({ side }) => side !== casterSide)
  return highestOf(enemyStacks, 'magicDamper') - highestOf(ownStacks, 'magicChanneler')
}

export const canCastInBattle = (spell) => spell?.kind === 'combat' && Boolean(ruleOf(spell))

const spellTargetSide = (spell, skillLevel = 0) => ruleOf(spell)?.side(spell, skillLevel) ?? 'enemy'

export const reachesAllStacks = (spell, skillLevel) =>
  ruleOf(spell)?.reachesAll?.(spell, skillLevel) ?? false

// Every damage spell and every lasting spell that goes on enemy stacks is hostile; Dispel isn't.
export const isResistible = (spell) => ruleOf(spell)?.resistible?.(spell) ?? false

export const isHelpful = (spell) => spellTargetSide(spell) === 'own'

const isHurt = (stack) => stack.topHealth < stack.health

const hasHarmfulSpell = (stack) =>
  (stack.spells ?? []).some(
    (spell) =>
      spell.curedOnly || (!spell.helpful && spell.removable !== false && spell.curable !== false)
  )

export const hasRemovableSpell = (stack) =>
  (stack.spells ?? []).some(({ removable }) => removable !== false)

// An area that grows with the school's skill is given for each skill level.
export const spellArea = (spell, skillLevel) =>
  (Array.isArray(spell?.area) ? spell.area[skillLevel] : spell?.area) ?? null

// A health limit is worked out for every creature at full health, a wounded one too.
const stackHealth = (stack) => stack.count * stack.health

const isUnderHealthLimit = ({ healthBelowByTier }, target) =>
  !healthBelowByTier ||
  stackHealth(target) < healthBelowByTier[Math.min(target.tier ?? 1, healthBelowByTier.length) - 1]

export const spellTargeting = (
  spell,
  skillLevel,
  { healthBelowByTier = null, spellId = null } = {}
) => ({
  spellId,
  area: spellArea(spell, skillLevel),
  healthBelowByTier,
  targetSide: spellTargetSide(spell, skillLevel),
  notOnUndead: Boolean(spell?.notOnUndead),
  livingOnly: Boolean(spell?.livingOnly),
  notOnWarMachines: Boolean(spell?.notOnWarMachines),
  mind: Boolean(spell?.mind),
  notOnHypnotized: Boolean(spell?.notOnHypnotized),
  spellLevel: spell?.level ?? 0,
  schools: spell?.schools ?? [],
  ignoresSpellLevelImmunity: Boolean(spell?.ignoresSpellLevelImmunity),
  ...ruleOf(spell)?.targetMust?.(spell, skillLevel)
})

// Only one clone of a stack at a time, and never a clone of a clone.
const canBeCloned = (target, highestTier) =>
  !target.cloneOf && !target.cloneId && target.tier <= highestTier

const isOnTargetSide = (targetSide, target, casterSide) =>
  targetSide === 'any' || (fightsFor(target) === casterSide) === (targetSide === 'own')

// Anti-Magic turns away every spell of its level or lower, the hero's own too.
export const isImmuneTo = (targeting, target) =>
  (targeting.notOnUndead && target.undead) ||
  (targeting.livingOnly && (target.undead || target.nonLiving)) ||
  (targeting.notOnWarMachines && target.warMachine) ||
  (targeting.mind && target.mindSpellImmune) ||
  isImmuneToSchools(target, targeting.schools) ||
  Boolean(target.immuneToSpells?.includes(targeting.spellId)) ||
  (!targeting.ignoresSpellLevelImmunity && targeting.spellLevel <= getSpellLevelImmunity(target))

export function isSpellTarget(targeting, target, casterSide) {
  return (
    isOnTargetSide(targeting.targetSide, target, casterSide) &&
    !isImmuneTo(targeting, target) &&
    (!targeting.notOnHypnotized || !isHypnotized(target)) &&
    // A berserk stack is no one's to move: it goes for the nearest stack.
    (!(targeting.teleports || targeting.highestTierCloned) || !isBerserk(target)) &&
    (!targeting.highestTierCloned || canBeCloned(target, targeting.highestTierCloned)) &&
    (!targeting.shootersOnly || target.shooter) &&
    (!targeting.hurtOnly ||
      isHurt(target) ||
      (targeting.orWithHarmfulSpell && hasHarmfulSpell(target))) &&
    (!targeting.withRemovableSpellOnly || hasRemovableSpell(target)) &&
    isUnderHealthLimit(targeting, target)
  )
}
