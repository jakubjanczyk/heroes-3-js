import {
  blessedPercent,
  getCreatureDamage,
  getDamageTakenPercent,
  getFireShield,
  getRetaliationDamagePercent,
  getRetaliationsLeft,
  getShotDamagePercent,
  getSpellDamageTaken,
  getStackAttack,
  getStackDefense,
  getStackLuck,
  isParalyzed,
  isPetrified,
  withoutPetrification
} from './battle-stats.js'

// Kept in thousandths so the rounding is the game's, not the floating point's.
const ATTACK_BONUS_PER_POINT = 50
const ATTACK_BONUS_CAP = 3000
const DEFENSE_REDUCTION_PER_POINT = 25
const DEFENSE_REDUCTION_CAP = 700
const MOST_ROLLS = 10
// A lucky strike adds +100% next to the attack bonus, not under its cap.
const LUCKY_BONUS = 1000
// So do the Ballista's double damage, a hit on a creature the attacker hates, and Offense or Archery.
const DOUBLED_BONUS = 1000
const HATE_BONUS = 500
const OPPOSED_BONUS = DOUBLED_BONUS
const JOUSTING_BONUS_PER_HEX = 50
const LUCK_CHANCE_IN = 24
const NO_LUCK = () => 1
// A shot at a target more than 10 hexes away, and a shooter's melee attack, do half damage.
const HALVED = 500

const isProofAgainstHalfOf = (attacker, defender) =>
  (attacker.halfDamageAgainst === 'mindImmune' && defender.mindSpellImmune) ||
  (attacker.halfDamageAgainst === 'spellImmune' && (defender.spellLevelImmunity ?? 0) >= 5)

const bonusAgainstCreature = (attacker, defender) =>
  (attacker.hates?.includes(defender.creature) ? HATE_BONUS : 0) +
  (attacker.opposes?.includes(defender.creature) ? OPPOSED_BONUS : 0)

const halvings = (attacker, defender, halved) =>
  (halved ? HALVED : 1000) / (isProofAgainstHalfOf(attacker, defender) ? 2 : 1)

const defenseLeftAgainst = (attacker, defense) =>
  Math.floor((defense * (100 - (attacker.ignoresDefensePercent ?? 0))) / 100)

function applyAttackAndDefense(
  baseDamage,
  {
    attacker,
    defender,
    melee = false,
    halved = false,
    lucky = false,
    doubled = false,
    dealtPercent = 100,
    hexesWalked = 0,
    withoutDefences = false
  }
) {
  const advantage =
    getStackAttack(attacker, { melee, against: defender }) -
    defenseLeftAgainst(attacker, getStackDefense(defender))
  const bonus =
    Math.min(Math.max(advantage, 0) * ATTACK_BONUS_PER_POINT, ATTACK_BONUS_CAP) +
    (lucky ? LUCKY_BONUS : 0) +
    (doubled ? DOUBLED_BONUS : 0) +
    bonusAgainstCreature(attacker, defender) +
    (attacker.jousting && !defender.immuneToJousting ? hexesWalked * JOUSTING_BONUS_PER_HEX : 0) +
    (melee ? (attacker.offensePercent ?? 0) : (attacker.archeryPercent ?? 0)) * 10 +
    blessedPercent(attacker) * 10
  const reduction = withoutDefences
    ? 0
    : Math.min(Math.max(-advantage, 0) * DEFENSE_REDUCTION_PER_POINT, DEFENSE_REDUCTION_CAP)
  const penalty = halvings(attacker, defender, halved)
  const armorer = withoutDefences ? 1000 : 1000 - (defender.armorerPercent ?? 0) * 10
  const taken = withoutDefences ? 1000 : getDamageTakenPercent(defender, { melee }) * 10
  const dealt = (dealtPercent * (melee ? 100 : getShotDamagePercent(attacker))) / 10
  // In BigInt: a big stack's product of six factors goes past the integers a Number keeps exact.
  const scaled = [baseDamage, 1000 + bonus, 1000 - reduction, penalty, armorer, taken, dealt].map(
    BigInt
  )
  const damage = scaled.reduce((product, factor) => product * factor) / 1_000_000_000_000_000_000n
  return Math.max(1, Number(damage))
}

