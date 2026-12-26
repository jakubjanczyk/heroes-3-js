export const APP_COMMAND_APP_START = 'command.app.start'
export const APP_COMMAND_GAME_SETUP_REQUESTED = 'command.game.setup.requested'
export const APP_COMMAND_TILE_CLICKED = 'command.tile.clicked'
export const APP_COMMAND_MOVE_REQUESTED = 'command.move.requested'
// While the map waits for a tile, as for Dimension Door, a click on the map picks it.
export const APP_COMMAND_MAP_TILE_AIMED = 'command.mapTile.aimed'
// The hero stands on `tile` at once, and fights the monsters guarding it.
export const APP_COMMAND_HERO_TELEPORT_REQUESTED = 'command.hero.teleport.requested'
// The selected hero visits what they stand on, without a step.
export const APP_COMMAND_OBJECT_REVISIT_REQUESTED = 'command.object.revisit.requested'
// The selected hero digs for the Grail where they stand.
export const APP_COMMAND_HERO_DIG_REQUESTED = 'command.hero.dig.requested'
export const APP_COMMAND_MOVE_CONTINUE_REQUESTED = 'command.move.continue.requested'
export const APP_COMMAND_MOVE_STOP_REQUESTED = 'command.move.stop.requested'
export const APP_COMMAND_ROUTE_REQUESTED = 'command.route.requested'
export const APP_COMMAND_TURN_SPEND_MOVEMENT_POINTS_REQUESTED =
  'command.turn.spendMovementPoints.requested'
export const APP_COMMAND_RESET_SESSION_REQUESTED = 'command.session.reset.requested'
export const APP_COMMAND_SAVED_GAMES_LIST_REQUESTED = 'command.savedGames.list.requested'
export const APP_COMMAND_GAME_SAVE_REQUESTED = 'command.game.save.requested'
export const APP_COMMAND_GAME_LOAD_REQUESTED = 'command.game.load.requested'
export const APP_COMMAND_CAMERA_PAN_BY = 'command.camera.panBy'
export const APP_COMMAND_CAMERA_CENTER_ON_TILE = 'command.camera.centerOnTile'
export const APP_COMMAND_END_TURN_REQUESTED = 'command.turn.end.requested'
export const APP_COMMAND_MUSIC_TOGGLE_REQUESTED = 'command.music.toggle.requested'
export const APP_COMMAND_HERO_SELECT_REQUESTED = 'command.hero.select.requested'
export const APP_COMMAND_HERO_SLEEP_REQUESTED = 'command.hero.sleep.requested'
export const APP_COMMAND_HERO_WAKE_REQUESTED = 'command.hero.wake.requested'
export const APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED = 'command.hero.experience.gain.requested'
export const APP_COMMAND_HERO_DISMISS_REQUESTED = 'command.hero.dismiss.requested'
export const APP_COMMAND_HERO_STACK_MOVE_REQUESTED = 'command.hero.stackMove.requested'
export const APP_COMMAND_HERO_STACK_SPLIT_REQUESTED = 'command.hero.stackSplit.requested'
// The stack in `slot` of the army of `heroId`, or of the garrison of `townId` or `garrisonId`,
// a mine's id too.
export const APP_COMMAND_STACK_DISMISS_REQUESTED = 'command.stack.dismiss.requested'
export const APP_COMMAND_STACK_UPGRADE_REQUESTED = 'command.stack.upgrade.requested'
// Each names a place as a worn slot, `{ slot: 'WEAPON' }`, or a backpack frame, `{ backpack: 0 }`.
export const APP_COMMAND_HERO_ARTIFACT_TAKE_REQUESTED = 'command.hero.artifactTake.requested'
export const APP_COMMAND_HERO_ARTIFACT_PUT_REQUESTED = 'command.hero.artifactPut.requested'
export const APP_COMMAND_HERO_ARTIFACT_PUT_BACK_REQUESTED = 'command.hero.artifactPutBack.requested'
export const APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED = 'command.hero.backpackScroll.requested'
// A right-click on an artifact that can be assembled into a combination, or taken apart.
export const APP_COMMAND_HERO_ARTIFACT_COMBINATION_REQUESTED =
  'command.hero.artifactCombination.requested'
