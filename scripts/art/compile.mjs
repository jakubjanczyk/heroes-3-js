import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { sites, sizes } from '../../app/heroes/presentation/castle-sites.js'
import { encodeStops, writeDrawing } from './stops.mjs'

// Follow the top and bottom silhouette. An open door or arch remains clickable.
export function outline({ pixels, width, height }, threshold = 1) {
  const upper = [],
    lower = []
  for (let x = 0; x < width; x += 3) {
    let top = height,
      bottom = -1
    const end = Math.min(x + 3, width)
    for (let y = 0; y < height; y++) {
      for (let u = x; u < end; u++) {
        if (pixels[4 * (y * width + u) + 3] < threshold) continue
        top = Math.min(top, y)
        bottom = y + 1
      }
    }
    if (bottom < 0) continue
    upper.push([x, top], [end, top])
    lower.push([x, bottom], [end, bottom])
  }
  if (!upper.length) throw new Error('Empty Castle building')
  const points = upper.concat(lower.reverse())
  return points.filter(([x, y], i) => {
    const prev = points.at(i - 1),
      next = points[(i + 1) % points.length]
    return !((prev[0] === x && next[0] === x) || (prev[1] === y && next[1] === y))
  })
}

const nativePieces = {
  STREET: street,
  TOWN_HALL: (x, y) => civicHall(x, y, true),
  CITY_HALL: (x, y) => civicHall(x, y, false)
}

// The base dwellings borrow the masonry, roof or tent from the upgraded design.
// Work in the original proportions before fitting each piece to its plot.
const basePieces = {
  BARRACKS(x, y) {
    if (y * sites.BARRACKS[3] < 22) return [x, y]
    if (x < 0.115 || x > 0.895) return null
    // Continue plain masonry behind the banners reserved for the upgrade.
    if (y < 0.36 && (x < 0.26 || x > 0.74)) return [x, y + 0.25]
    return [x, y]
  },
  GUARDHOUSE(x, y) {
    // The upper gallery with three lancets is added with the upgrade.
    if (y >= 0.35) return [x, 0.55 + (y - 0.35) * (0.45 / 0.65)]
    const v = y * 0.74
    if (x > 0.98) return null
    if (v > 0.103 && x > 0.205) return [0.41 + ((x - 0.205) % 0.35), v]
    return [x, v]
  },
  ARCHERS_TOWER(x, y) {
    return [x, 0.13 + 0.87 * y]
  },
  GRIFFIN_TOWER: (x, y) => aerie(x, y, false),
  UPG_GRIFFIN_TOWER: (x, y) => aerie(x, y, true),
  MONASTERY(x, y) {
    const u = x * 0.628,
      v = 0.39 + 0.61 * y
    const side = Math.min(u, 0.628 - u)
    if (y * 87 >= 44 && y * 87 < 78) return cloister(x * 148, y * 87)
    // The higher roof behind the arcade belongs to the upgraded tower.
    if (v < 0.52 && side < 0.22) return null
    if (v < 0.52 && side > 0.3) return null
    return [side, v]
  },
  TRAINING_GROUNDS(x, y) {
    // Fold the unadorned tent edge around the far side and keep the rails.
    if (x >= 0.5 && y < 0.63 - (x - 0.5) * 0.35) return null
    if (x >= 0.325 && x < 0.5 && y < 0.55) return [(0.5 - x) * 0.71, y]
    return [x, y]
  },
  PORTAL_OF_GLORY(x, y) {
    // Join the outer colonnades directly to the gate before the banner bays are built.
    if (x < 0.29) return [x * 0.615, y]
    if (x > 0.71) return [(1 - x) * 0.615, y]
    return [0.359 + (x - 0.29) * 0.645, y]
  }
}

const bayWidth = 24
const firstColumn = 14
const capitals = 56
const garden = [38, 62, 85, 108, 132]

function cloister(x, y) {
  if (x < 8 || x >= 140) return null
  const bay = Math.floor((x - firstColumn) / bayWidth)
  const offset = x - firstColumn - (bay + 0.5) * bayWidth
  const centre = garden[bay] ?? garden[0]
  // Take only the recessed garden from the original arcade.
  const row = y < 70 ? 59 + (y - capitals) * 0.26 : y
  return [((centre + offset * 0.72) * 0.628) / 148, 0.39 + (0.61 * row) / 87]
}

