import { areaTargetIds, canTeleportTo, getStackHexes, isAlive, spellTargetIds } from './battle.js'
import { canBeSacrificed, sacrificeTargetIds } from './battle-sacrifice.js'
import { isSpellTarget } from './battle-spells.js'
import {
  BATTLEFIELD_COLUMNS,
  BATTLEFIELD_ROWS,
  getAreaHexes,
  isOnBattlefield,
  isSameHex
} from './battlefield.js'

const ALL_HEXES = Array.from({ length: BATTLEFIELD_ROWS }, (_, row) =>
  Array.from({ length: BATTLEFIELD_COLUMNS }, (_, column) => ({ row, column }))
).flat()

const SELECT_TARGET_TEXT = 'Select Spell Target'

const stackById = (battle, stackId) => battle.stacks.find(({ id }) => id === stackId)

const standsOn = (stack, hex) => getStackHexes(stack).some((own) => isSameHex(own, hex))

const livingStackOn = ({ stacks }, hex) =>
  stacks.find((stack) => isAlive(stack) && standsOn(stack, hex))

const corpseOn = ({ stacks }, hex) =>
  stacks.find((stack) => !isAlive(stack) && standsOn(stack, hex))

const atStack = (stack, aim, text) => ({
  aim,
  hexes: getStackHexes(stack),
  stackIds: [stack.id],
  text
})

const A_STACK = {
  cursor: 'spell',
  missText: SELECT_TARGET_TEXT,
  aimAt({ battle, targeting, casterSide, spellName }, hex) {
    const target = livingStackOn(battle, hex)
    return target && isSpellTarget(targeting, target, casterSide)
      ? atStack(target, { targetId: target.id, hex }, `Cast ${spellName} on ${target.name}`)
      : null
  },
  aimsToTry: ({ battle, targeting }) =>
    spellTargetIds(battle, targeting).map((targetId) => ({ targetId }))
}

function stackIdsInArea({ battle, targeting, casterSide }, hex) {
  const inArea = areaTargetIds(battle, targeting, hex)
  return targeting.areaNeedsTarget
    ? inArea.filter((id) => isSpellTarget(targeting, stackById(battle, id), casterSide))
    : inArea
}

const AN_AREA = {
  cursor: 'spell',
  missText: SELECT_TARGET_TEXT,
  aimAt(aiming, hex) {
    const { targeting, spellName } = aiming
    if (!isOnBattlefield(hex)) {
      return null
    }
    const stackIds = stackIdsInArea(aiming, hex)
    return targeting.areaNeedsTarget && stackIds.length === 0
      ? null
      : {
          aim: { hex },
          hexes: getAreaHexes(hex, targeting.area),
          stackIds,
          text: `Cast ${spellName}`
        }
  },
  aimsToTry: () => ALL_HEXES.map((hex) => ({ hex }))
}

const canLandOn = ({ battle, targeting, aim }, hex) =>
  canTeleportTo(battle, stackById(battle, aim.targetId), hex, targeting)

const A_LANDING_HEX = {
  cursor: 'teleport',
  missText: 'Invalid Teleport Destination',
  aimAt(aiming, hex) {
    return canLandOn(aiming, hex)
      ? {
          aim: { destination: hex },
          hexes: getStackHexes(stackById(aiming.battle, aiming.aim.targetId), hex),
          stackIds: [],
          text: 'Teleport Here'
        }
      : null
  },
  aimsToTry: (aiming) =>
    ALL_HEXES.filter((hex) => canLandOn(aiming, hex)).map((destination) => ({ destination }))
}

const raisableIds = ({ battle, targeting, casterSide }) =>
  sacrificeTargetIds(battle.stacks, { targeting, casterSide })

const A_STACK_TO_RAISE = {
  cursor: 'spell',
  missText: SELECT_TARGET_TEXT,
  bookNeedsTarget: true,
  aimAt(aiming, hex) {
    const target = livingStackOn(aiming.battle, hex) ?? corpseOn(aiming.battle, hex)
    return target && raisableIds(aiming).includes(target.id)
      ? atStack(target, { targetId: target.id }, `Cast ${aiming.spellName} on ${target.name}`)
      : null
  },
  aimsToTry: (aiming) => raisableIds(aiming).map((targetId) => ({ targetId }))
}

const canSacrifice = ({ targeting, casterSide, aim }, stack) =>
  canBeSacrificed(stack, { targeting, casterSide, raisedId: aim.targetId })

const A_STACK_TO_SACRIFICE = {
  cursor: 'sacrifice',
  missText: 'Choose an army to sacrifice',
  aimAt(aiming, hex) {
    const target = livingStackOn(aiming.battle, hex)
    return target && canSacrifice(aiming, target)
      ? atStack(target, { sacrificedId: target.id }, `Sacrifice the ${target.name}`)
      : null
  },
  aimsToTry: (aiming) =>
    aiming.battle.stacks
      .filter((stack) => canSacrifice(aiming, stack))
      .map(({ id }) => ({ sacrificedId: id }))
}

// The effects aimed in steps of their own; any other is aimed once, at a stack or an area.
const STEPS = {
  teleports: [A_STACK, A_LANDING_HEX],
  sacrifices: [A_STACK_TO_RAISE, A_STACK_TO_SACRIFICE]
}

export const spellAimSteps = ({ effect, targeting }) =>
  STEPS[effect] ?? [targeting.area ? AN_AREA : A_STACK]

export const allSpellAims = (spell, aiming) =>
  spellAimSteps(spell).reduce(
    (aims, step) =>
      aims.flatMap((aim) =>
        step.aimsToTry({ ...aiming, targeting: spell.targeting, aim }).map((next) => ({
          ...aim,
          ...next
        }))
      ),
    [{}]
  )

// Teleport and Clone still open the battlefield with no stack to aim at.
export function bookFindsNoTarget(spell, { battle, casterSide }) {
  const [first] = spellAimSteps(spell)
  return (
    Boolean(first.bookNeedsTarget) &&
    (!casterSide ||
      first.aimsToTry({ battle, casterSide, targeting: spell.targeting }).length === 0)
  )
}
