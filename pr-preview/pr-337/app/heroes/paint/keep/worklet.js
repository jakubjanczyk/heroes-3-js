import { draw } from './draw.js'
import { program } from './program.js'

const module = new WebAssembly.Module(program)

registerPaint(
  'castle-keep',
  class {
    constructor() {
      const env = {
        sine: Math.sin,
        cosine: Math.cos,
        flush: (used) => draw(this.ctx, this.commands, used)
      }
      const { exports } = new WebAssembly.Instance(module, { env })
      this.commands = new Float32Array(exports.memory.buffer, exports.buffer(), 8192)
      this.castle = exports.castle
    }
    paint(ctx, size) {
      ctx.scale(size.width / 262, size.height / 182)
      this.ctx = ctx
      try {
        this.castle()
      } finally {
        this.ctx = null
      }
    }
  }
)
