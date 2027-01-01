import { heroesContent } from '../../game/heroes/content.js'
import {
  APP_COMMAND_HERO_DIG_REQUESTED,
  APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED,
  APP_COMMAND_SCENARIO_INFO_OPEN_REQUESTED,
  APP_FACT_MONSTER_DEFEATED,
  APP_UI_ALTAR_UPDATED,
  APP_UI_BATTLE_UPDATED,
  APP_UI_GAME_ENDED,
  APP_UI_GARRISON_UPDATED,
  APP_UI_HERO_EXCHANGE_OPEN_REQUESTED,
  APP_UI_HERO_SCREEN_OPEN_REQUESTED,
  APP_UI_HILL_FORT_UPDATED,
  APP_UI_MAGE_GUILD_UPDATED,
  APP_UI_NEXT_TOWN_REQUESTED,
  APP_UI_QUEST_LOG_OPEN_REQUESTED,
  APP_UI_RESTART_REQUESTED,
  APP_UI_SAVED_GAMES_OPENED,
  APP_UI_SCENARIO_INFO_UPDATED,
  APP_UI_SHIPYARD_UPDATED,
  APP_UI_SKELETON_TRANSFORMER_OPENED,
  APP_UI_SPELL_BOOK_OPEN_REQUESTED,
  APP_UI_TOWN_GATE_TOWNS_OFFERED,
  APP_UI_TOWN_PORTAL_TOWNS_OFFERED,
  APP_UI_TOWN_SELECTED,
  APP_UI_TOWN_UPDATED,
  APP_UI_UNIVERSITY_UPDATED,
  HEROES_SAVED_FACT_TYPES
} from './events.js'
import { heroesOutcomeEffects, heroesOutcomeEvents } from './interaction-outcomes.js'
import { registerAdventureCursorModule } from './modules/adventure-cursor.module.js'
import { registerAdventureOptionsViewModule } from './modules/adventure-options-view.module.js'
import { registerAdventurePanelHelpModule } from './modules/adventure-panel-help.module.js'
import { registerAdventureSpellsModule } from './modules/adventure-spells.module.js'
import { registerAltarOfSacrificeModule } from './modules/altar-of-sacrifice.module.js'
import { registerAltarOfSacrificeViewModule } from './modules/altar-of-sacrifice-view.module.js'
import { registerBattleModule } from './modules/battle.module.js'
import { registerBattleViewModule } from './modules/battle-view.module.js'
import { registerBlacksmithModule } from './modules/blacksmith.module.js'
import { registerBlacksmithViewModule } from './modules/blacksmith-view.module.js'
import { registerBoatsModule } from './modules/boats.module.js'
import { registerComputerPlayersModule } from './modules/computer-players.module.js'
import { registerDiggingModule } from './modules/digging.module.js'
import { registerDwellingRecruitViewModule } from './modules/dwelling-recruit-view.module.js'
import { registerDwellingsModule } from './modules/dwellings.module.js'
import { registerEagleEyeModule } from './modules/eagle-eye.module.js'
import { registerGameEndModule } from './modules/game-end.module.js'
import { registerGameEndViewModule } from './modules/game-end-view.module.js'
import { registerGarrisonViewModule } from './modules/garrison-view.module.js'
import { registerGarrisonsModule } from './modules/garrisons.module.js'
import { registerHeroArmyModule } from './modules/hero-army.module.js'
import { registerHeroArtifactsModule } from './modules/hero-artifacts.module.js'
import { registerHeroDismissalModule } from './modules/hero-dismissal.module.js'
import { registerHeroExchangeViewModule } from './modules/hero-exchange-view.module.js'
import { registerHeroLevelsModule } from './modules/hero-levels.module.js'
import { registerHeroPanelModule } from './modules/hero-panel.module.js'
import { registerHeroScreenViewModule } from './modules/hero-screen-view.module.js'
import { registerHillFortModule } from './modules/hill-fort.module.js'
import { registerHillFortViewModule } from './modules/hill-fort-view.module.js'
import { registerHolesViewModule } from './modules/holes-view.module.js'
import { registerHudModule } from './modules/hud.module.js'
import { registerInfoBoxModule } from './modules/info-box.module.js'
import { registerInfoPopupModule } from './modules/info-popup.module.js'
import { registerKingdomOverviewViewModule } from './modules/kingdom-overview-view.module.js'
import { registerLighthousesModule } from './modules/lighthouses.module.js'
import { registerMageGuildModule } from './modules/mage-guild.module.js'
import { registerMageGuildViewModule } from './modules/mage-guild-view.module.js'
import { registerMapGatesModule } from './modules/map-gates.module.js'
import { registerMarketplaceModule } from './modules/marketplace.module.js'
import { registerMarketplaceViewModule } from './modules/marketplace-view.module.js'
import { registerMinesModule } from './modules/mines.module.js'
import { registerMinimapShieldViewModule } from './modules/minimap-shield-view.module.js'
import { registerMinimapViewModule } from './modules/minimap-view.module.js'
import { registerMusicModule } from './modules/music.module.js'
import { registerOwnerFlagViewModule } from './modules/owner-flag-view.module.js'
import { registerPuzzleMapModule } from './modules/puzzle-map.module.js'
import { registerPuzzleMapViewModule } from './modules/puzzle-map-view.module.js'
import { registerQuestLogViewModule } from './modules/quest-log-view.module.js'
import { registerRefugeeCampModule } from './modules/refugee-camp.module.js'
import { registerRevealedPlacesViewModule } from './modules/revealed-places-view.module.js'
import { registerSavedGamesViewModule } from './modules/saved-games-view.module.js'
import { registerScenarioInfoModule } from './modules/scenario-info.module.js'
import { registerScenarioInfoViewModule } from './modules/scenario-info-view.module.js'
import { registerScholarModule } from './modules/scholar.module.js'
import { registerShipyardModule } from './modules/shipyard.module.js'
import { registerShipyardViewModule } from './modules/shipyard-view.module.js'
import { registerSkeletonTransformerModule } from './modules/skeleton-transformer.module.js'
import { registerSkeletonTransformerViewModule } from './modules/skeleton-transformer-view.module.js'
import { registerSpellBookViewModule } from './modules/spell-book-view.module.js'
import { registerStackDismissalModule } from './modules/stack-dismissal.module.js'
import { registerStackUpgradeModule } from './modules/stack-upgrade.module.js'
import { registerStatusBarModule } from './modules/status-bar.module.js'
import { registerSummoningPortalModule } from './modules/summoning-portal.module.js'
import { registerSystemOptionsModule } from './modules/system-options.module.js'
import { registerTavernModule } from './modules/tavern.module.js'
import { registerTavernViewModule } from './modules/tavern-view.module.js'
import { registerThievesGuildModule } from './modules/thieves-guild.module.js'
import { registerThievesGuildViewModule } from './modules/thieves-guild-view.module.js'
import { registerTimedEventsModule } from './modules/timed-events.module.js'
import { registerTownModule } from './modules/town.module.js'
import { registerTownFortViewModule } from './modules/town-fort-view.module.js'
import { registerTownGateModule } from './modules/town-gate.module.js'
import { registerTownGrailModule } from './modules/town-grail.module.js'
import { registerTownHallViewModule } from './modules/town-hall-view.module.js'
import { registerTownListModule } from './modules/town-list.module.js'
import { registerTownPortalViewModule } from './modules/town-portal-view.module.js'
import { registerTownRecruitViewModule } from './modules/town-recruit-view.module.js'
import { registerTownScreenViewModule } from './modules/town-screen-view.module.js'
import { registerTownVisitBonusesModule } from './modules/town-visit-bonuses.module.js'
import { registerTownWeeklyResourcesModule } from './modules/town-weekly-resources.module.js'
import { registerTreasureChestsModule } from './modules/treasure-chests.module.js'
import { registerTurnModule } from './modules/turn.module.js'
import { registerUniversityModule } from './modules/university.module.js'
import { registerUniversityViewModule } from './modules/university-view.module.js'
import { registerVisitableObjectsModule } from './modules/visitable-objects.module.js'
import { registerWarMachineFactoryModule } from './modules/war-machine-factory.module.js'
import { registerWarMachineFactoryViewModule } from './modules/war-machine-factory-view.module.js'
import { installCreatureStyles } from './presentation/creature-art.js'
import {
  getEntityFadeOutSpec,
  getEntityLayerStyle,
  windowOffsets
} from './presentation/entities/registry.js'
import { drawGrass } from './presentation/grass.js'
import { mapAnimations } from './presentation/map-watch.js'

