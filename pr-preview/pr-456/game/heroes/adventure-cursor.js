// The adventure map cursors.
export const ADVENTURE_CURSOR = Object.freeze({
  ARROW: 'arrow',
  HERO: 'hero',
  CASTLE: 'castle',
  MOVE: 'move',
  ATTACK: 'attack',
  VISIT: 'visit',
  EXCHANGE: 'exchange',
  SAIL: 'sail',
  LAND: 'land',
  DIMENSION_DOOR: 'dimension-door',
  SCUTTLE: 'scuttle'
})

const COMPASS_ROWS = [
  ['nw', 'n', 'ne'],
  ['w', null, 'e'],
  ['sw', 's', 'se']
]

// The arrow shown while the map scrolls from its edge, pointing the way it scrolls
// ({ x, y }, each -1, 0 or 1; y -1 is up): 'scroll-n', 'scroll-ne', ... 'scroll-nw'.
export function getScrollCursor(direction) {
  return `scroll-${COMPASS_ROWS[direction.y + 1][direction.x + 1]}`
}

// Cursors from the 4th day on all show 4.
const LAST_NUMBERED_DAY = 4

function cursorActionFor({ entity, attacks, isOwnHero, boatAction }) {
  if (attacks) {
    return ADVENTURE_CURSOR.ATTACK
  }
  if (entity?.kind === 'HERO') {
    return isOwnHero ? ADVENTURE_CURSOR.EXCHANGE : ADVENTURE_CURSOR.ATTACK
  }
  if (boatAction) {
    return boatAction
  }
  if (!entity) {
    return ADVENTURE_CURSOR.MOVE
  }

  return entity.kind === 'MONSTER' ? ADVENTURE_CURSOR.ATTACK : ADVENTURE_CURSOR.VISIT
}

// The cursor over a map tile: the helmet over the selected hero; else, when the hero has a route
// there, the swords for a monster or an enemy hero or when a battle on the way (`attacks`) stops
// it, the ship or the anchor when it boards, sails or lands (`boatAction`), the two heroes trading
// for another of the player's heroes, the rearing horse for anything else it can visit and the
// horse for an empty tile, numbered with the day it gets there, or to the battle, when that is not
// today; else the helmet over another of the player's heroes, the ship over their own
// Shipyard and the arrow elsewhere.
export function getAdventureCursor({
  entity,
  travelDays,
  attacks = false,
  isSelectedHero = false,
  isOwnHero = isSelectedHero,
  isOwnShipyard = false,
  boatAction = null
}) {
  if (isOwnHero && (isSelectedHero || !travelDays)) {
    return ADVENTURE_CURSOR.HERO
  }
  if (!travelDays) {
    return isOwnShipyard ? ADVENTURE_CURSOR.SAIL : ADVENTURE_CURSOR.ARROW
  }

  const action = cursorActionFor({ entity, attacks, isOwnHero, boatAction })
  return travelDays === 1 ? action : `${action}-${Math.min(travelDays, LAST_NUMBERED_DAY)}`
}
