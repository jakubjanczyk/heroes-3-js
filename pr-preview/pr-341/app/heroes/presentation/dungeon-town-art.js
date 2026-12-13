import { archedOpening, OUTLINE, polygon, rect } from './town-art-shapes.js'

const ROCK = '#4a4038'
const ROCK_SHADE = '#332c26'
const DARK_ROCK = '#1e1a16'
const GOLD_STONE = '#b8904a'
const GOLD_SHADE = '#7a5a2c'
const GOLD = '#e8c050'
const MUD = '#8a7458'
const MUD_SHADE = '#5e4c38'
const WOOD = '#6a4a2a'
const GLOW = '#f0a030'
const LAVA = '#e0602a'
const DRAGON_RED = '#8a2420'
const BONE = '#d8d0b8'
const MUSHROOM = '#d8b080'
const MUSHROOM_CAP = '#c06a2a'
const MOSS = '#5a7a3a'
const PORTAL_PINK = '#f070d0'

function ellipse(cx, cy, rx, ry, fill, extra = '') {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
}

function battlements(x, y, width, fill = GOLD_STONE) {
  return Array.from({ length: Math.floor(width / 8) }, (_, index) =>
    rect(x + index * 8, y - 5, 5, 5, fill)
  ).join('')
}

function goldTower(x, y, width, height) {
  return [
    rect(x, y, width, height, GOLD_STONE, OUTLINE),
    rect(x + width * 0.65, y, width * 0.35, height, GOLD_SHADE),
    battlements(x, y, width),
    archedOpening(x + width / 2 - 3, y + 10, 6, 12, DARK_ROCK)
  ].join('')
}

function lit(x, y, count, gap) {
  return Array.from({ length: count }, (_, index) =>
    archedOpening(x + index * gap, y, 6, 12, GLOW)
  ).join('')
}

function mudHut(x, y, size) {
  return [
    `<path d="M${x} ${y}a${size} ${size * 0.8} 0 0 1 ${size * 2} 0z" fill="${MUD}" ${OUTLINE}/>`,
    archedOpening(x + size * 0.75, y - size * 0.45, size * 0.5, size * 0.45, GLOW)
  ].join('')
}

function mushroom(x, y, size) {
  return [
    rect(x - size * 0.2, y - size, size * 0.4, size, MUSHROOM),
    `<path d="M${x - size * 0.8} ${y - size}a${size * 0.8} ${size * 0.5} 0 0 1 ${size * 1.6} 0z" fill="${MUSHROOM_CAP}" ${OUTLINE}/>`
  ].join('')
}

function stalactites(spots, fill) {
  return spots
    .map(([x, y, length]) => polygon(`${x - 6},${y} ${x},${y + length} ${x + 6},${y}`, fill))
    .join('')
}

function keep(level) {
  const parts = [
    rect(10, 70, 120, 60, GOLD_STONE, OUTLINE),
    battlements(10, 70, 120),
    archedOpening(56, 96, 26, 34, DARK_ROCK),
    goldTower(0, 40, 24, 90),
    goldTower(116, 40, 24, 90)
  ]
  if (level >= 2) parts.push(goldTower(40, 14, 22, 60), goldTower(80, 14, 22, 60))
  if (level >= 3) parts.push(goldTower(56, -20, 28, 50), lit(30, 80, 5, 18))
  return parts.join('')
}

function hall(height) {
  return [
    rect(10, 100 - height, 120, height, GOLD_STONE, OUTLINE),
    battlements(10, 100 - height, 120),
    lit(24, 112 - height, 5, 20),
    polygon(`50,100 90,100 100,${130 - height / 4} 40,${130 - height / 4}`, GOLD_SHADE, OUTLINE),
    goldTower(0, 90 - height, 20, height + 10),
    goldTower(124, 90 - height, 20, height + 10)
  ].join('')
}