const shaft = [0x726454ff, 0xead8baff, 0xfffaebff, 0xf2eee6ff, 0xafa9a7ff, 0x50464aff]
const moulding = [
  0x806c59ff, 0xd5c4aaff, 0xfffffaff, 0xffebc8ff, 0xe9d7bbff, 0xa39c96ff, 0x756861ff, 0x453940ff
]
const trim = [
  0x554435ff, 0xad8548ff, 0xfce099ff, 0xd5ae5dff, 0xcf9d57ff, 0x946843ff, 0x59423cff, 0x342934ff
]

function endPier(pixel, row) {
  if (pixel >= 11 && pixel < 137) return
  if (row % 5 === 0) return 0x53463fff
  return pixel < firstColumn ? 0x998975ff : 0x776a60ff
}

// The inside radius ends at the edge of each capital. Fold the space
// between adjacent arches about the same axis used for the column.
function arch(offset, row) {
  const dx = bayWidth / 2 - Math.abs(offset)
  const dy = capitals - row - 0.5
  const radius = Math.hypot(dx, dy)
  const opening = (bayWidth - moulding.length) / 2
  if (radius < opening - 0.9) return 0x291e1aff
  if (radius < opening) return 0x665145ff
  if (radius < opening + 3) {
    if (dx < 1.1) return 0xfff0ccff
    const joint = (Math.atan2(dx, dy) * 9) / Math.PI
    if (Math.abs(joint - Math.round(joint)) < 0.085) return 0xa18f7dff
    if (radius > opening + 2.45) return 0xb9ae9fff
    return offset > 0 ? 0xfff8e9ff : 0xe9e0d4ff
  }
  if (row < 47) return [0x4c4340ff, 0x5c514bff, 0x897d77ff][row - 44]
  if (row % 4 === 0) return 0x92857bff
  return offset < 0 ? 0xc3b7aaff : 0xd1c4afff
}

function columns(_, x, y) {
  const row = Math.floor(87 * y)
  if (row < 44 || row >= 78) return
  const pixel = Math.floor(148 * x)
  const distance = pixel + 0.5 - firstColumn
  const offset = distance - Math.round(distance / bayWidth) * bayWidth
  const index = Math.floor(offset)
  if (row === capitals || row === 76) return moulding[index + 4] ?? endPier(pixel, row)
  if (row === capitals + 1 || row === 77) return trim[index + 4] ?? endPier(pixel, row)
  if (row < capitals) return endPier(pixel, row) ?? arch(offset, row)
  if ((row === capitals + 2 || row === 75) && shaft[index + 3]) return 0x72594aff
  return shaft[index + 3] ?? endPier(pixel, row)
}

function arrowSlit(u, depth) {
  const offset = (u % 24) - 12
  const top = 36 + Math.abs(offset)
  if (Math.abs(offset) > 5 || depth < top || depth > 65) return
  if (depth > 62 || depth - top < 3) return 0xddcdb2ff
  if (Math.abs(offset) > 2.8) return offset < 0 ? 0x544d4aff : 0xb7aa96ff
  return 0x26202aff
}

// Project the courses of stone onto the shaded side of the entrance.
function cliffWall(x, y) {
  const u = x * 154
  if (u >= 48) return
  const depth = y * 252 - (43 - u * 0.7)
  if (depth < 0) return 0
  const opening = arrowSlit(u, depth)
  if (opening) return opening
  const row = Math.floor(depth / 9)
  const block = Math.floor((u + row * 9) / 18)
  const seam = (u + row * 9) % 18
  if (depth % 9 < 1.6 || seam < 1.5) return 0x5e5959ff
  if (depth % 9 < 3 || seam < 3) return 0xaea393ff
  return [0x918575ff, 0x807d7aff, 0x736e69ff, 0x998e7eff][(row * 3 + block) % 4]
}

// Source coordinates in the 340 x 300 design. Keep the stonework and
// stairs only. The mountain and the treeline belong to the valley.
function aerie(x, y, upgraded) {
  const u = 72 + x * (upgraded ? 176 : 154)
  const v = y * 252
  const point = (a, b) => [a / 340, b / 300]
  // Wrap the projecting turret around the corner, with a continuous
  // foundation beneath both sides of the arch.
  if (upgraded && u >= 219 && v > 45) {
    if (v < 91) return point(u + 21, v)
    if (u < 244) return point(u + 22, 94 + (v % 48))
  }
  if (u >= 226) return null
  if (v < 93) return point(u, v)
  if (u < 87) return point(u, 47 + (v % 41))
  if (u < 118) return point(u, 91 + (v % 46))
  if (u < 150) return point(u, 87 + (v % 38))
  if (u >= 217) return point(u, 99 + (v % 46))
  if (v < 155) return point(u, v)
  if (u < 162) return point(151 + (u - 150) * 0.6, 112 + (v % 36))
  return point(u, 121 + (v % 63))
}

