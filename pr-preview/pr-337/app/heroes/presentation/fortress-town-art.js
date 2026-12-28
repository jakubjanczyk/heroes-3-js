import { archedOpening, OUTLINE, polygon, rect, smoke } from './town-art-shapes.js'

const MUD = '#5e5236'
const MUD_SHADE = '#433a26'
const WATER = '#3e5a48'
const DARK_WATER = '#2a3e32'
const MOSS = '#5a7040'
const MOSS_SHADE = '#3e5230'
const REED = '#a89a5a'
const REED_SHADE = '#7e7040'
const WOOD = '#6a4e30'
const WOOD_SHADE = '#4a3420'
const STONE = '#7e8270'
const STONE_SHADE = '#565a4a'
const OPENING = '#1e1a14'
const FIRE = '#f08a2a'
const BLOOD = '#8a1e1a'
const IRON = '#4a4a4e'
const TREE = '#2e2a1e'

function ellipse(cx, cy, rx, ry, fill, extra = '') {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
}

function stilts(x, y, width, height) {
  return [0, width / 2 - 2, width - 4]
    .map((offset) => rect(x + offset, y, 4, height, WOOD_SHADE))
    .join('')
}

function stiltHut(x, y, size) {
  return [
    stilts(x + 2, y, size * 2 - 4, size * 0.6),
    rect(x, y - size * 0.8, size * 2, size * 0.8, MUD, OUTLINE),
    polygon(
      `${x - 4},${y - size * 0.8} ${x + size},${y - size * 1.7} ${x + size * 2 + 4},${y - size * 0.8}`,
      REED,
      OUTLINE
    ),
    polygon(
      `${x + size},${y - size * 1.7} ${x + size * 2 + 4},${y - size * 0.8} ${x + size * 1.3},${y - size * 0.8}`,
      REED_SHADE
    ),
    archedOpening(x + size * 0.7, y - size * 0.6, size * 0.6, size * 0.6, OPENING)
  ].join('')
}

function stiltHall(width, height) {
  const base = Math.max(100, height)
  return [
    stilts(4, base, width - 8, 20),
    stilts(width / 2 - 20, base, 40, 20),
    rect(0, base - height * 0.45, width, height * 0.45, MUD, OUTLINE),
    rect(width * 0.7, base - height * 0.45, width * 0.3, height * 0.45, MUD_SHADE),
    polygon(
      `-8,${base - height * 0.45} ${width / 2},${base - height} ${width + 8},${base - height * 0.45}`,
      REED,
      OUTLINE
    ),
    archedOpening(width / 2 - 12, base - 28, 24, 28, OPENING)
  ].join('')
}

function gnollHuts(upgraded) {
  const huts = upgraded
    ? [
        [0, 110, 16],
        [44, 114, 18],
        [92, 110, 14],
        [20, 70, 14],
        [70, 66, 14]
      ]
    : [
        [0, 50, 14],
        [40, 54, 16],
        [82, 50, 12]
      ]
  return huts.map(([x, y, size]) => stiltHut(x, y, size)).join('')
}

function captainsQuarters() {
  return [
    stiltHut(10, 90, 26),
    rect(34, 10, 3, 34, WOOD),
    polygon('37,10 56,16 37,22', BLOOD)
  ].join('')
}

function lizardDen(upgraded) {
  const width = upgraded ? 120 : 90
  const height = upgraded ? 70 : 50
  const left = upgraded ? 0 : 16
  return [
    ellipse(left + width / 2, 90, width / 2, height, MUD, OUTLINE),
    ellipse(left + width * 0.7, 90, width * 0.25, height * 0.8, MUD_SHADE),
    `<path d="M${left + width / 2 - 16} 90v-14a16 14 0 0 1 32 0v14z" fill="${OPENING}"/>`,
    rect(left - 6, 86, width + 12, 6, MOSS_SHADE)
  ].join('')
}

