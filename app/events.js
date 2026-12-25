export const APP_COMMAND_APP_START = 'command.app.start'
export const APP_COMMAND_GAME_SETUP_REQUESTED = 'command.game.setup.requested'
export const APP_COMMAND_TILE_CLICKED = 'command.tile.clicked'
export const APP_COMMAND_MOVE_REQUESTED = 'command.move.requested'
// While the map waits for a tile, as for Dimension Door, a click on the map picks it.
export const APP_COMMAND_MAP_TILE_AIMED = 'command.mapTile.aimed'
// The hero stands on `tile` at once, and fights the monsters guarding it.
export const APP_COMMAND_HERO_TELEPORT_REQUESTED = 'command.hero.teleport.requested'
export const APP_COMMAND_MOVE_CONTINUE_REQUESTED = 'command.move.continue.requested'
export const APP_COMMAND_MOVE_STOP_REQUESTED = 'command.move.stop.requested'
export const APP_COMMAND_ROUTE_REQUESTED = 'command.route.requested'
export const APP_COMMAND_TURN_SPEND_MOVEMENT_POINTS_REQUESTED =
  'command.turn.spendMovementPoints.requested'
export const APP_COMMAND_RESET_SESSION_REQUESTED = 'command.session.reset.requested'
export const APP_COMMAND_CAMERA_PAN_BY = 'command.camera.panBy'
export const APP_COMMAND_CAMERA_CENTER_ON_TILE = 'command.camera.centerOnTile'
export const APP_COMMAND_HERO_SELECT_REQUESTED = 'command.hero.select.requested'
export const APP_COMMAND_HERO_SLEEP_REQUESTED = 'command.hero.sleep.requested'
export const APP_COMMAND_HERO_WAKE_REQUESTED = 'command.hero.wake.requested'

export const APP_FACT_WORLD_READY = 'fact.world.ready'
export const APP_FACT_WORLD_LOAD_FAILED = 'fact.world.load.failed'
export const APP_FACT_MOVE_STARTED = 'fact.move.started'
export const APP_FACT_MOVE_FINISHED = 'fact.move.finished'
// What the hero still does where it stopped once the interaction under way is over.
export const APP_FACT_INTERACTIONS_QUEUED = 'fact.interactions.queued'
// The hero interacts with an entity now: right as it stops, or once what was queued before is over.
export const APP_FACT_INTERACTION_REACHED = 'fact.interaction.reached'
export const APP_FACT_HERO_MOVED = 'fact.hero.moved'
export const APP_FACT_HERO_SELECTED = 'fact.hero.selected'
export const APP_FACT_HERO_SLEPT = 'fact.hero.slept'
export const APP_FACT_HERO_WOKE = 'fact.hero.woke'
export const APP_FACT_ROUTE_PLANNED = 'fact.route.planned'
export const APP_FACT_MOVEMENT_POINTS_CHANGED = 'fact.hero.movementPoints.changed'
export const APP_FACT_ENTITY_REMOVED = 'fact.entity.removed'
export const APP_FACT_ENTITIES_ADDED = 'fact.entities.added'
export const APP_FACT_PREVIEW_TARGET_SELECTED = 'fact.preview.target.selected'
export const APP_FACT_PREVIEW_CLEARED = 'fact.preview.cleared'
// A player's turn is over; the new day is APP_FACT_TURN_ENDED, once every player's turn is.
export const APP_FACT_PLAYER_TURN_ENDED = 'fact.player.turn.ended'
export const APP_FACT_TURN_ENDED = 'fact.turn.ended'
export const APP_FACT_PLAYER_VANQUISHED = 'fact.player.vanquished'
export const APP_FACT_PLAYER_WON = 'fact.player.won'
// A hero hired in a town's tavern, who comes onto the map at the town's entrance.
export const APP_FACT_HERO_HIRED = 'fact.hero.hired'
// A hero freed from a Prison, who takes its place on the map.
export const APP_FACT_HERO_FREED = 'fact.hero.freed'

export const APP_UI_PREVIEW_UPDATED = 'ui.preview.updated'
export const APP_UI_INTERACTION_MODAL_OPENED = 'ui.interaction.modal.opened'
export const APP_UI_NOTICE_OPENED = 'ui.notice.opened'
export const APP_UI_INTERACTION_MODAL_CONFIRMED = 'ui.interaction.modal.confirmed'
export const APP_UI_INTERACTION_MODAL_CLOSED = 'ui.interaction.modal.closed'
export const APP_UI_CAMERA_UPDATED = 'ui.camera.updated'
export const APP_UI_TILE_HOVERED = 'ui.tile.hovered'
export const APP_UI_MAP_EDGE_SCROLLED = 'ui.map.edgeScrolled'
export const APP_UI_TILE_INFO_REQUESTED = 'ui.tile.info.requested'
export const APP_UI_TILE_INFO_DISMISSED = 'ui.tile.info.dismissed'
export const APP_UI_WORLD_MOTION_UPDATED = 'ui.world.motion.updated'
export const APP_UI_RESTORE_STARTED = 'ui.restore.started'
export const APP_UI_RESTORE_COMPLETED = 'ui.restore.completed'
export const APP_UI_SYSTEM_OPTIONS_OPENED = 'ui.systemOptions.opened'
export const APP_UI_SYSTEM_OPTIONS_CLOSED = 'ui.systemOptions.closed'
// A screen such as the battle covers the adventure map, which ignores the player until it closes.
export const APP_UI_ADVENTURE_MAP_COVERED = 'ui.adventureMap.covered'
export const APP_UI_ADVENTURE_MAP_UNCOVERED = 'ui.adventureMap.uncovered'
// The view goes round the places a visit revealed, and the player's input waits until it is back.
export const APP_UI_REVEALED_PLACES_SHOWING = 'ui.revealedPlaces.showing'
export const APP_UI_REVEALED_PLACES_SHOWN = 'ui.revealedPlaces.shown'
export const APP_UI_HERO_SELECTED = 'ui.hero.selected'
// The player clicked the selected hero on the map, when the map takes clicks.
export const APP_UI_SELECTED_HERO_CLICKED = 'ui.selectedHero.clicked'
// The map waits for the player to pick a tile for `spellId`, until the aim ends.
export const APP_UI_MAP_AIMING_STARTED = 'ui.mapAiming.started'
export const APP_UI_MAP_AIMING_ENDED = 'ui.mapAiming.ended'
export const APP_UI_DEV_FOG_OF_WAR_CHANGED = 'ui.dev.fogOfWar.changed'

export const CORE_SAVED_FACT_TYPES = Object.freeze([
  APP_FACT_HERO_MOVED,
  APP_FACT_HERO_SELECTED,
  APP_FACT_HERO_SLEPT,
  APP_FACT_HERO_WOKE,
  APP_FACT_MOVEMENT_POINTS_CHANGED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_ENTITIES_ADDED,
  APP_FACT_PREVIEW_TARGET_SELECTED,
  APP_FACT_PREVIEW_CLEARED,
  APP_FACT_INTERACTIONS_QUEUED,
  APP_FACT_PLAYER_TURN_ENDED,
  APP_FACT_TURN_ENDED,
  APP_FACT_PLAYER_VANQUISHED,
  APP_FACT_PLAYER_WON,
  APP_FACT_HERO_HIRED,
  APP_FACT_HERO_FREED
])
