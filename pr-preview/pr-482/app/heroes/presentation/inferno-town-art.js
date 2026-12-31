// Stand-ins for the Inferno town picture until it has sprites, drawn as the other towns' are: an
// 800x374 background and an SVG drawing per building in its own frame. Laid out after the game's
// Inferno: a burning plain under a red sky; its buildings black and red stone, lava and fire.

import { archedOpening, OUTLINE, polygon, rect, smoke } from './town-art-shapes.js'

const BASALT = '#3a3034'
const BASALT_SHADE = '#241d20'
const RED_STONE = '#8a2a22'
const RED_STONE_SHADE = '#5e1a16'
const LAVA = '#f0641e'
const LAVA_LIGHT = '#ffc040'
const EMBER = '#ff9a2a'
const IRON = '#5a5a60'
const BONE = '#d8ccb0'
const MERCURY = '#c8ccd8'

function ellipse(cx, cy, rx, ry, fill, extra = '') {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
}

function flame(x, y, size = 1) {
  return `<g transform="translate(${x} ${y}) scale(${size})"><path d="M0 0c-8 -6 -6 -16 0 -24 2 6 6 8 6 14 3 -3 3 -6 2 -10 6 6 6 16 -8 20z" fill="${LAVA}"/><path d="M0 -2c-3 -3 -2 -8 1 -11 1 4 4 6 2 11z" fill="${LAVA_LIGHT}"/></g>`
}

function spike(x, y, width, height, fill = BASALT) {
  return polygon(
    `${x},${y + height} ${x + width / 2},${y} ${x + width},${y + height}`,
    fill,
    OUTLINE
  )
}

function horns(cx, y, span) {
  return `<path d="M${cx - 6} ${y}q-${span} -4 -${span} -${span}q${span * 0.4} ${span * 0.6} ${span + 2} ${span - 6}zM${cx + 6} ${y}q${span} -4 ${span} -${span}q-${span * 0.4} ${span * 0.6} -${span + 2} ${span - 6}z" fill="${BONE}" ${OUTLINE}/>`
}

function glowingWindows(x, y, count, gap) {
  return Array.from({ length: count }, (_, index) =>
    archedOpening(x + index * gap, y, 6, 10, EMBER)
  ).join('')
}

function darkTower(x, y, width, height) {
  return [
    rect(x, y, width, height, BASALT, OUTLINE),
    rect(x + width * 0.65, y, width * 0.35, height, BASALT_SHADE),
    glowingWindows(x + width / 2 - 3, y + 8, 1, 0)
  ].join('')
}

function hall(width, height, storeys, bottom = 200) {
  const top = bottom - height
  return [
    rect(10, top + 30, width, height - 30, RED_STONE, OUTLINE),
    rect(10 + width * 0.7, top + 30, width * 0.3, height - 30, RED_STONE_SHADE),
    polygon(`2,${top + 32} ${10 + width / 2},${top} ${18 + width},${top + 32}`, BASALT, OUTLINE),
    horns(10 + width / 2, top + 8, 14),
    Array.from({ length: storeys }, (_, index) =>
      glowingWindows(22, top + 44 + index * 26, Math.floor(width / 22), 22)
    ).join(''),
    archedOpening(10 + width / 2 - 10, top + height - 26, 20, 26, LAVA)
  ].join('')
}

const villageHall = () => hall(80, 90, 1)
const townHall = () => hall(100, 120, 2)
const cityHall = () => [hall(120, 150, 3), darkTower(2, 40, 22, 160), spike(0, 10, 26, 32)].join('')
const capitol = () =>
  [
    hall(130, 200, 5, 243),
    darkTower(2, 40, 24, 203),
    spike(0, 6, 28, 36),
    darkTower(132, 50, 22, 193),
    spike(130, 18, 26, 34)
  ].join('')

function keep(level) {
  const towers =
    level >= 2
      ? [
          darkTower(10, 60, 30, 110),
          spike(6, 20, 38, 42),
          darkTower(240, 60, 30, 110),
          spike(236, 20, 38, 42)
        ]
      : []
  const crown = level >= 3 ? [darkTower(124, 10, 32, 70), spike(118, -26, 44, 40, RED_STONE)] : []
  return [
    rect(20, 100, 240, 70, BASALT, OUTLINE),
    rect(190, 100, 70, 70, BASALT_SHADE),
    Array.from({ length: 12 }, (_, index) => spike(20 + index * 20, 86, 10, 14, BASALT_SHADE)).join(
      ''
    ),
    rect(90, 60, 100, 70, RED_STONE, OUTLINE),
    spike(86, 20, 108, 42),
    horns(140, 40, 18),
    archedOpening(126, 132, 28, 38, LAVA),
    ...towers,
    ...crown
  ].join('')
}