function deadTree(x, height) {
  return [
    polygon(`${x},${height} ${x + 6},0 ${x + 12},${height}`, TREE),
    `<path d="M${x + 6} ${height * 0.3}l-20 -14M${x + 6} ${height * 0.5}l22 -16" stroke="${TREE}" stroke-width="4" fill="none"/>`
  ].join('')
}

function serpentFlyHive(upgraded) {
  const size = upgraded ? 1.6 : 1
  const left = upgraded ? 50 : 20
  return [
    deadTree(left + 30, upgraded ? 190 : 120),
    ellipse(left + 36, 40 * size, 18 * size, 26 * size, '#c8b890', OUTLINE),
    ...[0, 1, 2].map((index) =>
      rect(left + 36 - 14 * size, (26 + index * 12) * size, 28 * size, 2, '#9a8a60')
    ),
    archedOpening(left + 30, 52 * size, 12, 10, OPENING)
  ].join('')
}

function basiliskPit(upgraded) {
  const width = upgraded ? 170 : 130
  const top = upgraded ? 0 : 30
  return [
    polygon(
      `0,80 10,${top + 20} ${width * 0.4},${top} ${width},${top + 24} ${width},80`,
      STONE,
      OUTLINE
    ),
    ellipse(width / 2, top + 44, width * 0.32, 14, OPENING),
    polygon(
      `${width * 0.7},${top + 10} ${width},${top + 24} ${width},80 ${width * 0.74},80`,
      STONE_SHADE
    )
  ].join('')
}

function gorgonLair(upgraded) {
  const top = upgraded ? 0 : 58
  return [
    polygon(`0,170 0,${top + 20} 30,${top} 90,${top + 10} 110,170`, STONE, OUTLINE),
    polygon(`80,${top + 8} 90,${top + 10} 110,170 84,170`, STONE_SHADE),
    rect(-4, top + 18, 112, 6, MOSS),
    archedOpening(34, 124, 40, 46, OPENING)
  ].join('')
}

function wyvernNest(upgraded) {
  const nest = upgraded ? 60 : 44
  return [
    polygon('0,200 0,60 40,30 90,40 120,110 130,200', STONE_SHADE, OUTLINE),
    polygon('90,40 120,110 130,200 96,200', '#44483a'),
    ellipse(60, 40, nest, 14, WOOD, OUTLINE),
    ellipse(60, 34, nest * 0.7, 6, WOOD_SHADE),
    upgraded ? polygon('40,30 60,6 80,30', '#4a7a5a', OUTLINE) : ''
  ].join('')
}

function hydraPond(upgraded) {
  const width = upgraded ? 210 : 170
  const top = upgraded ? 0 : 28
  return [
    ellipse(width / 2, top + 60, width / 2, 26, DARK_WATER, OUTLINE),
    rect(20, top + 10, 16, 50, STONE, OUTLINE),
    rect(width - 40, top + 20, 16, 40, STONE, OUTLINE),
    ...(upgraded ? [80, 100, 120] : [90, 110]).map(
      (x) =>
        `<path d="M${x} ${top + 64}q-10 -30 6 -46" stroke="#4a7048" stroke-width="7" fill="none" stroke-linecap="round"/>`
    )
  ].join('')
}

function cageOfWarlords() {
  return [
    rect(40, 30, 6, 130, WOOD, OUTLINE),
    rect(10, 30, 66, 6, WOOD_SHADE),
    ...[16, 26, 36, 46, 56].map((x) => rect(x, 46, 2, 50, IRON)),
    rect(12, 44, 50, 4, IRON),
    rect(12, 94, 50, 4, IRON)
  ].join('')
}

function glyphsOfFear() {
  return [10, 40, 70]
    .map((x, index) =>
      [
        polygon(
          `${x},60 ${x + 4},${10 + index * 6} ${x + 20},${4 + index * 6} ${x + 24},60`,
          STONE,
          OUTLINE
        ),
        `<path d="M${x + 8} ${24 + index * 6}l8 8m0 -8l-8 8" stroke="${BLOOD}" stroke-width="2"/>`
      ].join('')
    )
    .join('')
}