function mageGuild(base, level) {
  const spires = Array.from({ length: level }, (_, index) => {
    const height = 40 + index * 22
    const x = 12 + (index % 3) * 22
    return [
      rect(x, base - height, 16, height, GOLD_STONE, OUTLINE),
      rect(x + 10, base - height, 6, height, GOLD_SHADE),
      polygon(
        `${x - 2},${base - height} ${x + 8},${base - height - 14} ${x + 18},${base - height}`,
        GOLD_SHADE,
        OUTLINE
      ),
      archedOpening(x + 5, base - height + 10, 6, 10, GLOW)
    ].join('')
  })
  return [rect(0, base - 30, 90, 30, GOLD_STONE, OUTLINE), ...spires].join('')
}

function warren(upgraded) {
  const huts = upgraded
    ? [
        [0, 70, 16],
        [30, 74, 18],
        [66, 66, 14],
        [96, 72, 16],
        [130, 70, 14],
        [20, 44, 12],
        [80, 40, 12]
      ]
    : [
        [0, 44, 16],
        [34, 48, 18],
        [70, 42, 14],
        [100, 46, 12]
      ]
  return huts.map(([x, y, size]) => mudHut(x, y, size)).join('')
}

function mushroomRings() {
  return [
    mushroom(10, 46, 10),
    mushroom(28, 40, 14),
    mushroom(48, 46, 9),
    mushroom(62, 42, 12)
  ].join('')
}

function harpyLoft(upgraded) {
  const nests = upgraded ? 4 : 3
  return [
    polygon('0,120 10,30 30,0 50,40 60,120', ROCK, OUTLINE),
    ...Array.from({ length: nests }, (_, index) =>
      ellipse(20 + (index % 2) * 22, 26 + index * 24, 14, 5, GOLD, OUTLINE)
    )
  ].join('')
}

function pillarOfEyes(height) {
  const eyes = Array.from({ length: Math.floor(height / 26) }, (_, index) =>
    ellipse(index % 2 ? 34 : 22, height - 20 - index * 26, 5, 3, '#f0e070')
  )
  return [
    `<path d="M14 ${height}C4 ${height * 0.6} 30 ${height * 0.4} 20 0h20c10 ${height * 0.4} -16 ${height * 0.6} 4 ${height}z" fill="${MOSS}" ${OUTLINE}/>`,
    ...eyes,
    mushroom(-6, height, 10),
    mushroom(64, height, 8)
  ].join('')
}

function chapel(upgraded) {
  const width = upgraded ? 130 : 110
  return [
    `<path d="M0 90V40a${width / 2} 44 0 0 1 ${width} 0V90z" fill="${ROCK_SHADE}" ${OUTLINE}/>`,
    `<path d="M14 90V46a${width / 2 - 14} 34 0 0 1 ${width - 28} 0V90z" fill="${MUSHROOM_CAP}"/>`,
    `<path d="M${width / 2 - 14} 90V62a14 14 0 0 1 28 0V90z" fill="${GLOW}"/>`,
    upgraded ? ellipse(width / 2, 12, 20, 6, GOLD, OUTLINE) : ''
  ].join('')
}

function labyrinth(upgraded) {
  const width = upgraded ? 120 : 90
  const top = upgraded ? 14 : 0
  return [
    rect(0, top + 20, width, 50, ROCK_SHADE, OUTLINE),
    battlements(0, top + 20, width, ROCK),
    ...Array.from({ length: Math.floor(width / 20) }, (_, index) =>
      rect(6 + index * 20, top + 30, 12, 4, DARK_ROCK)
    ),
    archedOpening(width / 2 - 10, top + 44, 20, 26, GLOW)
  ].join('')
}

function manticoreLair(upgraded) {
  return [
    `<path d="M0 80C10 20 50 0 80 4S150 30 150 80z" fill="${ROCK}" ${OUTLINE}/>`,
    `<path d="M40 80C44 40 70 30 90 34S112 60 112 80z" fill="${DARK_ROCK}"/>`,
    ...[20, 54, 94, 128].map((x) => ellipse(x, 78, 8, 3, BONE)),
    upgraded ? ellipse(76, 70, 10, 4, BONE) : ''
  ].join('')
}