export function getDamageRange({ attacker, defender, melee, halved, hexesWalked }) {
  const damage = getCreatureDamage(attacker)
  const strike = { attacker, defender, melee, halved, hexesWalked }
  return {
    min: applyAttackAndDefense(damage.min * attacker.count, strike),
    max: applyAttackAndDefense(damage.max * attacker.count, strike)
  }
}

// A stack of more than 10 rolls 10 times, scaled to its count.
function rollBaseDamage(attacker, random) {
  const { min, max } = getCreatureDamage(attacker)
  const rollCount = Math.min(attacker.count, MOST_ROLLS)
  let sum = 0
  for (let roll = 0; roll < rollCount; roll += 1) {
    sum += min + Math.floor(random() * (max - min + 1))
  }

  return attacker.count > MOST_ROLLS ? Math.floor((sum * attacker.count) / MOST_ROLLS) : sum
}

export function rollDamage({ random, ...strike }) {
  return applyAttackAndDefense(rollBaseDamage(strike.attacker, random), strike)
}

// Luck +1 to +3 strikes lucky 1 to 3 times in 24.
const rollsLucky = (stack, luckRandom) => {
  const luck = getStackLuck(stack)
  return luck > 0 && luckRandom() < luck / LUCK_CHANCE_IN
}

const rollsChance = (chance, abilityRandom) => chance > 0 && abilityRandom() * 100 < chance

const isLiving = (stack) => !stack.undead && !stack.nonLiving && !stack.warMachine

// Each creature in the stack rolls; at most a tenth of the stack, rounded up, kill.
function rollDeathStare(starer, stared, abilityRandom) {
  if (!starer.deathStareChance || stared.count === 0 || !isLiving(stared)) {
    return 0
  }
  let successes = 0
  for (let roll = 0; roll < starer.count; roll += 1) {
    successes += rollsChance(starer.deathStareChance, abilityRandom) ? 1 : 0
  }
  const cap = Math.ceil((starer.count * starer.deathStareChance) / 100)
  return Math.min(successes, cap, stared.count)
}

const deathStareRoll = (starer, struck, abilityRandom) => {
  const deathStare = rollDeathStare(starer, struck, abilityRandom)
  return deathStare > 0
    ? { struck: killTopCreatures(struck, deathStare), saved: { deathStare } }
    : null
}

// Rolled on the struck stack right after the damage, in this order. What each one saves on the
// strike is replayed when the strike is applied, without rolling again.
const AFTER_HIT_ROLLS = [deathStareRoll]

function rollAfterHit(striker, hit, abilityRandom) {
  return AFTER_HIT_ROLLS.reduce(
    (done, roll) => {
      const result = roll(striker, done.struck, abilityRandom)
      return result ? { struck: result.struck, saved: { ...done.saved, ...result.saved } } : done
    },
    { struck: hit, saved: {} }
  )
}

// The stare kills the wounded top creature first, so the next one is at full health.
export function killTopCreatures(stack, killed) {
  const count = stack.count - killed
  return { ...stack, count, topHealth: count > 0 ? stack.health : 0 }
}

function rollStrike({
  attacker,
  defender,
  random,
  luckRandom,
  abilityRandom = NO_LUCK,
  melee,
  halved,
  dealtPercent,
  hexesWalked
}) {
  const lucky = rollsLucky(attacker, luckRandom)
  const deathBlow = rollsChance(attacker.deathBlowChance, abilityRandom)
  const doubled = deathBlow || rollsChance(attacker.doubleDamageChance, abilityRandom)
  const strike = { attacker, defender, melee, halved, lucky, doubled, dealtPercent, hexesWalked }
  const baseDamage = rollBaseDamage(attacker, random)
  return {
    attackerId: attacker.id,
    defenderId: defender.id,
    damage: applyAttackAndDefense(baseDamage, strike),
    damageWithoutDefences: applyAttackAndDefense(baseDamage, { ...strike, withoutDefences: true }),
    ...(lucky ? { lucky } : {}),
    ...(deathBlow ? { deathBlow } : {})
  }
}