const tavern = () =>
  [
    rect(10, 30, 80, 50, RED_STONE, OUTLINE),
    polygon('4,32 50,4 96,32', BASALT, OUTLINE),
    glowingWindows(18, 44, 3, 24),
    archedOpening(44, 58, 14, 22),
    rect(66, 14, 8, 16, BASALT_SHADE, OUTLINE),
    smoke(70, 8)
  ].join('')

const blacksmith = () =>
  [
    rect(8, 28, 76, 46, BASALT, OUTLINE),
    polygon('2,30 46,6 90,30', BASALT_SHADE, OUTLINE),
    archedOpening(30, 44, 26, 30, LAVA),
    rect(70, 2, 10, 26, IRON, OUTLINE),
    smoke(74, -4)
  ].join('')

const marketplace = () =>
  [
    ...[0, 44, 88].map((x) =>
      [
        rect(x + 6, 24, 36, 26, BASALT, OUTLINE),
        polygon(`${x},26 ${x + 24},8 ${x + 48},26`, x === 44 ? RED_STONE : BASALT_SHADE, OUTLINE)
      ].join('')
    ),
    ellipse(30, 52, 8, 4, LAVA_LIGHT),
    ellipse(110, 52, 8, 4, '#c04040')
  ].join('')

const resourceSilo = () =>
  [
    ellipse(30, 26, 28, 10, BASALT, OUTLINE),
    ellipse(30, 24, 22, 7, MERCURY),
    ellipse(24, 22, 8, 2, 'white', 'opacity="0.7"')
  ].join('')

function mageGuild(level) {
  const height = 110 + (level - 1) * 23
  const storeys = Array.from({ length: level }, (_, index) =>
    [
      rect(6, height - 26 - index * 23, 40, 2, RED_STONE),
      glowingWindows(23, height - 20 - index * 23, 1, 0)
    ].join('')
  ).join('')
  return [
    darkTower(8, 30, 36, height - 30),
    storeys,
    spike(2, 0, 48, 34, RED_STONE),
    `<circle cx="26" cy="-6" r="4" fill="${LAVA_LIGHT}" ${OUTLINE}/>`
  ].join('')
}

const brimstoneStormclouds = () =>
  [
    ...[
      [40, 26, 46, 18],
      [96, 20, 54, 22],
      [150, 30, 44, 16]
    ].map(([cx, cy, rx, ry]) => ellipse(cx, cy, rx, ry, '#2a2228', 'opacity="0.9"')),
    `<path d="M80 40l-10 18h8l-8 18 18 -24h-8l8 -12z" fill="${LAVA_LIGHT}"/>`,
    `<path d="M140 42l-6 12h6l-6 12 12 -16h-6l6 -8z" fill="${LAVA_LIGHT}"/>`
  ].join('')

const castleGate = () =>
  [
    darkTower(0, 20, 22, 70),
    darkTower(70, 20, 22, 70),
    `<path d="M22 90V40a24 24 0 0 1 48 0V90z" fill="${RED_STONE}" ${OUTLINE}/>`,
    archedOpening(28, 46, 36, 44, LAVA),
    flame(46, 82, 1.2),
    flame(11, 22),
    flame(81, 22)
  ].join('')

const orderOfFire = () =>
  [
    darkTower(10, 40, 26, 100),
    rect(2, 32, 42, 10, BASALT_SHADE, OUTLINE),
    `<path d="M6 32l6 -10h22l6 10z" fill="${IRON}" ${OUTLINE}/>`,
    flame(23, 22, 1.4)
  ].join('')

function impCrucible(upgraded) {
  const top = upgraded ? 0 : 35
  return [
    rect(20, top + 50, 70, 60 - top, BASALT, OUTLINE),
    `<path d="M10 ${top + 50}h90q-4 30 -45 34q-41 -4 -45 -34z" fill="${IRON}" ${OUTLINE}/>`,
    ellipse(55, top + 50, 45, 8, LAVA),
    ellipse(48, top + 48, 10, 3, LAVA_LIGHT),
    upgraded ? [spike(4, 10, 16, 40), spike(90, 10, 16, 40)].join('') : '',
    smoke(55, top + 40)
  ].join('')
}

