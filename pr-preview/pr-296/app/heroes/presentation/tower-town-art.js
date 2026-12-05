// Stand-ins for the Tower town picture until it has sprites, drawn as the Castle's and Rampart's
// are: an 800x374 background and an SVG drawing per building in its own frame. Laid out after the
// game's Tower: snowy peaks over a lake; its buildings pale stone, blue and gold, domes and spires.

import { archedOpening, cloud, OUTLINE, polygon, rect, smoke } from './town-art-shapes.js'

const MARBLE = '#e8e6e0'
const MARBLE_SHADE = '#b9b6ae'
const STONE = '#a7a49c'
const STONE_SHADE = '#77746d'
const BLUE_ROOF = '#3d64a8'
const BLUE_ROOF_SHADE = '#2a4678'
const GOLD = '#e2b640'
const GOLD_SHADE = '#a8822a'
const SNOW = '#f4f6f8'
const SNOW_SHADE = '#cdd6e0'
const ROCK = '#8a8884'
const ROCK_SHADE = '#5e5c59'
const WATER = '#4f86c0'
const WATER_LIGHT = '#8fb8e0'
const GLASS = '#9fd0f0'
const COPPER = '#9a5a30'
const HOUSE_ROOF = '#2f5a3a'

function ellipse(cx, cy, rx, ry, fill, extra = '') {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
}

function spire(x, y, width, height, fill = BLUE_ROOF) {
  return [
    polygon(`${x},${y + height} ${x + width / 2},${y} ${x + width},${y + height}`, fill, OUTLINE),
    polygon(
      `${x + width / 2},${y} ${x + width},${y + height} ${x + width * 0.62},${y + height}`,
      BLUE_ROOF_SHADE
    ),
    `<circle cx="${x + width / 2}" cy="${y - 2}" r="2" fill="${GOLD}"/>`
  ].join('')
}

function dome(cx, y, radius, fill = GOLD) {
  return [
    `<path d="M${cx - radius} ${y}a${radius} ${radius} 0 0 1 ${radius * 2} 0z" fill="${fill}" ${OUTLINE}/>`,
    `<path d="M${cx} ${y - radius}a${radius} ${radius} 0 0 1 ${radius} ${radius}h-${radius * 0.4}z" fill="${GOLD_SHADE}" opacity="0.5"/>`,
    `<line x1="${cx}" y1="${y - radius}" x2="${cx}" y2="${y - radius - 6}" stroke="${GOLD_SHADE}" stroke-width="1.5"/>`
  ].join('')
}

function windowRow(x, y, count, gap, fill = GLASS) {
  return Array.from({ length: count }, (_, index) =>
    archedOpening(x + index * gap, y, 6, 10, fill)
  ).join('')
}

function marbleTower(x, y, width, height) {
  return [
    rect(x, y, width, height, MARBLE, OUTLINE),
    rect(x + width * 0.65, y, width * 0.35, height, MARBLE_SHADE),
    windowRow(x + width / 2 - 3, y + 8, 1, 0)
  ].join('')
}

function snowCap(x, y, width) {
  return `<path d="M${x} ${y}q${width / 4} -4 ${width / 2} 0t${width / 2} 0v3h-${width}z" fill="${SNOW}"/>`
}

function hall(width, height, storeys, bottom = 290) {
  const top = bottom - height
  return [
    rect(10, top + 30, width, height - 30, MARBLE, OUTLINE),
    rect(10 + width * 0.7, top + 30, width * 0.3, height - 30, MARBLE_SHADE),
    polygon(`2,${top + 32} ${10 + width / 2},${top} ${18 + width},${top + 32}`, GOLD, OUTLINE),
    snowCap(10, top + 30, width),
    Array.from({ length: storeys }, (_, index) =>
      windowRow(22, top + 44 + index * 26, Math.floor(width / 22), 22)
    ).join(''),
    archedOpening(10 + width / 2 - 10, top + height - 26, 20, 26)
  ].join('')
}

