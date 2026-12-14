async function download(path) {
  const response = await fetch(new URL(path, import.meta.url))
  if (!response.ok) throw new Error(path)
  return response
}

function reader(buffer) {
  const view = new DataView(buffer)
  let offset = 0
  return {
    get done() {
      return offset === view.byteLength
    },
    word() {
      const n = view.getUint16(offset, true)
      offset += 2
      return n
    },
    take(n) {
      const data = new Uint8Array(buffer, offset, n)
      offset += n
      return data
    }
  }
}

function selector(kind) {
  if (kind === 'LAND') return '.castle-landscape'
  if (kind === 'CARD')
    return '.town-hall__picture:has([data-castle-art])::before,.mage-guild__window.castle-view::before'
  if (!/^[A-Z_0-9]+$/.test(kind)) throw new Error('Invalid building')
  return `[data-castle-art="${kind}"]`
}

function palette(shade, style) {
  const colors = ['#0000']
  const indices = new Map()
  function index(sample, x, y, land) {
    if (!sample) return 0
    const rgb = shade(sample, x, y, land, style)
    if (!indices.has(rgb)) {
      if (colors.length > 65535) throw new Error('Castle palette overflow')
      indices.set(rgb, colors.length)
      colors.push(`#${rgb.toString(16).padStart(6, '0')}`)
    }
    return indices.get(rgb)
  }
  return { colors, index }
}

function readRow(samples, width, y, land, paint) {
  const scale = land ? 1000 / width : 1
  const stops = []
  let x = 0
  for (let i = 0; i < samples.length; ) {
    const step = samples[i++]
    x += step
    if (x >= width || i === samples.length) throw new Error('Invalid Castle row')
    if (step === 255) continue
    stops.push(x, paint.index(samples[i++], x * scale, y * scale, land))
  }
  return stops
}

// The worklet reads rows in drawing order. The source CSS lists the top layer first.
function readDrawing(input, paint) {
  const kind = new TextDecoder().decode(input.take(input.word()))
  const width = input.word()
  const height = input.word()
  const land = kind === 'LAND' || kind === 'CARD'
  const rows = Array.from({ length: input.word() }, () => {
    const y = input.word()
    const stops = readRow(input.take(input.word()), width, y, land, paint)
    return [y, stops.length, ...stops]
  })
  return { kind, width, height, rows }
}

function gradients(rows, width, colors) {
  return rows
    .map(([y, , ...points]) => {
      const stops = []
      for (let i = 0; i < points.length; i += 2)
        stops.push(`${colors[points[i + 1]]} ${points[i]}.5px`)
      return `linear-gradient(90deg,${stops.join(',')}) 0 ${y}px/${width}px 2px no-repeat`
    })
    .join(',')
}

function render(buffer, shade, style, source) {
  const paint = palette(shade, style)
  const input = reader(buffer)
  const drawings = {}
  const rules = []
  while (!input.done) {
    const { kind, width, height, rows } = readDrawing(input, paint)
    let background
    if (source) {
      const words = new Uint16Array(rows.reverse().flat())
      drawings[kind] = [width, height, new Uint8Array(words.buffer).toBase64()]
      background = 'paint(castle) no-repeat'
    } else {
      background = gradients(rows, width, paint.colors)
    }
    rules.push(
      `${selector(kind)}{--castle-piece:${kind};--piece-width:${width}px;--piece-height:${height}px;background:${background}}`
    )
  }
  const module =
    source &&
    new Blob(
      [
        source,
        '\ninstallCastle(',
        JSON.stringify(paint.colors),
        ',',
        JSON.stringify(drawings),
        ')'
      ],
      { type: 'text/javascript' }
    )
  return { module, css: rules.join('') }
}

self.onmessage = async ({ data }) => {
  try {
    const [program, pack, source] = await Promise.all([
      download('castle.wasm')
        .then((r) => r.arrayBuffer())
        .then((bytes) => WebAssembly.instantiate(bytes)),
      download('castle.pack').then((r) =>
        new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      ),
      data.worklet ? download('castle-paint.js').then((r) => r.text()) : null
    ])
    const style = Math.max(0, ['day', 'sunset', 'winter'].indexOf(data.style))
    self.postMessage(render(pack, program.instance.exports.shade, style, source))
  } catch (error) {
    console.error(error)
    self.postMessage(null)
  }
}
