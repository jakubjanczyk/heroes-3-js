import { describe, expect, test } from 'vitest'

import { createMusicPlayer } from './music-player.js'

const GRASS = '/music/grass.mp3'
const SAND = '/music/sand.mp3'
const NO_FADE = 0

function createAudioWithPendingStarts() {
  const rejectStartOf = {}
  const audio = {
    src: '',
    volume: 1,
    currentTime: 0,
    startedTracks: [],
    play() {
      this.startedTracks.push(this.src)
      return new Promise((_, reject) => {
        rejectStartOf[this.src] = reject
      })
    },
    pause() {}
  }
  return { audio, rejectStartOf }
}

describe('music player behavior', () => {
  test("given a track's start is still pending when another track replaces it then its rejection doesn't turn the music off", async () => {
    const { audio, rejectStartOf } = createAudioWithPendingStarts()
    const player = createMusicPlayer({ createAudio: () => audio, fadeMs: NO_FADE })
    player.play([GRASS])
    const toggled = player.toggle()
    player.play([SAND])

    rejectStartOf[GRASS](new Error('interrupted'))
    await toggled

    expect(player.isEnabled()).toBe(true)
    expect(audio.src).toBe(SAND)
  })

  test('given a list with one track when it ends then the same track plays again', () => {
    const { audio } = createAudioWithPendingStarts()
    const player = createMusicPlayer({ createAudio: () => audio, fadeMs: NO_FADE })
    player.play([GRASS])
    void player.toggle()

    audio.onended()

    expect(audio.startedTracks).toEqual([GRASS, GRASS])
  })
})
