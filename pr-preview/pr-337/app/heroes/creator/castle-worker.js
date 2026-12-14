async function download(path) {
  const response = await fetch(new URL(path, import.meta.url))
  if (!response.ok) throw new Error(path)
  return response
}

function rowRenderer({ memory, input, output, render }, style) {
  const samples = new Uint8Array(memory.buffer, input(), 2048)
  const stops = new Uint8Array(memory.buffer, output(), 18000)
  const decoder = new TextDecoder()
  return (reader, width, kind) => {
    const y = reader.word()
    const data = reader.take(reader.word())
    samples.set(data)
    const length = render(data.length, width, y, kind === 'LAND' || kind === 'CARD', style)
    if (!length) throw new Error('Invalid Castle row')
    return `linear-gradient(90deg,${decoder.decode(stops.subarray(0, length))}) 0 ${y}px/${width}px 2px no-repeat`
  }
}

function selector(kind) {
  if (kind === 'LAND') return '.castle-landscape'
  if (kind === 'CARD')
    return '.town-hall__picture:has([data-castle-art])::before,.mage-guild__window.castle-view::before'
  if (!/^[A-Z_0-9]+$/.test(kind)) throw new Error('Invalid building')
  return `[data-castle-art="${kind}"]`
}

function paint(buffer, program, style) {
  const drawRow = rowRenderer(program, style)
  const view = new DataView(buffer)
  let offset = 0
  const reader = {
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
  const rules = []
  while (offset < buffer.byteLength) {
    const kind = new TextDecoder().decode(reader.take(reader.word()))
    const width = reader.word()
    const height = reader.word()
    const count = reader.word()
    const rows = Array.from({ length: count }, () => drawRow(reader, width, kind))
    rules.push(
      `${selector(kind)}{--piece-width:${width}px;--piece-height:${height}px;background:${rows.join(',')}}`
    )
  }
  return new Blob(rules, { type: 'text/css' })
}

self.onmessage = async ({ data }) => {
  try {
    const [program, pack] = await Promise.all([download('castle.wasm'), download('castle.pack')])
    const [wasm, buffer] = await Promise.all([
      program.arrayBuffer().then((bytes) => WebAssembly.instantiate(bytes)),
      new Response(pack.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    ])
    const style = Math.max(0, ['day', 'sunset', 'winter'].indexOf(data))
    self.postMessage(paint(buffer, wasm.instance.exports, style))
  } catch {
    self.postMessage(null)
  }
}
