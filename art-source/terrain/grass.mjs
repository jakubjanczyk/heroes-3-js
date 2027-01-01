const greens = [
  '122e16',
  '1b3c18',
  '294818',
  '335015',
  '3b5a19',
  '44631e',
  '516e23',
  '5e7929',
  '6a8630',
  '829739',
  '9da74a'
]
const soil = ['3e2d14', '503918', '644226', '714923', '86592f', '996736']
const accents = ['4f5037', '86805c', 'c6b887', 'c5b84f']
const keys = 'abcdefghijk012345pqrs'
export const palette = Object.fromEntries(
  [...greens, ...soil, ...accents].map((color, i) => [keys[i], color])
)

function makeRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function field(width, seed, patches) {
  const random = makeRandom(seed)
  function blade(x, y) {
    const noise = random() - 0.5
    let light = 0.5 * Math.sin(x / 6 + Math.cos(y / 5)) + 0.35 * Math.cos(x / 3 - y / 3)
    for (const [cx, cy, w, h, strength] of patches) {
      const distance = ((x - cx) / w) ** 2 + ((y - cy) / h) ** 2
      light += strength * Math.max(0, 1 - distance)
    }
    return greensAt(4.4 + 0.9 * light + 7.2 * noise)
  }
  return Array.from({ length: 32 }, (_, y) =>
    Array.from({ length: width }, (_, x) => blade(x, y)).join('')
  ).join('\n')
}

// Each crest casts a short dark lip on its downhill side. Warp the contours
// before shading so the folds run into one another along irregular edges.
function ridge(seed, crests) {
  const random = makeRandom(seed)
  function shade(x, y) {
    const u = x + 2.4 * Math.sin(y / 5 + x / 11) + 1.4 * Math.sin(y / 2.6)
    const v = y + 2 * Math.sin(x / 8 + y / 7) + 1.1 * Math.sin(x / 2.8) + random() * 1.8
    let light = 0
    for (const [cx, cy, width, slope, bend, height] of crests) {
      const t = (u - cx) / width
      const d = v - cy - slope * t - bend * t * t + 1.8 * Math.cos(t * 7 + cx)
      const fade = Math.max(0, 1 - t * t)
      const sun = Math.exp(-(((d + 4) / 5) ** 2))
      const shadow = Math.exp(-(((d - 4) / 4.5) ** 2))
      light += height * fade * (sun - shadow * 1.25)
    }
    if (Math.abs(light) < random() * 1.3) return ' '
    return greensAt(4.3 + light + 6.4 * (random() - 0.5))
  }
  return Array.from({ length: 72 }, (_, y) =>
    Array.from({ length: 144 }, (_, x) => shade(x, y)).join('')
  ).join('\n')
}

function greensAt(value) {
  return keys[Math.max(0, Math.min(greens.length - 1, Math.round(value)))]
}

const marks = [
  [
    '  c13',
    '   4321  c',
    '    02143a       b2',
    '     b214242c143241',
    '       c10120321b',
    '          c22  d'
  ],
  [
    '         d1',
    '          04',
    '         c23',
    '          141',
    '           22',
    '         1023',
    '       3421   0',
    '     c21       c'
  ],
  [
    '       3e  4',
    '   e3421452b  f',
    '  232112344243c',
    '   13243410322425',
    '  c  410 32104323c4',
    '       b 02431122',
    '            2 c1'
  ],
  [
    '               4',
    '             a32',
    '            c234',
    '           b04',
    '       b 3123',
    '     34230',
    '   c1  b'
  ],
  [
    '       d   b2',
    '     4121  ce',
    '      22 3431',
    '        212312',
    '        13de  3',
    '          02',
    '           1'
  ],
  [
    '            5 c4',
    '      d 15421421',
    '   4 232043212432',
    '  31234124c1231423',
    '   0c021   201  b1',
    '      c 3    1'
  ],
  [
    '    2 a',
    '     132',
    '      02321',
    '       c 1241',
    '           02',
    '          132',
    '          04',
    '         c1'
  ],
  [
    '      k    s',
    '  g   bj  i    h',
    '   k gbi jc j i',
    '    hdcgbdgc f',
    '     baabbacb',
    '       b a  b'
  ],
  ['     i  h', '  j   hc  j', '   h ebbhfi   i', '    aacba  g hd', '     b    cbab'],
  ['      rqq', '     qqppb     i', '    cpppbba  rqpb', '     aabbaaacbabb', '  gi  c    b  b'],
  [
    '          s',
    '     k  gic  i',
    '      ihbbejc',
    '   j  gdaacb    j',
    '    ic ab   g  ih',
    '    bbac   iaabb'
  ],
  ['        ij   j  h', '   h   gcc  i  gd', '  kif ecbacacabbb', '   ababcaa  b', '    ba  b']
]
const wear = Array.from({ length: 16 }, (_, y) =>
  marks.map((rows) => (rows[y - 4] ?? '').padStart(24)).join('')
).join('\n')

export const grassArt = {
  GRASS_1: field(223, 127, [
    [43, 14, 24, 12, -2],
    [67, 10, 14, 8, -1.4],
    [141, 19, 21, 10, 1.8]
  ]),
  GRASS_2: field(251, 973, [
    [83, 17, 29, 14, 1.5],
    [112, 21, 14, 8, 1.8],
    [189, 13, 16, 12, -1.6]
  ]),
  GRASS_3: field(277, 509, [
    [51, 22, 18, 8, 1.9],
    [118, 17, 32, 12, -1.6],
    [144, 11, 15, 9, -1.2],
    [207, 10, 12, 6, 1.5]
  ]),
  GRASS_4: field(311, 53, [
    [77, 11, 16, 7, -1.4],
    [191, 13, 22, 10, 1.9],
    [246, 20, 20, 10, -1.6]
  ]),
  GRASS_RIDGE_A: ridge(289, [
    [55, 31, 47, -10, 11, 3.8],
    [92, 22, 32, 6, 9, 3.1],
    [83, 42, 50, -5, 9, 3.4],
    [54, 50, 22, -9, -3, 2.1]
  ]),
  GRASS_RIDGE_B: ridge(782, [
    [41, 30, 31, 8, 2, 2.5],
    [80, 41, 49, 10, -10, 3.6],
    [104, 28, 30, -4, -7, 2.3]
  ]),
  GRASS_RIDGE_C: ridge(941, [
    [69, 39, 58, -14, 4, 3.7],
    [64, 25, 32, -11, 7, 2.7],
    [95, 47, 24, -7, 4, 2.1]
  ]),
  GRASS_RIDGE_D: ridge(84, [
    [55, 23, 21, -4, 9, 2.1],
    [76, 37, 29, 9, -7, 3.8],
    [89, 46, 16, 6, -3, 2.7]
  ]),
  GRASS_RIDGE_E: ridge(362, [
    [67, 33, 49, 6, 9, 2.2],
    [58, 42, 38, -3, -9, 2.5],
    [92, 47, 19, -7, 1, 1.8]
  ]),
  GRASS_RIDGE_F: ridge(125, [
    [70, 32, 31, -16, 5, 3.7],
    [51, 36, 19, -5, 2, 2.1],
    [90, 30, 17, -8, 1, 1.9]
  ]),
  GRASS_WEAR: wear
}

export const grassSizes = Object.fromEntries(
  Object.entries(grassArt).map(([id, art]) => {
    const rows = art.split('\n')
    return [id, [rows[0].length, rows.length]]
  })
)