function dragonCave(upgraded) {
  return [
    `<path d="M60 0C90 50 110 90 150 110L200 40C220 20 240 10 250 0z" fill="${upgraded ? '#3a1a18' : DRAGON_RED}" ${OUTLINE}/>`,
    ellipse(196, 62, 8, 5, '#f0e070'),
    ellipse(170, 66, 8, 5, '#f0e070'),
    ...[30, 70, 230].map((x) => ellipse(x, 90, 26, 10, GOLD, OUTLINE)),
    ...[24, 62, 100, 238].map((x) => rect(x, 64, 3, 14, '#f0d080'))
  ].join('')
}

function manaVortex() {
  return [
    ellipse(66, 14, 64, 10, 'none', 'stroke="#f4ecd0" stroke-width="3" opacity="0.9"'),
    ellipse(66, 14, 50, 6, 'none', 'stroke="#a0c8ff" stroke-width="2" opacity="0.8"'),
    ...[10, 40, 70, 100, 124].map((x) => ellipse(x, 12 + (x % 3), 2, 2, 'white'))
  ].join('')
}

function portalOfSummoning() {
  return [
    `<path d="M0 70V20a24 20 0 0 1 48 0V70z" fill="${DRAGON_RED}" ${OUTLINE}/>`,
    `<path d="M8 70V24a16 14 0 0 1 32 0V70z" fill="#3a0a1a"/>`,
    `<polyline points="24,22 18,38 28,44 20,62" fill="none" stroke="${PORTAL_PINK}" stroke-width="2.5"/>`
  ].join('')
}

function academy() {
  return [
    rect(0, 20, 90, 40, '#a8a090', OUTLINE),
    polygon('-4,20 45,0 94,20', GOLD_SHADE, OUTLINE),
    ...[10, 30, 50, 70].map((x) => rect(x, 24, 8, 34, '#d8d0b8', OUTLINE))
  ].join('')
}

function tavern() {
  return [
    rect(0, 20, 70, 34, WOOD, OUTLINE),
    polygon('-4,20 35,0 74,20', MUD_SHADE, OUTLINE),
    lit(10, 30, 3, 20)
  ].join('')
}

function blacksmith() {
  return [
    rect(0, 20, 60, 34, ROCK_SHADE, OUTLINE),
    rect(40, 0, 12, 22, ROCK, OUTLINE),
    archedOpening(10, 30, 22, 24, LAVA)
  ].join('')
}

function marketplace() {
  return [
    rect(0, 20, 76, 30, WOOD, OUTLINE),
    polygon('-4,20 38,4 80,20', GOLD_SHADE, OUTLINE),
    ...[10, 34, 58].map((x) => rect(x, 34, 10, 8, GOLD))
  ].join('')
}

function resourceSilo() {
  return [
    polygon('0,36 24,4 48,36', '#e8d040', OUTLINE),
    polygon('24,4 36,20 48,36 30,36', '#b8a020')
  ].join('')
}

const GUILD_BASE = 195