export const LAZY_SCREEN_STYLES = Object.freeze([
  './game/ui/battle.css',
  './game/ui/town.css',
  './game/ui/kingdom-overview.css',
  './game/ui/hero-screen.css',
  './game/ui/hero-exchange.css',
  './game/ui/spell-book.css',
  './game/ui/town-portal.css',
  './game/ui/quest-log.css',
  './game/ui/skeleton-transformer.css',
  './game/ui/hill-fort.css',
  './game/ui/garrison-window.css',
  './game/ui/shipyard.css',
  './game/ui/university.css',
  './game/ui/altar-of-sacrifice.css',
  './game/ui/mage-guild.css',
  './game/ui/game-end.css',
  './game/ui/scenario-info.css',
  './game/ui/saved-games.css',
  './game/ui/puzzle-map.css',
  './app/modules/dev/bus-dev-panel.css',
  './app/modules/dev/fps-overlay.css'
])

const SCREEN_STYLES = Object.freeze({
  [APP_UI_BATTLE_UPDATED]: ['./game/ui/battle.css'],
  [APP_UI_TOWN_UPDATED]: ['./game/ui/town.css'],
  [APP_UI_MAGE_GUILD_UPDATED]: ['./game/ui/mage-guild.css'],
  [APP_UI_SHIPYARD_UPDATED]: ['./game/ui/shipyard.css'],
  [APP_UI_HERO_SCREEN_OPEN_REQUESTED]: ['./game/ui/hero-screen.css'],
  [APP_UI_HERO_EXCHANGE_OPEN_REQUESTED]: ['./game/ui/hero-exchange.css'],
  [APP_UI_SPELL_BOOK_OPEN_REQUESTED]: ['./game/ui/spell-book.css'],
  [APP_UI_TOWN_PORTAL_TOWNS_OFFERED]: ['./game/ui/town-portal.css'],
  [APP_UI_TOWN_GATE_TOWNS_OFFERED]: ['./game/ui/town-portal.css'],
  [APP_UI_QUEST_LOG_OPEN_REQUESTED]: ['./game/ui/quest-log.css'],
  [APP_UI_SKELETON_TRANSFORMER_OPENED]: ['./game/ui/skeleton-transformer.css'],
  [APP_UI_HILL_FORT_UPDATED]: ['./game/ui/hill-fort.css'],
  [APP_UI_GARRISON_UPDATED]: ['./game/ui/garrison-window.css'],
  [APP_UI_UNIVERSITY_UPDATED]: ['./game/ui/university.css'],
  [APP_UI_ALTAR_UPDATED]: ['./game/ui/altar-of-sacrifice.css'],
  [APP_UI_GAME_ENDED]: ['./game/ui/game-end.css'],
  [APP_UI_SCENARIO_INFO_UPDATED]: ['./game/ui/scenario-info.css'],
  [APP_UI_SAVED_GAMES_OPENED]: ['./game/ui/saved-games.css'],
  [APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED]: ['./game/ui/puzzle-map.css']
})

