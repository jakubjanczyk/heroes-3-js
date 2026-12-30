import { archedOpening, cloud, OUTLINE, polygon, rect, smoke } from './town-art-shapes.js'

const GRASS = '#5e8a46'
const GRASS_SHADE = '#45683a'
const MARBLE = '#e4e0ea'
const MARBLE_SHADE = '#b4aec4'
const CRYSTAL = '#b88ae8'
const CRYSTAL_SHADE = '#7a52b0'
const ROCK = '#7a6e66'
const ROCK_SHADE = '#544a44'
const OPENING = '#2a2238'
const AIR = '#cfe8f4'
const WATER = '#4a8ad0'
const FIRE = '#f08a2a'
const FLAME = '#ffd24a'
const EARTH = '#8a6a3e'
const GLOW = '#fff6b0'
const WOOD = '#6a4e30'
const LEAF = '#3e7a3a'
const BLOSSOM = '#f0a0c8'

function ellipse(cx, cy, rx, ry, fill, extra = '') {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
}

function crystal(x, y, height, fill = CRYSTAL) {
  const width = height * 0.35
  return [
    polygon(`${x},${y} ${x + width / 2},${y - height} ${x + width},${y}`, fill, OUTLINE),
    polygon(`${x + width / 2},${y - height} ${x + width},${y} ${x + width / 2},${y}`, CRYSTAL_SHADE)
  ].join('')
}

function floatingRock(x, y, width) {
  return [
    polygon(
      `${x},${y} ${x + width},${y} ${x + width * 0.7},${y + width * 0.5} ${x + width * 0.4},${y + width * 0.7}`,
      ROCK,
      OUTLINE
    ),
    rect(x, y - 3, width, 4, GRASS_SHADE)
  ].join('')
}

function altarBase(width, height) {
  return [
    polygon(
      `0,${height} ${width},${height} ${width - 8},${height - 14} 8,${height - 14}`,
      MARBLE_SHADE,
      OUTLINE
    ),
    rect(14, height - 40, width - 28, 26, MARBLE, OUTLINE),
    rect(8, height - 46, width - 16, 6, MARBLE_SHADE, OUTLINE)
  ].join('')
}

function altarOfAir(upgraded) {
  return [
    altarBase(70, 70),
    cloud(36, 14, upgraded ? 1 : 0.7),
    ...(upgraded ? [cloud(12, 4, 0.5), cloud(62, 2, 0.5)] : [])
  ].join('')
}

function altarOfWater(upgraded) {
  return [
    altarBase(80, 80),
    ellipse(40, 32, 30, 6, WATER, OUTLINE),
    polygon(`36,32 40,${upgraded ? -6 : 8} 44,32`, AIR, 'opacity="0.85"'),
    ...(upgraded ? [crystal(14, 34, 18, AIR), crystal(58, 34, 18, AIR)] : [])
  ].join('')
}

function flame(x, y, size) {
  return [
    polygon(`${x},${y} ${x + size / 2},${y - size * 1.6} ${x + size},${y}`, FIRE),
    polygon(`${x + size * 0.25},${y} ${x + size / 2},${y - size} ${x + size * 0.75},${y}`, FLAME)
  ].join('')
}

function altarOfFire(upgraded) {
  return [
    altarBase(80, 80),
    flame(22, 34, upgraded ? 36 : 26),
    ...(upgraded ? [flame(6, 34, 14), flame(62, 34, 14)] : [])
  ].join('')
}

function altarOfEarth(upgraded) {
  return [
    polygon('0,80 90,80 80,40 60,30 30,34 10,46', ROCK, OUTLINE),
    polygon('60,30 80,40 90,80 64,80', ROCK_SHADE),
    rect(28, 48, 34, 20, EARTH, OUTLINE),
    crystal(20, 40, upgraded ? 30 : 20),
    crystal(56, 34, upgraded ? 36 : 24),
    ...(upgraded ? [ellipse(45, 74, 30, 4, FIRE, 'opacity="0.8"')] : [])
  ].join('')
}

function altarOfThought(upgraded) {
  const scale = upgraded ? 1.25 : 1
  return [
    `<g transform="scale(${scale})">`,
    altarBase(80, 70),
    crystal(28, 24, 40),
    ellipse(40, 4, 16, 6, CRYSTAL, 'opacity="0.5"'),
    '</g>'
  ].join('')
}

function pyre(upgraded) {
  const height = upgraded ? 150 : 130
  return [
    polygon(`20,${height} 30,40 60,20 80,40 96,${height}`, ROCK, OUTLINE),
    polygon(`60,20 80,40 96,${height} 70,${height}`, ROCK_SHADE),
    rect(28, 30, 56, 10, WOOD, OUTLINE),
    flame(34, 32, upgraded ? 44 : 34)
  ].join('')
}

