# Den of Thieves (2026-12-21)

Roadmap 7.16.9, work order 74: an adventure map object that opens the Thieves' Guild (8.1.17) for a visiting hero. The Thieves' Guild's own rules are in `docs/notes/2026-11-10-player-system.md`.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Den_of_Thieves`, `Thieves%27_Guild`, its table of information levels, `Translation_Data/ObjNames.txt`, `Translation_Data/advevent.txt`) and an open-source engine's object config and source. The footprint is from the game's object table (homm3tools' copy).

- **It opens the Thieves' Guild window** for the visiting hero's player (both sources).
- **It shows everything**, whatever Taverns the player owns: the wiki says the same as with five towns with Taverns; the engine counts it as 20 Taverns, and 5 already fills every row.
- **It costs nothing, stays on the map and works on every visit.** The engine has no visit limit and keeps no "visited" state for it, so its status bar and popup show only the name, "Den of Thieves" (`ObjNames.txt`). The wiki names no limit either.
- **The message**, `advevent` 142: "{Den of Thieves}  Searching through the underbrush, you find the secret entrance to the Den of Thieves.  An old "acquaintance" fills you in on all he has learned since your last meeting." The part in braces is the title. The wiki's object page quotes it as the visit message.
- **Footprint**: `#E`, one blocked tile left of the entrance. Both of the object's pictures (grass and brown) have the same one.

### Not confirmed

- **Whether the message is shown before the window.** The text is in the game's file and the wiki's page quotes it, but the engine opens the window straight away and never uses the text. A web search found nothing more, and the fandom wiki couldn't be reached. Asked with the plan.

## What we decided

- **The message first, then the window**, on every visit: title "Den of Thieves", the text, OK; closing it opens the Thieves' Guild over the adventure map. Proposed; waits for the answer to the question above. Without it, the visit opens the window directly.
- **A new entity kind**, `DEN_OF_THIEVES`, with its data in `game/data/dens-of-thieves.json`: `{ "DEN_OF_THIEVES": { "name": "Den of Thieves", "footprint": [{ "x": -1, "y": 0 }], "taverns": 5 } }`. Not a bonus object: it gives nothing and opens a window, as the markets do.
- **Nothing is saved.** No new fact; after a reload the window is closed and the hero stands on the entrance.
- **Computer heroes** don't visit it: they choose their targets by what an object is worth, and it is worth nothing to them.

## Left for later

- The adventure map Tavern, which opens the Tavern window and so the Thieves' Guild: not on the roadmap as a part of its own.
- Obelisks Found ties every player at 1st until there are obelisks (7.11). A computer player's personality stays empty.
- The picture (10.1) and the visit sound (10.4).

## For the build

- **Domain**, `app/heroes/modules/thieves-guild.module.js`: `open(townId)` splits into who may look and with how many Taverns. A town: as now. A den: the hero on its entrance must be the viewing player's (`visitorOf` in `war-machine-factory.module.js` shows how), with the definition's `taverns`. `APP_COMMAND_THIEVES_GUILD_OPEN_REQUESTED` already carries only `entityId`, so it serves both. The report (`thievesGuildReport` in `game/heroes/thieves-guild.js`) takes `taverns` and doesn't change.
- **View**, `app/heroes/modules/thieves-guild-view.module.js`: `open` appends only to `.town-screen`. Without one, append to `.game-shell` and emit `APP_UI_ADVENTURE_MAP_COVERED`, then `APP_UI_ADVENTURE_MAP_UNCOVERED` on close, as `mount` in `marketplace-view.module.js` does. `close` also runs on `APP_FACT_HERO_HIRED` and `APP_FACT_TOWN_LEFT`: emit "uncovered" only when it covered the map. Add both to `produces`.
- **Outcome**, `app/heroes/interaction-outcomes.js`: a modal with the message, and the open command in `factsOnModalClosed` with `viewingPlayerOnly: true`; add the command to `heroesOutcomeEvents`.
- **The kind**: behaviour `game/heroes/entity-behaviors/den-of-thieves.js` (as `market.js`), two names in `game/heroes/interaction-kinds.js`, `game/heroes/content.js`, `DEFINITIONS_KEY_BY_KIND` in `game/heroes/status-bar-text.js`, `game/load.js` with `game/load.test.js`, `app/heroes/presentation/entities/registry.js`, the shared rule in `game/ui/entities.css`, `createGameFetch` in `tests/behavior/app.utils.js`, an `aDenOfThieves()` builder in `tests/behavior/builders.js`.
- **The tile's look**: use `footprintLayerStyle` in `app/heroes/presentation/entities/shared.js`, which PR #367 (Refugee Camp) adds. Don't copy the function once more: merge `main` after #367 is in before writing this file.
- **Keep the PRs apart**: #367 adds its lines to the same lists. Put the den's beside the dwelling's or the border guard's, not at the end. The roadmap line sits next to the Sanctuary's (7.16.8), so whichever merges second resolves that one.
- **Demo map**: entrance (8, 15), blocked tile (7, 15), both free in `scripts/demo-map.mjs`, near Valeska at (10, 13); clear of the Refugee Camp (3, 15) and the Sanctuary (11, 16).
- **Tests**: new `tests/behavior/behavior.den-of-thieves.test.js`, set up like `behavior.trading-post.test.js`; the window's readers (`queryThievesGuild`, `readFilledThievesGuildRows`, `readThievesGuildRanking`, `getThievesGuildExit`) are in `tests/behavior/town-screen.utils.js`, the message's in `adventure-panels.utils.js`.