const limestone = [0x93806aff, 0x7d705eff, 0xa99980ff, 0x786656ff, 0x908679ff]
const wornEdge = [0xd4c0a3ff, 0xe7d2afff, 0xb9a892ff, 0xece0bfff, 0xcbb89aff]

// As the flight descends, each tread is deeper and shifts toward the hill path.
const risers = [0, 4, 9, 15, 22, 29, 37]

function steps(x, y, upgraded) {
  const v = y * 252 - 207
  if (v < 0) return
  const course = risers.findLastIndex((top) => v >= top)
  const rise = v - risers[course]
  const offset = 72 + x * (upgraded ? 176 : 154) - 182 + v * 0.13
  const edge = 18 + course * 1.65 - Math.abs(offset)
  const block = Math.floor((offset + 70 + course * 7) / 10) % 5
  if (edge < -5) return
  if (edge < 1) return edge < -2 ? 0x574939ff : limestone[block]
  if (rise < 2.2) return wornEdge[block]
  if (rise < 4) return 0x53463cff
  return limestone[block]
}

const archStone = [
  0x613a25ff, 0xc68833ff, 0xffe185ff, 0xfffbebff, 0xdad7d0ff, 0xfffef7ff, 0xffd865ff, 0x885327ff
]
const portalPier = [
  0x63401fff, 0xf1ba45ff, 0xfff4caff, 0xfffdecff, 0xe9e3cbff, 0xb1a488ff, 0xffef99ff, 0xb37822ff
]
const stairs = [0xfffeeaff, 0xe0d5b9ff, 0x968975ff]

function portalFrame(dx, y) {
  const x = Math.abs(dx)
  if (y >= -1 && y <= 1 && x >= 10) return [0xffed94ff, 0xc78b2bff, 0x805026ff][y + 1]
  if (y > 1) return portalPier[Math.floor(x) - 11]
  const radius = Math.hypot(dx, y)
  if (radius < 11) return
  if (radius >= 19) return 0
  const segment = (Math.atan2(dx, -y) * 13) / Math.PI
  if (radius > 13 && radius < 17 && Math.abs(segment - Math.round(segment)) < 0.08)
    return 0x9c835eff
  return archStone[Math.floor(radius) - 11]
}

function sunburst(x, y) {
  const radius = Math.hypot(x, y)
  if (radius < 4) return 0xffffeaff
  if (radius < 5) return 0xffc13bff
  const ray = (Math.atan2(x, -y) * 9) / Math.PI
  if (Math.abs(ray - Math.round(ray)) < 0.15) return 0xffe47dff
  return radius < 8 ? 0x7b91baff : 0x424e76ff
}

function goldenDoors(x, y, height) {
  if (y < 0) return sunburst(x, y)
  if (y === 0) return 0xffee8aff
  if (y === 1) return 0x7d4720ff
  const bevel = Math.round((11 - x) * 0.32)
  if (x < 3 || y < bevel + 1 || y >= height - bevel) {
    if (y < height * 0.55) return 0xffffeaff
    return y < height * 0.85 ? 0xfff9c9ff : 0xffe491ff
  }
  if (x < 4) return 0xffdc64ff
  if (x < 5) return 0x915116ff
  const rail = Math.min(y - 1, height - 1 - y) - bevel
  if (rail === 1) return 0xffed94ff
  if (rail === 2) return 0x845322ff
  return [0x996225ff, 0xffcc53ff, 0xfff7c0ff][Math.floor(x) % 3]
}

function portalCrest(x, y) {
  const radius = Math.hypot(x, y)
  if (radius < 2) return 0xfffdf1ff
  if (radius < 3) return 0xffca39ff
  if (radius < 4) return 0x9c6522ff
  const feather = Math.floor(y + 1 + x * 0.26)
  if (feather < 0 || feather >= 7 || x > 18 - feather * 1.6) return
  return [0xb9893bff, 0xfff8d3ff, 0xfffef3ff, 0xd4b26eff, 0xffffeeff, 0xe9cd84ff, 0x94662aff][
    feather
  ]
}

function threshold(x, step) {
  if (step >= 9) return
  if (x < 13 + step) return stairs[step % 3]
  if (x < 19 && step < 3) return portalPier[Math.floor(x) - 11]
}

