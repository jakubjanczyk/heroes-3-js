// What the player chose in this browser, kept outside the game's own saves. Storage can be missing
// or refuse access, and the game then plays on with its defaults.
export function readPreference(storage, key) {
  try {
    return storage?.getItem(key) ?? null
  } catch {
    return null
  }
}

export function writePreference(storage, key, value) {
  try {
    storage?.setItem(key, String(value))
  } catch {}
}
