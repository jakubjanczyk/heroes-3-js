import { describeStack } from './hero-army.js'
import { describeMonsterGroupInText } from './monster-count.js'
import { describeGround, describeTile, getEntityName } from './status-bar-text.js'
import { isVisitableObject } from './visitable-objects/definitions.js'
import { describeVisitableObject } from './visitable-objects/visits.js'

function describeStationedStack(stack, definitions, exactCount) {
  const { count, name, pluralName } = describeStack(stack, definitions)
  return exactCount ? `${count} ${name}` : describeMonsterGroupInText(count, pluralName)
}

export function describeGuardedBy({ army, definitions, exactCount }) {
  const stacks = army.filter(Boolean)
  return stacks.length > 0
    ? `Guarded by ${stacks.map((stack) => describeStationedStack(stack, definitions, exactCount)).join(', ')}`
    : null
}

function describeFlag({ ownerColorName, drawnResourceName }) {
  if (!ownerColorName) {
    return []
  }
  return [`(${ownerColorName})`, ...(drawnResourceName ? [`(${drawnResourceName})`] : [])]
}

// What the right-click popup says about a map tile: the same name the status bar
// shows, then the owner's colour on its own line for an owned object ("Gold Mine", "(Red)"). An
// object each hero uses once says what it gives and whether the selected hero has used it.
export function getInfoPopupLines({
  entity,
  ground,
  definitions,
  ownerColorName = null,
  drawnResourceName = null,
  visitedText = null,
  values = {},
  exactCount = false,
  universitySkillNames = null,
  refugees = null,
  guardedByText = null
}) {
  if (!entity) {
    return describeGround(ground)
  }

  if (isVisitableObject(entity)) {
    return [
      getEntityName({ entity, definitions }),
      ...describeVisitableObject(definitions, entity, values),
      ...(visitedText ? [visitedText] : [])
    ]
  }

  if (entity.kind === 'BORDER_GUARD') {
    return [getEntityName({ entity, definitions }), ...(visitedText ? [visitedText] : [])]
  }

  if (entity.kind === 'HILL_FORT') {
    return [getEntityName({ entity, definitions }), definitions.hillForts[entity.type].description]
  }

  if (entity.kind === 'UNIVERSITY') {
    return [
      getEntityName({ entity, definitions }),
      definitions.universities[entity.type].description,
      ...(universitySkillNames ? [universitySkillNames.join(', ')] : [])
    ]
  }

  if (entity.kind === 'REFUGEE_CAMP') {
    return [
      getEntityName({ entity, definitions }),
      ...(refugees ? [`${refugees.count} ${refugees.name}`] : [])
    ]
  }

  const name = describeTile({ entity, definitions, exactCount })
  return [
    name,
    ...describeFlag({ ownerColorName, drawnResourceName }),
    ...(guardedByText ? [guardedByText] : [])
  ]
}
