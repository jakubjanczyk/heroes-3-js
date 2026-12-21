# Black Market (2026-12-20)

Roadmap 7.16.6, work order 74. A map object where a visiting hero buys artifacts, in the trading window the Marketplace (7.16.1) and the Trading Post (7.16.2) built (`docs/notes/2026-11-26-trading.md`). Kept in its own note so it doesn't clash with the War Machine Factory part (7.16.5), which adds to the trading note at the same time.

Checked against the Heroes 3 wiki's raw page source (Black Market, Artifact Merchants, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/ObjNames.txt`), the reference engine's market config (`blackMarket`), its Black Market object (visit, new turn, popup), its market artifact roll, its artifact-buying window and trade code, its game settings (`blackMarketRestockPeriod`), and the game's object table (homm3tools' copy) for the tiles.

## Rules

- **Any hero can visit, every time**: stepping onto the entrance opens the window straight away, no message first; no owner, flag or visit limit (engine: the visit opens the market window, as the Trading Post's; the wiki names no limit).
- **Seven artifacts**: three treasure, three minor and one major (wiki; the engine rolls the same seven, in that order). No relics, no combination artifacts, no Spell Scroll or tomes of magic (wiki: "Spell Scrolls or tomes of magic cannot be found"; the engine only rolls hero-wearable artifacts of the asked class, and combination artifacts never; our tomes are relics, the scroll its own class, the war machines no class, so the class rule alone keeps them out).
- **Each artifact is rolled on its own** (engine: seven independent picks), so the same artifact can be offered twice. The wiki says nothing; we follow the engine.
- **Never restocked**: what is bought is gone for good (wiki: "Unlike Artifact Merchants, the Black Market is never restocked"; the engine rolls on day 1 only, as its restock period setting is 0). The roadmap line said "again each month": that is the town's Artifact Merchants; corrected.
- **The price** is the artifact's cost (`cost` in `artifacts.json`) × 2.5 in gold, the Artifact Merchants' price with five Marketplaces (wiki: "basic price x 2.5"; engine: `cost / ((5 + 3) / 20)`, rounded to the nearest, at least 1). A 1000-gold Helm costs 2500 gold.
- **Paying with another resource** (engine only): the left panel lists all seven resources, and an artifact can be bought with any of them, at `round(cost × 2.5 / (worth / 2))` with Wood and Ore worth 250 and the rare ones 500, so the Helm is 20 Wood or Ore, or 10 of a rare one. The wiki says nothing; we follow the engine.
- **Where the artifact goes**: the first free slot it fits, else the backpack, as any found artifact (engine: first available position). With no free slot and a full backpack (64, `BACKPACK_CAPACITY`) the trade is refused with "There is not enough room in your backpack." (`core.genrltxt.326`).
- **The window** (engine's artifact-buying window, the same frame as the Marketplace's):
  - title the object's name, **"Black Market"** (`ObjNames.txt`);
  - left **"Kingdom Resources"** (`core.genrltxt.270`) with the seven resources and amounts, as now; right **"Available for Trade"** (`core.genrltxt.168`) with the seven artifacts, a bought one's place left empty;
  - with a resource picked, each artifact shows its price in that resource;
  - the merchant's line: nothing picked, `core.genrltxt.163` (as now); both picked, "I can offer you the %s for %d %s of %s." (`core.genrltxt.267`): "I can offer you the Helm of the Alabaster Unicorn for 2500 units of Gold."; after a purchase, `core.genrltxt.162`, and both picks are cleared (as now);
  - no quantity slider: one artifact a trade. The strip shows the resource with the price and the artifact. Trade is off until both are picked and while the player can't pay; Done closes it.
- **Status bar and right-click popup**: the name "Black Market" (`ObjNames.txt`). The game's object has no description text (the engine's "(Artifacts offered for sale)" with the artifacts' pictures, once visited, is the engine's own wording, not a game text).
- **The tiles**, from the game's object table (homm3tools' copy, `Black Market0`), the same as the Trading Post's:

  ```
  #E
  ```

  Footprint from the entrance: (-1, 0).

## What we decided