const FIRE_SHIELD_SCHOOLS = ['FIRE']

const healthOf = (stack) => Math.max(0, (stack.count - 1) * stack.health + stack.topHealth)

function fireShieldDamage({ shielded, striker, damageWithoutDefences }) {
  const { percent, sorceryPercent, orbPercent } = getFireShield(shielded)
  const reflected = Math.floor(
    (Math.min(healthOf(shielded), damageWithoutDefences) * percent) / 100
  )
  const bySorcery = Math.floor((reflected * (100 + sorceryPercent)) / 100)
  const raised = Math.floor((bySorcery * (100 + orbPercent)) / 100)
  return getSpellDamageTaken(striker, raised, FIRE_SHIELD_SCHOOLS)
}

// The wounded top creature takes the damage first; what is left over wounds the next one.
// Any damage dispels a clone.
export function takeDamage(stack, damage) {
  if (stack.cloneOf && damage > 0) {
    return { ...stack, count: 0, topHealth: 0 }
  }
  const healthLeft = Math.max(0, (stack.count - 1) * stack.health + stack.topHealth - damage)
  const count = Math.ceil(healthLeft / stack.health)
  return {
    ...stack,
    count,
    topHealth: count > 0 ? healthLeft - (count - 1) * stack.health : 0
  }
}

// Each stack also hit takes its own roll, never a lucky one, and doesn't strike back. `alsoHit` keeps
// each one as it is hurt, so a second hit in the same attack counts what the first did.
function rollAlsoHit(alsoHit, { attacker, defender, random, ...hit }) {
  const victim = alsoHit.get(defender.id) ?? defender
  if (victim.count === 0) {
    return null
  }
  const baseDamage = rollBaseDamage(attacker, random)
  const strike = { attacker, defender: victim, ...hit }
  const damage = applyAttackAndDefense(baseDamage, strike)
  alsoHit.set(victim.id, takeDamage(victim, damage))
  return {
    victim,
    damage,
    damageWithoutDefences: applyAttackAndDefense(baseDamage, { ...strike, withoutDefences: true })
  }
}

const describeAlsoHits = (others) =>
  others.length > 0
    ? { alsoHits: others.map(({ victim, damage }) => ({ defenderId: victim.id, damage })) }
    : {}

// Attack, retaliation, then the second strike of a creature that strikes twice (Crusaders). A
// Fire Shield burns the stack that struck it right after each strike, and so does one on a stack
// the strike also hit when that stack stands next to the striker.
const cannotActAfterStrikeBack = (striker) => isPetrified(striker) || isParalyzed(striker)

