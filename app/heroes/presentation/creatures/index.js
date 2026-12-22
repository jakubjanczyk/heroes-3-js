import ANGEL from './ANGEL.js'
import ARCHANGEL from './ARCHANGEL.js'
import ARCHER from './ARCHER.js'
import CAVALIER from './CAVALIER.js'
import CHAMPION from './CHAMPION.js'
import CRUSADER from './CRUSADER.js'
import GRIFFIN from './GRIFFIN.js'
import HALBERDIER from './HALBERDIER.js'
import MARKSMAN from './MARKSMAN.js'
import MONK from './MONK.js'
import PIKEMAN from './PIKEMAN.js'
import ROYAL_GRIFFIN from './ROYAL_GRIFFIN.js'
import SWORDSMAN from './SWORDSMAN.js'
import ZEALOT from './ZEALOT.js'

export const creatures = [
  { ...ANGEL, motion: 'fly', id: 'ANGEL', name: 'Angel', namePlural: 'Angels' },
  { ...ARCHANGEL, motion: 'fly', id: 'ARCHANGEL', name: 'Archangel', namePlural: 'Archangels' },
  { ...ARCHER, motion: 'shoot', id: 'ARCHER', name: 'Archer', namePlural: 'Archers' },
  { ...CAVALIER, motion: 'ride', id: 'CAVALIER', name: 'Cavalier', namePlural: 'Cavaliers' },
  { ...CHAMPION, motion: 'ride', id: 'CHAMPION', name: 'Champion', namePlural: 'Champions' },
  { ...CRUSADER, motion: 'walk', id: 'CRUSADER', name: 'Crusader', namePlural: 'Crusaders' },
  { ...GRIFFIN, motion: 'fly', id: 'GRIFFIN', name: 'Griffin', namePlural: 'Griffins' },
  {
    ...HALBERDIER,
    motion: 'walk',
    id: 'HALBERDIER',
    name: 'Halberdier',
    namePlural: 'Halberdiers'
  },
  { ...MARKSMAN, motion: 'shoot', id: 'MARKSMAN', name: 'Marksman', namePlural: 'Marksmen' },
  { ...MONK, motion: 'shoot', id: 'MONK', name: 'Monk', namePlural: 'Monks' },
  { ...PIKEMAN, motion: 'walk', id: 'PIKEMAN', name: 'Pikeman', namePlural: 'Pikemen' },
  {
    ...ROYAL_GRIFFIN,
    motion: 'fly',
    id: 'ROYAL_GRIFFIN',
    name: 'Royal Griffin',
    namePlural: 'Royal Griffins'
  },
  { ...SWORDSMAN, motion: 'walk', id: 'SWORDSMAN', name: 'Swordsman', namePlural: 'Swordsmen' },
  { ...ZEALOT, motion: 'shoot', id: 'ZEALOT', name: 'Zealot', namePlural: 'Zealots' }
]
