const greens = [
  '182f0c',
  '203e11',
  '2b4813',
  '335015',
  '3b5a19',
  '44631e',
  '516e23',
  '5e7929',
  '6a8630',
  '79943a',
  '8c9f49'
]
const soil = ['3e2d14', '503918', '644226', '714923', '86592f', '996736']
const keys = 'abcdefghijk012345'
export const palette = Object.fromEntries([...greens, ...soil].map((color, i) => [keys[i], color]))

function field(width, seed, patches) {
  function blade(x, y) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = seed / 4294967296 - 0.5
    let light = 0.5 * Math.sin(x / 6 + Math.cos(y / 5)) + 0.35 * Math.cos(x / 3 - y / 3)
    for (const [cx, cy, w, h, strength] of patches) {
      const distance = ((x - cx) / w) ** 2 + ((y - cy) / h) ** 2
      light += strength * Math.max(0, 1 - distance)
    }
    const shade = Math.round(4.34 + 1.15 * light + 8.1 * noise)
    return keys[Math.max(0, Math.min(greens.length - 1, shade))]
  }
  return Array.from({ length: 32 }, (_, y) =>
    Array.from({ length: width }, (_, x) => blade(x, y)).join('')
  ).join('\n')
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
  ]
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
  GRASS_WEAR: wear
}

export const grassSizes = Object.fromEntries(
  Object.entries(grassArt).map(([id, art]) => {
    const rows = art.split('\n')
    return [id, [rows[0].length, rows.length]]
  })
)