- The Black Market is a `MARKET` (the Trading Post's kind, as the trading note foresaw): `game/data/markets.json` gets `BLACK_MARKET: { name: "Black Market", footprint: [{x:-1,y:0}], marketplaces: 5, sells: "artifacts", stock: ["TREASURE","TREASURE","TREASURE","MINOR","MINOR","MINOR","MAJOR"] }`. The map behaviour, drawing, status bar name and visit outcome are the Trading Post's, so no new entity kind.
- **When the artifacts are rolled**: on the first visit, as the University's skills (7.16.4): nobody sees them before, so it looks the same as rolling on day 1 and needs no game-start roll. Saved as a new fact `fact.blackMarket.stocked { entityId, artifacts }` in a new state slice `game/heroes/state/black-markets.js`. A scenario entity can set `"artifacts"` (seven ids) to fix them (tests, the demo map); still saved by the same fact on the first visit.
- **A purchase is one fact**, `fact.blackMarket.artifactBought { entityId, player, heroId, artifact, slot, given: { GOLD_PILE: 2500 } }`: the black-market slice empties that place, the kingdoms slice takes the resource, the hero slice puts the artifact on (`putOnArtifact`). One fact per decision (9.5).
- The marketplace domain module opens the window in a third mode, `artifacts`, for a market whose data `sells` artifacts; only the viewing player's hero standing on the entrance can buy, as at the Trading Post. Prices are worked out in `game/heroes/black-market.js` (pure): `artifactPrice(cost, resourceType)` and `rollBlackMarketStock(stock, definitions, random)`, which uses `randomArtifactOfClass` (`game/heroes/artifacts.js:30`).
- The view draws the seven artifacts by name (no artifact pictures yet, as elsewhere) in the right panel, with the price under each once a resource is picked.
- Paying with any resource and allowing doubles follow the engine.
- The popup shows the name only.
- The computer's heroes don't visit it (8.4).
- On the demo map: entrance at (7, 9), blocked tile (6, 9), both free today (`node scripts/demo-map.mjs`; check again at build time, as other parts add objects), with a fixed stock.

## Left for later

- **The Artifact Merchants** in Tower, Dungeon and Conflux towns: the same window over the town, one stock shared by all merchants, restocked each month, priced by the player's Marketplaces; and selling artifacts (the window's other tab). A part of its own.
- Right-clicking an artifact in the window for its popup; status bar help inside the window (no trading window has it yet).
- Artifact pictures (10.1).
- The computer using it (8.4).
- Artifacts the scenario disallows not being rolled (scenario options, 9.1).

## For the build

- Data: `game/data/markets.json` (entry above); `tests/behavior/behavior.trading-post.test.js:34` shows a test passing its own `markets` definitions.
- Domain: `app/heroes/modules/marketplace.module.js`: `marketTraderOf` `:41`, `show` `:100` (branch to an `showArtifacts` for `sells: "artifacts"`), `trade` `:120` (a new `command.blackMarket.purchase.requested { entityId, artifactIndex, given }`), `entitiesOfKind` `:224`; random from the module config as `app/heroes/modules/visitable-objects.module.js:134` does.
- Facts: `app/events.js` beside `APP_FACT_UNIVERSITY_SKILLS_ROLLED` (`:234`) and in the saved facts list; slice like `game/heroes/state/universities.js`; hero side like `fact.artifact.pickedUp` (`game/heroes/state/hero-details.js:248`); resources in `game/heroes/state/kingdoms.js` (as `fact.resources.traded`).
- Full backpack: `hasFullBackpack` and `canWear` (`game/heroes/artifacts.js:27`, `:191`); message in the window's own message box as the view shows others.
- View: `app/heroes/modules/marketplace-view.module.js` (`sellsCreatures` `:53`, title `:246`): a third mode; markup in `index.html`'s marketplace dialog.
- Tests: new `tests/behavior/behavior.black-market.test.js`, set up like `behavior.trading-post.test.js` with `aMarket().ofType('BLACK_MARKET')` or an `aBlackMarket()` builder beside `aMarket()` (`tests/behavior/builders.js:232`) with `offering(...artifacts)`; trading-window helpers in `tests/behavior/town-screen.utils.js:709-860` (`queryMarketplace`, `readMerchantLine`, `pickResourceToGive`, `trade`, `closeMarketplace`), plus new `pickArtifactToBuy` / `readArtifactsForSale` there; hero screen helpers to see the bought artifact.

## Not checked

- The window's exact layout beyond the engine's (no screenshot of the game's Black Market window).