const BUILDING_ART = {
  VILLAGE_HALL: () => hall(50),
  TOWN_HALL: () => hall(66),
  CITY_HALL: () => hall(76),
  CAPITOL: () => hall(96),
  FORT: () => keep(1),
  CITADEL: () => keep(2),
  CASTLE: () => keep(3),
  TAVERN: tavern,
  BLACKSMITH: blacksmith,
  MARKETPLACE: marketplace,
  RESOURCE_SILO: resourceSilo,
  MAGE_GUILD_1: () => mageGuild(GUILD_BASE - 119, 1),
  MAGE_GUILD_2: () => mageGuild(GUILD_BASE - 97, 2),
  MAGE_GUILD_3: () => mageGuild(GUILD_BASE - 77, 3),
  MAGE_GUILD_4: () => mageGuild(GUILD_BASE - 61, 4),
  MAGE_GUILD_5: () => mageGuild(GUILD_BASE - 15, 5),
  MANA_VORTEX: manaVortex,
  PORTAL_OF_SUMMONING: portalOfSummoning,
  ACADEMY_OF_BATTLE_SCHOLARS: academy,
  MUSHROOM_RINGS: mushroomRings,
  WARREN: () => warren(false),
  UPG_WARREN: () => warren(true),
  HARPY_LOFT: () => harpyLoft(false),
  UPG_HARPY_LOFT: () => harpyLoft(true),
  PILLAR_OF_EYES: () => pillarOfEyes(60),
  UPG_PILLAR_OF_EYES: () => pillarOfEyes(112),
  CHAPEL_OF_STILLED_VOICES: () => chapel(false),
  UPG_CHAPEL_OF_STILLED_VOICES: () => chapel(true),
  LABYRINTH: () => labyrinth(false),
  UPG_LABYRINTH: () => labyrinth(true),
  MANTICORE_LAIR: () => manticoreLair(false),
  UPG_MANTICORE_LAIR: () => manticoreLair(true),
  DRAGON_CAVE: () => dragonCave(false),
  UPG_DRAGON_CAVE: () => dragonCave(true)
}

const STALACTITES = Array.from({ length: 24 }, (_, index) => [
  index * 36 - 10,
  -4,
  20 + ((index * 17) % 40)
])

const TORCHES = [
  [120, 230],
  [300, 240],
  [470, 230],
  [520, 300],
  [700, 260],
  [760, 120],
  [250, 150]
]

// A cave under a dark vault of rock: torchlit walls, cave mouths and a mud floor.
// It reaches past the 800x374 picture, as the Castle's does.
function backdrop() {
  return [
    `<defs><linearGradient id="dungeon-cavern" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1612"/><stop offset="0.5" stop-color="#4a4038"/><stop offset="1" stop-color="#2a2420"/></linearGradient></defs>`,
    rect(-800, -600, 2400, 1600, 'url(#dungeon-cavern)'),
    polygon('-800,-600 1600,-600 1600,20 600,40 400,10 200,30 -800,20', DARK_ROCK),
    stalactites(STALACTITES, DARK_ROCK),
    polygon('-800,200 60,150 200,190 260,170 360,210 1600,190 1600,260 -800,280', ROCK_SHADE),
    ellipse(80, 210, 34, 40, DARK_ROCK),
    ellipse(330, 240, 46, 30, DARK_ROCK),
    ellipse(620, 160, 50, 34, DARK_ROCK),
    polygon('-800,290 200,270 500,280 1600,270 1600,1000 -800,1000', '#3a2e24'),
    ...TORCHES.map(([x, y]) => ellipse(x, y, 4, 6, GLOW, 'opacity="0.9"')),
    ellipse(400, 360, 300, 20, LAVA, 'opacity="0.18"')
  ].join('')
}

function guildWindow() {
  return [
    rect(0, 0, 138, 198, '#2a2420'),
    polygon('0,0 138,0 138,24 90,34 50,20 0,30', DARK_ROCK),
    stalactites(
      [
        [20, 24, 26],
        [60, 26, 34],
        [104, 28, 22]
      ],
      DARK_ROCK
    ),
    ellipse(70, 110, 40, 30, DARK_ROCK),
    ellipse(30, 90, 4, 6, GLOW),
    ellipse(112, 100, 4, 6, GLOW),
    rect(0, 150, 138, 48, '#3a2e24'),
    mudHut(20, 176, 14),
    mudHut(84, 182, 12)
  ].join('')
}

export const DUNGEON_TOWN_ART = {
  backdropName: "Dungeon's underground cavern",
  backdrop,
  buildings: BUILDING_ART,
  guildWindow: { name: "View of Dungeon's cavern", art: guildWindow }
}
