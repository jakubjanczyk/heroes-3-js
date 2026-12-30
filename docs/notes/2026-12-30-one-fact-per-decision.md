# One fact per decision (planned 2026-12-30)

Roadmap 9.5, work order 65. What a player decides is saved as one fact holding everything that happened, and each slice of the game state works out its own part from it. Nothing the player sees changes. The reasons are in the roadmap and in `2026-10-25-game-state-store.md` ("Consistency between facts").

No game rules are involved, so nothing was looked up: prices, garrison room and creature growth stay as they are.

## The parts

Each a PR of its own:

- **9.5.1 Building and recruiting in a town.** Built, as described below. What is left of 9.5 is the other two parts.
- **9.5.2 The end of the day**: `fact.turn.ended` alone, with the heroes slice restoring every hero's movement points in place of a `fact.hero.movementPoints.changed` for each (`startNewDay`, `app/heroes/modules/turn.module.js:80`). The week's name and a creature month's new groups are rolled, so the plan has to say whether they go in the same fact. It changes the movement state Water Walk (7.10.10c) is changing, so it waits for that to be merged.
- **9.5.3 Everything else that is paid for**, today `fact.resources.spent` beside another fact: a map dwelling's creatures, a hired hero, the spell book, war machines (Blacksmith and War Machine Factory), a boat, upgrades (town and Hill Fort), University skills, monsters who join for gold, a surrender and the visitable objects that ask a price. Then a look at which `emitAll` calls are left and whether each really is several facts. Probably more than one PR; split it when it is planned.

## 9.5.1

### The facts

Both keep their names, so old saves still load, and gain who paid and how much:

- `fact.town.building.built { entityId, buildingId, player, cost }`. A town event's building (`byEvent`, `timed-events.module.js:49`) and the Grail building (`town-grail.module.js:68`) are free and have no `cost`.
- `fact.town.creatures.recruited { entityId, tier, source?, creature, count, player, cost }`. `cost` is the total for all of them, `{ GOLD_PILE: 600 }`.

`entityId` stays the town's id, though the roadmap first said `townId`: old saves and every listener use it. The cost is in the fact so that a saved game keeps what was paid when a price in the data changes later. No slice may look the price up.

### Who works out what

- `game/heroes/state/kingdoms.js:88`: both facts take `cost` from `player`'s resources; a fact without `cost` takes nothing.
- `game/heroes/state/towns.js:126`: `recruitCreatures` also puts the creatures in the garrison with `addToArmy` (`game/heroes/creature-recruitment.js`), when the fact has a `cost`. `buildBuilding` (`:107`) doesn't change.
- `app/heroes/modules/town.module.js:112` (`recruit`) and `:152` (`build`) emit one fact each, with `emit`. They keep every check they have: the recruit still works out whether the garrison has room before it emits. `APP_FACT_RESOURCES_SPENT` leaves the module's `produces`; `APP_FACT_TOWN_GARRISON_CHANGED` stays, for moving stacks.

### Old saves

An old recruit is three facts: `fact.resources.spent`, `fact.town.creatures.recruited` without `cost`, and `fact.town.garrison.changed` with the whole garrison. An old build is two. A fact without `cost` therefore pays nothing and adds nothing to the garrison, and the facts beside it do so as before. `fact.resources.spent` and `fact.town.garrison.changed` stay saved facts either way.

### Who has to listen to something new

A recruit no longer sends `fact.town.garrison.changed` or `fact.resources.spent`, and a build no longer sends the second. These redraw on them today:

| Listener | Hears today | Has to hear too |
|---|---|---|
| The open town screen, `town.module.js:437` | garrison changed | recruited, with `hearsReplay: true` as the others |
| Info box with a town selected, `info-box.module.js:439` | garrison changed | recruited |
| Kingdom Overview's list, `kingdom-overview-view.module.js:437` | garrison changed; recruited only closes the window (`:438`) | recruited, for the list too |
| Resource bar, `hud.module.js:140` | resources spent | built and recruited (see the refactor) |

The tavern also hears `fact.resources.spent` (`tavern.module.js:312`), but its window can't be open during a build or a recruit, so it doesn't change. `town-recruit-view.module.js:136`, `town-hall-view.module.js:225`, `town-list.module.js:126`, `minimap-view.module.js:554`, `mage-guild.module.js:291`, `summoning-portal.module.js:77` and `town-visit-bonuses.module.js:51` already hear the facts that stay.

The computer players send the same commands (`computer-players.module.js:179`, `:324`) and read the state after each, so they don't change.

### Refactor first

`hud.module.js:129-143` lists by hand the facts that change resources, and the kingdoms slice lists them again. This part adds two to both lists and 9.5.3 more. In a first commit, `kingdoms.js` exports the names its slice handles as `RESOURCE_CHANGING_FACTS` (`Object.keys(kingdomsSlice.on)`) and the resource bar subscribes to those, so a new fact that costs something can't be forgotten there. Small, and covered by `behavior.hud.test.js`, `behavior.resources.test.js` and the town tests.

### Tests

The safety net is there. On 2026-12-30, before any change, `behavior.{town-recruitment,town-buildings,town-summoning-portal,kingdom-overview-towns,computer-towns,computer-recruiting,town-events,reload-property,info-box,hud}` and `tests/architecture` pass (312 tests, about 40 s). They cover the cost, the garrison, the creatures left, a full garrison and both reloads. Also run `town-box`, `town-list`, `town-grail`, `town-mystic-pond`, `town-visit-buildings`, `saved-games`, `save-files` and `resources`, and the reload property test on more games than usual.

The new scenarios fill what those don't check. The behavior ones pass before the change, so each is seen red by breaking the code it covers (dropping the new subscription, looking the price up). An old save can't be made in a behavior test, so those two are unit tests on `combineSlices([townsSlice, kingdomsSlice])` in `game/state/combine-slices.js`.

`tests/behavior/behavior.town-recruitment.test.js`

- given recruits bought before their creature's price changed when the page reloads then the resources are what was left after paying the old price

`tests/behavior/behavior.town-buildings.test.js`

- given a building built before its price changed when the page reloads then the resources are what was left after paying the old price

`tests/behavior/behavior.town-summoning-portal.test.js`

- after recruiting from the portal and reloading, the garrison, the resources and the creatures left in the portal are as they were

`tests/behavior/behavior.kingdom-overview-towns.test.js`

- given a selected town when the player recruits for it in the overview and closes it then the info box shows the recruits in the garrison

`game/heroes/state/saved-purchases.test.js` (new)

- given a recruit saved as separate payment, recruit and garrison facts when it is replayed then it is paid for once and the garrison gets the creatures once
- given a building saved as separate payment and building facts when it is replayed then it is paid for once