// Between two heroes on the exchange screen; each names the heroes as `heroIds: { left, right }`
// and the armies as 'left' and 'right'.
export const APP_COMMAND_HEROES_STACK_MOVE_REQUESTED = 'command.heroes.stackMove.requested'
export const APP_COMMAND_HEROES_STACK_SPLIT_REQUESTED = 'command.heroes.stackSplit.requested'
export const APP_COMMAND_HEROES_STACK_SEND_REQUESTED = 'command.heroes.stackSend.requested'
export const APP_COMMAND_HEROES_ARMY_SEND_REQUESTED = 'command.heroes.armySend.requested'
export const APP_COMMAND_HEROES_ARMIES_SWAP_REQUESTED = 'command.heroes.armiesSwap.requested'
export const APP_COMMAND_HEROES_SPELLS_TEACH_REQUESTED = 'command.heroes.spellsTeach.requested'
// With `side`, the hero clicked on; places as for one hero.
export const APP_COMMAND_HEROES_ARTIFACT_TAKE_REQUESTED = 'command.heroes.artifactTake.requested'
export const APP_COMMAND_HEROES_ARTIFACT_PUT_REQUESTED = 'command.heroes.artifactPut.requested'
export const APP_COMMAND_HEROES_ARTIFACT_PUT_BACK_REQUESTED =
  'command.heroes.artifactPutBack.requested'
export const APP_COMMAND_HEROES_BACKPACK_SCROLL_REQUESTED =
  'command.heroes.backpackScroll.requested'
export const APP_COMMAND_HEROES_ARTIFACTS_SEND_REQUESTED = 'command.heroes.artifactsSend.requested'
export const APP_COMMAND_HEROES_ARTIFACTS_SWAP_REQUESTED = 'command.heroes.artifactsSwap.requested'
export const APP_COMMAND_BATTLE_AUTO_COMBAT_REQUESTED = 'command.battle.autoCombat.requested'
export const APP_COMMAND_BATTLE_STACK_MOVE_REQUESTED = 'command.battle.stackMove.requested'
export const APP_COMMAND_BATTLE_STACK_ATTACK_REQUESTED = 'command.battle.stackAttack.requested'
export const APP_COMMAND_BATTLE_STACK_SHOOT_REQUESTED = 'command.battle.stackShoot.requested'
export const APP_COMMAND_BATTLE_STACK_HEAL_REQUESTED = 'command.battle.stackHeal.requested'
export const APP_COMMAND_BATTLE_STACK_CAST_REQUESTED = 'command.battle.stackCast.requested'
export const APP_COMMAND_BATTLE_DEMONS_SUMMON_REQUESTED = 'command.battle.demonsSummon.requested'
export const APP_COMMAND_BATTLE_CATAPULT_AIM_REQUESTED = 'command.battle.catapultAim.requested'
export const APP_COMMAND_BATTLE_WALL_BATTERING_REQUESTED = 'command.battle.wallBattering.requested'
export const APP_COMMAND_BATTLE_STACK_WAIT_REQUESTED = 'command.battle.stackWait.requested'
// In the tactics phase: the player picks one of their stacks to place, or the next one.
export const APP_COMMAND_BATTLE_TACTICS_STACK_SELECT_REQUESTED =
  'command.battle.tacticsStackSelect.requested'
export const APP_COMMAND_BATTLE_TACTICS_NEXT_REQUESTED = 'command.battle.tacticsNext.requested'
export const APP_COMMAND_BATTLE_TACTICS_END_REQUESTED = 'command.battle.tacticsEnd.requested'
export const APP_COMMAND_BATTLE_STACK_DEFEND_REQUESTED = 'command.battle.stackDefend.requested'
// The hero casts the spell on the stack `targetId`, or on every stack it can go on when the spell
// hits them all at the hero's skill level.
export const APP_COMMAND_BATTLE_SPELL_CAST_REQUESTED = 'command.battle.spellCast.requested'
// A spell cast on the adventure map; `townId` is the town Town Portal goes to when the player picks it.
export const APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED =
  'command.hero.adventureSpellCast.requested'
