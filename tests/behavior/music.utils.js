// The music in behavior tests: the browser's audio element, faked where the app meets the browser,
// and what is heard from it.

import { fireEvent, screen, within } from '@testing-library/dom'

import { openSystemOptions, queryMusicButton, queryMusicVolume } from './adventure-panels.utils.js'
import { waitMs } from './app.utils.js'

export const FADE_MS = 1000
export const FULL_VOLUME = 1
const LOUDEST = 9

const file = (theme) => `/assets/music/${theme}.mp3`

export const MUSIC = {
  terrain: { grass: [file('grass')], sand: [file('sand')], water: [file('water')] },
  town: { CASTLE: [file('castle')], INFERNO: [file('inferno')] },
  battle: [file('combat-1'), file('combat-2')],
  computerTurn: [file('ai-1'), file('ai-2')]
}

const themeOf = (audio) => audio?.src.match(/([\w-]+)\.mp3$/)[1] ?? null

export function createSpeakers({ playback = () => Promise.resolve(), isVolumeFixed = false } = {}) {
  const audios = []
  const playedThemes = []

  class FakeAudio {
    #src = ''
    #volume = FULL_VOLUME

    constructor(src = '') {
      this.src = src
      this.paused = true
      audios.push(this)
    }

    get src() {
      return this.#src
    }

    set src(src) {
      this.#src = src
      this.currentTime = 0
      this.paused = true
    }

    get volume() {
      return this.#volume
    }

    set volume(volume) {
      this.#volume = isVolumeFixed ? FULL_VOLUME : volume
    }

    play() {
      this.paused = false
      playedThemes.push(themeOf(this))
      return playback(this.src)
    }

    pause() {
      this.paused = true
    }
  }

  const playing = () => audios.find((audio) => !audio.paused)

  return {
    AudioCtor: FakeAudio,
    readTheme: () => themeOf(playing()),
    readPlayedThemes: () => playedThemes,
    readVolume: () => playing()?.volume ?? 0,
    readSecondsIn: () => playing()?.currentTime ?? 0,
    playFor(seconds) {
      playing().currentTime += seconds
    },
    async endTheme() {
      const audio = playing()
      audio.paused = true
      audio.onended()
      await waitMs()
    }
  }
}

export function moveVolumeTo(volume) {
  fireEvent.input(queryMusicVolume(), { target: { value: String(volume) } })
}

export async function closeSystemOptions(user) {
  await user.click(
    within(screen.getByRole('dialog', { name: 'System options' })).getByRole('button', {
      name: 'Return to game'
    })
  )
  await waitMs()
}

export async function setMusicVolume(user, volume) {
  await openSystemOptions(user)
  moveVolumeTo(volume)
  await closeSystemOptions(user)
}

export const switchMusicOn = (user) => setMusicVolume(user, LOUDEST)

export async function clickMusicButton(user) {
  await openSystemOptions(user)
  await user.click(queryMusicButton())
  await closeSystemOptions(user)
}

export const waitForFade = () => waitMs(FADE_MS)
