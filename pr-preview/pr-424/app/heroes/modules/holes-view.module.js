import { getMapCenteredOrigin, getTileTopLeft } from '../../../engine/layers/layout.js'
import { holeTiles } from '../../../game/heroes/state/holes.js'
import { APP_FACT_WORLD_READY } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_FACT_HOLE_DUG } from '../events.js'

export const registerHolesViewModule = defineModule(
  ({ env, state }) => {
    const document = env.document
    const holeLayer = document?.querySelector('.hole-layer')
    let map = null

    function createHole(tile) {
      const { x, y } = getTileTopLeft({ map, tile, origin: getMapCenteredOrigin() })
      const hole = document.createElement('div')
      hole.className = 'hole'
      hole.dataset.x = String(tile.x)
      hole.dataset.y = String(tile.y)
      hole.style.transform = `translate(${x}px, ${y}px)`
      return hole
    }

    function render() {
      holeLayer?.replaceChildren(...holeTiles(state.get()).map(createHole))
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            map = event.detail.map
            render()
          }
        },
        { type: APP_FACT_HOLE_DUG, handler: render }
      ]
    }
  },
  {
    id: 'holes-view',
    phase: 'view',
    consumes: [APP_FACT_WORLD_READY, APP_FACT_HOLE_DUG],
    produces: []
  }
)