export const APP_COMMAND_BATTLE_RETREAT_REQUESTED = 'command.battle.retreat.requested'
export const APP_COMMAND_BATTLE_SURRENDER_REQUESTED = 'command.battle.surrender.requested'
export const APP_COMMAND_BATTLE_RESULTS_CLOSE_REQUESTED = 'command.battle.resultsClose.requested'
export const APP_COMMAND_TOWN_LEAVE_REQUESTED = 'command.town.leave.requested'
export const APP_COMMAND_TOWN_OPEN_REQUESTED = 'command.town.open.requested'
export const APP_COMMAND_TOWN_BUILD_REQUESTED = 'command.town.build.requested'
export const APP_COMMAND_TOWN_RECRUIT_REQUESTED = 'command.town.recruit.requested'
export const APP_COMMAND_DWELLING_RECRUIT_REQUESTED = 'command.dwelling.recruit.requested'
// A hero entered a bonus object or a resource generator.
export const APP_COMMAND_MAP_OBJECT_VISIT_REQUESTED = 'command.mapObject.visit.requested'
export const APP_COMMAND_BOX_OPEN_REQUESTED = 'command.box.open.requested'
export const APP_COMMAND_TOWN_BUILDING_VISIT_REQUESTED = 'command.townBuilding.visit.requested'
export const APP_COMMAND_TOWN_STACK_MOVE_REQUESTED = 'command.town.stackMove.requested'
export const APP_COMMAND_TOWN_STACK_SPLIT_REQUESTED = 'command.town.stackSplit.requested'
export const APP_COMMAND_TAVERN_OPEN_REQUESTED = 'command.tavern.open.requested'
export const APP_COMMAND_TAVERN_HIRE_REQUESTED = 'command.tavern.hire.requested'
export const APP_COMMAND_MAGE_GUILD_OPEN_REQUESTED = 'command.mageGuild.open.requested'
export const APP_COMMAND_MAGE_GUILD_LEARN_REQUESTED = 'command.mageGuild.learn.requested'
export const APP_COMMAND_GARRISON_STACK_MOVE_REQUESTED = 'command.garrison.stackMove.requested'
export const APP_COMMAND_GARRISON_STACK_SPLIT_REQUESTED = 'command.garrison.stackSplit.requested'
export const APP_COMMAND_GARRISON_LEAVE_REQUESTED = 'command.garrison.leave.requested'
export const APP_COMMAND_HILL_FORT_OPEN_REQUESTED = 'command.hillFort.open.requested'
export const APP_COMMAND_HILL_FORT_UPGRADE_REQUESTED = 'command.hillFort.upgrade.requested'
export const APP_COMMAND_UNIVERSITY_OPEN_REQUESTED = 'command.university.open.requested'
export const APP_COMMAND_UNIVERSITY_LEARN_REQUESTED = 'command.university.learn.requested'
export const APP_COMMAND_MARKETPLACE_OPEN_REQUESTED = 'command.marketplace.open.requested'
export const APP_COMMAND_MARKETPLACE_TRADE_REQUESTED = 'command.marketplace.trade.requested'
export const APP_COMMAND_BLACK_MARKET_PURCHASE_REQUESTED = 'command.blackMarket.purchase.requested'
// `places` name the hero's artifacts as worn slots, `{ slot }`, or backpack frames, `{ backpack }`.
export const APP_COMMAND_ALTAR_SACRIFICE_REQUESTED = 'command.altar.sacrifice.requested'
export const APP_COMMAND_FREELANCERS_GUILD_OPEN_REQUESTED =
  'command.freelancersGuild.open.requested'
export const APP_COMMAND_FREELANCERS_GUILD_SALE_REQUESTED =
  'command.freelancersGuild.sale.requested'
export const APP_COMMAND_TOWN_GATE_OPEN_REQUESTED = 'command.townGate.open.requested'
export const APP_COMMAND_TOWN_GATE_REQUESTED = 'command.townGate.requested'
export const APP_COMMAND_SKELETON_TRANSFORMER_OPEN_REQUESTED =
  'command.skeletonTransformer.open.requested'
export const APP_COMMAND_SKELETON_TRANSFORMER_REQUESTED = 'command.skeletonTransformer.requested'
export const APP_COMMAND_BLACKSMITH_OPEN_REQUESTED = 'command.blacksmith.open.requested'
export const APP_COMMAND_BLACKSMITH_BUY_REQUESTED = 'command.blacksmith.buy.requested'
export const APP_COMMAND_WAR_MACHINE_FACTORY_OPEN_REQUESTED =
  'command.warMachineFactory.open.requested'
export const APP_COMMAND_WAR_MACHINE_FACTORY_BUY_REQUESTED =
  'command.warMachineFactory.buy.requested'