const villageHall = () => hall(90, 100, 1, 115)
const townHall = () => hall(110, 130, 2)
const cityHall = () =>
  [hall(140, 190, 4), marbleTower(4, 70, 24, 220), spire(0, 34, 32, 38)].join('')
const capitol = () =>
  [cityHall(), marbleTower(150, 60, 26, 230), spire(146, 18, 34, 44), dome(80, 96, 22)].join('')

function keep(level) {
  const towers =
    level >= 2
      ? [
          marbleTower(10, 60, 30, 110),
          spire(6, 20, 38, 42),
          marbleTower(160, 60, 30, 110),
          spire(156, 20, 38, 42)
        ]
      : []
  const crown = level >= 3 ? [marbleTower(85, 10, 30, 70), spire(80, -40, 40, 52)] : []
  return [
    rect(20, 100, 160, 70, STONE, OUTLINE),
    rect(130, 100, 50, 70, STONE_SHADE),
    Array.from({ length: 8 }, (_, index) => rect(20 + index * 20, 92, 10, 8, STONE, OUTLINE)).join(
      ''
    ),
    rect(60, 60, 80, 70, MARBLE, OUTLINE),
    spire(56, 20, 88, 42),
    archedOpening(88, 136, 24, 34),
    ...towers,
    ...crown
  ].join('')
}

const tavern = () =>
  [
    rect(10, 30, 80, 50, MARBLE, OUTLINE),
    polygon('4,32 50,4 96,32', BLUE_ROOF, OUTLINE),
    snowCap(10, 30, 80),
    windowRow(18, 44, 3, 24, '#f2c86a'),
    archedOpening(44, 58, 14, 22),
    rect(66, 20, 8, 12, STONE, OUTLINE),
    smoke(70, 14)
  ].join('')

const blacksmith = () =>
  [
    rect(8, 28, 76, 46, STONE, OUTLINE),
    polygon('2,30 46,6 90,30', STONE_SHADE, OUTLINE),
    archedOpening(30, 44, 26, 30, '#d8642a'),
    rect(70, 2, 10, 26, ROCK, OUTLINE),
    smoke(74, -4)
  ].join('')

const marketplace = () =>
  [
    ...[0, 44, 88].map((x) =>
      [
        rect(x + 6, 30, 36, 34, MARBLE, OUTLINE),
        polygon(`${x},32 ${x + 24},12 ${x + 48},32`, x === 44 ? GOLD : BLUE_ROOF, OUTLINE)
      ].join('')
    ),
    ellipse(30, 66, 8, 4, GOLD),
    ellipse(110, 66, 8, 4, '#c04040')
  ].join('')

const resourceSilo = () =>
  [
    rect(4, 30, 30, 60, MARBLE, OUTLINE),
    dome(19, 30, 15, BLUE_ROOF),
    ellipse(19, 60, 7, 9, '#c04aa8', OUTLINE)
  ].join('')

function mageGuild(level) {
  const height = 120 + (level - 1) * 17
  const storeys = Array.from({ length: level }, (_, index) =>
    [
      rect(6, height - 30 - index * 17, 40, 2, GOLD),
      windowRow(23, height - 24 - index * 17, 1, 0, '#b88ff0')
    ].join('')
  ).join('')
  return [
    marbleTower(8, 30, 36, height - 30),
    storeys,
    spire(2, 0, 48, 34),
    `<circle cx="26" cy="-6" r="4" fill="#b88ff0" ${OUTLINE}/>`
  ].join('')
}

const lookoutTower = () =>
  [
    marbleTower(10, 30, 16, 110),
    rect(0, 22, 36, 8, STONE, OUTLINE),
    spire(4, -6, 28, 28),
    `<path d="M2 22 v-8 M34 22 v-8" stroke="${STONE_SHADE}" stroke-width="2"/>`
  ].join('')

