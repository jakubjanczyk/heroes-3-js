const LAYER = /linear-gradient\(90deg,([^)]*)\) (-?[\d.]+)px (-?[\d.]+)px\/([\d.]+)px ([\d.]+)px/g
const PIXEL_DENSITIES = [1, 2, 3]

function readColor(hex) {
  if (hex === '#0000') return [0, 0, 0, 0]
  const value = Number.parseInt(hex.slice(1), 16)
  return [value >> 16, (value >> 8) & 255, value & 255, 1]
}

function spreadMissingPositions(stops, width) {
  stops[0].at ??= 0
  stops.at(-1).at ??= width
  let previous = 0
  for (let index = 1; index < stops.length; index++) {
    if (stops[index].at === undefined) continue
    const step = (stops[index].at - stops[previous].at) / (index - previous)
    for (let gap = previous + 1; gap < index; gap++) {
      stops[gap].at = stops[previous].at + step * (gap - previous)
    }
    previous = index
  }
  return stops
}

function readStops(text, width) {
  const stops = text.split(',').flatMap((stop) => {
    const [hex, ...positions] = stop.trim().split(' ')
    const color = readColor(hex)
    if (positions.length === 0) return [{ color, at: undefined }]
    return positions.map((position) => ({ color, at: Number.parseFloat(position) }))
  })
  return spreadMissingPositions(stops, width)
}

// Browsers move a background placed at half a pixel to the next whole one, so the image does too.
function readLayers(background, repeatWidth) {
  return Array.from(background.matchAll(LAYER), ([, stops, left, top, width, height]) => ({
    left: repeatWidth ? 0 : Math.round(Number(left)),
    top: Number(top),
    width: repeatWidth ?? Number(width),
    height: Number(height),
    stops: readStops(stops, repeatWidth ?? Number(width))
  }))
}

// Colours without alpha are black, so the red, green and blue of a faded pixel come out already
// multiplied by its alpha, which is how CSS blends gradient stops.
function colorBetween(before, after, x) {
  const share = after.at > before.at ? (x - before.at) / (after.at - before.at) : 1
  return before.color.map((channel, index) => channel + (after.color[index] - channel) * share)
}

function sampleRow({ left, width, stops }, pixelWidth, density) {
  const row = new Float32Array(pixelWidth * 4)
  let next = 0
  for (let column = 0; column < pixelWidth; column++) {
    const x = (column + 0.5) / density - left
    if (x < 0 || x >= width) continue
    while (next < stops.length && stops[next].at <= x) next++
    const after = stops[Math.min(next, stops.length - 1)]
    row.set(colorBetween(stops[Math.max(0, next - 1)], after, x), column * 4)
  }
  return row
}

function blendRow(pixels, row, offset) {
  for (let index = 0; index < row.length; index += 4) {
    const uncovered = 1 - row[index + 3]
    for (let channel = 0; channel < 4; channel++) {
      const at = offset + index + channel
      pixels[at] = row[index + channel] + pixels[at] * uncovered
    }
  }
}

function toImageData(pixels, pixelWidth, pixelHeight) {
  const image = new ImageData(pixelWidth, pixelHeight)
  for (let index = 0; index < pixels.length; index += 4) {
    const alpha = pixels[index + 3]
    if (alpha === 0) continue
    for (let channel = 0; channel < 3; channel++) {
      image.data[index + channel] = pixels[index + channel] / alpha
    }
    image.data[index + 3] = alpha * 255
  }
  return image
}

function drawLayers(layers, width, height, density) {
  const pixelWidth = width * density
  const pixelHeight = height * density
  const pixels = new Float32Array(pixelWidth * pixelHeight * 4)
  for (const layer of layers.toReversed()) {
    const row = sampleRow(layer, pixelWidth, density)
    const bottom = Math.min(pixelHeight, (layer.top + layer.height) * density)
    for (let y = Math.max(0, layer.top * density); y < bottom; y++) {
      blendRow(pixels, row, y * pixelWidth * 4)
    }
  }
  return toImageData(pixels, pixelWidth, pixelHeight)
}

async function toDataUrl(image) {
  const canvas = new OffscreenCanvas(image.width, image.height)
  canvas.getContext('2d').putImageData(image, 0, 0)
  const blob = await canvas.convertToBlob()
  return new FileReaderSync().readAsDataURL(blob)
}

// Stamping an image is far cheaper than painting the gradients again for every element that
// shows them. Returns null where the browser can't draw images in a worker.
export async function gradientImage(background, { width, height, repeats }) {
  if (!globalThis.OffscreenCanvas?.prototype.convertToBlob) return null
  const layers = readLayers(background, repeats ? width : undefined)
  const images = await Promise.all(
    PIXEL_DENSITIES.map(async (density) => {
      const url = await toDataUrl(drawLayers(layers, width, height, density))
      return `url(${url}) ${density}x`
    })
  )
  return `image-set(${images.join(',')})`
}
