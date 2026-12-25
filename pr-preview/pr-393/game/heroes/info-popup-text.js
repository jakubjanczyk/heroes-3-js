import { describeTile, getEntityName } from './status-bar-text.js'
import { isVisitableObject } from './visitable-objects/definitions.js'
import { describeVisitableObject } from './visitable-objects/visits.js'

// What the right-click popup says about a map tile: the same name the status bar
// shows, then the owner's colour on its own line for an owned object ("Gold Mine", "(Red)"). An
// object each hero uses once says what it gives and whether the selected hero has used it.
export function getInfoPopupLines({
  entity,
  terrainName,
  definitions,
  ownerColorName = null,
  drawnResourceName = null,
  visitedText = null,
  values = {},
  exactCount = false,
  universitySkillNames = null,
  refugees = null
}) {
  if (isVisitableObject(entity)) {
    return [
      getEntityName({ entity, definitions }),
      ...describeVisitableObject(definitions, entity, values),
      ...(visitedText ? [visitedText] : [])
    ]
  }

  if (entity?.kind === 'BORDER_GUARD') {
    return [getEntityName({ entity, definitions }), ...(visitedText ? [visitedText] : [])]
  }

  if (entity?.kind === 'HILL_FORT') {
    return [getEntityName({ entity, definitions }), definitions.hillForts[entity.type].description]
  }

  if (entity?.kind === 'UNIVERSITY') {
    return [
      getEntityName({ entity, definitions }),
      definitions.universities[entity.type].description,
      ...(universitySkillNames ? [universitySkillNames.join(', ')] : [])
    ]
  }

  if (entity?.kind === 'REFUGEE_CAMP') {
    return [
      getEntityName({ entity, definitions }),
      ...(refugees ? [`${refugees.count} ${refugees.name}`] : [])
    ]
  }

  const name = describeTile({ entity, terrainName, definitions, exactCount })
  if (!ownerColorName) {
    return [name]
  }
  return [name, `(${ownerColorName})`, ...(drawnResourceName ? [`(${drawnResourceName})`] : [])]
}