const library = () =>
  [
    rect(10, 40, 80, 56, MARBLE, OUTLINE),
    Array.from({ length: 5 }, (_, index) => rect(16 + index * 16, 44, 5, 52, MARBLE_SHADE)).join(
      ''
    ),
    polygon('4,42 50,26 96,42', MARBLE, OUTLINE),
    dome(50, 26, 20),
    ...['#a83a3a', '#3a6aa8', '#3a8a4a'].map((color, index) =>
      rect(38 + index * 8, 76, 6, 20, color, OUTLINE)
    )
  ].join('')

const wallOfKnowledge = () =>
  [
    rect(4, 10, 86, 40, STONE, OUTLINE),
    rect(4, 4, 86, 6, MARBLE, OUTLINE),
    `<path d="M14 20h12M32 20h20M58 20h22M14 30h30M50 30h10M66 30h14M14 40h18M38 40h24" stroke="${GOLD}" stroke-width="2"/>`
  ].join('')

function rockyLedge(width, top) {
  return [
    `<path d="M0 ${top + 70}L6 ${top + 10}L${width * 0.4} ${top}L${width} ${top + 14}L${width} ${top + 70}Z" fill="${ROCK}" ${OUTLINE}/>`,
    snowCap(6, top + 6, width - 10)
  ].join('')
}

function gargoyle(x, y) {
  return `<path d="M${x} ${y}l-10 -8 4 10 -6 0 12 6 12 -6 -6 0 4 -10z" fill="${STONE_SHADE}" ${OUTLINE}/><circle cx="${x}" cy="${y - 2}" r="3" fill="${STONE_SHADE}"/>`
}

function parapet(upgraded) {
  const top = upgraded ? 0 : 18
  return [
    rockyLedge(90, top + 20),
    rect(14, top + 4, 70, 20, STONE, OUTLINE),
    Array.from({ length: 5 }, (_, index) =>
      rect(14 + index * 15, top - 4, 9, 8, STONE, OUTLINE)
    ).join(''),
    gargoyle(30, top - 6),
    upgraded ? gargoyle(64, top - 6).replaceAll(STONE_SHADE, '#2a2a34') : ''
  ].join('')
}

const sculptorsWings = () =>
  [
    rect(2, 40, 66, 24, MARBLE_SHADE, OUTLINE),
    `<path d="M20 40c-14 -6 -18 -20 -14 -30 6 8 12 14 14 30zM48 40c14 -6 18 -20 14 -30 -6 8 -12 14 -14 30z" fill="${MARBLE}" ${OUTLINE}/>`
  ].join('')

function workshop(upgraded) {
  return [
    rect(10, 20, 64, 40, STONE, OUTLINE),
    polygon('4,22 42,0 80,22', COPPER, OUTLINE),
    archedOpening(32, 34, 18, 26),
    gear(upgraded ? 6 : 66, 16, upgraded ? 10 : 8),
    upgraded ? gear(72, 14, 8) : ''
  ].join('')
}

function gear(cx, cy, radius) {
  return `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${GOLD}" stroke="${GOLD_SHADE}" stroke-width="3" stroke-dasharray="3 2"/><circle cx="${cx}" cy="${cy}" r="${radius / 3}" fill="${GOLD_SHADE}"/>`
}

function golemFactory(upgraded) {
  return [
    rect(6, 30, 100, 50, upgraded ? '#7a7f8a' : STONE, OUTLINE),
    polygon('0,32 56,8 112,32', STONE_SHADE, OUTLINE),
    rect(80, 0, 12, 32, ROCK, OUTLINE),
    smoke(84, -6),
    archedOpening(40, 46, 32, 34, '#e0702a')
  ].join('')
}