function magicLantern(upgraded) {
  const height = upgraded ? 90 : 70
  return [
    rect(28, 100 - height, 6, height, ROCK_SHADE, OUTLINE),
    ellipse(31, 100 - height, upgraded ? 14 : 10, upgraded ? 18 : 14, GLOW, OUTLINE),
    ellipse(31, 100 - height, upgraded ? 26 : 18, upgraded ? 30 : 22, GLOW, 'opacity="0.35"')
  ].join('')
}

function gardenOfLife() {
  return [
    ...[0, 46, 80].map((x) => ellipse(x + 10, 92, 16, 12, LEAF, OUTLINE)),
    ...[4, 16, 50, 84, 94].map((x, index) => ellipse(x, 86 + (index % 2) * 6, 3, 3, BLOSSOM))
  ].join('')
}

function magicUniversity() {
  return [
    rect(20, 40, 100, 50, MARBLE, OUTLINE),
    `<path d="M40 40a30 30 0 0 1 60 0z" fill="${CRYSTAL}" ${OUTLINE}/>`,
    ...[AIR, WATER, FIRE, EARTH].map((colour, index) => {
      const x = index < 2 ? index * 18 : 104 + (index - 2) * 18
      return [
        rect(x, 20, 14, 70, MARBLE_SHADE, OUTLINE),
        polygon(`${x - 2},20 ${x + 7},2 ${x + 16},20`, colour, OUTLINE)
      ].join('')
    }),
    archedOpening(58, 62, 24, 28, OPENING)
  ].join('')
}

function mageGuild(level) {
  const storeyHeight = 26
  const top = 150 - level * storeyHeight
  return [
    ...Array.from({ length: level }, (_, index) =>
      rect(
        10 + index * 2,
        150 - (index + 1) * storeyHeight,
        40 - index * 4,
        storeyHeight,
        MARBLE,
        OUTLINE
      )
    ),
    crystal(18, top, 40),
    archedOpening(22, 128, 16, 22, OPENING)
  ].join('')
}

function spire(x, y, height) {
  return [rect(x, y - height, 16, height, MARBLE, OUTLINE), crystal(x, y - height, 30)].join('')
}

function palace(level) {
  return [
    rect(10, 90, 120, 60, MARBLE, OUTLINE),
    rect(100, 90, 30, 60, MARBLE_SHADE),
    archedOpening(56, 110, 28, 40, OPENING),
    spire(62, 90, 40),
    ...(level >= 2 ? [spire(14, 90, 26), spire(110, 90, 26)] : []),
    ...(level >= 3 ? [spire(36, 90, 54), spire(88, 90, 54)] : [])
  ].join('')
}

function domedHall(width, height) {
  const base = Math.max(110, height)
  return [
    rect(0, base - height * 0.55, width, height * 0.55, MARBLE, OUTLINE),
    rect(width * 0.75, base - height * 0.55, width * 0.25, height * 0.55, MARBLE_SHADE),
    `<path d="M${width * 0.15} ${base - height * 0.55}a${width * 0.35} ${height * 0.45} 0 0 1 ${width * 0.7} 0z" fill="${CRYSTAL}" ${OUTLINE}/>`,
    archedOpening(width / 2 - 12, base - 30, 24, 30, OPENING)
  ].join('')
}

function tavern() {
  return [
    rect(0, 30, 70, 40, MARBLE, OUTLINE),
    polygon('-4,30 35,6 74,30', CRYSTAL_SHADE, OUTLINE),
    archedOpening(26, 44, 18, 26, OPENING),
    rect(72, 34, 14, 10, WOOD, OUTLINE)
  ].join('')
}

function marketplace() {
  return [
    ...[0, 44].map((x) =>
      [
        rect(x + 4, 20, 4, 30, WOOD),
        rect(x + 32, 20, 4, 30, WOOD),
        polygon(`${x},22 ${x + 20},6 ${x + 40},22`, CRYSTAL, OUTLINE)
      ].join('')
    ),
    rect(10, 38, 70, 10, EARTH, OUTLINE)
  ].join('')
}

function resourceSilo() {
  return [
    rect(0, 20, 50, 40, MARBLE_SHADE, OUTLINE),
    ...[6, 20, 34].map((x) => ellipse(x + 5, 14, 6, 9, '#c0c4cc', OUTLINE))
  ].join('')
}

function blacksmith() {
  return [
    rect(0, 20, 60, 36, ROCK, OUTLINE),
    polygon('-4,20 30,4 64,20', ROCK_SHADE, OUTLINE),
    archedOpening(10, 30, 22, 26, FIRE),
    smoke(44, 0)
  ].join('')
}

function shipyard() {
  return [
    ellipse(50, 50, 62, 12, WATER),
    rect(0, 34, 84, 6, MARBLE, OUTLINE),
    ...[6, 40, 74].map((x) => rect(x, 40, 5, 14, MARBLE_SHADE)),
    `<path d="M22 32 Q46 44 72 32 L68 22 H26 Z" fill="${WOOD}" ${OUTLINE}/>`,
    crystal(0, 34, 26),
    crystal(78, 34, 20)
  ].join('')
}

