import { describe, expect, test } from 'vitest'

import { playerQuests } from './quests.js'

const definitions = {
  bonusObjects: { HUT: { name: "Seer's Hut", holdsQuest: true, toldName: '{seer} the Seer' } }
}

const aHut = (id) => ({ id, kind: 'BONUS_OBJECT', type: 'HUT', quest: { level: 5 } })

const aToldHut = (seer, visitedBy) => ({ values: { seer }, visitedBy })

describe('playerQuests', () => {
  test('leaves out a quest only another player has been told', () => {
    const state = {
      players: { humanPlayer: 'red' },
      date: { turnNumber: 1 },
      visitableObjects: {
        'red-told': aToldHut('Abraham', ['red']),
        'blue-told': aToldHut('Goldwyn', ['blue'])
      }
    }

    const quests = playerQuests(state, [aHut('red-told'), aHut('blue-told')], definitions)

    expect(quests.map(({ name }) => name)).toEqual(['Abraham the Seer'])
  })
})