function mageTower(upgraded) {
  const top = upgraded ? 0 : 21
  return [
    marbleTower(14, top + 40, 34, 110 - top),
    spire(8, top, 46, 44),
    upgraded ? `<circle cx="31" cy="${top + 2}" r="5" fill="${GLASS}" ${OUTLINE}/>` : '',
    windowRow(28, top + 70, 1, 0, '#b88ff0')
  ].join('')
}

function altarOfWishes(upgraded) {
  const columns = upgraded
    ? [marbleTower(4, 20, 14, 120), marbleTower(56, 20, 14, 120), dome(37, 20, 33, BLUE_ROOF)]
    : []
  return [
    ...columns,
    rect(14, upgraded ? 120 : 52, 46, 26, MARBLE, OUTLINE),
    `<path d="M24 ${upgraded ? 118 : 50}q10 -10 22 -4l8 -4 -4 6q-8 6 -26 2z" fill="${GOLD}" ${OUTLINE}/>`,
    `<g opacity="0.7">${cloud(40, upgraded ? 104 : 38, 0.4)}</g>`
  ].join('')
}

function goldenPavilion(upgraded) {
  const top = upgraded ? 0 : 51
  return [
    rect(10, top + 50, 90, 80 - top, '#f0e4b0', OUTLINE),
    Array.from({ length: 4 }, (_, index) =>
      rect(16 + index * 24, top + 54, 6, 76 - top, GOLD, OUTLINE)
    ).join(''),
    polygon(`0,${top + 52} 55,${top + 20} 110,${top + 52}`, GOLD, OUTLINE),
    upgraded ? dome(55, top + 20, 18) : '',
    ellipse(55, 136, 36, 4, WATER_LIGHT)
  ].join('')
}

function cloudTemple(upgraded) {
  const top = upgraded ? 0 : 53
  return [
    `<g opacity="0.95">${cloud(64, top + 130, 2)}</g>`,
    rect(24, top + 60, 80, 60, MARBLE, OUTLINE),
    Array.from({ length: 5 }, (_, index) =>
      rect(30 + index * 16, top + 64, 5, 56, MARBLE_SHADE)
    ).join(''),
    polygon(`16,${top + 62} 64,${top + 34} 112,${top + 62}`, upgraded ? GOLD : MARBLE, OUTLINE),
    upgraded ? [marbleTower(56, top + 4, 16, 30), dome(64, top + 4, 10)].join('') : ''
  ].join('')
}

const BUILDING_ART = {
  VILLAGE_HALL: villageHall,
  TOWN_HALL: townHall,
  CITY_HALL: cityHall,
  CAPITOL: capitol,
  FORT: () => keep(1),
  CITADEL: () => keep(2),
  CASTLE: () => keep(3),
  TAVERN: tavern,
  BLACKSMITH: blacksmith,
  MARKETPLACE: marketplace,
  RESOURCE_SILO: resourceSilo,
  MAGE_GUILD_1: () => mageGuild(1),
  MAGE_GUILD_2: () => mageGuild(2),
  MAGE_GUILD_3: () => mageGuild(3),
  MAGE_GUILD_4: () => mageGuild(4),
  MAGE_GUILD_5: () => mageGuild(5),
  LOOKOUT_TOWER: lookoutTower,
  LIBRARY: library,
  WALL_OF_KNOWLEDGE: wallOfKnowledge,
  SCULPTORS_WINGS: sculptorsWings,
  WORKSHOP: () => workshop(false),
  UPG_WORKSHOP: () => workshop(true),
  PARAPET: () => parapet(false),
  UPG_PARAPET: () => parapet(true),
  GOLEM_FACTORY: () => golemFactory(false),
  UPG_GOLEM_FACTORY: () => golemFactory(true),
  MAGE_TOWER: () => mageTower(false),
  UPG_MAGE_TOWER: () => mageTower(true),
  ALTAR_OF_WISHES: () => altarOfWishes(false),
  UPG_ALTAR_OF_WISHES: () => altarOfWishes(true),
  GOLDEN_PAVILION: () => goldenPavilion(false),
  UPG_GOLDEN_PAVILION: () => goldenPavilion(true),
  CLOUD_TEMPLE: () => cloudTemple(false),
  UPG_CLOUD_TEMPLE: () => cloudTemple(true)
}

