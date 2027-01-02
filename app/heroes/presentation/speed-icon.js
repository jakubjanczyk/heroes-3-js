const SVG = 'http://www.w3.org/2000/svg'

const HORSE =
  'M8 10C10 8.5 14 9.6 18 9C20 8 21.3 5 23.3 3.6L23.8 1.6L25 3.2C26.6 4 28 5.8 29.2 7.2L28.2 8.7L25.6 8C24.6 9.6 23.8 12 22 13.5C19 15 13 14.4 9.6 14.8C7.4 14.4 6.8 11.5 8 10Z'

const HORSE_LINES = {
  walk: [
    'M8 10.5Q5 11 5 17',
    'M9 13L8 17.5L9.5 22.5',
    'M11 14L12.5 18L11.5 22.5',
    'M19.5 14L19 18L19.5 22.5',
    'M21.5 13L23.5 17.5L23 22.5'
  ],
  canter: [
    'M8 10.5Q4 9.5 3 14.5',
    'M9 13L6 17L7.5 21.5',
    'M11 14L13 18L11 22.5',
    'M19.5 14L20.5 18.5L18.5 22',
    'M21.5 13L26 14.5L25 19'
  ],
  gallop: [
    'M8 10.5Q4 8 1 10',
    'M9 13L5 16L1.5 19',
    'M11 14L7.5 18L4 21',
    'M19.5 14L24.5 17L28 20.5',
    'M21.5 13L27 14L31 16.5'
  ],
  jump: [
    'M8 10.5Q4 9 2 12',
    'M9 13L5.5 16L2 18',
    'M11 14L8 18L4.5 20.5',
    'M19.5 14L23 16L21 19',
    'M21.5 13L26 13.5L25 17'
  ]
}

const FENCE = ['M15 24V17.5', 'M22 24V17.5', 'M12.5 20H24.5']

const ARROWS = {
  slow: ['M13 6L19 12L13 18'],
  medium: ['M9 6L15 12L9 18', 'M17 6L23 12L17 18'],
  fast: ['M5 6L11 12L5 18', 'M13 6L19 12L13 18', 'M21 6L27 12L21 18']
}

export function renderSpeedIcon(document, speed) {
  const icon = document.createElementNS(SVG, 'svg')
  icon.setAttribute('viewBox', '0 0 32 24')
  icon.setAttribute('aria-hidden', 'true')
  icon.setAttribute('class', 'speed-icon')

  const addPath = (parent, d, className) => {
    const path = document.createElementNS(SVG, 'path')
    path.setAttribute('d', d)
    path.setAttribute('class', className)
    parent.append(path)
  }

  const horse = document.createElementNS(SVG, 'g')
  if (HORSE_LINES[speed]) {
    addPath(horse, HORSE, 'speed-icon__body')
  }
  for (const line of HORSE_LINES[speed] ?? ARROWS[speed]) {
    addPath(horse, line, 'speed-icon__line')
  }
  icon.append(horse)

  if (speed === 'jump') {
    horse.setAttribute('transform', 'translate(1 -1) rotate(-16 16 12) scale(0.92)')
    for (const rail of FENCE) {
      addPath(icon, rail, 'speed-icon__line')
    }
  }
  return icon
}
