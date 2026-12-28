import { describe, expect, test } from 'vitest'

import { loadMusicTracks } from './load-music-tracks.js'

const NO_MUSIC = { terrain: {}, town: {}, battle: [], computerTurn: [] }

const aFetchOf = (manifest) => async (url) => ({
  ok: url === './assets/music/tracks.json',
  json: async () => manifest
})

describe('loadMusicTracks behavior', () => {
  test('loads the tracks by terrain, town, battle and computer turn', async () => {
    const fetch = aFetchOf({
      terrain: { grass: ['/assets/music/grass.mp3'] },
      town: { CASTLE: ['/assets/music/castle.mp3'] },
      battle: ['/assets/music/combat-1.mp3', '/assets/music/combat-2.mp3'],
      computerTurn: ['/assets/music/ai.mp3']
    })

    const tracks = await loadMusicTracks({ fetch })

    expect(tracks).toEqual({
      terrain: { grass: ['./assets/music/grass.mp3'] },
      town: { CASTLE: ['./assets/music/castle.mp3'] },
      battle: ['./assets/music/combat-1.mp3', './assets/music/combat-2.mp3'],
      computerTurn: ['./assets/music/ai.mp3']
    })
  })

  test('given a build without music then there is nothing to play', async () => {
    await expect(loadMusicTracks({ fetch: aFetchOf([]) })).resolves.toEqual(NO_MUSIC)
  })

  test('returns nothing to play when fetch fails', async () => {
    const fetch = async () => {
      throw new Error('network error')
    }

    await expect(loadMusicTracks({ fetch })).resolves.toEqual(NO_MUSIC)
  })
})
