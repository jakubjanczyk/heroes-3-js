async function download(path) {
  const response = await fetch(new URL(path, import.meta.url))
  if (!response.ok) throw new Error(path)
  return response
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

// Orthonormal cosine basis shared with the packer.
const basis = Float64Array.from({ length: 64 }, (_, i) => {
  const k = i >> 3
  return (Math.cos(((2 * (i % 8) + 1) * k * Math.PI) / 16) * (k === 0 ? Math.SQRT1_2 : 1)) / 2
})

function unpackBands(bytes, count) {
  if (bytes.length % 2) throw new Error('Invalid Castle bands')
  const size = bytes.length / 2
  const bands = new Int8Array(count * 64)
  let index = 0
  for (let i = 0; i < size; i++) {
    index += bytes[i]
    if (index >= bands.length) throw new Error('Invalid Castle coefficients')
    bands[index++] = bytes[size + i]
  }
  return bands
}

function decode(buffer) {
  const length = new DataView(buffer).getUint32(0, true)
  const offset = length + 4
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)))
  const { width, height, maskSize, count } = header
  if (!width || !height || width * height > 2048 * 2048) throw new Error('Invalid Castle size')
  const mask = new Uint8Array(buffer, offset, maskSize)
  if (count > mask.length / 8) throw new Error('Invalid Castle mask')
  const colors = new Uint8Array(buffer, offset + maskSize, maskSize / 2)
  const bands = unpackBands(new Uint8Array(buffer, offset + maskSize + colors.length), count)
  return { ...header, mask, colors, bands, block: 0, tile: 0 }
}

// Inverse 8 × 8 cosine transform. The first coefficient holds the mean around mid-grey.
function inverse(pack, weights, temp, light, start, stride) {
  temp.fill(0)
  for (let i = 0; i < 64; i++) {
    const c = pack.bands[pack.tile + i * pack.count] * weights[i]
    if (!c) continue
    for (let y = 0; y < 8; y++) temp[y * 8 + (i % 8)] += c * basis[(i & 56) + y]
  }
  for (let i = 0; i < 64; i++) {
    if (!temp[i]) continue
    const base = start + (i >> 3) * stride
    for (let x = 0; x < 8; x++) light[base + x] += temp[i] * basis[(i % 8) * 8 + x]
  }
  pack.tile++
}

// Blend small quantization seams across block boundaries, keeping strong edges intact.
function smooth(light, i, step) {
  const a = light[i - step],
    b = light[i]
  const diff = b - a
  if (Math.abs(diff) > 26) return
  const shift = (3 * diff + light[i - 2 * step] - light[i + step]) / 8
  if (Math.abs(shift) > 9) return
  light[i - step] += shift
  light[i] -= shift
  light[i - 2 * step] += shift * 0.4
  light[i + step] -= shift * 0.4
}

function lighting(pack, weights, w, h) {
  const light = new Float32Array(w * h).fill(128)
  const temp = new Float32Array(64)
  for (let y = 0; y < h; y += 8)
    for (let x = 0; x < w; x += 8) {
      const start = pack.block++ * 8
      if (pack.mask.subarray(start, start + 8).some(Boolean))
        inverse(pack, weights, temp, light, y * w + x, w)
    }
  for (let y = 0; y < h; y++) for (let x = 8; x < w; x += 8) smooth(light, y * w + x, 1)
  for (let y = 8; y < h; y += 8) for (let x = 0; x < w; x++) smooth(light, y * w + x, w)
  return light
}

function tint(field, w, h, x, y) {
  x = Math.max(0, (x - 1.5) / 4)
  y = Math.max(0, (y - 1.5) / 4)
  const a = Math.floor(x),
    b = Math.floor(y),
    p = Math.min(a + 1, w - 1),
    q = Math.min(b + 1, h - 1)
  x -= a
  y -= b
  return Math.round(
    (field[b * w + a] * (1 - x) + field[b * w + p] * x) * (1 - y) +
      (field[q * w + a] * (1 - x) + field[q * w + p] * x) * y
  )
}

function opacity(art, y) {
  if (art.kind === 'PORTAL_OF_GLORY') return 255
  return Math.min(255, (art.height - y) * 64)
}

function draw(art, pack, pixels, shade, style) {
  const land = art.kind === 'LAND' || art.kind === 'CARD'
  const scale = land ? 1000 / art.width : 1
  const w = Math.ceil(art.width / 8) * 8,
    h = Math.ceil(art.height / 8) * 8
  const start = pack.block
  const light = lighting(pack, land ? pack.terrain : pack.buildings, w, h)
  const red = new Int8Array((w * h) / 16),
    blue = new Int8Array((w * h) / 16)
  for (let i = 0; i < red.length; i++) {
    const code = pack.colors[4 * start + i]
    if (!code) continue
    red[i] = ((code >> 4) - 8) * 10
    blue[i] = ((code & 15) - 8) * 10
  }
  for (let y = 0; y < art.height; y++) {
    const alpha = land ? 255 : opacity(art, y)
    const row = (art.top + y) * pack.width + art.left
    const mask = start * 8 + (y >> 3) * w + (y % 8)
    for (let x = 0; x < art.width; x++) {
      if (!(pack.mask[mask + (x & ~7)] & (1 << (x % 8)))) continue
      const r = tint(red, w / 4, h / 4, x, y)
      const b = tint(blue, w / 4, h / 4, x, y)
      const rgb = shade(light[y * w + x] + 0.5, r, b, x * scale, y * scale, land, style)
      pixels[row + x] = rgb | (alpha << 24)
    }
  }
}

function render(pack, shade, style) {
  const { width, height, layout } = pack
  const pixels = new Uint32Array(width * height)
  for (const art of layout) {
    if (
      !/^[A-Z_0-9]+$/.test(art.kind) ||
      art.left + art.width > width ||
      art.top + art.height > height
    )
      throw new Error('Invalid Castle drawing')
    draw(art, pack, pixels, shade, style)
  }
  return { drawings: layout, style, image: bitmap(width, height, pixels) }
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
    self.postMessage(render(decode(pack), program.instance.exports.shade, style))
  } catch (error) {
    console.error(error)
    self.postMessage(null)
  }
}