function bloodObelisk() {
  return [
    polygon('20,120 28,10 36,0 44,10 52,120', STONE_SHADE, OUTLINE),
    polygon('30,40 36,30 42,40 44,90 28,90', BLOOD, 'opacity="0.8"')
  ].join('')
}

function mageGuild(level) {
  const height = 50 + level * 34
  const top = 200 - height
  return [
    polygon(`0,200 8,${top} 50,${top} 58,200`, MUD, OUTLINE),
    polygon(`36,${top} 50,${top} 58,200 42,200`, MUD_SHADE),
    ...Array.from({ length: level }, (_, index) =>
      rect(2, top + 28 + index * 34, 54, 4, REED_SHADE)
    ),
    ...Array.from({ length: level }, (_, index) =>
      archedOpening(22, top + 8 + index * 34, 10, 14, '#70c0a0')
    ),
    polygon(`-2,${top} 29,${top - 30} 60,${top}`, REED, OUTLINE)
  ].join('')
}

function fortress(level) {
  const parts = [
    rect(10, 60, 150, 70, STONE, OUTLINE),
    rect(110, 60, 50, 70, STONE_SHADE),
    rect(6, 56, 158, 8, MOSS),
    archedOpening(66, 90, 34, 40, OPENING)
  ]
  if (level >= 2) {
    parts.push(
      rect(18, 24, 30, 50, STONE, OUTLINE),
      rect(122, 24, 30, 50, STONE, OUTLINE),
      polygon('14,24 33,4 52,24', REED_SHADE, OUTLINE),
      polygon('118,24 137,4 156,24', REED_SHADE, OUTLINE)
    )
  }
  if (level >= 3) {
    parts.push(
      rect(68, 0, 34, 70, STONE, OUTLINE),
      polygon('62,0 85,-28 108,0', REED_SHADE, OUTLINE)
    )
  }
  return parts.join('')
}

function tavern() {
  return [
    stilts(8, 60, 64, 14),
    rect(0, 24, 80, 36, WOOD, OUTLINE),
    polygon('-6,24 40,0 86,24', REED, OUTLINE),
    archedOpening(32, 32, 16, 28, FIRE),
    smoke(66, -4)
  ].join('')
}

function marketplace() {
  return [
    ...[0, 40, 80].map((x) =>
      [
        rect(x + 2, 10, 3, 30, WOOD),
        rect(x + 31, 10, 3, 30, WOOD),
        polygon(`${x - 2},12 ${x + 18},0 ${x + 38},12`, REED, OUTLINE)
      ].join('')
    ),
    ...[10, 50, 90].map((x) => ellipse(x + 8, 36, 8, 4, MOSS))
  ].join('')
}

function resourceSilo() {
  return [
    ...[0, 12, 24].map((y, index) => rect(index * 6, 40 - y, 50 - index * 12, 10, WOOD, OUTLINE)),
    polygon('50,50 66,30 82,50', STONE, OUTLINE)
  ].join('')
}

function blacksmith() {
  return [
    rect(0, 20, 60, 36, MUD, OUTLINE),
    polygon('-4,20 30,4 64,20', REED_SHADE, OUTLINE),
    archedOpening(10, 30, 22, 26, FIRE),
    smoke(44, 0)
  ].join('')
}

function shipyard() {
  return [
    ellipse(66, 44, 78, 14, DARK_WATER),
    rect(0, 26, 90, 6, WOOD, OUTLINE),
    ...[6, 32, 58, 82].map((x) => rect(x, 32, 4, 18, WOOD_SHADE)),
    stiltHut(4, 24, 14),
    `<path d="M46 24 Q70 36 96 24 L92 15 H50 Z" fill="${WOOD}" ${OUTLINE}/>`,
    `<path d="M58 16v12M70 16v14M82 16v12" stroke="${WOOD_SHADE}" stroke-width="1.5"/>`
  ].join('')
}