const birthingPools = () =>
  [
    ellipse(30, 96, 26, 8, BASALT, OUTLINE),
    ellipse(30, 95, 20, 5, '#c84a3a'),
    ellipse(150, 100, 22, 7, BASALT, OUTLINE),
    ellipse(150, 99, 16, 4, '#c84a3a'),
    smoke(26, 86),
    smoke(146, 90)
  ].join('')

function hallOfSins(upgraded) {
  const top = upgraded ? 0 : 36
  return [
    rect(10, top + 40, 110, 90 - top, RED_STONE, OUTLINE),
    rect(86, top + 40, 34, 90 - top, RED_STONE_SHADE),
    polygon(`2,${top + 42} 65,${top + 10} 128,${top + 42}`, BASALT, OUTLINE),
    glowingWindows(24, top + 54, 4, 24),
    archedOpening(54, 104, 22, 26, LAVA),
    upgraded ? horns(65, top + 16, 20) : ''
  ].join('')
}

function kennels(upgraded) {
  const top = upgraded ? 0 : 52
  return [
    rect(6, top + 30, 120, 70 - top, BASALT, OUTLINE),
    Array.from({ length: 6 }, (_, index) =>
      spike(6 + index * 20, top + 18, 12, 14, BASALT_SHADE)
    ).join(''),
    ...[20, 60, 100].map((x) =>
      [
        rect(x - 10, 70 - top / 4, 22, 18 + top / 4, RED_STONE, OUTLINE),
        archedOpening(x - 4, 76, 10, 12)
      ].join('')
    ),
    upgraded ? [darkTower(130, 10, 20, 90), spike(128, -16, 24, 28, RED_STONE)].join('') : ''
  ].join('')
}

const cages = () =>
  [
    ...[0, 46].map((x) =>
      [
        rect(x + 4, 20, 36, 30, '#2a1a1a'),
        `<path d="M${x + 4} 20h36v30h-36zM${x + 13} 20v30M${x + 22} 20v30M${x + 31} 20v30" stroke="${IRON}" stroke-width="2" fill="none"/>`,
        polygon(`${x},22 ${x + 22},8 ${x + 44},22`, IRON, OUTLINE)
      ].join('')
    )
  ].join('')

function demonGate(upgraded) {
  const top = upgraded ? 0 : 7
  return [
    rect(10, top + 30, 26, 110 - top, BASALT, OUTLINE),
    rect(84, top + 30, 26, 110 - top, BASALT, OUTLINE),
    `<path d="M36 140V70a24 24 0 0 1 48 0V140z" fill="${RED_STONE}" ${OUTLINE}/>`,
    archedOpening(42, 76, 36, 64, LAVA),
    horns(23, top + 30, 16),
    horns(97, top + 30, 16),
    upgraded ? horns(60, 44, 24) : ''
  ].join('')
}

function hellHole(upgraded) {
  const top = upgraded ? 0 : 52
  return [
    ellipse(70, 100, 66, 20, BASALT, OUTLINE),
    ellipse(70, 100, 48, 12, LAVA),
    ellipse(70, 100, 26, 6, LAVA_LIGHT),
    upgraded
      ? [spike(0, top + 10, 24, 84), spike(116, top + 20, 24, 74), flame(70, 92, 1.6)].join('')
      : flame(70, 96)
  ].join('')
}

function fireLake(upgraded) {
  const top = upgraded ? 0 : 68
  return [
    ellipse(80, 80, 78, 14, BASALT, OUTLINE),
    ellipse(80, 80, 64, 9, LAVA),
    flame(56, 80),
    flame(100, 82),
    upgraded
      ? [
          spike(0, top + 6, 22, 70),
          spike(140, top + 16, 20, 60),
          darkTower(112, 30, 24, 46),
          `<path d="M108 30a16 16 0 0 1 32 0z" fill="${RED_STONE}" ${OUTLINE}/>`
        ].join('')
      : ''
  ].join('')
}