export const APP_COMMAND_REFUGEE_CAMP_VISIT_REQUESTED = 'command.refugeeCamp.visit.requested'
export const APP_COMMAND_MONOLITH_ENTER_REQUESTED = 'command.monolith.enter.requested'
export const APP_COMMAND_THIEVES_GUILD_OPEN_REQUESTED = 'command.thievesGuild.open.requested'
export const APP_COMMAND_SCENARIO_INFO_OPEN_REQUESTED = 'command.scenarioInfo.open.requested'
export const APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED = 'command.puzzleMap.open.requested'
export const APP_COMMAND_TOWN_GARRISON_STACK_MOVE_REQUESTED =
  'command.town.garrisonStackMove.requested'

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
// `player` is whose hero made a monster leave the map, beaten, fled or joined.
export const APP_FACT_ENTITY_REMOVED = 'fact.entity.removed'
export const APP_FACT_ENTITIES_ADDED = 'fact.entities.added'
export const APP_FACT_PREVIEW_TARGET_SELECTED = 'fact.preview.target.selected'
export const APP_FACT_PREVIEW_CLEARED = 'fact.preview.cleared'
// A player's turn is over; the new day is APP_FACT_TURN_ENDED, once every player's turn is.
export const APP_FACT_PLAYER_TURN_ENDED = 'fact.player.turn.ended'
export const APP_FACT_TURN_ENDED = 'fact.turn.ended'
// The name of the week starting with the next turn, and the creature whose growth it raises.
export const APP_FACT_WEEK_NAMED = 'fact.week.named'
export const APP_FACT_PLAYER_VANQUISHED = 'fact.player.vanquished'
export const APP_FACT_PLAYER_WON = 'fact.player.won'
export const APP_FACT_BATTLE_STARTED = 'fact.battle.started'
// The battle is over and its results window is open; it ends when the player closes the window.
export const APP_FACT_BATTLE_FINISHED = 'fact.battle.finished'
export const APP_FACT_BATTLE_ENDED = 'fact.battle.ended'
export const APP_FACT_BATTLE_STACK_MOVED = 'fact.battle.stack.moved'
export const APP_FACT_BATTLE_STACK_ATTACKED = 'fact.battle.stack.attacked'
export const APP_FACT_BATTLE_STACK_SHOT = 'fact.battle.stack.shot'
// A healer's turn: the stack it healed and the health it gave back.
export const APP_FACT_BATTLE_STACK_HEALED = 'fact.battle.stack.healed'
// A spellcasting stack's turn: the stack it cast on, the spell rolled and what it does.
export const APP_FACT_BATTLE_STACK_CAST = 'fact.battle.stack.cast'
// A summoning stack's turn: the dead stack it raised, and the Demons' count and hex.
export const APP_FACT_BATTLE_DEMONS_SUMMONED = 'fact.battle.demons.summoned'
// A dead stack that comes back once a battle: how many rose, 0 when every roll failed.
export const APP_FACT_BATTLE_STACK_REBORN = 'fact.battle.stack.reborn'
export const APP_FACT_BATTLE_TURN_ENDED = 'fact.battle.turn.ended'
export const APP_FACT_BATTLE_STACK_WAITED = 'fact.battle.stack.waited'
export const APP_FACT_BATTLE_STACK_DEFENDED = 'fact.battle.stack.defended'
// In the tactics phase: a stack walked to where its hero placed it, and the phase is over.
export const APP_FACT_BATTLE_STACK_PLACED = 'fact.battle.stack.placed'
export const APP_FACT_BATTLE_TACTICS_ENDED = 'fact.battle.tactics.ended'
// Bad morale: the stack loses its turn.
export const APP_FACT_BATTLE_STACK_FROZE = 'fact.battle.stack.froze'
export const APP_FACT_BATTLE_AUTO_COMBAT_CHANGED = 'fact.battle.autoCombat.changed'
// The part of the walls the attacker's catapult aimed at as the round started, the part it hit
// and the damage it did.
export const APP_FACT_BATTLE_CATAPULT_SHOT = 'fact.battle.catapult.shot'
// A stack's boulders thrown at the walls on its turn: the part aimed at, hit and the damage done,
// throw by throw.
export const APP_FACT_BATTLE_WALL_BATTERED = 'fact.battle.wall.battered'
// An arrow tower's shot as the round started: the tower, the stack it hit and the damage it did.
export const APP_FACT_BATTLE_TOWER_SHOT = 'fact.battle.tower.shot'
// The hero's spell, its target (`targetIds` for a spell that hit every stack), the spell points it cost, and the damage it did or, for a spell
// that lasts, its effects and how many rounds they last; for Earthquake, `wallHits`: the parts of
// the walls it hit and the damage each took.
export const APP_FACT_BATTLE_SPELL_CAST = 'fact.battle.spell.cast'
export const APP_FACT_BATTLE_SPELL_POINTS_DRAINED = 'fact.battle.spellPoints.drained'
export const APP_FACT_MONSTER_DEFEATED = 'fact.monster.defeated'
export const APP_FACT_MONSTER_COUNT_CHANGED = 'fact.monster.count.changed'
export const APP_FACT_MONSTER_MOOD_ROLLED = 'fact.monster.mood.rolled'
export const APP_FACT_RESOURCE_COLLECTED = 'fact.resource.collected'
export const APP_FACT_ARTIFACT_PICKED_UP = 'fact.artifact.pickedUp'
export const APP_FACT_ARTIFACT_GUARDS_CHANGED = 'fact.artifact.guards.changed'
export const APP_FACT_BOX_GUARDS_CHANGED = 'fact.box.guards.changed'
export const APP_FACT_TOWN_VISITED = 'fact.town.visited'
export const APP_FACT_TOWN_OPENED = 'fact.town.opened'
export const APP_FACT_TOWN_LEFT = 'fact.town.left'
export const APP_FACT_TOWN_CAPTURED = 'fact.town.captured'
// `byEvent`: put up by the town's timed event, not built by its owner.
export const APP_FACT_TOWN_BUILDING_BUILT = 'fact.town.building.built'
// Creatures bought from a town's dwelling, leaving fewer there to buy.
export const APP_FACT_TOWN_CREATURES_RECRUITED = 'fact.town.creatures.recruited'
export const APP_FACT_TOWN_GARRISON_CHANGED = 'fact.town.garrison.changed'
// What an owned town's buildings with weekly resources (the Mystic Pond) made as the week started.
export const APP_FACT_TOWN_RESOURCES_PRODUCED = 'fact.town.resources.produced'
// One of the scenario's timed events, by its place in the scenario's list; `resources` is the
// signed change, never more taken than the player had. A town's own event has its `townId`, its
// place in that town's list, and the `creatures` added to those for hire there.
export const APP_FACT_TIMED_EVENT_HAPPENED = 'fact.timedEvent.happened'
// The creature a town's Portal of Summoning offers until the next roll.
export const APP_FACT_TOWN_PORTAL_SUMMONED = 'fact.town.portal.summoned'
export const APP_FACT_MINE_CAPTURED = 'fact.mine.captured'
// What each Abandoned Mine gives and the creatures infesting it, rolled once per game.
export const APP_FACT_MINES_ROLLED = 'fact.mines.rolled'
export const APP_FACT_MINE_GUARDS_CHANGED = 'fact.mine.guards.changed'
// The creatures a player leaves in their mine, slot by slot.
export const APP_FACT_MINE_GARRISON_CHANGED = 'fact.mine.garrison.changed'
export const APP_FACT_GARRISON_CAPTURED = 'fact.garrison.captured'
export const APP_FACT_GARRISON_CREATURES_CHANGED = 'fact.garrison.creatures.changed'
export const APP_FACT_DWELLING_FLAGGED = 'fact.dwelling.flagged'
export const APP_FACT_DWELLING_CREATURES_RECRUITED = 'fact.dwelling.creatures.recruited'
export const APP_FACT_DWELLING_GUARDS_CHANGED = 'fact.dwelling.guards.changed'
export const APP_FACT_RESOURCES_SPENT = 'fact.resources.spent'
export const APP_FACT_RESOURCES_GAINED = 'fact.resources.gained'
// A trade at a market: one resource given for another, at the market's rate.
export const APP_FACT_RESOURCES_TRADED = 'fact.resources.traded'
// A hero of the player entered the object, whether or not it gave them anything.
export const APP_FACT_MAP_OBJECT_VISITED = 'fact.mapObject.visited'
// The values a map object rolls once per game or once per week, such as a Witch Hut's skill.
export const APP_FACT_MAP_OBJECT_VALUES_ROLLED = 'fact.mapObject.values.rolled'
export const APP_FACT_MAP_REVEALED = 'fact.map.revealed'
// The Grail's tile, and how far from the middle of the puzzle map its cross stands.
export const APP_FACT_GRAIL_BURIED = 'fact.grail.buried'
export const APP_FACT_HOLE_DUG = 'fact.hole.dug'
export const APP_FACT_HERO_BONUS_OBJECT_VISITED = 'fact.hero.bonusObject.visited'
export const APP_FACT_QUEST_COMPLETED = 'fact.quest.completed'
export const APP_FACT_HERO_SPELL_POINTS_RESTORED = 'fact.hero.spellPoints.restored'
export const APP_FACT_HERO_PRIMARY_SKILLS_GAINED = 'fact.hero.primarySkills.gained'
export const APP_FACT_HERO_BATTLE_BONUS_GAINED = 'fact.hero.battleBonus.gained'
// Movement points the hero gets now and at the start of each day until the week ends.
export const APP_FACT_HERO_WEEK_BONUS_GAINED = 'fact.hero.weekBonus.gained'
export const APP_FACT_TREASURE_CHEST_OPENED = 'fact.treasureChest.opened'
// What the chests the scenario leaves to chance hold, rolled once per game.
export const APP_FACT_TREASURE_CHESTS_ROLLED = 'fact.treasureChests.rolled'
export const APP_FACT_HERO_EXPERIENCE_GAINED = 'fact.hero.experience.gained'
export const APP_FACT_HERO_LEVELED_UP = 'fact.hero.leveledUp'
export const APP_FACT_HERO_SECONDARY_SKILL_LEARNED = 'fact.hero.secondarySkill.learned'
export const APP_FACT_HERO_ARMY_CHANGED = 'fact.hero.army.changed'
export const APP_FACT_HERO_CREATURES_SOLD = 'fact.hero.creaturesSold'
export const APP_FACT_HERO_ARTIFACTS_CHANGED = 'fact.hero.artifacts.changed'
// A beaten hero's artifacts that found room on the winner; the rest are lost.
export const APP_FACT_HERO_ARTIFACTS_CAPTURED = 'fact.hero.artifacts.captured'
// A hero hired in a town's tavern, who comes onto the map at the town's entrance.
export const APP_FACT_HERO_HIRED = 'fact.hero.hired'
// A hero freed from a Prison, who takes its place on the map.
export const APP_FACT_HERO_FREED = 'fact.hero.freed'
// The heroes a player's taverns offer this week, and the barkeep's rumour.
export const APP_FACT_TAVERN_HEROES_OFFERED = 'fact.tavern.heroesOffered'
// A hero who retreated or surrendered waits in their player's taverns with the army they kept.
export const APP_FACT_HERO_WENT_TO_TAVERN = 'fact.hero.wentToTavern'
// The spells a town's Mage Guild has at one level, drawn the first time they are needed.
export const APP_FACT_MAGE_GUILD_SPELLS_ROLLED = 'fact.mageGuild.spellsRolled'
// The four skills a University on the map offers, drawn on its first visit.
export const APP_FACT_UNIVERSITY_SKILLS_ROLLED = 'fact.university.skillsRolled'
// The creatures a Refugee Camp has for hire this week, drawn on the week's first visit.
export const APP_FACT_REFUGEE_CAMP_CREATURE_ROLLED = 'fact.refugeeCamp.creatureRolled'
// The artifacts a Black Market offers, drawn on its first visit; it is never restocked.
export const APP_FACT_BLACK_MARKET_STOCKED = 'fact.blackMarket.stocked'
export const APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT = 'fact.blackMarket.artifactBought'
export const APP_FACT_HERO_SPELL_BOOK_BOUGHT = 'fact.hero.spellBook.bought'
export const APP_FACT_HERO_SPELLS_LEARNED = 'fact.hero.spells.learned'
export const APP_FACT_HERO_ADVENTURE_SPELL_CAST = 'fact.hero.adventureSpell.cast'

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
// A hero or town picked out of the adventure panel's lists, shown in the same popup as on the map.
export const APP_UI_OBJECT_INFO_REQUESTED = 'ui.object.info.requested'
export const APP_UI_OBJECT_INFO_DISMISSED = 'ui.object.info.dismissed'
export const APP_UI_WORLD_MOTION_UPDATED = 'ui.world.motion.updated'
export const APP_UI_RESTORE_STARTED = 'ui.restore.started'
export const APP_UI_RESTORE_COMPLETED = 'ui.restore.completed'
export const APP_UI_MUSIC_STATE_CHANGED = 'ui.music.state.changed'
export const APP_UI_SYSTEM_OPTIONS_OPENED = 'ui.systemOptions.opened'
export const APP_UI_SYSTEM_OPTIONS_CLOSED = 'ui.systemOptions.closed'
export const APP_UI_SAVED_GAMES_OPENED = 'ui.savedGames.opened'
export const APP_UI_SAVED_GAMES_LISTED = 'ui.savedGames.listed'
export const APP_UI_SAVED_GAMES_LIST_FAILED = 'ui.savedGames.listFailed'
export const APP_UI_GAME_SAVED = 'ui.game.saved'
export const APP_UI_GAME_SAVE_FAILED = 'ui.game.saveFailed'
export const APP_UI_GAME_LOAD_FAILED = 'ui.game.loadFailed'
// A screen such as the battle covers the adventure map, which ignores the player until it closes.
export const APP_UI_ADVENTURE_MAP_COVERED = 'ui.adventureMap.covered'
export const APP_UI_ADVENTURE_MAP_UNCOVERED = 'ui.adventureMap.uncovered'
// The view goes round the places a visit revealed, and the player's input waits until it is back.
export const APP_UI_REVEALED_PLACES_SHOWING = 'ui.revealedPlaces.showing'
export const APP_UI_REVEALED_PLACES_SHOWN = 'ui.revealedPlaces.shown'
// The battle as the player sees it: where the stacks stand, whose turn it is and where it can go.
export const APP_UI_BATTLE_UPDATED = 'ui.battle.updated'
export const APP_UI_TOWN_UPDATED = 'ui.town.updated'
// With a town selected instead of the hero, clicking the map does not move the hero.
export const APP_UI_TOWN_SELECTED = 'ui.town.selected'
export const APP_UI_HERO_SELECTED = 'ui.hero.selected'
export const APP_UI_NEXT_TOWN_REQUESTED = 'ui.nextTown.requested'
// The map centres on the selected hero, or on the selected town.
export const APP_UI_CENTER_ON_SELECTION_REQUESTED = 'ui.centerOnSelection.requested'
// The player clicked the selected hero on the map, when the map takes clicks.
export const APP_UI_SELECTED_HERO_CLICKED = 'ui.selectedHero.clicked'
export const APP_UI_HERO_SCREEN_OPEN_REQUESTED = 'ui.heroScreen.openRequested'
export const APP_UI_SPELL_BOOK_OPEN_REQUESTED = 'ui.spellBook.openRequested'
export const APP_UI_QUEST_LOG_OPEN_REQUESTED = 'ui.questLog.openRequested'
// A place clicked in the Quest Log, about to be shown on the map: the hero screen closes.
export const APP_UI_QUEST_LOG_PLACE_PICKED = 'ui.questLog.placePicked'
// A spell picked from the book in battle, waiting for the player to click its target.
export const APP_UI_BATTLE_SPELL_PICKED = 'ui.battle.spellPicked'
export const APP_UI_BATTLE_SPELL_AFFECTS_NO_ONE = 'ui.battle.spellAffectsNoOne'
// An adventure spell clicked in the book, about to be cast: the book and the hero screen close.
export const APP_UI_ADVENTURE_SPELL_PICKED = 'ui.spellBook.adventureSpellPicked'
// The towns Town Portal can go to, for the player to pick one.
export const APP_UI_TOWN_PORTAL_TOWNS_OFFERED = 'ui.townPortal.townsOffered'
export const APP_UI_TOWN_GATE_TOWNS_OFFERED = 'ui.townGate.townsOffered'
// The army the Skeleton Transformer works on: the visiting hero's, or the garrison.
export const APP_UI_SKELETON_TRANSFORMER_OPENED = 'ui.skeletonTransformer.opened'
// The map waits for the player to pick a tile for `spellId`, until the aim ends.
export const APP_UI_MAP_AIMING_STARTED = 'ui.mapAiming.started'
export const APP_UI_MAP_AIMING_ENDED = 'ui.mapAiming.ended'
// A hero walked onto another of the player's heroes: `heroId` came to `otherHeroId`.
export const APP_UI_HERO_EXCHANGE_OPEN_REQUESTED = 'ui.heroExchange.openRequested'
// A message box over the town screen, such as there being no room in the garrison for recruits.
export const APP_UI_TOWN_MESSAGE_OPENED = 'ui.town.message.opened'
export const APP_UI_DWELLING_RECRUIT_OPEN_REQUESTED = 'ui.dwelling.recruit.openRequested'
export const APP_UI_DWELLING_RECRUIT_UPDATED = 'ui.dwelling.recruit.updated'
export const APP_UI_TAVERN_UPDATED = 'ui.tavern.updated'
export const APP_UI_THIEVES_GUILD_UPDATED = 'ui.thievesGuild.updated'
export const APP_UI_SCENARIO_INFO_UPDATED = 'ui.scenarioInfo.updated'
export const APP_UI_PUZZLE_MAP_UPDATED = 'ui.puzzleMap.updated'
export const APP_UI_MAGE_GUILD_UPDATED = 'ui.mageGuild.updated'
export const APP_UI_GARRISON_OPEN_REQUESTED = 'ui.garrison.openRequested'
export const APP_UI_GARRISON_UPDATED = 'ui.garrison.updated'
export const APP_UI_HILL_FORT_UPDATED = 'ui.hillFort.updated'
export const APP_UI_UNIVERSITY_UPDATED = 'ui.university.updated'
export const APP_UI_MARKETPLACE_UPDATED = 'ui.marketplace.updated'
export const APP_UI_ALTAR_UPDATED = 'ui.altar.updated'
export const APP_UI_BLACKSMITH_UPDATED = 'ui.blacksmith.updated'
export const APP_UI_WAR_MACHINE_FACTORY_UPDATED = 'ui.warMachineFactory.updated'
export const APP_UI_GAME_ENDED = 'ui.game.ended'
export const APP_UI_DEV_FOG_OF_WAR_CHANGED = 'ui.dev.fogOfWar.changed'