const BUILDING_ART = {
  VILLAGE_HALL: () => domedHall(100, 70),
  TOWN_HALL: () => domedHall(120, 100),
  CITY_HALL: () => domedHall(140, 140),
  CAPITOL: () => domedHall(170, 190),
  FORT: () => palace(1),
  CITADEL: () => palace(2),
  CASTLE: () => palace(3),
  TAVERN: tavern,
  MARKETPLACE: marketplace,
  RESOURCE_SILO: resourceSilo,
  BLACKSMITH: blacksmith,
  SHIPYARD: shipyard,
  MAGE_GUILD_1: () => mageGuild(1),
  MAGE_GUILD_2: () => mageGuild(2),
  MAGE_GUILD_3: () => mageGuild(3),
  MAGE_GUILD_4: () => mageGuild(4),
  MAGE_GUILD_5: () => mageGuild(5),
  MAGIC_UNIVERSITY: magicUniversity,
  GARDEN_OF_LIFE: gardenOfLife,
  MAGIC_LANTERN: () => magicLantern(false),
  UPG_MAGIC_LANTERN: () => magicLantern(true),
  ALTAR_OF_AIR: () => altarOfAir(false),
  UPG_ALTAR_OF_AIR: () => altarOfAir(true),
  ALTAR_OF_WATER: () => altarOfWater(false),
  UPG_ALTAR_OF_WATER: () => altarOfWater(true),
  ALTAR_OF_FIRE: () => altarOfFire(false),
  UPG_ALTAR_OF_FIRE: () => altarOfFire(true),
  ALTAR_OF_EARTH: () => altarOfEarth(false),
  UPG_ALTAR_OF_EARTH: () => altarOfEarth(true),
  ALTAR_OF_THOUGHT: () => altarOfThought(false),
  UPG_ALTAR_OF_THOUGHT: () => altarOfThought(true),
  PYRE: () => pyre(false),
  UPG_PYRE: () => pyre(true)
}

function crystalHouse(x, y, width) {
  return [
    rect(x, y, width, width * 0.6, MARBLE_SHADE, OUTLINE),
    polygon(
      `${x - 2},${y} ${x + width / 2},${y - width * 0.5} ${x + width + 2},${y}`,
      CRYSTAL,
      OUTLINE
    )
  ].join('')
}

function houseGroup(houses) {
  return houses.map(([x, y, width]) => crystalHouse(x, y, width)).join('')
}

const HOUSES = [
  {
    hallsShowingThem: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'],
    x: 232,
    y: 205,
    art: () =>
      houseGroup([
        [4, 30, 22],
        [32, 36, 18]
      ])
  },
  {
    hallsShowingThem: ['CITY_HALL', 'CAPITOL'],
    x: 516,
    y: 223,
    art: () =>
      houseGroup([
        [4, 24, 20],
        [30, 30, 22]
      ])
  },
  {
    hallsShowingThem: ['CAPITOL'],
    x: 0,
    y: 252,
    art: () =>
      houseGroup([
        [180, 60, 22],
        [210, 66, 18]
      ])
  }
]

const FLOATING_ROCKS = [
  [150, 20, 40],
  [470, -10, 54],
  [560, 60, 30],
  [760, 10, 44]
]

const GROUND_CRYSTALS = [
  [20, 330, 30],
  [300, 360, 24],
  [620, 340, 34],
  [770, 320, 26]
]

// A grassy plain under a purple twilight, with rocks floating in the sky; it reaches past the
// 800x374 picture, as the Castle's does.
function backdrop() {
  return [
    `<defs><linearGradient id="conflux-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a6a"/><stop offset="0.7" stop-color="#7a5ab0"/><stop offset="1" stop-color="#f0c8a0"/></linearGradient></defs>`,
    rect(-800, -600, 2400, 1600, 'url(#conflux-sky)'),
    ...FLOATING_ROCKS.map(([x, y, width]) => floatingRock(x, y, width)),
    polygon('-800,220 -800,170 60,160 240,140 420,170 600,150 1600,170 1600,220', '#6a5a8a'),
    polygon('-800,1000 -800,210 200,200 500,220 1600,205 1600,1000', GRASS),
    polygon('-800,1000 -800,320 300,300 600,330 1600,310 1600,1000', GRASS_SHADE),
    polygon('0,240 6,180 14,240', WATER, 'opacity="0.8"'),
    ...GROUND_CRYSTALS.map(([x, y, height]) => crystal(x, y, height))
  ].join('')
}

function guildWindow() {
  return [
    rect(0, 0, 138, 198, '#5a3e90'),
    floatingRock(20, 30, 30),
    floatingRock(90, 50, 24),
    rect(0, 120, 138, 78, GRASS),
    crystal(20, 160, 26),
    crystal(100, 170, 30)
  ].join('')
}

export const CONFLUX_TOWN_ART = {
  backdropName: "Conflux's elemental plain",
  backdrop,
  buildings: BUILDING_ART,
  houses: HOUSES,
  guildWindow: { name: "View of Conflux's elemental plain", art: guildWindow }
}
