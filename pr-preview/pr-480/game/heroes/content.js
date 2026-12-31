import { checkScenario } from './check-scenario.js'
import { HEROES_DATA_FILES, HEROES_REQUIRED_DATA } from './data-files.js'
import { artifactBehavior } from './entity-behaviors/artifact.js'
import { boatBehavior } from './entity-behaviors/boat.js'
import { bonusObjectBehavior } from './entity-behaviors/bonus-object.js'
import { borderGuardBehavior } from './entity-behaviors/border-guard.js'
import { denOfThievesBehavior } from './entity-behaviors/den-of-thieves.js'
import { dwellingBehavior } from './entity-behaviors/dwelling.js'
import { eventBehavior } from './entity-behaviors/event.js'
import { garrisonBehavior } from './entity-behaviors/garrison.js'
import { heroBehavior } from './entity-behaviors/hero.js'
import { hillFortBehavior } from './entity-behaviors/hill-fort.js'
import { lighthouseBehavior } from './entity-behaviors/lighthouse.js'
import { marketBehavior } from './entity-behaviors/market.js'
import { mineBehavior } from './entity-behaviors/mine.js'
import { monolithBehavior } from './entity-behaviors/monolith.js'
import { monsterBehavior } from './entity-behaviors/monster.js'
import { obstacleBehavior } from './entity-behaviors/obstacle.js'
import { prisonBehavior } from './entity-behaviors/prison.js'
import { refugeeCampBehavior } from './entity-behaviors/refugee-camp.js'
import { resourceBehavior } from './entity-behaviors/resource.js'
import { resourceGeneratorBehavior } from './entity-behaviors/resource-generator.js'
import { shipyardBehavior } from './entity-behaviors/shipyard.js'
import { townBehavior } from './entity-behaviors/town.js'
import { treasureChestBehavior } from './entity-behaviors/treasure-chest.js'
import { universityBehavior } from './entity-behaviors/university.js'
import { warMachineFactoryBehavior } from './entity-behaviors/war-machine-factory.js'
import { whirlpoolBehavior } from './entity-behaviors/whirlpool.js'
import { heroesMovementRules } from './movement-rules.js'
import { heroesRoadTypes } from './road-types.js'
import { startingMovementPoints } from './starting-movement-points.js'
import { blackMarketsSlice } from './state/black-markets.js'
import { fogSlice } from './state/fog.js'
import { grailSlice } from './state/grail.js'
import { heroDetailsSlice } from './state/hero-details.js'
import { holesSlice } from './state/holes.js'
import { kingdomsSlice } from './state/kingdoms.js'
import { mageGuildsSlice } from './state/mage-guilds.js'
import {
  dwellingsSlice,
  garrisonsSlice,
  lighthousesSlice,
  minesSlice,
  monsterCountsSlice,
  monsterMoodsSlice,
  objectGuardsSlice,
  shipyardsSlice,
  treasureChestsSlice,
  visitableObjectsSlice
} from './state/map-objects.js'
import { nativeTerrainsSlice } from './state/native-terrains.js'
import { questTargetsSlice } from './state/quest-targets.js'
import { refugeeCampsSlice } from './state/refugee-camps.js'
import { scenarioGoalSlice } from './state/scenario-goal.js'
import { tavernSlice } from './state/tavern.js'
import { timedEventsSlice } from './state/timed-events.js'
import { townsSlice } from './state/towns.js'
import { universitiesSlice } from './state/universities.js'
import { weekNameSlice } from './state/week-name.js'
import { heroesTerrainTypes } from './terrain-types.js'
import { newDayMovementPoints } from './turn-system.js'

export const heroesContent = Object.freeze({
  entityBehaviors: Object.freeze([
    artifactBehavior,
    boatBehavior,
    bonusObjectBehavior,
    borderGuardBehavior,
    denOfThievesBehavior,
    monolithBehavior,
    dwellingBehavior,
    eventBehavior,
    garrisonBehavior,
    heroBehavior,
    hillFortBehavior,
    lighthouseBehavior,
    marketBehavior,
    mineBehavior,
    monsterBehavior,
    obstacleBehavior,
    prisonBehavior,
    refugeeCampBehavior,
    resourceBehavior,
    resourceGeneratorBehavior,
    shipyardBehavior,
    townBehavior,
    treasureChestBehavior,
    universityBehavior,
    warMachineFactoryBehavior,
    whirlpoolBehavior
  ]),
  movementRules: heroesMovementRules,
  startingMovementPoints: ({ hero, definitions, scenario, isAboard }) =>
    startingMovementPoints(hero, definitions, { isAboard, scenario }),
  newDayMovementPoints,
  dataFiles: HEROES_DATA_FILES,
  requiredData: HEROES_REQUIRED_DATA,
  checkScenario,
  roadTypes: heroesRoadTypes,
  stateSlices: Object.freeze([
    heroDetailsSlice,
    weekNameSlice,
    townsSlice,
    minesSlice,
    dwellingsSlice,
    garrisonsSlice,
    shipyardsSlice,
    lighthousesSlice,
    visitableObjectsSlice,
    grailSlice,
    holesSlice,
    monsterCountsSlice,
    monsterMoodsSlice,
    objectGuardsSlice,
    treasureChestsSlice,
    kingdomsSlice,
    tavernSlice,
    mageGuildsSlice,
    universitiesSlice,
    blackMarketsSlice,
    refugeeCampsSlice,
    nativeTerrainsSlice,
    fogSlice,
    scenarioGoalSlice,
    timedEventsSlice,
    questTargetsSlice
  ]),
  terrainTypes: heroesTerrainTypes
})
