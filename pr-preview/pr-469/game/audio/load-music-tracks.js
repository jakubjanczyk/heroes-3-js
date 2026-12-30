function normalizeStaticUrl(url) {
  if (typeof url !== 'string') {
    return url
  }
  if (url.startsWith('//')) {
    return url
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) {
    return url
  }
  if (url.startsWith('/')) {
    return `.${url}`
  }
  return url
}

const isTrack = (track) => typeof track === 'string' && track.length > 0

const toTracks = (tracks) =>
  Array.isArray(tracks) ? tracks.filter(isTrack).map(normalizeStaticUrl) : []

const toTracksByKey = (tracksByKey) =>
  Object.fromEntries(
    Object.entries(tracksByKey ?? {}).map(([key, tracks]) => [key, toTracks(tracks)])
  )

const toMusic = ({ terrain, town, battle, computerTurn } = {}) => ({
  terrain: toTracksByKey(terrain),
  town: toTracksByKey(town),
  battle: toTracks(battle),
  computerTurn: toTracks(computerTurn)
})

export async function loadMusicTracks({
  fetch = globalThis.fetch,
  manifestUrl = '/assets/music/tracks.json'
} = {}) {
  try {
    const response = await fetch(normalizeStaticUrl(manifestUrl))
    return response?.ok ? toMusic(await response.json()) : toMusic()
  } catch {
    return toMusic()
  }
}