export const heroesAppContent = Object.freeze({
  ...heroesContent,
  outcomeEffects: heroesOutcomeEffects,
  outcomeEvents: heroesOutcomeEvents,
  screenStyles: SCREEN_STYLES,
  // The next of the hero's queued interactions waits for the battle under way to be won.
  queuedInteractionsResumeOn: APP_FACT_MONSTER_DEFEATED,
  heroDeselectedOn: [APP_UI_TOWN_SELECTED],
  mapRequestsByKey: {
    T: { type: APP_UI_NEXT_TOWN_REQUESTED },
    I: { type: APP_COMMAND_SCENARIO_INFO_OPEN_REQUESTED },
    P: { type: APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED },
    S: { type: APP_UI_SAVED_GAMES_OPENED, detail: { mode: 'save' } },
    L: { type: APP_UI_SAVED_GAMES_OPENED, detail: { mode: 'load' } },
    R: { type: APP_UI_RESTART_REQUESTED }
  },
  heroRequestsByKey: { D: { type: APP_COMMAND_HERO_DIG_REQUESTED } },
  savedFactTypes: HEROES_SAVED_FACT_TYPES,
  terrainArt: { grass: drawGrass },
  entityPresentation: Object.freeze({
    installSpriteStyles: installCreatureStyles,
    batchSprites: mapAnimations,
    windowOffsets,
    getEntityStyle: getEntityLayerStyle,
    getFadeOutSpec: getEntityFadeOutSpec
  }),
  modules: Object.freeze([
    registerTurnModule,
    registerBoatsModule,
    registerTownWeeklyResourcesModule,
    registerSummoningPortalModule,
    registerTimedEventsModule,
    registerMinesModule,
    registerDwellingsModule,
    registerGarrisonsModule,
    registerVisitableObjectsModule,
    registerTreasureChestsModule,
    registerHeroLevelsModule,
    registerHeroArmyModule,
    registerHeroDismissalModule,
    registerStackDismissalModule,
    registerStackUpgradeModule,
    registerHeroArtifactsModule,
    registerBattleModule,
    registerTownModule,
    registerTownGrailModule,
    registerTavernModule,
    registerThievesGuildModule,
    registerMapGatesModule,
    registerMageGuildModule,
    registerMarketplaceModule,
    registerAltarOfSacrificeModule,
    registerHillFortModule,
    registerUniversityModule,
    registerBlacksmithModule,
    registerShipyardModule,
    registerLighthousesModule,
    registerWarMachineFactoryModule,
    registerRefugeeCampModule,
    registerTownGateModule,
    registerSkeletonTransformerModule,
    registerTownVisitBonusesModule,
    registerScholarModule,
    registerEagleEyeModule,
    registerAdventureSpellsModule,
    registerComputerPlayersModule,
    registerGameEndModule,
    registerScenarioInfoModule,
    registerPuzzleMapModule,
    registerDiggingModule,
    registerHolesViewModule,
    registerOwnerFlagViewModule,
    registerGameEndViewModule,
    registerMinimapViewModule,
    registerMinimapShieldViewModule,
    registerRevealedPlacesViewModule,
    registerHudModule,
    registerAdventurePanelHelpModule,
    registerStatusBarModule,
    registerAdventureCursorModule,
    registerInfoPopupModule,
    registerHeroPanelModule,
    registerInfoBoxModule,
    registerTownListModule,
    registerSystemOptionsModule,
    registerSavedGamesViewModule,
    registerAdventureOptionsViewModule,
    registerScenarioInfoViewModule,
    registerPuzzleMapViewModule,
    registerBattleViewModule,
    registerTownScreenViewModule,
    registerTownHallViewModule,
    registerTownFortViewModule,
    registerTownRecruitViewModule,
    registerDwellingRecruitViewModule,
    registerTavernViewModule,
    registerThievesGuildViewModule,
    registerMageGuildViewModule,
    registerMarketplaceViewModule,
    registerAltarOfSacrificeViewModule,
    registerGarrisonViewModule,
    registerHillFortViewModule,
    registerUniversityViewModule,
    registerBlacksmithViewModule,
    registerShipyardViewModule,
    registerWarMachineFactoryViewModule,
    registerHeroScreenViewModule,
    registerSpellBookViewModule,
    registerTownPortalViewModule,
    registerQuestLogViewModule,
    registerKingdomOverviewViewModule,
    registerSkeletonTransformerViewModule,
    registerHeroExchangeViewModule,
    registerMusicModule
  ])
})