export function strikeSequence({
  attacker,
  defender,
  hexesWalked = 0,
  random,
  luckRandom = NO_LUCK,
  abilityRandom = NO_LUCK,
  castAfterHit = () => null,
  alsoHitTargetsOf = () => []
}) {
  const strikes = []
  const alsoHit = new Map()
  const hitAlso = (from, to, dealtPercent) =>
    alsoHitTargetsOf(from, to).flatMap(({ stack, nextToStriker }) => {
      const hit = rollAlsoHit(alsoHit, {
        attacker: from,
        defender: stack,
        random,
        melee: true,
        halved: from.meleePenalty,
        dealtPercent
      })
      return hit ? [{ ...hit, burns: nextToStriker ? hit.damageWithoutDefences : null }] : []
    })
  const burnFrom = (shielded, striker, damageWithoutDefences) => {
    const burn = fireShieldDamage({ shielded, striker, damageWithoutDefences })
    if (burn > 0) {
      strikes.push({
        attackerId: shielded.id,
        defenderId: striker.id,
        damage: burn,
        fireShield: true
      })
    }
    return takeDamage(striker, burn)
  }
  const strike = (from, to, { dealtPercent = 100, walked = 0 } = {}) => {
    const { damageWithoutDefences, ...rolled } = rollStrike({
      attacker: from,
      defender: to,
      random,
      luckRandom,
      abilityRandom,
      melee: true,
      halved: from.meleePenalty,
      dealtPercent,
      hexesWalked: walked
    })
    const hit = withoutPetrification(takeDamage(to, rolled.damage))
    const { struck, saved } = rollAfterHit(from, hit, abilityRandom)
    const others = hitAlso(from, to, dealtPercent)
    const cast = (struck.count > 0 ? castAfterHit(from, struck) : null) ?? { struck }
    strikes.push({
      ...rolled,
      ...saved,
      ...(cast.castsSpell ? { castsSpell: true } : {}),
      ...(cast.lightning ? { lightning: cast.lightning } : {}),
      ...describeAlsoHits(others)
    })
    const burnt = others
      .filter(({ burns }) => burns !== null)
      .reduce(
        (striker, { victim, burns }) => burnFrom(victim, striker, burns),
        burnFrom(to, from, damageWithoutDefences)
      )
    return { striker: burnt, struck: cast.struck, castsSpell: Boolean(cast.castsSpell) }
  }

  const first = strike(attacker, defender, { walked: hexesWalked })
  // A blind stack strikes back weaker, or not at all, blinded by the hit itself too; one the hit
  // turned to stone or paralyzed doesn't. An earlier paralysis stays on until the hit's wake-up, so
  // the stack strikes back at a quarter.
  const retaliationPercent = getRetaliationDamagePercent(first.struck)
  const retaliates =
    !attacker.blocksRetaliation &&
    !isPetrified(first.struck) &&
    !(first.castsSpell && isParalyzed(first.struck)) &&
    first.striker.count > 0 &&
    first.struck.count > 0 &&
    getRetaliationsLeft(first.struck) > 0 &&
    retaliationPercent > 0
  const { striker: target, struck: striker } = retaliates
    ? strike(first.struck, first.striker, { dealtPercent: retaliationPercent })
    : { striker: first.struck, struck: first.striker }
  if (
    attacker.strikes > 1 &&
    striker.count > 0 &&
    target.count > 0 &&
    !cannotActAfterStrikeBack(striker)
  ) {
    strike(striker, target)
  }

  return strikes
}

// A shot gets no retaliation. Marksmen shoot a second time while the target lives and they have a
// shot left.
export function shotSequence({
  attacker,
  defender,
  random,
  luckRandom = NO_LUCK,
  abilityRandom,
  halved,
  burstHex,
  alsoHitTargetsOf = () => []
}) {
  const strikes = []
  const alsoHit = new Map()
  const others = alsoHitTargetsOf(attacker, defender)
  let target = defender
  for (let shot = 0; shot < Math.min(attacker.shotsPerTurn, attacker.shots); shot += 1) {
    if (target.count === 0) {
      break
    }

    const rolled = rollStrike({
      attacker,
      defender: target,
      random,
      luckRandom,
      abilityRandom,
      halved
    })
    const hits = others.flatMap(({ stack, halved: otherHalved }) => {
      const hit = rollAlsoHit(alsoHit, {
        attacker,
        defender: stack,
        random,
        melee: false,
        halved: otherHalved
      })
      return hit ? [hit] : []
    })
    strikes.push({
      ...rolled,
      ...(attacker.areaShot ? { areaShot: { hex: burstHex, name: attacker.areaShot.name } } : {}),
      ...describeAlsoHits(hits)
    })
    target = takeDamage(target, rolled.damage)
  }
  return strikes
}