function gate(dx, row, upgraded) {
  const x = Math.abs(dx)
  const y = row - (upgraded ? 32 : 26)
  const height = upgraded ? 28 : 19
  if (x >= 20) return
  if (y >= height) return threshold(x, y - height)
  if (y <= -14) {
    const crest = portalCrest(x, y + 19)
    if (crest !== undefined) return crest
  }
  if (x > 19) return 0
  return portalFrame(dx, y) ?? goldenDoors(x, y, height)
}

const roofTiles = [
  0x462526ff, 0x6a372cff, 0x934430ff, 0xb45435ff, 0xd77345ff, 0xf59960ff, 0xffc18cff
]

function tiledRoof(x, y, round) {
  const [, , width, height] = round ? sites.ARCHERS_TOWER : sites.BARRACKS
  const eaves = round ? 24 : 19
  const row = Math.floor(y * height)
  const dx = x * width - (round ? 17 : 25)
  if (row > eaves + 2) return
  const slope = round ? 0.75 + row * 0.68 : 10 + row * 0.78
  if (Math.abs(dx) > slope) return 0
  if (row > eaves) return row === eaves + 1 ? 0x784c35ff : 0x382627ff
  const course = Math.floor(row / 3)
  const tile = Math.floor(dx + 26 + course * 2)
  const shade = Math.floor((Math.abs(dx + slope * 0.28) / slope) * 3)
  const glint = ((tile * 7 + course * 3) % 5) - 2
  const light = [5, 6, 4][row % 3] + Math.round(glint * 0.55) - shade
  return roofTiles[Math.max(0, Math.min(6, light))]
}

function linen(color) {
  const red = color >>> 24
  const blue = (color >>> 8) & 255
  if (blue < red + 18) return color
  const value = Math.min(237, Math.round(0.65 * blue + 0.79 * red))
  return ((value + 12) * 65536 + value * 256 + Math.floor(value * 0.88)) * 256 + (color & 255)
}

// Coordinates in the trimmed 467 × 492 hall. Keep the entrance intact as
// the town adds a storey, then hang the second standard for the Capitol.
function civicHall(x, y, town) {
  const u = x * 467
  let v = y * (town ? 409 : 492)
  if (town && v >= (u < 167 ? 274 : 207)) v += 83
  if (town && u > 294 && u < 344 && v < 104) return [(u - 76) / 467, (v - 11) / 492]
  if (u >= 395 && u <= 434 && v >= 190 && v < 346) return [(u - 43) / 467, (v + 3) / 492]
  if (town && u >= 212 && u <= 260 && v >= 192 && v < 360) return [(u + 52) / 467, (v - 4) / 492]
  return [x, v / 492]
}

// Finish the far gable above the street, where the workshop mask ends at the window.
function street(x, y) {
  const u = Math.floor(x * 325)
  const v = Math.floor(y * 192)
  // The cutout below the chimney crosses the corner post and window sill.
  // Continue the timber down to the footing using the opposite post of the same bay.
  if (u >= 128 && u <= 130 && v >= 79 && v < 98) return [(270.5 - u) / 325, y]
  if (u >= 131 && u <= 133 && v >= 82 && v < 92) return [(267.5 - u) / 325, y]
  if (u < 222 || u > 250 || v < 24 || v >= 60) return [x, y]
  if (u <= 235 && v >= Math.min(41, 17 + (u - 215) * 1.24)) return [(429.5 - u) / 325, y]
  if (v < 52 && u >= 227) return null
  return [x, y]
}

function siteDetail(id) {
  if (id === 'BARRACKS') return (_, x, y) => tiledRoof(x, y, false)
  if (id === 'ARCHERS_TOWER') return (_, x, y) => tiledRoof(x, y, true)
  if (id === 'TRAINING_GROUNDS') return (_, _x, _y, color) => linen(color)
  if (id === 'MONASTERY') return columns
  if (id.endsWith('PORTAL_OF_GLORY')) {
    const [, , width, height] = sites[id]
    return (_, x, y) => gate((x - 0.5) * width, Math.floor(y * height), id.startsWith('UPG_'))
  }
  if (id === 'GRIFFIN_TOWER') return (_, x, y) => cliffWall(x, y) ?? steps(x, y, false)
  if (id === 'UPG_GRIFFIN_TOWER') return (_, x, y) => steps(x, y, true)
  return () => undefined
}

