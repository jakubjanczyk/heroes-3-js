import {
  areaTargetIds,
  canTeleportTo,
  castDamageSpell,
  castHealingSpell,
  castLastingSpell,
  castRemovingSpell,
  chainTargetIds,
  cloneStack,
  findCloneHex,
  getStackHexes,
  getTurnSide,
  sacrificeStack,
  shakeWalls,
  spellTargetIds,
  teleportStack
} from './battle.js'
import { canBeSacrificed, sacrificeTargetIds } from './battle-sacrifice.js'
import { isHelpful, spellEffectOf } from './battle-spells.js'
import { getSpellDamageTaken } from './battle-stats.js'
import { isOnBattlefield, isSameHex } from './battlefield.js'
import { specialtySpellPercent, withSpellSpecialty } from './hero-specialty.js'
import { hasWallToShake, planEarthquake } from './siege-walls.js'
import {
  battleSpellTargeting,
  castsOnAllStacks,
  cloneRounds,
  raiseByPercent,
  sacrificeHealing,
  spellDamage,
  spellHealing,
  spellLasting,
  spellSkillLevel
} from './spell-book.js'

const stackById = (battle, stackId) => battle.stacks.find(({ id }) => id === stackId)

const goesOnAll = ({ hero, spell, definitions }) => castsOnAllStacks(hero, spell, definitions)

function chooseInArea(battle, targeting, hex) {
  if (!hex || !isOnBattlefield(hex)) {
    return null
  }
  const inArea = areaTargetIds(battle, targeting, hex)
  if (!targeting.areaNeedsTarget) {
    return { hex, targetIds: inArea }
  }
  const targetIds = spellTargetIds(battle, targeting).filter((id) => inArea.includes(id))
  return targetIds.length > 0 ? { targetIds } : null
}

function chooseTargets(battle, cast, { targetId, hex }) {
  const targeting = battleSpellTargeting(cast)
  if (targeting.area) {
    return chooseInArea(battle, targeting, hex)
  }
  const targetIds = spellTargetIds(battle, targeting)
  if (goesOnAll(cast)) {
    return targetIds.length > 0 ? { targetIds } : { affectsNoOne: {} }
  }
  return targetIds.includes(targetId) ? { targetIds: [targetId] } : null
}

function chainFrom(battle, cast, { targetId, hex }) {
  const { hero, spell, definitions, random } = cast
  const target = stackById(battle, targetId)
  const landedOn =
    hex && getStackHexes(target).some((own) => isSameHex(own, hex)) ? hex : target.hex
  return chainTargetIds(battle, {
    targeting: battleSpellTargeting(cast),
    targetId,
    hex: landedOn,
    strikes: spell.chain.strikes[spellSkillLevel(hero, spell, definitions)],
    random
  })
}

function chooseDamageTargets(battle, cast, aim) {
  const targets = chooseTargets(battle, cast, aim)
  return targets?.targetIds && cast.spell.chain
    ? { targetIds: chainFrom(battle, cast, aim) }
    : targets
}

function chooseSacrificeTargets(battle, cast, { targetId, sacrificedId }) {
  const aim = { targeting: battleSpellTargeting(cast), casterSide: getTurnSide(battle) }
  const sacrificed = stackById(battle, sacrificedId)
  return sacrificeTargetIds(battle.stacks, aim).includes(targetId) &&
    sacrificed &&
    canBeSacrificed(sacrificed, { ...aim, raisedId: targetId })
    ? { targetIds: [targetId], sacrificed }
    : null
}

const withSpecialty = ({ hero, spellId, definitions }, value, stack) =>
  raiseByPercent(value, specialtySpellPercent(hero, spellId, stack?.tier, definitions))

// Each jump of a chain spell halves what the stack before it took.
function damageHits(battle, cast, targetIds) {
  const { spell, spellId } = cast
  const damage = spellDamage(cast)
  const factor = spell.chain?.factor ?? 1
  return targetIds.map((stackId, place) => {
    const stack = stackById(battle, stackId)
    const lessened = getSpellDamageTaken(
      stack,
      withSpecialty(cast, damage, stack),
      spell.schools ?? [],
      spellId
    )
    return { stackId, damage: Math.floor(lessened * factor ** place) }
  })
}

function healingsOf(battle, cast, targetIds) {
  const healing = spellHealing(cast)
  return Object.fromEntries(
    targetIds.map((id) => [id, withSpecialty(cast, healing, stackById(battle, id))])
  )
}

function lastingWithSpecialty(battle, cast, targetIds) {
  const { hero, spellId, definitions } = cast
  const lasting = spellLasting(cast)
  const byTarget = targetIds.map((id) => [
    id,
    withSpellSpecialty(hero, spellId, lasting.effects, stackById(battle, id)?.tier, definitions)
  ])
  return byTarget.every(([, effects]) => effects === lasting.effects)
    ? lasting
    : { ...lasting, effectsByTarget: Object.fromEntries(byTarget) }
}

function damageDetail(battle, cast, { hex, targetIds }) {
  const hits = damageHits(battle, cast, targetIds)
  if (hex) {
    return { hex, hits }
  }
  return goesOnAll(cast) ? { hits } : { targetId: targetIds[0], hits }
}

const savedTargets = (cast, targetIds) =>
  targetIds.length === 1 && !goesOnAll(cast) ? { targetId: targetIds[0] } : { targetIds }

function teleportDetail(battle, cast, { targetIds: [targetId] }, { destination }) {
  const stack = stackById(battle, targetId)
  return destination && canTeleportTo(battle, stack, destination, battleSpellTargeting(cast))
    ? { targetId, destination }
    : null
}