const BUILDING_ART = {
  VILLAGE_HALL: () => stiltHall(100, 70),
  TOWN_HALL: () => stiltHall(120, 100),
  CITY_HALL: () => stiltHall(140, 140),
  CAPITOL: () => stiltHall(170, 190),
  FORT: () => fortress(1),
  CITADEL: () => fortress(2),
  CASTLE: () => fortress(3),
  TAVERN: tavern,
  MARKETPLACE: marketplace,
  RESOURCE_SILO: resourceSilo,
  BLACKSMITH: blacksmith,
  SHIPYARD: shipyard,
  MAGE_GUILD_1: () => mageGuild(1),
  MAGE_GUILD_2: () => mageGuild(2),
  MAGE_GUILD_3: () => mageGuild(3),
  CAGE_OF_WARLORDS: cageOfWarlords,
  GLYPHS_OF_FEAR: glyphsOfFear,
  BLOOD_OBELISK: bloodObelisk,
  GNOLL_HUT: () => gnollHuts(false),
  UPG_GNOLL_HUT: () => gnollHuts(true),
  CAPTAINS_QUARTERS: captainsQuarters,
  LIZARD_DEN: () => lizardDen(false),
  UPG_LIZARD_DEN: () => lizardDen(true),
  SERPENT_FLY_HIVE: () => serpentFlyHive(false),
  UPG_SERPENT_FLY_HIVE: () => serpentFlyHive(true),
  BASILISK_PIT: () => basiliskPit(false),
  UPG_BASILISK_PIT: () => basiliskPit(true),
  GORGON_LAIR: () => gorgonLair(false),
  UPG_GORGON_LAIR: () => gorgonLair(true),
  WYVERN_NEST: () => wyvernNest(false),
  UPG_WYVERN_NEST: () => wyvernNest(true),
  HYDRA_POND: () => hydraPond(false),
  UPG_HYDRA_POND: () => hydraPond(true)
}

const TREES = [-60, 120, 290, 520, 760, 880]

// A murky swamp under a hazy sky; it reaches past the 800x374 picture, as the Castle's does.
function backdrop() {
  return [
    `<defs><linearGradient id="fortress-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a9a80"/><stop offset="1" stop-color="#c8ccaa"/></linearGradient></defs>`,
    rect(-800, -600, 2400, 1600, 'url(#fortress-sky)'),
    polygon('-800,200 -800,90 100,100 260,60 420,40 560,70 700,90 1600,80 1600,200', MOSS_SHADE),
    ...TREES.map((x) => deadTree(x, 220)),
    polygon('-800,1000 -800,230 200,220 500,240 1600,225 1600,1000', MUD),
    ellipse(260, 300, 220, 30, WATER, 'opacity="0.85"'),
    ellipse(620, 340, 200, 26, WATER, 'opacity="0.85"'),
    ...[60, 330, 470, 760].map((x) =>
      polygon(`${x},300 ${x + 4},260 ${x + 8},300 ${x + 12},270 ${x + 16},300`, REED_SHADE)
    )
  ].join('')
}

function guildWindow() {
  return [
    rect(0, 0, 138, 198, '#b8c0a0'),
    polygon('0,130 0,80 40,60 90,70 138,60 138,130', MOSS_SHADE),
    deadTree(20, 130),
    deadTree(100, 120),
    rect(0, 130, 138, 68, MUD),
    ellipse(70, 166, 56, 12, WATER),
    stiltHut(84, 150, 12)
  ].join('')
}

export const FORTRESS_TOWN_ART = {
  backdropName: "Fortress's swamp",
  backdrop,
  buildings: BUILDING_ART,
  guildWindow: { name: "View of Fortress's swamp", art: guildWindow }
}
