# One fact per decision (planned 2026-12-30)

Roadmap 9.5, work order 65. What a player decides is saved as one fact holding everything that happened, and each slice of the game state works out its own part from it. Nothing the player sees changes. The reasons are in the roadmap and in `2026-10-25-game-state-store.md` ("Consistency between facts").

No game rules are involved, so nothing was looked up: prices, garrison room and creature growth stay as they are.

## The parts

Each a PR of its own:

- **9.5.1 Building and recruiting in a town.** Built, as described below.
- **9.5.2 The end of the day.** Built, as described at the end of this note.
- **9.5.3 Everything else that is paid for**, today `fact.resources.spent` beside another fact. Split in four (2026-12-31):
  - **9.5.3a What a hero buys where one other fact already says it**: a map dwelling's or Refugee Camp's creatures, the spell book, a University or Magic University skill, a boat. Built, as described at the end of this note.
  - **9.5.3b Hiring a hero**: today the payment, `fact.hero.hired`, the tavern's new offer and the hero's selection. The offer is rolled, so it goes into the fact.
  - **9.5.3c War machines and upgrades** (Blacksmith, War Machine Factory, a town's upgrades, Hill Fort): today the payment beside the whole new artifacts or army, so they need new facts, which the hero screen, the hero exchange and the overview have to hear. Best after PR #478, which changes the hero screen's and the overview's view modules.
  - **9.5.3d Monsters who join for gold, a surrender, and the visitable objects that ask a price.** Then a look at which `emitAll` calls are left and whether each really is several facts.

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

## 9.5.2

Water Walk (7.10.10c), which this waited for, is merged. No game rules are looked up or changed.

A new day was saved by `startNewDay` (`app/heroes/modules/turn.module.js`) as `fact.week.named` (on a week's first day), `fact.turn.ended`, `fact.entities.added` with a `fact.monster.count.changed` for each new group (in a creature's month), and a `fact.hero.movementPoints.changed` for every hero of every player.

### The fact

`fact.turn.ended { turnNumber, weekName?, entities? }`, sent with `emit`.

- **The movement points are not in it.** The heroes slice works them out from the state before the day, as the kingdoms slice does the income.
- **What was rolled is in it**, so a reload can't roll it again: `weekName` (what `rollWeekName` returns, only on a week's first day) and `entities` (what `rollMonthGroups` returns, with their `count`, only when there are any).

Still facts of their own:

- `fact.player.turn.ended`, before it: each player ends their own turn, and it can end the game (`game-end.module.js:231`) before there is a new day.
- What other modules roll or decide on hearing the new day: the Portal of Summoning (`summoning-portal.module.js:75`), the Mystic Pond (`town-weekly-resources.module.js:47`) and timed events (`timed-events.module.js:116`). They don't hear a replay, so nothing is paid twice.

### Who works out what

- `game/state/core-slices.js:143` (heroes): on `fact.turn.ended`, every hero who isn't removed and whose player is still in the game (as `decideNewDay` picks them now) gets `config.content.newDayMovementPoints({ state: previousState, heroId, turnNumber, definitions })`, a new content hook beside `startingMovementPoints` (`game/heroes/content.js:92`). Without the hook: the hero's own maximum. Core code can't import the rule, as `tests/architecture/` checks.
- `game/heroes/turn-system.js:63`: `decideNewDay` becomes `newDayMovementPoints` for one hero, with the same sums (Stables until the week ends, artifacts worn, Lighthouses at sea). `turn.module.js` takes the turn number from the `turnNumber` query, plus one.
- `game/state/core-slices.js:166` (map objects): `fact.turn.ended` adds its `entities`, as `fact.entities.added` does.
- `game/heroes/state/map-objects.js:322` (`growMonsters`): the groups on the map grow first, then the new ones are added with their count, so they don't grow on the day they appear.
- `game/heroes/state/week-name.js`: takes `weekName` from `fact.turn.ended`, and keeps the last one on a day without it. `fact.week.named` stays for old saves.
- `game/heroes/state/towns.js:148` (`endTurn`): the week's name comes from the fact, or else from `weekNameOfTurn(previousState.weekName, ...)`, for old saves. `previousState` doesn't have the new name yet.

The modules that hear `fact.turn.ended` run after every slice, so `summoning-portal.module.js` finds the new week's name in the state as before.

### Old saves