function cloneDetail(battle, { hero, definitions }, { targetIds: [targetId] }) {
  const destination = findCloneHex(battle, stackById(battle, targetId))
  return destination && { targetId, rounds: cloneRounds(hero, definitions), destination }
}

function sacrificeDetail(_battle, { hero, spell, definitions }, { targetIds, sacrificed }) {
  return {
    targetId: targetIds[0],
    sacrificedId: sacrificed.id,
    healing: sacrificeHealing({ hero, spell, definitions, sacrificed })
  }
}

const planOnStacks =
  (detailOf, choose = chooseTargets) =>
  (battle, cast, aim) => {
    const targets = choose(battle, cast, aim)
    if (!targets?.targetIds) {
      return targets
    }
    const detail = detailOf(battle, cast, targets, aim)
    return detail && { detail, reachedIds: targets.targetIds }
  }

// Only the attacker can shake the walls; the defender's book finds no one for it.
function planToShakeWalls(battle, { hero, spell, definitions, catapultRandom }) {
  if (!hasWallToShake(battle.walls)) {
    return { affectsNoOne: { noWalls: true } }
  }
  if (getTurnSide(battle) !== 'attacker') {
    return { affectsNoOne: {} }
  }
  const points = spell.earthquake.points[spellSkillLevel(hero, spell, definitions)]
  return {
    detail: { wallHits: planEarthquake(battle.walls, points, catapultRandom) },
    reachedIds: []
  }
}

export const lastingRule = (spell) => {
  const { lasting } = spell
  return {
    helpful: isHelpful(spell),
    addsUp: Boolean(lasting.addsUp),
    castMessage: lasting.castMessage,
    removable: !lasting.cannotBeRemoved,
    endsOnOwnTurn: Boolean(lasting.untilOwnTurn),
    endsOnOwnAttack: Boolean(lasting.untilOwnAttack),
    endsSpellIds: lasting.endsSpells ?? [],
    removesHarmful: Boolean(lasting.removesHarmfulSpells)
  }
}

const onStacks = ({ named }, { targetId, targetIds }) => ({
  ...named,
  targetIds: targetIds ?? [targetId]
})

const CASTS = {
  damage: {
    plan: planOnStacks(damageDetail, chooseDamageTargets),
    // A bolt saved before area spells has its target's damage rather than hits.
    apply: (battle, { targetId, damage, hits }, { spell, named }) =>
      castDamageSpell(battle, {
        ...named,
        hits: hits ?? [{ stackId: targetId, damage }],
        chained: Boolean(spell?.chain)
      })
  },
  lasting: {
    plan: planOnStacks((battle, cast, { targetIds }) => ({
      ...savedTargets(cast, targetIds),
      ...lastingWithSpecialty(battle, cast, targetIds)
    })),
    apply: (battle, detail, cast) =>
      castLastingSpell(battle, {
        ...onStacks(cast, detail),
        spellId: detail.spellId,
        effects: detail.effects,
        effectsByTarget: detail.effectsByTarget,
        rounds: detail.rounds,
        ...lastingRule(cast.spell)
      })
  },
  removesSpells: {
    plan: planOnStacks((_battle, cast, { targetIds }) => savedTargets(cast, targetIds)),
    apply: (battle, detail, cast) => castRemovingSpell(battle, onStacks(cast, detail))
  },
  heals: {
    plan: planOnStacks((battle, cast, { targetIds }) => ({
      ...savedTargets(cast, targetIds),
      healings: healingsOf(battle, cast, targetIds)
    })),
    // A Cure saved before the spell specialties has one healing for all its stacks.
    apply: (battle, detail, cast) =>
      castHealingSpell(battle, {
        ...onStacks(cast, detail),
        healing: detail.healing,
        healings: detail.healings,
        removesHarmful: Boolean(cast.spell.heals.removesHarmfulSpells)
      })
  },
  teleports: {
    plan: planOnStacks(teleportDetail),
    apply: (battle, detail, cast) =>
      teleportStack(battle, { ...onStacks(cast, detail), destination: detail.destination })
  },
  clones: {
    plan: planOnStacks(cloneDetail),
    apply: (battle, detail, cast) =>
      cloneStack(battle, {
        ...onStacks(cast, detail),
        destination: detail.destination,
        rounds: detail.rounds
      })
  },
  sacrifices: {
    plan: planOnStacks(sacrificeDetail, chooseSacrificeTargets),
    apply: (battle, detail, cast) =>
      sacrificeStack(battle, {
        ...onStacks(cast, detail),
        sacrificedId: detail.sacrificedId,
        healing: detail.healing
      })
  },
  earthquake: {
    plan: planToShakeWalls,
    apply: (battle, { wallHits }, { named }) => shakeWalls(battle, { ...named, wallHits })
  }
}

// `detail` is what the cast saves and `reachedIds` the stacks it reaches, before any resists it;
// `affectsNoOne` says why a cast that needs no aiming does nothing, and null that it can't be
// aimed there.
export const planSpellCast = (battle, cast, aim) =>
  CASTS[spellEffectOf(cast.spell)].plan(battle, cast, aim)

// A saved cast of a spell no longer in the data is replayed as damage.
export const applySpellCast = (battle, detail, { spell, heroName }) =>
  CASTS[spellEffectOf(spell) ?? 'damage'].apply(battle, detail, {
    spell,
    named: {
      heroName,
      spellName: spell?.name ?? detail.spellId,
      resistedIds: detail.resistedIds ?? []
    }
  })
