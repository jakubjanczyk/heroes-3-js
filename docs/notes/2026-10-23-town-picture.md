# Town picture (2026-10-23)

Roadmap 6.3.5: the town screen's picture draws the buildings the town has, and they open the Hall, the Fort window and the recruit windows.

## How Heroes 3 does it

- **What is drawn.** Only buildings that stand. Some replace the one before them: Village, Town, City Hall and Capitol; Fort, Citadel and Castle; Mage Guild levels; a dwelling and its upgrade. Others are drawn beside their base: the Brotherhood of the Sword by the Tavern, the Resource Silo by the Marketplace, the Lighthouse by the Shipyard, the Griffin Bastion around the Griffin Tower.
- **Where.** Each faction places its buildings on an 800x374 background.
- **Hover.** The building under the mouse gets a bright outline, its shape only, and its name shows in the town screen's own status bar, between the panel and the resource bar.
- **Left click.** The hall opens the Hall, the fort the Fort window, a dwelling or its horde building the dwelling's recruit window (the upgraded creature chosen). The Tavern, Marketplace, Mage Guild, Blacksmith and Shipyard open their screens; the Brotherhood, Lighthouse and Stables show their description.
- **Right click.** A window with the building's picture, name and description. A building just built fades in.

## What we do

- `towns.json` gives the Castle a `picture`: `{ x, y, z }` per building, the top left corner of its drawing on the 800x374 picture and its drawing order. The spots follow the Castle's layout in the game, moved so that the stand-ins, which are smaller than the sprites, don't hide one another.
- `game/heroes/town-picture.js` (`describeTownPicture`) lists what is drawn: the buildings in effect (`buildingsInEffect`: not one that a standing building `upgrades`), back to front, each with what clicking it opens. The Mage Guild levels now say which level they upgrade; nothing else read `upgrades` for them. The town module sends the list with the rest of the town (`picture` on `ui.town.updated`).
- `town-screen-view.module.js` draws other factions as one SVG and each building as a `role="button"` group of shapes, so only its drawn shapes take the mouse. A building carries the same `data-town-action` or `data-recruit-tier` as the panel's Hall and Fort icons and creature buttons, so the existing Hall, Fort and recruit views open from it unchanged. Hovering or focusing it writes its name in the town status bar; Enter and Space press it.
- Castle uses the CSS landscape described below. The Mage Guild window uses the same landscape.
- The picture is scaled to fit the town screen whole. Its background reaches past the 800x374 frame, so a wider or taller screen shows more sky, sea and land rather than bars.

## Not yet

- Clicking the other buildings: their screens don't exist yet, so clicking them does nothing. The Blacksmith opens its war machine's recruit window (5.11.6).
- Fade in a building just built.
- Add artwork for the remaining factions. Buildings without drawings still use placeholders.

## Castle landscape prototype

The [Castle renderer](2026-12-13-castle-renderer.md) prepares the artwork in a worker while the adventure map opens. Chrome reuses one locally generated bitmap for the landscape and buildings. CSS Paint draws the ground details for the current town. If a player enters a Castle before the artwork loads, the adventure map or previous town stays visible with a progress cursor. The Castle opens automatically once ready. Another action can cancel the pending visit. If loading fails, the current screen stays open and the next visit retries the download. Other factions keep their own art.

The land starts empty. Each building in the town's current picture adds one button with a background from the shared Castle sheet. Fort, Citadel and Castle have separate drawings, as do Village Hall and Town Hall. Later halls, Mage Guild levels and upgraded dwellings reuse their base artwork.

The Hall cards, building windows, right-click information and built dwelling cards in the Fort reuse the same building drawings. Other factions use their own drawings where available.

The ordinary Griffin has a static army portrait, animated recruitment and combat poses, and a separate map sprite. Only recruitment and creature details show the courtyard behind it. The body stays still on the map while the wings move. The map uses the same CSS rules for every Griffin and only draws sprites in or just outside the viewport. The demo's starting armies and buildings are unchanged.