The old facts stay saved facts and their handlers stay. An old new day replays as the week's name, a `fact.turn.ended` with only `turnNumber`, then the groups and each hero's movement points, which replace what the slice worked out. `APP_FACT_WEEK_NAMED` (`app/heroes/events.js:121`) is then only in old saves, and says so in a comment.

### Who has to listen to something new

These redrew on the facts that went away, and do on `fact.turn.ended`:

| Listener | Hears today | Does now on `fact.turn.ended` |
|---|---|---|
| Hero list's movement bars and Next Hero, `hero-panel.module.js:366` | movement points | already heard at `:337`: `renderMovementPoints` as well |
| The map's objects, `entity-view.module.js:247` | entities added | new subscription, `render` only when the fact has `entities`: drawing the map again every day would be slow |
| Owner flags, `owner-flag-view.module.js:126` | entities added | the same, `showAllFlags` only with `entities`; it has to run after the objects are drawn, as now |

The route's preview and the cursor need nothing new: on a new day, and after a reload, the hero panel announces the selected hero again (`ui.hero.selected`), and both redraw on that.

`shipyard-view.module.js:81` hears entities added only for a boat, so it doesn't change. Computer players read the state when their turn starts. `turn.module.js` no longer produces `APP_FACT_WEEK_NAMED`, `APP_FACT_ENTITIES_ADDED` and `APP_FACT_MONSTER_COUNT_CHANGED`; it keeps `APP_FACT_MOVEMENT_POINTS_CHANGED` for steps and skills.

### Refactor first

None is worth a commit of its own: turning `decideNewDay` into a rule for one hero is the part itself.

### Tests

On 2026-12-30, before any change, `behavior.{end-turn,end-turn-reminder,calendar,special-weeks,computer-turns,cursor,sleeping-heroes,army-movement-points,artifacts-morale-luck-movement,lighthouses,boats,timed-events,town-summoning-portal,town-mystic-pond,town-events,reload-property,saved-games}`, `tests/architecture` and `game` pass (977 tests, 93 s). They cover full points for both heroes of a player, artifacts, Navigation and Lighthouses at sea, routes turning affordable, the week's and month's windows, growth and groups, and most reloads. Also run `multiple-heroes`, `stat-boosting-objects`, `persistence`, `adventure-keys`, `fly`, `water-walk`, `minimap*` and `kingdom-overview*`, and the reload property test on more games than usual.

The new behavior scenarios passed before the change; each was seen red with the heroes slice no longer restoring the points. Old saves can't be made in a behavior test, so they are a unit test on `combineSlices`, as `saved-purchases.test.js` is.

`tests/behavior/behavior.cursor.test.js`

- given a hero with no movement points left and the mouse on a tile they reach tomorrow when the player ends the day with the E key then the cursor is the horse for today

`tests/behavior/behavior.persistence.test.js`

- given a route past today's movement points and the day ended when the app reloads then the part the hero reaches in the new day is no longer red

`tests/behavior/behavior.stat-boosting-objects.test.js`

- given a hero who visited the Stables and the next day started when the page reloads then the hero still has the Stables' extra movement points

`game/heroes/state/saved-new-days.test.js` (new)

- given a new week saved as separate week, day and movement points facts when it is replayed then the town grows by the week's creatures once
- given a creature's month saved as separate week, day, group and count facts when it is replayed then each group is on the map once with its saved count
- given a new day saved with each hero's movement points when it is replayed then the heroes have the saved points

`game/heroes/turn-system.test.js` (changed)

- "every player's heroes get their movement points back" checks the state after `fact.turn.ended` instead of what `decideNewDay` returns

Nothing the player sees changes, so there are no screenshots.

## 9.5.3a

Built 2026-12-31. No game rules are looked up or changed.

### The facts

All keep their names, so old saves still load, and gain `player` and `cost`:

- `fact.dwelling.creatures.recruited { entityId, creature, count, heroId, player, cost? }`. `cost` is the total. Creatures that join for free (a level 1 dwelling) have none.
- `fact.hero.spellBook.bought { heroId, entityId, player, cost }`.
- `fact.hero.secondarySkill.learned { heroId, skill, level, player, cost }` from a University. From a level-up or a Witch Hut it stays without `cost`.
- `fact.entities.added { entities, player, cost }` for a boat from a Shipyard. A boat from Summon Boat stays without `cost`.

### Who works out what