function peak(points, snowPoints) {
  return `<path d="${points}" fill="${ROCK}"/><path d="${snowPoints}" fill="${SNOW}"/>`
}

function stoneHouse(x, y, width) {
  return [
    rect(x, y, width, width * 0.6, STONE, OUTLINE),
    polygon(
      `${x - 3},${y + 1} ${x + width / 2},${y - width * 0.4} ${x + width + 3},${y + 1}`,
      HOUSE_ROOF,
      OUTLINE
    ),
    rect(x + width * 0.7, y - width * 0.4, 4, 8, STONE_SHADE)
  ].join('')
}

// Snowy peaks on both sides over a green valley far off, snow on the ground and a lake at the
// bottom middle. The stone houses are part of the backdrop, as the Castle's are. It reaches past
// the 800x374 picture, as the Castle's does.
function backdrop() {
  return [
    `<defs><linearGradient id="tower-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c8fd0"/><stop offset="1" stop-color="#c8dcf0"/></linearGradient></defs>`,
    rect(-800, -600, 2400, 1000, 'url(#tower-sky)'),
    cloud(160, 30, 1.4),
    cloud(620, 22, 1.2),
    `<path d="M240 150 Q400 110 560 150 Z" fill="#6f9a5a"/>`,
    peak(
      'M-800 200 V-20 L60 -40 L200 70 L330 170 L-800 200 Z',
      'M60 -40 L120 10 L90 6 L60 30 L30 2 Z'
    ),
    peak(
      'M1600 200 V-20 L740 -30 L600 70 L470 170 L1600 200 Z',
      'M740 -30 L790 10 L760 4 L730 28 L700 10 Z'
    ),
    `<path d="M300 110 L380 50 L460 110 Z" fill="${ROCK_SHADE}"/><path d="M380 50 L404 68 L380 64 L360 66 Z" fill="${SNOW}"/>`,
    `<path d="M-800 170 Q200 150 400 160 T1600 170 V1000 H-800 Z" fill="${SNOW}"/>`,
    `<path d="M-800 230 Q300 210 800 236 T1600 230" stroke="${SNOW_SHADE}" stroke-width="3" fill="none"/>`,
    ellipse(400, 360, 170, 34, WATER, OUTLINE),
    ellipse(400, 354, 120, 18, WATER_LIGHT, 'opacity="0.5"'),
    ...[
      [240, 348, 20],
      [552, 344, 24],
      [310, 330, 12]
    ].map(([x, y, size]) => ellipse(x, y, size, size * 0.6, ROCK, OUTLINE)),
    stoneHouse(180, 210, 22),
    stoneHouse(206, 222, 18),
    stoneHouse(560, 196, 22),
    stoneHouse(530, 214, 18)
  ].join('')
}

function guildWindow() {
  return [
    rect(0, 0, 138, 198, '#8cb4e0'),
    cloud(40, 24, 0.6),
    peak('M0 130 V30 L40 50 L80 130 Z', 'M0 30 L40 50 L26 52 L10 46 L0 50 Z'),
    peak('M138 130 V20 L96 56 L60 130 Z', 'M138 20 L96 56 L110 58 L124 50 L138 56 Z'),
    `<path d="M0 124 Q70 116 138 124 V198 H0 Z" fill="${SNOW}"/>`,
    ellipse(70, 168, 48, 14, WATER, OUTLINE)
  ].join('')
}

export const TOWER_TOWN_ART = {
  backdropName: "Tower's snowy peaks",
  backdrop,
  buildings: BUILDING_ART,
  guildWindow: { name: "View of Tower's peaks", art: guildWindow }
}