function fit(source, id, width, height, w, h) {
  const piece = nativePieces[id] ?? basePieces[id]
  if (!piece && !id.endsWith('PORTAL_OF_GLORY')) return source
  const sample = piece ?? ((x, y) => [x, y])
  const detail = siteDetail(id)
  const pixels = Buffer.alloc(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const uv = sample((x + 0.5) / width, (y + 0.5) / height)
      if (!uv) continue
      const u = Math.floor(uv[0] * w),
        v = Math.floor(uv[1] * h)
      if (u < 0 || v < 0 || u >= w || v >= h) continue
      const color = source.readUInt32BE(4 * (v * w + u))
      const pigment = detail(uv, (x + 0.5) / width, (y + 0.5) / height, color)
      pixels.writeUInt32BE(pigment ?? color, 4 * (y * width + x))
    }
  return pixels
}

function tolerance(id, y) {
  if (id === 'VISTA') return 33
  if (id === 'LAND') return y < 145 ? 10 : 30
  if (id === 'STREET') return 24
  return 18
}

export function layer(filename, id, width, height, shared = false) {
  const land = id === 'LAND' || id === 'VISTA'
  const scale = shared && basePieces[id] ? 3 : 1
  const w = width * scale
  const h = shared && id === 'TOWN_HALL' ? Math.round((height * 492) / 409) : height * scale
  const source = execFileSync(
    'magick',
    [
      filename,
      ...(land
        ? []
        : [
            '-channel',
            'A',
            '-threshold',
            '50%',
            '+channel',
            '-bordercolor',
            'none',
            '-border',
            '1',
            '-trim',
            '+repage'
          ]),
      '-resize',
      `${w}x${h}!`,
      '-unsharp',
      land ? '0x0.5+0.32+0.025' : '0x0.62+0.55+0.025',
      '-channel',
      'A',
      '-threshold',
      '45%',
      '+channel',
      '-depth',
      '8',
      'rgba:-'
    ],
    { maxBuffer: 8000000 }
  )
  if (source.length !== 4 * w * h) throw Error('Expected one building layer.')
  return castleDrawing(id, width, height, shared ? fit(source, id, width, height, w, h) : source)
}

export function detailedLayer(filename, id, width, height) {
  const scenery = id === 'LAND' || id === 'VISTA'
  const scale = scenery ? 1 : 1.35
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  const trim = [
    '-channel',
    'A',
    '-level',
    '13%,99%',
    '+channel',
    '-bordercolor',
    'none',
    '-border',
    '2',
    '-fuzz',
    '5%',
    '-trim',
    '+repage'
  ]
  const pixels = execFileSync(
    'magick',
    [
      filename,
      ...(scenery ? [] : trim),
      '-filter',
      'Lanczos',
      '-resize',
      `${w}x${h}!`,
      '-unsharp',
      scenery ? '0x0.5+0.36+0.015' : '0x0.65+0.58+0.015',
      '-depth',
      '8',
      'rgba:-'
    ],
    { maxBuffer: 8000000 }
  )
  if (pixels.length !== w * h * 4) throw Error('Expected one building layer.')
  const toleranceForRow = (y) => (y < 110 ? 4 : 14)
  const bytes = encodeStops(pixels, w, h, scenery ? toleranceForRow : () => 12, true)
  const hit = sites[id] ? outline({ pixels, width: w, height: h }, 100) : undefined
  return { id, width, height, drawing: [w, h], hit, bytes }
}

export function castleDrawing(id, width, height, pixels) {
  const bytes = encodeStops(pixels, width, height, (y) => tolerance(id, y))
  const hit = sites[id] ? outline({ pixels, width, height }) : undefined
  return { id, width, height, hit, bytes }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const directory = process.argv[2]
  if (!directory) throw Error('Pass the Castle source directory.')
  const sourceNames = {
    LAND: 'land',
    CAPITOL: 'CITY_HALL',
    TOWN_HALL: 'CITY_HALL'
  }
  const parts = Object.entries({ ...sizes, LAND: [0, 0, 1000, 468] }).map(
    ([id, [, , width, height]]) => {
      const name = sourceNames[id] ?? id.replace(/^UPG_/, '')
      return layer(join(directory, `${name}.png`), id, width, height, true)
    }
  )
  // A shared miniature keeps the construction grid from painting the full valley per card.
  parts.push(layer(join(directory, 'land.png'), 'VISTA', 240, 112))
  parts.push(layer(join(directory, 'GRIFFIN_BASTION.png'), 'BASTION_CARD', 88, 100))
  writeDrawing('castle', parts)
}