- `game/heroes/state/kingdoms.js:123`: `payForPurchase` handles these four too. The resource bar follows by itself (`RESOURCE_CHANGING_FACTS`).
- `game/heroes/state/hero-details.js:238` (`heroDetailsSlice`): a new handler for `fact.dwelling.creatures.recruited` puts the creatures in the hero's army with `addToArmy` (`game/heroes/creature-recruitment.js:87`), only when the fact has a `heroId`. It can't go by `cost`, as `garrisonAfterRecruit` in `towns.js:137` does, because free creatures have none. It must check `heroId` itself: `updateHero` (`game/state/core-slices.js:24`) takes a missing one to mean the scenario's first hero, which would give an old save's creatures twice.
- The dwelling's stock (`game/heroes/state/map-objects.js:183`) and the camp's (`refugee-camps.js:11`), the skill, the book and the boat are handled as today.
- `recruitCost` (`game/heroes/creature-recruitment.js`) works out the total for the towns' and the dwellings' recruits.
- The modules emit one fact with `emit` and keep every check they have: `dwellings.module.js:73-101` (`recruitedFacts` goes; `joinArmy` still works out whether there is room), `mage-guild.module.js:221`, `university.module.js:137`, `shipyard.module.js:135`. `APP_FACT_RESOURCES_SPENT` leaves the `produces` of all four, `APP_FACT_HERO_ARMY_CHANGED` that of the dwellings. The Mage Guild keeps `emitAll` for its rolled spells (`:153`).

### Who has to listen to something new

Only the info box: `info-box.module.js:425` redraws the selected hero's army on `fact.hero.army.changed`, and has to on `fact.dwelling.creatures.recruited`. The others that hear the army change (hero screen, hero exchange, garrison window, town screen, Kingdom Overview) can't be open while the map's recruit window is. `tavern.module.js:312` hears `fact.resources.spent`, but none of these purchases can be made while the Tavern's window is open.

`dwelling-recruit-view.module.js:45`, `shipyard-view.module.js:81`, `entity-view.module.js:248` and `owner-flag-view.module.js:127` already hear the facts that stay. Computer players send the same commands and read the state after each, so they don't change.

### Old saves

A fact without `cost` pays nothing, and a dwelling recruit without `heroId` adds nothing to an army: the `fact.resources.spent` and `fact.hero.army.changed` saved beside them do so, as before.

### Refactor first

None: 9.5.1 already left `payForPurchase` and `RESOURCE_CHANGING_FACTS` to build on.

### Tests

On 2026-12-31, before any change, `behavior.{map-dwellings,refugee-camp,mage-guild,university,town-magic-university,town-shipyard,map-shipyard,computer-recruiting,computer-towns,info-box,info-box-army,hud,boats,reload-property,scholar,visit-again}`, `game/heroes/state` and `tests/architecture` pass (537 tests, 36 s). They cover each price, each purchase, free creatures, a full army, and most reloads. Also run `summon-boat`, `secondary-skills`, `witch-hut`, `hero-levels`, `persistence` and `saved-games`, and the reload property test on more games than usual.

The new behavior scenarios fill the gaps. They passed before the change, so each was seen red by breaking the code it covers. In the old dwelling recruit's test the hero who recruits isn't the scenario's first, or it would pass without the `heroId` check. The prices of the spell book, the University and the boat are constants in the code, so only the dwelling can be tested with a changed price. Old saves are unit tests on `combineSlices`, as in 9.5.1.

`tests/behavior/behavior.map-dwellings.test.js`

- given Archers bought before their price changed when the page reloads then the gold is what was left after paying the old price

`tests/behavior/behavior.mage-guild.test.js`

- given a bought spell book when the page reloads then the gold is what was left after paying for it

`tests/behavior/behavior.town-shipyard.test.js`

- given a boat built in the town when the page reloads then the gold and wood are what was left after paying for it

`game/heroes/state/saved-purchases.test.js`

- given a dwelling recruit saved as separate payment, recruit and army facts when it is replayed then it is paid for once and the hero gets the creatures once
- given a (spell book / University skill / boat) saved as separate payment and purchase facts when it is replayed then it is paid for once

Nothing the player sees changes, so there are no screenshots.

## 9.5.3b

Planned 2026-12-31. No game rules are looked up or changed: the price, the offer's rolls and the movement points on hiring stay as `2026-10-25-tavern.md` has them.

### The fact

Hiring is saved today by `hire` (`app/heroes/modules/tavern.module.js:222`) as `fact.resources.spent`, `fact.hero.hired`, `fact.tavern.heroesOffered` and `fact.hero.selected`. It becomes one, sent with `emit`:

`fact.hero.hired { heroId, player, tile, entityId, name, heroClass, army, warMachines?, movementPoints, spellPoints?, cost, offer }`

- It keeps its name and what it holds, and gains `cost` and `offer: { heroes, rumour }`, what the player's taverns offer from then on. The hero who takes the hired one's place is rolled, so a reload must not roll them again.
- The selection isn't in it: hiring a hero always selects them, so the players slice works it out.
- `fact.tavern.heroesOffered` stays for the first tavern opened in a week, where nothing is hired, and `fact.hero.selected` for every other selection.

### Who works out what

- `game/heroes/state/kingdoms.js:123`: `payForPurchase` handles it too. The resource bar follows by itself (`RESOURCE_CHANGING_FACTS`).
- `game/heroes/state/tavern.js:43` (`tavernSlice`): a new handler sets the player's offer to `offer`, when the fact has one.
- `game/state/core-slices.js:78` (`playersSlice`): the handler of `fact.hero.selected` becomes a function that `fact.hero.hired` uses as well. This is core code, and so is the fact.
- The heroes, map objects and hero details slices add the hero as today.
- `tavern.module.js`: `offerHeroes` returns the offer instead of an event, for both `open` (which sends `fact.tavern.heroesOffered` with `emit`) and `hire`. Every check in `hire` stays. `emitAll` leaves the module, `APP_FACT_RESOURCES_SPENT` and `APP_FACT_HERO_SELECTED` leave its `produces`, and `APP_FACT_RESOURCES_SPENT` its subscriptions and `consumes`: nothing else can be bought while the Tavern's window is open.

### Who has to listen to something new

Only the hero panel, `hero-panel.module.js:293`: after listing the new hero it has to call `selectHero`, as it does on `fact.hero.selected` (`:309`), and its `ui.hero.selected` tells the info box, town list, town module, cursor, route preview, keys, spell book button, Adventure Options and music. The list has to be updated first.

Without it nothing visible goes wrong today: the adventure panel is hidden while a town is open, and on leaving the town the panel selects the hero standing there (`:357`). So no test can see it missing. It keeps those modules' selection the same as the state's in the meantime.

The other listeners of `fact.hero.selected` hear `ui.hero.selected` too, except the hero screen (`hero-screen-view.module.js:592`), which can't be open while the Tavern is. The listeners of `fact.hero.hired` (map, owner flags, minimap, town screen, Mage Guild, Tavern and Thieves' Guild windows) don't change. Computer players don't hire yet (8.4.9).

### Old saves

A hire without `cost` pays nothing and one without `offer` leaves the offer alone: the payment and the offer saved beside it do so, as before. The hero is selected twice, with the same result.

### Refactor first

None: `payForPurchase` and `RESOURCE_CHANGING_FACTS` are there from 9.5.1, and reshaping `offerHeroes` is the part itself.

### Tests

Tried on 2026-12-31 in a throwaway copy. Before the change `behavior.{town-tavern,hero-in-tavern,mage-guild,secondary-skills,logistics,music,thieves-guild,multiple-heroes,hero-defeat,hud,info-box,town-list,adventure-keys,battle-retreat,battle-surrender,reload-property,spell-points,scenario-loss,days-without-town}`, `game/heroes/state`, `game/heroes/tavern` and `tests/architecture` pass (577 tests, 87 s). With the change, those, `army-movement-points`, `computer-attacks`, `enemy-hero-battle`, all of `game` and the three new scenarios pass (1218 tests, 91 s). Also run `persistence`, `saved-games` and `save-files`.

They already cover the price, the hired hero and their army after a reload, the selection, and the hero who takes the hired one's place. The reload property test never opens a Tavern, so it says little here.

The new scenarios fill the gaps. They pass before the change too, so each is seen red by breaking the code it covers: leaving out the offer's handler, taking the price from the definitions. The old save's test needs a `tavern.cost` in its definitions, or it would pass with the price taken from there.

`tests/behavior/behavior.town-tavern.test.js`, "after a reload"

- given a hired hero when the page reloads then the tavern still offers the hero who took their place
- given a hero hired before the price changed when the page reloads then the gold is what was left after paying the old price

`game/heroes/state/saved-purchases.test.js`

- given a hire saved as separate payment, hire, offer and selection facts when it is replayed then it is paid for once, the tavern has the saved offer and the hero is selected

When it is built, `2026-10-25-tavern.md:19` has to say that hiring is one fact.

Nothing the player sees changes, so there are no screenshots.
