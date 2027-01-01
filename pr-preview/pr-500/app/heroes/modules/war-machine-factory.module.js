import { artifactDefinition, swapIntoSlot } from '../../../game/heroes/artifacts.js'
import { describeWarMachineOffer, warMachineCost } from '../../../game/heroes/blacksmith.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { heroIdAt, heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import { APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_WAR_MACHINE_FACTORY_BUY_REQUESTED,
  APP_COMMAND_WAR_MACHINE_FACTORY_OPEN_REQUESTED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_RESOURCES_SPENT,
  APP_UI_WAR_MACHINE_FACTORY_UPDATED
} from '../events.js'

export const registerWarMachineFactoryModule = defineModule(
  ({ emit, emitAll, state }) => {
    let definitions = {}
    let factories = new Map()

    function visitorOf(entityId) {
      const current = state.get()
      const factory = factories.get(entityId)
      const heroId = factory && heroIdAt(current, factory.tile)
      if (!heroId || heroOwner(current, heroId) !== viewingPlayer(current)) {
        return null
      }
      const hero = heroById(current, heroId)
      return hero ? { factory, hero, player: heroOwner(current, heroId) } : null
    }

    function offerFor({ factory, hero, player }) {
      return describeWarMachineOffer({
        artifactIds: definitions.warMachineFactories[factory.type].sells,
        hero,
        definitions,
        treasury: resourcesOf(state.get(), player)
      })
    }

    function showOffer(entityId) {
      const visitor = visitorOf(entityId)
      if (visitor) {
        emit(APP_UI_WAR_MACHINE_FACTORY_UPDATED, { entityId, offer: offerFor(visitor) })
      }
    }

    function buy({ entityId, artifactId }) {
      const visitor = visitorOf(entityId)
      const recruit = visitor && offerFor(visitor).recruits.find((r) => r.creature === artifactId)
      if (!recruit || recruit.maxCount < 1) {
        return
      }
      const slot = artifactDefinition(artifactId, definitions).slot
      const { artifacts } = swapIntoSlot(visitor.hero.artifacts, artifactId, slot, definitions)
      emitAll([
        {
          type: APP_FACT_RESOURCES_SPENT,
          detail: {
            player: visitor.player,
            resources: { ...warMachineCost(artifactId, definitions) },
            reason: 'warMachineFactory',
            entityId
          }
        },
        { type: APP_FACT_HERO_ARTIFACTS_CHANGED, detail: { heroId: visitor.hero.id, artifacts } }
      ])
      showOffer(entityId)
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            factories = new Map(
              event.detail.scenario.entities
                .filter((entity) => entity.kind === 'WAR_MACHINE_FACTORY')
                .map((entity) => [entity.id, entity])
            )
          }
        },
        {
          type: APP_COMMAND_WAR_MACHINE_FACTORY_OPEN_REQUESTED,
          handler: (event) => showOffer(event.detail.entityId)
        },
        {
          type: APP_COMMAND_WAR_MACHINE_FACTORY_BUY_REQUESTED,
          handler: (event) => buy(event.detail)
        }
      ]
    }
  },
  {
    id: 'war-machine-factory',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_WAR_MACHINE_FACTORY_OPEN_REQUESTED,
      APP_COMMAND_WAR_MACHINE_FACTORY_BUY_REQUESTED
    ],
    produces: [
      APP_UI_WAR_MACHINE_FACTORY_UPDATED,
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_HERO_ARTIFACTS_CHANGED
    ]
  }
)
