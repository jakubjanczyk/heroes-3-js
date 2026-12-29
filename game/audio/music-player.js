const FADE_STEP_MS = 50

function acceptsVolume(audio) {
  const before = audio.volume
  audio.volume = before / 2
  const isAccepted = audio.volume !== before
  audio.volume = before
  return isAccepted
}

// One audio element plays every track: a browser that lets it play once, on the player's click,
// keeps letting it, while a new element started later would be blocked.
export function createMusicPlayer({
  createAudio = () => new Audio(),
  random = Math.random,
  fadeMs = 1000,
  onBlocked = () => {}
} = {}) {
  const audio = createAudio()
  const canChangeVolume = !audio || acceptsVolume(audio)
  let volume = 0
  let due = null
  let current = null
  let fade = null
  const secondsInByTrack = new Map()

  function stopFade() {
    clearInterval(fade?.timer)
    fade = null
  }

  function fadeTo(target, onDone = () => {}) {
    stopFade()
    const step = Math.sign(target - audio.volume) * ((volume * FADE_STEP_MS) / fadeMs)
    let stepsLeft = Math.ceil((target - audio.volume) / step - 1e-6)
    const finish = () => {
      stopFade()
      audio.volume = target
      onDone()
    }
    if (!(stepsLeft > 0)) {
      finish()
      return
    }

    const timer = setInterval(() => {
      stepsLeft -= 1
      if (stepsLeft <= 0) {
        finish()
      } else {
        audio.volume = Math.min(1, Math.max(0, audio.volume + step))
      }
    }, FADE_STEP_MS)
    fade = { timer, isOut: target === 0 }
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
    if (!audio || !due) {
      return true
    }
    audio.onended = playNext

    const track = drawTrack(due, justEnded)
    const secondsIn = due.fromStart ? 0 : (secondsInByTrack.get(track) ?? 0)
    const started = { track }
    current = started
    audio.src = track
    audio.currentTime = secondsIn
    audio.volume = secondsIn > 0 ? 0 : volume
    fadeTo(volume)

    try {
      await audio.play()
      return true
    } catch {
      // Replacing or pausing a track that is still loading rejects its start too.
      if (current !== started) {
        return true
      }
      volume = 0
      stopTrack()
      onBlocked()
      return false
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
    if (volume === 0) {
      return
    }
    if (!current) {
      void startDue()
    } else if (tracks.includes(current.track)) {
      if (fade?.isOut) {
        fadeTo(volume)
      }
    } else if (!fade?.isOut) {
      fadeTo(0, replaceTrack)
    }
  }

  // Resolves to whether the browser let the music play.
  async function setVolume(newVolume) {
    volume = newVolume
    if (volume === 0) {
      stopTrack()
    } else if (!current) {
      return startDue()
    } else if (!fade?.isOut) {
      stopFade()
      audio.volume = volume
    }
    return true
  }

  return { play, setVolume, canChangeVolume, destroy: stopTrack }
}
