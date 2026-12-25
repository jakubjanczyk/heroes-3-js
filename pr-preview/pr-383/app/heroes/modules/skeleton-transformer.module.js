import { isTown } from '../../../game/heroes/entity-kinds.js'
import {
  hasSkeletonTransformer,
  skeletonOf,
  transformedArmy
} from '../../../game/heroes/skeleton-transformer.js'
import { viewingPlayersArmy } from '../../../game/heroes/state/armies.js'
import { builtIn, townType } from '../../../game/heroes/state/towns.js'
import { townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import { heroIdAt } from '../../../game/state/queries.js'
import { APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_SKELETON_TRANSFORMER_OPEN_REQUESTED,
  APP_COMMAND_SKELETON_TRANSFORMER_REQUESTED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_TOWN_GARRISON_CHANGED,
  APP_UI_SKELETON_TRANSFORMER_OPENED
} from '../events.js'

export const registerSkeletonTransformerModule = defineModule(
  ({ emit, state }) => {
    let definitions = {}
    let townsById = new Map()

    function armyOwner(townId) {
      const current = state.get()
      const town = townsById.get(townId)
      if (!town) {
        return null
      }
      const { buildings } = townBuildingsCatalogue(definitions, townType(current, townId))
      if (!hasSkeletonTransformer(buildings, builtIn(current, townId))) {
        return null
      }
      const heroId = heroIdAt(current, town.tile) ?? null
      const found = viewingPlayersArmy(current, heroId ? { heroId } : { townId })
      return found ? { heroId, army: found.army ?? [] } : null
    }

    function pluralName(creatureId) {
      const creature = definitions.monsters?.[creatureId]
      return creature?.namePlural ?? creature?.name ?? creatureId
    }

    function describeStack(stack, slot) {
      return {
        slot,
        name: pluralName(stack.creature),
        becomes: pluralName(skeletonOf(stack.creature, definitions.monsters)),
        count: stack.count
      }
    }

    function open(townId) {
      const owner = armyOwner(townId)
      if (!owner) {
        return
      }
      emit(APP_UI_SKELETON_TRANSFORMER_OPENED, {
        townId,
        heroId: owner.heroId,
        stacks: owner.army.flatMap((stack, slot) => (stack ? [describeStack(stack, slot)] : []))
      })
    }

    function transform({ townId, heroId, slots }) {
      const owner = armyOwner(townId)
      if (!owner || owner.heroId !== (heroId ?? null) || !slots?.length) {
        return
      }
      const army = transformedArmy(owner.army, slots, definitions.monsters)
      if (owner.heroId) {
        emit(APP_FACT_HERO_ARMY_CHANGED, { heroId: owner.heroId, army })
      } else {
        emit(APP_FACT_TOWN_GARRISON_CHANGED, { entityId: townId, garrison: army })
      }
      open(townId)
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            townsById = new Map(
              event.detail.scenario.entities.filter(isTown).map((town) => [town.id, town])
            )
          }
        },
        {
          type: APP_COMMAND_SKELETON_TRANSFORMER_OPEN_REQUESTED,
          handler: (event) => open(event.detail.entityId)
        },
        {
          type: APP_COMMAND_SKELETON_TRANSFORMER_REQUESTED,
          handler: (event) => transform(event.detail)
        }
      ]
    }
  },
  {
    id: 'skeleton-transformer',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_SKELETON_TRANSFORMER_OPEN_REQUESTED,
      APP_COMMAND_SKELETON_TRANSFORMER_REQUESTED
    ],
    produces: [
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_TOWN_GARRISON_CHANGED,
      APP_UI_SKELETON_TRANSFORMER_OPENED
    ]
  }
)