function forsakenPalace(upgraded) {
  const top = upgraded ? 0 : 48
  return [
    rect(20, top + 60, 120, 130 - top, BASALT, OUTLINE),
    rect(100, top + 60, 40, 130 - top, BASALT_SHADE),
    darkTower(0, top + 30, 26, 160 - top),
    spike(-4, top - 6, 34, 40, RED_STONE),
    darkTower(134, top + 30, 26, 160 - top),
    spike(130, top - 6, 34, 40, RED_STONE),
    spike(50, top + 10, 60, 52),
    glowingWindows(40, top + 80, 4, 24),
    archedOpening(66, 150, 28, 40, LAVA),
    upgraded ? horns(80, 24, 22) : ''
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
  BRIMSTONE_STORMCLOUDS: brimstoneStormclouds,
  CASTLE_GATE: castleGate,
  ORDER_OF_FIRE: orderOfFire,
  BIRTHING_POOLS: birthingPools,
  CAGES: cages,
  IMP_CRUCIBLE: () => impCrucible(false),
  UPG_IMP_CRUCIBLE: () => impCrucible(true),
  HALL_OF_SINS: () => hallOfSins(false),
  UPG_HALL_OF_SINS: () => hallOfSins(true),
  KENNELS: () => kennels(false),
  UPG_KENNELS: () => kennels(true),
  DEMON_GATE: () => demonGate(false),
  UPG_DEMON_GATE: () => demonGate(true),
  HELL_HOLE: () => hellHole(false),
  UPG_HELL_HOLE: () => hellHole(true),
  FIRE_LAKE: () => fireLake(false),
  UPG_FIRE_LAKE: () => fireLake(true),
  FORSAKEN_PALACE: () => forsakenPalace(false),
  UPG_FORSAKEN_PALACE: () => forsakenPalace(true)
}

function hut(x, y, width) {
  return [
    rect(x, y, width, width * 0.6, '#5a4030', OUTLINE),
    polygon(
      `${x - 3},${y + 1} ${x + width / 2},${y - width * 0.6} ${x + width + 3},${y + 1}`,
      '#6a4a2a',
      OUTLINE
    ),
    rect(x + width * 0.35, y + width * 0.2, width * 0.3, width * 0.25, LAVA_LIGHT)
  ].join('')
}

function lavaCrack(path) {
  return `<path d="${path}" stroke="${LAVA}" stroke-width="3" fill="none"/><path d="${path}" stroke="${LAVA_LIGHT}" stroke-width="1" fill="none"/>`
}

// A red smoky sky with a low sun on the left, black mountains along the horizon and a scorched
// plain of red ridges and lava below. The huts are part of the backdrop. It reaches past the
// 800x374 picture, as the other towns' do.
function backdrop() {
  return [
    `<defs><linearGradient id="inferno-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a0e0c"/><stop offset="0.6" stop-color="#a8301a"/><stop offset="1" stop-color="#e0702a"/></linearGradient></defs>`,
    rect(-800, -600, 2400, 1000, 'url(#inferno-sky)'),
    `<circle cx="120" cy="110" r="26" fill="#ffd860" opacity="0.9"/>`,
    ellipse(300, 40, 120, 14, '#5a1a14', 'opacity="0.6"'),
    ellipse(620, 60, 140, 16, '#5a1a14', 'opacity="0.6"'),
    `<path d="M-800 170 L-100 120 L0 90 L80 140 L170 80 L260 150 L380 100 L470 150 L560 70 L660 140 L760 90 L900 150 L1600 130 V200 H-800 Z" fill="#140c0e"/>`,
    `<path d="M-800 170 Q200 150 400 165 T1600 170 V1000 H-800 Z" fill="${RED_STONE_SHADE}"/>`,
    `<path d="M-800 240 Q100 210 300 236 T800 230 T1600 240 V1000 H-800 Z" fill="${BASALT_SHADE}"/>`,
    lavaCrack('M-20 300 L80 280 L160 310 L240 290'),
    lavaCrack('M300 340 L380 320 L470 350 L560 330'),
    lavaCrack('M600 290 L680 300 L780 270 L860 290'),
    ellipse(480, 360, 90, 14, LAVA, 'opacity="0.8"'),
    hut(330, 200, 16),
    hut(352, 208, 14),
    hut(560, 206, 16),
    hut(586, 214, 14),
    hut(740, 226, 18)
  ].join('')
}

function guildWindow() {
  return [
    rect(0, 0, 138, 198, '#a8301a'),
    `<circle cx="30" cy="40" r="12" fill="#ffd860" opacity="0.9"/>`,
    `<path d="M0 110 L30 70 L60 104 L96 60 L138 100 V130 H0 Z" fill="#140c0e"/>`,
    rect(0, 126, 138, 72, BASALT_SHADE),
    lavaCrack('M0 150 L40 140 L80 160 L138 146'),
    ellipse(70, 180, 50, 10, LAVA)
  ].join('')
}

export const INFERNO_TOWN_ART = {
  backdropName: "Inferno's burning plain",
  backdrop,
  buildings: BUILDING_ART,
  guildWindow: { name: "View of Inferno's lava fields", art: guildWindow }
}
