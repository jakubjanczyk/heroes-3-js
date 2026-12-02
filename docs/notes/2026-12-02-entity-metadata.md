# Entity metadata (2026-12-02)

Roadmap 2.2. Not a rule of the game: a scenario author's way to give a map object its own name and words, for the engine's reuse outside this game (Portfolio Extraction Points). The game's nearest equivalents are a named hero and the sign's message (7.20), so no game source settles anything here; the choices below are ours.

## Planned

- A map entity in the scenario may carry `displayName` (string) and `metadata` (`{ title, description, image, links[], tags[] }`), all optional.
- `displayName` replaces the type's name wherever the object is named: the status bar on hover and the first line of the right-click popup. A monster's count category stays in front of it ("Pack of " + displayName).
- `flavor` (string) replaces the status bar text on hover only; the popup keeps the name.
- `metadata.title` and `metadata.description` are shown in the right-click popup below the usual lines; `image` as a picture above them; `links[]` (`{ label, url }`) as links that open in a new tab; only `https` links are shown, and the image is no wider than the popup. `tags[]` is kept for the engine's users and not shown.

## Left for later

- Validating the metadata's shape when a scenario loads: once scenarios come from elsewhere (a map editor, players' maps), as the repo's rule on data checks says.

- Metadata in interaction modals (a visit's message): with the sign (7.20), which is the game's own object for it.
