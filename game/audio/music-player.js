const FULL_VOLUME = 1
const FADE_STEP_MS = 50

// One audio element plays every track: a browser that lets it play once, on the player's click,
// keeps letting it, while a new element started later would be blocked.
export function createMusicPlayer({
  createAudio = () => new Audio(),
  random = Math.random,
  fadeMs = 1000,
  onBlocked = () => {}
} = {}) {
  let enabled = false
  let audio = null
  let due = null
  let current = null
  let fade = null
  const secondsInByTrack = new Map()

  function stopFade() {
    clearInterval(fade?.timer)
    fade = null
  }

  function fadeTo(volume, onDone = () => {}) {
    stopFade()
    const step = (volume > audio.volume ? 1 : -1) * (FADE_STEP_MS / fadeMs)
    let stepsLeft = Math.ceil(Math.abs(volume - audio.volume) / Math.abs(step) - 1e-6)
    const finish = () => {
      stopFade()
      audio.volume = volume
      onDone()
    }
    if (stepsLeft <= 0) {
      finish()
      return
    }

    const timer = setInterval(() => {
      stepsLeft -= 1
      if (stepsLeft <= 0) {
        finish()
      } else {
        audio.volume = Math.min(FULL_VOLUME, Math.max(0, audio.volume + step))
      }
    }, FADE_STEP_MS)
    fade = { timer, isOut: volume === 0 }
  }

  function stopTrack() {
    if (!current) {
      return
    }
    stopFade()
    secondsInByTrack.set(current.track, audio.currentTime)
    current = null
    audio.pause()
  }

  function drawTrack({ tracks }, justEnded) {
    const others = tracks.filter((track) => track !== justEnded)
    const drawn = others.length > 0 ? others : tracks
    return drawn[Math.floor(random() * drawn.length)]
  }

  async function startDue({ justEnded } = {}) {
    audio ??= createAudio()
    if (!audio || !due) {
      return
    }
    audio.onended = playNext

    const track = drawTrack(due, justEnded)
    const secondsIn = due.fromStart ? 0 : (secondsInByTrack.get(track) ?? 0)
    const started = { track }
    current = started
    audio.src = track
    audio.currentTime = secondsIn
    audio.volume = secondsIn > 0 ? 0 : FULL_VOLUME
    fadeTo(FULL_VOLUME)

    try {
      await audio.play()
    } catch {
      // Replacing or pausing a track that is still loading rejects its start too.
      if (current === started) {
        enabled = false
        stopTrack()
        onBlocked()
      }
    }
  }

  function playNext() {
    const justEnded = current?.track
    stopFade()
    secondsInByTrack.delete(justEnded)
    current = null
    void startDue({ justEnded })
  }

  function replaceTrack() {
    stopTrack()
    void startDue()
  }

  function play(tracks, { fromStart = false } = {}) {
    due = { tracks, fromStart }
    if (!enabled) {
      return
    }
    if (!current) {
      void startDue()
    } else if (tracks.includes(current.track)) {
      if (fade?.isOut) {
        fadeTo(FULL_VOLUME)
      }
    } else if (!fade?.isOut) {
      fadeTo(0, replaceTrack)
    }
  }

  async function toggle() {
    enabled = !enabled
    if (enabled) {
      await startDue()
    } else {
      stopTrack()
    }
  }

  return {
    play,
    toggle,
    isEnabled: () => enabled,
    destroy: stopTrack
  }
}