const APP_PERSISTED_FACT_TYPES = new Set([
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
  APP_FACT_WEEK_NAMED,
  APP_FACT_PLAYER_VANQUISHED,
  APP_FACT_PLAYER_WON,
  APP_FACT_BATTLE_STARTED,
  APP_FACT_BATTLE_FINISHED,
  APP_FACT_BATTLE_ENDED,
  APP_FACT_BATTLE_STACK_MOVED,
  APP_FACT_BATTLE_STACK_ATTACKED,
  APP_FACT_BATTLE_STACK_SHOT,
  APP_FACT_BATTLE_STACK_HEALED,
  APP_FACT_BATTLE_STACK_CAST,
  APP_FACT_BATTLE_DEMONS_SUMMONED,
  APP_FACT_BATTLE_STACK_REBORN,
  APP_FACT_BATTLE_TURN_ENDED,
  APP_FACT_BATTLE_STACK_WAITED,
  APP_FACT_BATTLE_STACK_DEFENDED,
  APP_FACT_BATTLE_STACK_PLACED,
  APP_FACT_BATTLE_TACTICS_ENDED,
  APP_FACT_BATTLE_STACK_FROZE,
  APP_FACT_BATTLE_AUTO_COMBAT_CHANGED,
  APP_FACT_BATTLE_SPELL_CAST,
  APP_FACT_BATTLE_SPELL_POINTS_DRAINED,
  APP_FACT_BATTLE_CATAPULT_SHOT,
  APP_FACT_BATTLE_WALL_BATTERED,
  APP_FACT_BATTLE_TOWER_SHOT,
  APP_FACT_MONSTER_DEFEATED,
  APP_FACT_MONSTER_COUNT_CHANGED,
  APP_FACT_MONSTER_MOOD_ROLLED,
  APP_FACT_RESOURCE_COLLECTED,
  APP_FACT_ARTIFACT_PICKED_UP,
  APP_FACT_ARTIFACT_GUARDS_CHANGED,
  APP_FACT_BOX_GUARDS_CHANGED,
  APP_FACT_TOWN_VISITED,
  APP_FACT_TOWN_OPENED,
  APP_FACT_TOWN_LEFT,
  APP_FACT_TOWN_CAPTURED,
  APP_FACT_TOWN_BUILDING_BUILT,
  APP_FACT_TOWN_CREATURES_RECRUITED,
  APP_FACT_TOWN_GARRISON_CHANGED,
  APP_FACT_TOWN_RESOURCES_PRODUCED,
  APP_FACT_TIMED_EVENT_HAPPENED,
  APP_FACT_TOWN_PORTAL_SUMMONED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_MINE_CAPTURED,
  APP_FACT_MINES_ROLLED,
  APP_FACT_MINE_GUARDS_CHANGED,
  APP_FACT_MINE_GARRISON_CHANGED,
  APP_FACT_GARRISON_CAPTURED,
  APP_FACT_GARRISON_CREATURES_CHANGED,
  APP_FACT_DWELLING_FLAGGED,
  APP_FACT_DWELLING_CREATURES_RECRUITED,
  APP_FACT_DWELLING_GUARDS_CHANGED,
  APP_FACT_RESOURCES_GAINED,
  APP_FACT_RESOURCES_TRADED,
  APP_FACT_MAP_OBJECT_VISITED,
  APP_FACT_MAP_OBJECT_VALUES_ROLLED,
  APP_FACT_MAP_REVEALED,
  APP_FACT_GRAIL_BURIED,
  APP_FACT_HOLE_DUG,
  APP_FACT_HERO_BONUS_OBJECT_VISITED,
  APP_FACT_QUEST_COMPLETED,
  APP_FACT_HERO_SPELL_POINTS_RESTORED,
  APP_FACT_HERO_PRIMARY_SKILLS_GAINED,
  APP_FACT_HERO_BATTLE_BONUS_GAINED,
  APP_FACT_HERO_WEEK_BONUS_GAINED,
  APP_FACT_TREASURE_CHEST_OPENED,
  APP_FACT_TREASURE_CHESTS_ROLLED,
  APP_FACT_HERO_EXPERIENCE_GAINED,
  APP_FACT_HERO_LEVELED_UP,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_CREATURES_SOLD,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_HERO_ARTIFACTS_CAPTURED,
  APP_FACT_HERO_HIRED,
  APP_FACT_HERO_FREED,
  APP_FACT_HERO_WENT_TO_TAVERN,
  APP_FACT_TAVERN_HEROES_OFFERED,
  APP_FACT_MAGE_GUILD_SPELLS_ROLLED,
  APP_FACT_UNIVERSITY_SKILLS_ROLLED,
  APP_FACT_REFUGEE_CAMP_CREATURE_ROLLED,
  APP_FACT_BLACK_MARKET_STOCKED,
  APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT,
  APP_FACT_HERO_SPELL_BOOK_BOUGHT,
  APP_FACT_HERO_SPELLS_LEARNED,
  APP_FACT_HERO_ADVENTURE_SPELL_CAST
])

export function shouldPersistFactEvent(type) {
  return APP_PERSISTED_FACT_TYPES.has(type)
}
