import {
  fightsFor,
  getSpellLevelImmunity,
  isBerserk,
  isHypnotized,
  isImmuneToSchools
} from './battle-stats.js'

// A combat spell does damage, lasts on stacks, removes their spells or heals them; each of the last
// three says whose stacks it goes on and whether it hits all of them at Expert.
export const castRuleOf = (spell) => spell?.lasting ?? spell?.removesSpells ?? spell?.heals

const highestOf = (stacks, trait) => Math.max(0, ...stacks.map((stack) => stack[trait] ?? 0))

// Dead stacks count too, and a hypnotized one for the side it came with.
export function battleSpellCostChange(stacks, casterSide) {
  const ownStacks = stacks.filter(({ side }) => side === casterSide)
  const enemyStacks = stacks.filter(({ side }) => side !== casterSide)
  return highestOf(enemyStacks, 'magicDamper') - highestOf(ownStacks, 'magicChanneler')
}

export const canCastInBattle = (spell) =>
  Boolean(
    spell?.kind === 'combat' &&
      (spell.damage ||
        spell.teleports ||
        spell.clones ||
        spell.sacrifices ||
        spell.earthquake ||
        castRuleOf(spell))
  )

// A damage spell hits an enemy stack, unless it hits the whole battlefield.
export function spellTargetSide(spell, skillLevel = 0) {
  if (spell?.targets) {
    return 'any'
  }
  if (spell?.removesSpells) {
    return spell.removesSpells.targets[skillLevel]
  }
  if (spell?.teleports || spell?.clones || spell?.sacrifices) {
    return 'own'
  }
  return castRuleOf(spell)?.target ?? 'enemy'
}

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
  // A spell that only goes on stacks needs one in its area; a damage spell may hit nothing.
  areaNeedsTarget: Boolean(spell?.lasting && spell.area),
  healthBelowByTier,
  targetSide: spellTargetSide(spell, skillLevel),
  shootersOnly: Boolean(spell?.lasting?.shootersOnly),
  hurtOnly: Boolean(spell?.heals),
  orWithHarmfulSpell: Boolean(spell?.heals?.removesHarmfulSpells),
  withRemovableSpellOnly: Boolean(spell?.removesSpells),
  notOnUndead: Boolean(spell?.notOnUndead),
  livingOnly: Boolean(spell?.livingOnly),
  notOnWarMachines: Boolean(spell?.notOnWarMachines),
  mind: Boolean(spell?.mind),
  notOnHypnotized: Boolean(spell?.notOnHypnotized),
  teleports: Boolean(spell?.teleports),
  teleportsAcrossWalls: spell?.teleports?.acrossWalls?.[skillLevel] ?? false,
  teleportsAcrossMoat: spell?.teleports?.acrossMoat?.[skillLevel] ?? false,
  sacrifices: Boolean(spell?.sacrifices),
  highestTierCloned: spell?.clones?.highestTier[skillLevel] ?? null,
  spellLevel: spell?.level ?? 0,
  schools: spell?.schools ?? [],
  ignoresSpellLevelImmunity: Boolean(spell?.ignoresSpellLevelImmunity)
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
