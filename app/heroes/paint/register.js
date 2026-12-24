import '../creator/castle-paint.js'
import { sizes } from '../presentation/castle-sites.js'
import { brush } from './brush.js'
import { building } from './buildings.js'
import { colors, creature } from './creatures.js'
import { landmark } from './objects.js'
import { courtyard, landscape } from './terrain.js'

function property(props, key) {
  return props.get(`--${key}`)?.toString().trim() || ''
}

registerPaint(
  'castle-site',
  class {
    static get inputProperties() {
      return ['--building']
    }
    paint(ctx, size, props) {
      const id = property(props, 'building')
      if (!sizes[id]) return
      const [, , width, height] = sizes[id]
      ctx.scale(size.width / width, size.height / height)
      building(brush(ctx), id, width, height)
    }
  }
)
registerPaint(
  'castle-valley',
  class {
    static get inputProperties() {
      return ['--castle-season']
    }
    paint(ctx, size, props) {
      ctx.scale(size.width / 1000, size.height / 468)
      landscape(brush(ctx), Number(property(props, 'castle-season')))
    }
  }
)
registerPaint(
  'castle-court',
  class {
    paint(ctx, size) {
      ctx.scale(size.width / 132, size.height / 96)
      courtyard(brush(ctx))
    }
  }
)

registerPaint(
  'castle-creature',
  class {
    static get inputProperties() {
      return ['--unit', '--pose', '--portrait', ...colors.map((key) => `--griffin-${key}`)]
    }
    paint(ctx, size, props) {
      const id = property(props, 'unit').toUpperCase()
      const recipe = {}
      if (id === 'GRIFFIN')
        for (const key of colors) {
          const value = property(props, `griffin-${key}`)
          if (value) recipe[key] = key === 'pattern' ? Number(value) : value
        }
      ctx.scale(size.width / 64, size.height / 64)
      creature(
        brush(ctx),
        id,
        Number(property(props, 'pose')),
        property(props, 'portrait') === '1',
        recipe
      )
    }
  }
)
const objects = { MILL: [40, 48], SAILS: [40, 40], FIRE: [28, 28], MINE: [96, 56] }
registerPaint(
  'castle-object',
  class {
    static get inputProperties() {
      return ['--landmark']
    }
    paint(ctx, size, props) {
      const id = property(props, 'landmark')
      if (!objects[id]) return
      const [w, h] = objects[id]
      ctx.scale(size.width / w, size.height / h)
      landmark(brush(ctx), id)
    }
  }
)
