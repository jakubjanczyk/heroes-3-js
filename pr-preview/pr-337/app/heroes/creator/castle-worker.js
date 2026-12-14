async function download(path) {
  const response = await fetch(new URL(path, import.meta.url))
  if (!response.ok) throw new Error(path)
  return response
}

function reader(buffer) {
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)
  const headerEnd = view.getUint32(0, true)
  const distanceEnd = view.getUint32(4, true)
  let header = 8
  let distance = headerEnd
  let material = distanceEnd
  function word() {
    const n = view.getUint16(header, true)
    header += 2
    return n
  }
  return {
    get done() {
      return header === headerEnd
    },
    word,
    name() {
      const n = word()
      const name = new TextDecoder().decode(bytes.subarray(header, header + n))
      header += n
      if (!/^[A-Z_0-9]+$/.test(name)) throw new Error('Invalid building')
      return name
    },
    step() {
      let delta = 0
      while (bytes[distance] === 255) {
        distance++
        delta += 255
      }
      if (distance >= distanceEnd) throw new Error('Invalid Castle position')
      return delta + bytes[distance++]
    },
    sample() {
      if (material >= bytes.length) throw new Error('Invalid Castle material')
      return bytes[material++]
    }
  }
}

// A top-down BITMAPV4HEADER lets Chrome use the worker's BGRA rows as a
// transparent CSS background without a canvas or an image encoder.
function bitmap(width, height, pixels) {
  const header = new DataView(new ArrayBuffer(122))
  header.setUint16(0, 0x4d42, true)
  header.setUint32(2, 122 + pixels.byteLength, true)
  header.setUint32(10, 122, true)
  header.setUint32(14, 108, true)
  header.setUint32(18, width, true)
  header.setInt32(22, -height, true)
  header.setUint16(26, 1, true)
  header.setUint16(28, 32, true)
  header.setUint32(30, 3, true)
  header.setUint32(34, pixels.byteLength, true)
  header.setUint32(54, 0xff0000, true)
  header.setUint32(58, 0xff00, true)
  header.setUint32(62, 0xff, true)
  header.setUint32(66, 0xff000000, true)
  header.setUint32(70, 0x73524742, true)
  return new Blob([header, pixels], { type: 'image/bmp' })
}

function span(pixels, start, end, a, b) {
  if (!a && !b) return
  const from = a || b & 0xffffff
  const to = b || a & 0xffffff
  const dr = ((to >> 16) & 255) - ((from >> 16) & 255)
  const dg = ((to >> 8) & 255) - ((from >> 8) & 255)
  const db = (to & 255) - (from & 255)
  const da = (to >>> 24) - (from >>> 24)
  for (let i = start; i < end; i++) {
    const t = (i - start) / (end - start)
    pixels[i] =
      (Math.round((from >>> 24) + da * t) << 24) |
      (Math.round(((from >> 16) & 255) + dr * t) << 16) |
      (Math.round(((from >> 8) & 255) + dg * t) << 8) |
      Math.round((from & 255) + db * t)
  }
}

function renderRow(input, row, y, color) {
  const count = input.word()
  let x = 0
  let previous = 0
  for (let i = 0; i < count; i++) {
    const next = x + input.step()
    if (next >= row.length) throw new Error('Invalid Castle row')
    const value = input.sample()
    const rgb = value ? color(value, next, y) | 0xff000000 : 0
    span(row, x, next, i ? previous : rgb, rgb)
    x = next
    previous = rgb
  }
  row.fill(previous, x)
}

function soften(row, fade) {
  for (let x = 0; x < row.length; x++) {
    row[x] = (row[x] & 0xffffff) | (((row[x] >>> 24) * fade) << 24)
  }
}

function drawing(input, shade, style, atlas) {
  const kind = input.name()
  const width = input.word()
  const height = input.word()
  const left = input.word()
  const top = input.word()
  const land = kind === 'LAND' || kind === 'CARD'
  const scale = land ? 1000 / width : 1
  const color = (sample, x, y) => shade(sample, x * scale, y * scale, land, style)
  const stride = kind === 'LAND' ? 2 : 1

  const count = input.word()
  for (let i = 0; i < count; i++) {
    const y = input.word()
    const offset = (top + y / stride) * atlas.width + left
    const row = atlas.pixels.subarray(offset, offset + width)
    renderRow(input, row, y, color)
    if (!land && kind !== 'PORTAL_OF_GLORY' && height - y < 4) {
      soften(row, kind === 'LIGHTHOUSE' ? 0.8 : (height - y) / 4)
    }
  }
  return { kind, width, height, left, top, stride }
}

self.onmessage = async ({ data }) => {
  try {
    const [program, pack] = await Promise.all([
      download('castle.wasm')
        .then((r) => r.arrayBuffer())
        .then((bytes) => WebAssembly.instantiate(bytes)),
      download('castle.pack').then((r) =>
        new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      )
    ])
    const style = Math.max(0, ['day', 'sunset', 'winter'].indexOf(data.style))
    const input = reader(pack)
    const width = input.word()
    const height = input.word()
    if (!width || !height || width * height > 2048 * 2048) throw new Error('Invalid Castle size')
    const atlas = { width, pixels: new Uint32Array(width * height) }
    const drawings = []
    while (!input.done) drawings.push(drawing(input, program.instance.exports.shade, style, atlas))
    self.postMessage({ drawings, style, image: bitmap(width, height, atlas.pixels) })
  } catch (error) {
    console.error(error)
    self.postMessage(null)
  }
}
