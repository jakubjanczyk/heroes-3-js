import { artifactDefinition, GRAIL, putOnArtifact } from '../../../game/heroes/artifacts.js'
import {
  GRAIL_FOUND,
  isGrailUnder,
  NOTHING_FOUND,
  reasonNotToDig
} from '../../../game/heroes/digging.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import {
  activePlayer,
  heroMovementPoints,
  heroOwner,
  heroTile,
  selectedHeroIdOf,
  viewingPlayer
} from '../../../game/state/queries.js'
import { createMapEntities } from '../../../game/systems/map-entities.js'
import {
  APP_FACT_MOVEMENT_POINTS_CHANGED,
  APP_FACT_WORLD_READY,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_HERO_DIG_REQUESTED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_HOLE_DUG
} from '../events.js'

export const registerDiggingModule = defineModule(
  ({ emit, emitAll, state }) => {
    const mapEntities = createMapEntities(state.get)
    let map = null
    let definitions = {}

    const tell = (message) => emit(APP_UI_NOTICE_OPENED, { title: null, message })

    function requestDig({ detail }) {
      const current = state.get()
      const player = viewingPlayer(current)
      const heroId = detail?.heroId ?? selectedHeroIdOf(current, player)
      const owner = heroId ? heroOwner(current, heroId) : null
      if (!owner || activePlayer(current) !== owner) {
        return
      }
      const { refusal, isFound } = dig(heroId)
      if (owner !== player) {
        return
      }
      if (isFound) {
        tellGrailFound()
      } else {
        tell(refusal ?? NOTHING_FOUND)
      }
    }

    function dig(heroId) {
      const current = state.get()
      const refusal = reasonNotToDig({
        state: current,
        map,
        objectAt: mapEntities.objectAt,
        heroId
      })
      if (refusal) {
        return { refusal, isFound: false }
      }
      const tile = heroTile(current, heroId)
      const isFound = isGrailUnder(current, tile)
      const { max } = heroMovementPoints(current, heroId)
      emitAll([
        { type: APP_FACT_HOLE_DUG, detail: { heroId, tile } },
        { type: APP_FACT_MOVEMENT_POINTS_CHANGED, detail: { heroId, value: 0, max } },
        ...(isFound ? [grailGainedBy(heroId)] : [])
      ])
      return { refusal: null, isFound }
    }

    function grailGainedBy(heroId) {
      const { artifacts } = heroById(state.get(), heroId)
      return {
        type: APP_FACT_HERO_ARTIFACTS_CHANGED,
        detail: { heroId, artifacts: putOnArtifact(artifacts, GRAIL, definitions) }
      }
    }

    function tellGrailFound() {
      const { name, description } = artifactDefinition(GRAIL, definitions)
      tell(GRAIL_FOUND)
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message: description,
        rewards: [{ label: name, caption: [name], isArtifact: true }]
      })
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            map = event.detail.map
            definitions = event.detail.definitions
            mapEntities.onWorldReady(event.detail)
          }
        },
        { type: APP_COMMAND_HERO_DIG_REQUESTED, handler: requestDig }
      ]
    }
  },
  {
    id: 'digging',
    phase: 'domain',
    consumes: [APP_FACT_WORLD_READY, APP_COMMAND_HERO_DIG_REQUESTED],
    produces: [
      APP_FACT_HERO_ARTIFACTS_CHANGED,
      APP_FACT_HOLE_DUG,
      APP_FACT_MOVEMENT_POINTS_CHANGED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
