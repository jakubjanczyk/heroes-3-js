# One fact per decision (planned 2026-12-30)

Roadmap 9.5, work order 65. What a player decides is saved as one fact holding everything that happened, and each slice of the game state works out its own part from it. Nothing the player sees changes. The reasons are in the roadmap and in `2026-10-25-game-state-store.md` ("Consistency between facts").

No game rules are involved, so nothing was looked up: prices, garrison room and creature growth stay as they are.

## The parts

Each a PR of its own:

- **9.5.1 Building and recruiting in a town.** Built, as described below.
- **9.5.2 The end of the day.** Built, as described at the end of this note.
- **9.5.3 Everything else that is paid for**, today `fact.resources.spent` beside another fact. Split in five (2026-12-31), in seven since 2027-01-01 and in eight since 2027-01-02:
  - **9.5.3a What a hero buys where one other fact already says it**: a map dwelling's or Refugee Camp's creatures, the spell book, a University or Magic University skill, a boat. Built, as described at the end of this note.
  - **9.5.3b Hiring a hero**: today the payment, `fact.hero.hired`, the tavern's new offer and the hero's selection. The offer is rolled, so it goes into the fact. Built, as described at the end of this note.
  - **9.5.3c War machines and upgrades** (Blacksmith, War Machine Factory, a town's upgrades, Hill Fort): today the payment beside the whole new artifacts or army, so they need new facts, which the hero screen, the hero exchange and the overview have to hear. Best after PR #478, which changes the hero screen's and the overview's view modules.
  - **9.5.3d Monsters who join a hero, and a surrender.** Built, as described at the end of this note.
  - **9.5.3e What a visited object sells**: the Schools of War and Magic, the Tree of Knowledge and the Cartographers. Built, as described at the end of this note.
  - **9.5.3f A finished quest** (Seer's Hut, Quest Guard): its price can be resources, artifacts or creatures and its reward nearly any kind of gain, each its own fact before. Built, as described at the end of this note.
  - **9.5.3g What a visit gives at once**: everything but artifacts that a hero gets by entering an object or an unguarded event tile, in the fact that says they entered it. Planned at the end of this note.
  - **9.5.3h What is found**: an artifact found on a visit, Pandora's Boxes, creature banks, the Warrior's Tomb and guarded event tiles, then a look at which `emitAll` calls are left and whether each really is several facts. After 8.4.10a, which changes `hero-artifacts.module.js`: that module has to hear of the artifacts in the new fact.

9.5.3e was one part until 2027-01-01, thought to need all fourteen kinds of gain (`EVENTS_BY_GAIN`, `visitable-objects.module.js:67`). The data says otherwise: only five objects have a `cost`, and they give primary skills, a level or a map. Only quests combine a price with any gain, so they became a part of their own.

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

Built 2026-12-31. No game rules are looked up or changed: the price, the offer's rolls and the movement points on hiring stay as `2026-10-25-tavern.md` has them.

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

Nothing the player sees changes, so there are no screenshots.

## 9.5.3d

Built 2026-12-31. No game rules are looked up or changed: the price of joining, the free slot it needs and the price of a surrender stay as `2026-12-02-wandering-monsters.md` and `game/heroes/surrender.js` have them.

### Monsters who join

Saved before by `joinFacts` (`app/heroes/interaction-outcomes.js`) as `fact.resources.spent` (when they ask for gold), `fact.hero.army.changed` with the whole army, and `fact.entity.removed`. Now it is one:

`fact.entity.removed { entityId, player, heroId, joined: { creature, count }, cost? }`

- It keeps its name because the group leaving the map is what most listeners need: the map, minimap, cursor, quest targets (`quest-targets.js:26`, which reads `player`) and the end of the game don't change. A new name would need all of them, and the hero screen and Kingdom Overview, which PR #478 is changing.
- `joined` says what joined, not the army after it. `cost` is `{ GOLD_PILE: price }`, left out when they join for free.
- A group that flees, or joins a full army, leaves with neither, as today. It costs nothing.

### A surrender

Saved before by the handler of `command.battle.surrender.requested` (`app/heroes/modules/battle.module.js`) as `fact.resources.spent`, `fact.resources.gained` for the enemy, and `fact.battle.finished`. Now it is one:

`fact.battle.finished { outcome: 'surrendered', side?, player, cost, paidTo }`

`paidTo` is the enemy hero's player. What closing the results window does (`fact.battle.ended`, the hero going to the tavern) stays as it is: the player decides that later, and a reload can come in between.

### Who works out what

- `game/heroes/state/kingdoms.js`: `fact.entity.removed` uses `payForPurchase`. `fact.battle.finished` takes `cost` from `player` and gives it to `paidTo`, and does nothing without `cost`. The resource bar follows by itself (`RESOURCE_CHANGING_FACTS`).
- `game/heroes/state/hero-details.js:239`: a new handler of `fact.entity.removed` uses `recruitIntoArmy` with `joined`, only when the fact has it. Nearly every removal has no `heroId`, and `updateHero` takes a missing one to mean the scenario's first hero, so the check matters.
- `joinFacts` needs the count and creature the outcome already has (`count`, `entityType`; `game/heroes/entity-behaviors/monster.js:58`). `joinedArmy` stays: it says whether there is room, also for the computer's answer (`computerChoice`).
- `finishAs` (`battle.module.js:814`) takes the payment as an extra argument.
- `APP_FACT_RESOURCES_SPENT` and `APP_FACT_HERO_ARMY_CHANGED` leave `heroesOutcomeEvents`; nothing else in that file sends them. `APP_FACT_RESOURCES_SPENT` and `APP_FACT_RESOURCES_GAINED` leave the battle module's `produces`.

### Who has to listen to something new

The end of the game (`game-end.module.js`) heard the enemy's gain, so it checks after `fact.battle.finished`: the price can take a computer player to a "gather gold" goal, which ends the game at once.

The info box: `info-box.module.js:426` redraws the selected hero's army on `fact.hero.army.changed`, and has to on `fact.entity.removed` with `joined`. The other listeners of the army change (hero screen, hero exchange, garrison window, town screen, Kingdom Overview) can't be open while the monsters' question is. Computer players answer through the same outcome (`otherPlayersChoice`), so they don't change.

### Old saves

An `entity.removed` without `joined` and a `battle.finished` without `cost` do only what they do today; the payment and army facts saved beside them do the rest.

### Refactor first

None: `payForPurchase`, `RESOURCE_CHANGING_FACTS` and `recruitIntoArmy` are there from the earlier parts.

### Tests

On 2026-12-31, before any change, `behavior.{monsters,battle-surrender,battle-retreat,battle-results,hero-in-tavern,computer-battles,seers-hut,quest-log,hud,info-box,info-box-army,secondary-skills,reload-property,saved-games,prison,keymasters,thieves-guild}`, `game/heroes/state` and `tests/architecture` pass (614 tests, 54 s). They cover the price and the army when a group joins, a full army, too little gold, a free join after a reload, and the player's gold after a surrender and a reload. Also run `computer-objects`, `computer-attacks`, `enemy-hero-battle`, `quest-guard`, `scenario-victory`, `persistence` and `save-files`, and the reload property test on more games than usual.

No test looks at a paid join after a reload. The new behavior scenarios pass before the change too, so each was seen red by breaking the code it covers.

`tests/behavior/behavior.monsters.test.js`, "joining"

- given a group that joined for gold before its creature's price changed when the page reloads then the gold is what was left after paying the old price

`tests/behavior/behavior.battle-surrender.test.js`, "against a blue hero"

- given a hero surrendered before their creatures' price changed when the page reloads then the gold is what was left after paying the old price
- given a hero surrendered when the player opens the Thieves' Guild then the blue player, now richer by the price, ranks first in gold

For the last one blue has to pass red only because it was paid: blue starts with 7500, so with a price of 550 red starts with 8300 (7750 against 8050 after). It needs two red towns with a Tavern, as one doesn't show the gold.

`tests/behavior/behavior.scenario-victory.test.js`, "gather a resource" (not in the plan, found from the architecture report)

- given computer players can win by it when the price of the player's surrender takes blue to the amount then the enemy has collected it at once

`game/heroes/state/saved-purchases.test.js`

- given a group that joined for gold saved as separate payment, army and removal facts when it is replayed then it is paid for once and the hero gets the creatures once
- given a surrender saved as separate payment, gain and battle facts when it is replayed then it is paid for once and the enemy gets the gold once

In the first, the hero who gets the creatures isn't the scenario's first, or a missing `joined` check could go unnoticed.

Nothing the player sees changes, so there are no screenshots.

## 9.5.3e

Planned and built 2027-01-01. No game rules are looked up or changed: prices, gains, Learning and messages stay as `2026-10-29-visitable-objects.md` and the data have them.

### Before

Saying yes to a price goes through `give` (`app/heroes/modules/visitable-objects.module.js`), one `emit` after another:

| Object | Saved before |
|---|---|
| Schools of War and Magic | `fact.resources.spent`, `fact.hero.primarySkills.gained`, `fact.hero.bonusObject.visited` |
| Tree of Knowledge | `fact.resources.spent` (unless it is free), `fact.hero.bonusObject.visited`, then `fact.hero.experience.gained` from `hero-levels.module.js` |
| Cartographer, on land and at sea | `fact.resources.spent`, `fact.map.revealed` |

The free objects used once per hero (Learning Stone, Mercenary Camp, Marletto Tower, Star Axis, Garden of Revelation, Arena, Library of Enlightenment, and the town buildings that work the same way) take the same way without the payment, so they change with them.

### The facts

Both keep their names, so old saves still load:

- `fact.hero.bonusObject.visited { heroId, entityId, entityType, player, cost?, primarySkills?, experience? }`. `primarySkills` is the sum of the visit's `primarySkills` gains. `experience` is what the hero really gets, with Learning (`experienceWithLearning`, `game/heroes/secondary-skills.js:158`).
- `fact.map.revealed { entityId, heroId, player, terrain, cost }`.

Still facts of their own:

- `fact.mapObject.visited` and the rolled values: saved as the hero walks in, before the question is answered.
- `fact.hero.leveledUp`: its primary skill and its offer of skills are rolled, and a hero can go up several levels, with a question between them.
- Any other kind of gain from an object used once per hero, which no object in the data has, and the payment for an object with a `cost` that is neither used once per hero nor sells a map. Both go on as today, so that a new object is still only data. Quests paid that way too until 9.5.3f.

### Who works out what

- `game/heroes/state/kingdoms.js:123`: `payForPurchase` handles both facts. The resource bar follows by itself (`RESOURCE_CHANGING_FACTS`).
- `game/heroes/state/hero-details.js:265`: `fact.hero.bonusObject.visited` also adds `primarySkills` (with `addSkills`, as `:268` does) and `experience`, when the fact has them.
- `visitable-objects.module.js`, `give`: for `visits === 'oncePerHero'`, the `primarySkills` and `experience` gains go into the visited fact instead of through `EVENTS_BY_GAIN`. `fact.resources.spent` is sent only when neither fact took the cost.
- **The level-up comes after the object's message**, as now (`AFTER_MESSAGE`, `:125`). The experience is already in the fact by then, so `give` returns a new `command.hero.levelUp.requested { heroId }` in place of the experience command, and `hero-levels.module.js` answers it with `levelUpOnce`. Having `hero-levels` listen to the visited fact would open the level-up before the message. A page closed in between is covered: on a reload `hero-levels` already checks every hero for a level due.
- `command.hero.experience.gain.requested` stays for battles, the Altar of Sacrifice, Pandora's Box, Sirens and quests.

### Who has to listen to something new

Only the hero list: `hero-panel.module.js:345-355` redraws the spell points bars on `fact.hero.primarySkills.gained`, as Knowledge raises the maximum, and has to on `fact.hero.bonusObject.visited`. No test looks at this after a visit.

The info box already hears `fact.hero.bonusObject.visited` (`info-box.module.js:423`), and the minimap `fact.map.revealed` (`minimap-view.module.js:483`). Nothing listens to `fact.hero.experience.gained`. Computer players answer through the same `accept` and read the state after it, so they don't change. The end of the game isn't checked on a payment today, and needn't be.

### Old saves

A visited fact without `cost`, `primarySkills` and `experience`, and a revealed map without `cost`, do only what they do today; the payment, skill and experience facts saved beside them do the rest.

### Refactor first

None: `payForPurchase`, `RESOURCE_CHANGING_FACTS` and `addSkills` are there.

### Tests

On 2027-01-01, before any change, `behavior.{bonus-object-choices,bonus-objects,tree-of-knowledge,scouting-objects,seers-hut,quest-guard,town-visit-buildings,computer-objects,spell-points,info-box,hud,reload-property,saved-games}`, `game/heroes/state` and `tests/architecture` pass (549 tests, 75 s). They cover each price, each gain, the level-up after the message, turning a hero away, computer heroes paying at the Schools and the Tree, and reloads after a School, a Tree and a Cartographer. Also run `hero-levels`, `quest-log`, `stat-boosting-objects`, `visit-again`, `minimap*`, `fog-of-war`, `persistence` and `save-files`, and the reload property test on more games than usual.

The new behavior scenarios pass before the change too, so each was seen red by breaking the code it covers. Prices changing under a saved game and saves from before this change aren't tested: prices don't change, and old saves don't need it.

`tests/behavior/behavior.bonus-object-choices.test.js`

- given a hero in the hero list when they pick Knowledge at the School of Magic then their spell points bar has the higher maximum

`tests/behavior/behavior.tree-of-knowledge.test.js`

- given a hero with Basic Learning who paid a tree for a level when the page reloads then they have the experience raised by Learning once

Nothing the player sees changes, so there are no screenshots.

## 9.5.3f

Planned and built 2027-01-01. No game rules are looked up or changed: what a quest takes and gives, and its messages, stay as `2026-12-22-seers-hut.md` has them.

### Before

Saying yes to a seer or a Quest Guard went through `give` (`app/heroes/modules/visitable-objects.module.js:251`), one `emit` after another: `fact.resources.spent`, `fact.hero.artifacts.changed` or `fact.hero.army.changed` for what is handed over (`handOver`, `:207`), `fact.quest.completed`, then a fact for each thing in the reward (`EVENTS_BY_GAIN`, `:69`), and `fact.hero.experience.gained` from `hero-levels.module.js`. A reward with an artifact and a skill for two artifacts saves four.

### The fact

`fact.quest.completed { entityId, entityType, heroId, player, cost?, handedOver?, reward? }`, sent with `emit`. It keeps its name.

- `cost`: the resources handed over, as in the other parts.
- `handedOver`: `{ artifacts: [id] }` or `{ creatures: [{ creature, count }] }`, as the quest asks for them.
- `reward`: what the hero really gets, under the names the scenario uses: `experience`, `primarySkills`, `secondarySkills`, `spellPoints`, `morale`, `luck`, `resources`, `artifacts`, `spells`, `creatures`. What doesn't fit or can't be learned is left out (`questReward`, `game/heroes/visitable-objects/quests.js:146`, works that out already). `experience` is with Learning, `spellPoints` the change.
- `entityType`: the morale and luck popups name where a bonus came from.

Still facts of their own:

- `fact.entity.removed` when a Quest Guard goes: the map, the minimap, the cursor and the routes listen to it, and would all have to hear this fact too. Both are sent at once.
- `fact.hero.leveledUp`, rolled, and with a question.
- `fact.hero.movementPoints.changed` when Logistics raises the maximum, as for every way to learn it (`turn.module.js:164`).
- The gains of Pandora's Boxes and the other visits, until 9.5.3g. A box holds the same things as `reward`, so the function that applies a reward to a hero should take just the reward, for 9.5.3g to use as well.

### Who works out what

- `game/heroes/visitable-objects/quests.js`: `completeQuest` returns `completedQuest: { handedOver, reward }` beside the gains the messages use; `rewardOf` (`box-contents.js`) turns gains into a reward, for 9.5.3g too. `pay`'s `left` stays for `questReward`, which needs the hero as they are after handing over.
- `game/heroes/state/kingdoms.js:108`: takes `cost` and gives `reward.resources`, as `payForSurrender` does for two players. The resource bar follows by itself (`RESOURCE_CHANGING_FACTS`).
- `game/heroes/state/hero-details.js:251`: a handler that first hands over (`giveUpArtifacts`, `combination-artifacts.js:96`, and `giveUpCreatures`, `creature-recruitment.js:135`), then adds the reward with what the single facts' handlers use (`putOnArtifact`, `addToArmy`, `addSkills`, `learnSecondarySkill`). The order matters: an artifact or creature gained may need the place of one handed over.
- `game/heroes/state/fog.js:151`: Scouting in the reward uncovers tiles, as learning it does.
- `game/heroes/state/map-objects.js:294` doesn't change.
- `visitable-objects.module.js`, `give`: a completed quest emits the one fact and returns `command.hero.levelUp.requested` when it gives experience, as `giveOncePerHero` does. Learning counts from the skills the hero has after the reward, as today: `experienceWithLearning` (`game/heroes/secondary-skills.js:158`) gets the hero with the reward's skills. `handOver` is left with the cost only. `APP_FACT_HERO_ARTIFACTS_CHANGED` leaves `produces`; `APP_FACT_HERO_ARMY_CHANGED` stays for the other gains.

### Who has to listen to something new

| Listener | Hears today | On `fact.quest.completed` |
|---|---|---|
| Info box, `info-box.module.js:421-439` | each gain | `render` |
| Hero list, `hero-panel.module.js:346` | artifacts, primary skills, spell points | `renderSpellPoints` |
| Cast spell button, `spell-book-view.module.js:48` | artifacts | one more in `ARTIFACT_FACTS`: an artifact can give a spell book |
| Scroll message and the question to assemble, `hero-artifacts.module.js:274` | each artifact on its own | for each artifact in the reward; ask once for each combination |
| Movement maximum, `turn.module.js:164` | a skill learned | the same handler |
| Minimap, `minimap-view.module.js:477` | a skill learned | `renderExplored` |
| End of the game, `game-end.module.js:59` | artifacts, resources gained | one more in `CHECKED_AFTER` |

With two parts of a combination in one reward, the hero wears both by the time the first is looked at, so asking for each would ask twice. `combinationsCompletedBy` (`hero-artifacts.module.js`) already finds each combination once. As with captured artifacts, a computer player's hero puts the combination together straight away; before, the question could open for the player.

The Quest Log already hears the fact (`quest-log-view.module.js:171`). The hero screen, hero exchange, garrison window, town screen and Kingdom Overview can't be open while the seer asks. None of these handlers needs `hearsReplay`: the domain ones decide something, and what they emit is saved.

### Old saves

A fact without `cost`, `handedOver` and `reward` only marks the quest as done; the facts saved beside it do the rest.

### Overlap with work in progress

- 8.4.9a (computer players hire heroes) changes `hero-panel.module.js` around line 300, this part its list at 346.
- PR #493 (hero portraits) changes the import block and line 142 of the same file.
- PR #478 (memory) changes the imports and `open` of `spell-book-view.module.js`, not `ARTIFACT_FACTS`.

### Refactor first

None: the helpers are there from the earlier parts, and turning the gains into `reward` is the part itself.

### Tests

On 2027-01-01, before any change, `behavior.{seers-hut,quest-guard,quest-log,bonus-objects,creature-banks,scenario-victory,artifacts-combinations,spell-scrolls,hud,info-box,computer-objects,reload-property,saved-games,hero-levels,logistics,secondary-skills}`, `game/heroes/state`, `game/heroes/visitable-objects` and `tests/architecture` pass (740 tests, 68 s). `behavior.seers-hut.test.js` covers each price, each kind of reward on the hero screen or the resource bar, the level-up, places freed by what is handed over, and reloads after experience, artifacts and creatures. Also run `fog-of-war`, `minimap*`, `spell-points`, `persistence` and `save-files`, and the reload property test on more games than usual.

The gaps are the listeners above. The scenarios pass before the change too, so each was seen red by leaving out the code it covers.

`tests/behavior/behavior.seers-hut.test.js`

- given a reward of `<reward>` when the player says yes then `<what shows at once>` (one test, four cases: Knowledge, the spell points bar in the hero list has the higher maximum; Logistics, the movement bar has the higher maximum; an artifact that gives a spell book, Cast spell is enabled; a Spell Scroll, a message names its spell)
- given a hero missing two parts of a combination when the reward is both then the question to assemble it is asked once
- given a hero with Basic Learning when the reward is experience then they get it raised by Learning

`tests/behavior/behavior.fog-of-war.test.js`, beside the Witch Hut's

- given a seer's reward is Scouting when the player says yes then the minimap shows the tiles 6 away

`tests/behavior/behavior.scenario-victory.test.js`, "gather a resource"

- given the goal is an amount of gold when a seer's reward takes the player to it then they have collected it at once

Helpers: `setupHutMap` and `acceptReward` (`behavior.seers-hut.test.js:155`, `:202`), `readHeroListSpellPoints` and `readMovementPointsOf` (`adventure-panels.utils.js:663`, `:200`), `aSeersHutDefinition` (`quest-objects.utils.js`), `readMinimapTileColour` (`adventure-map.utils.js:477`).

Nothing the player sees changes, so there are no screenshots.

## 9.5.3g

Planned and built 2027-01-02. No game rules are looked up or changed: what each object gives, its limits and its messages stay as they are.

### Before

`visit` (`app/heroes/modules/visitable-objects.module.js:376`) saves `fact.mapObject.visited` and, when something was rolled for the week, `fact.mapObject.values.rolled` (`saveVisit`, `:367`). Then `giveAndTell` (`:302`) saves a fact for each gain (`EVENTS_BY_GAIN`, `:69`). Stables with Cavaliers in the army save four: the visit, the week's bonus, the movement points and the army.

### The fact

`fact.mapObject.visited { heroId, entityId, entityType, player, entrance?, turnedAway?, rolledValues?, reward? }`, sent with `emit`. It keeps its name.

- `rolledValues`: what was rolled for this object on this visit (a Fountain of Fortune's luck). `fact.mapObject.values.rolled` stays for what is rolled as the game starts (`rollMissingGameValues`, `:168`).
- `reward`: under the names `fact.quest.completed` has, from `rewardOf` (`game/heroes/visitable-objects/box-contents.js`), and two more: `weekMovementPoints` (Stables) and `army`, the whole army afterwards (Stables' Champions, creatures drowned by Sirens).
  - `morale` and `luck` are there whenever the object gives a bonus, **also as 0**. Sirens give a bonus of nothing, which is what stops a second visit before a battle (`whileBonusLasts`); `rewardOf` drops zeros today.
  - `spellPoints` is the change, where a well's gain has only the new total. `visitReward` (`game/heroes/visitable-objects/visit-reward.js`) works it out as the fact is built: with an `amount` on the gain, `describeGains` (`app/heroes/presentation/visit-rewards.js`) would start to show a picture under the well's message.
  - `experience` is with Learning, counted with the skills the hero has after the reward, as a quest's is. Sirens' comes from the drowned creatures.
- A visit turned away can have a reward too: Stables upgrade Cavaliers on every visit.

Still facts of their own:

- `fact.hero.movementPoints.changed` (Stables, Rally Flag, Fountain of Youth, Swan Pond, Logistics from a Witch Hut), as for every other way to change them. It is sent right after the visit.
- An artifact found (Wagon, Sea Chest, ...), until 9.5.3h. What else the same object gave is in the visit.
- `fact.hero.bonusObject.visited` for an object each hero uses once (9.5.3e): its gains are in it already, and at a School or the Arena the hero answers a question in between. Only `rolledValues` moves for these.
- Everything given after a question or a battle (`accept`, `:404`), and a beaten bank's loss of morale on later visits, which saves no visit (`asksEveryVisit`): 9.5.3h.

### Who works out what

- `visitable-objects.module.js`: `saveVisit` puts `rolledValues` and `reward` (`visitReward`) in the fact. `giveAndTell` then gives only what is left (`gainsBesideVisit`): movement points and artifacts. It returns `command.hero.levelUp.requested` for after the message when there is experience, as `completeQuest` does (`:244`). `EVENTS_BY_GAIN` stays whole for `accept`, so `produces` doesn't change.
- `game/heroes/state/hero-details.js`: a new handler for `fact.mapObject.visited`, which does nothing without a `reward`. It uses `rewarded` (`:253`), which learns `weekMovementPoints` (sets `weekBonus`) and `army`, and adds the morale and luck bonus when the reward names one, also of 0. Spell points also add `entityType` to `drankToday`, as `fact.hero.spellPoints.restored` does.
- `game/heroes/state/kingdoms.js:108`: gives `reward.resources`, which may be negative on an event tile. The resource bar follows by itself (`RESOURCE_CHANGING_FACTS`).
- `game/heroes/state/map-objects.js:284`: `rolledValues` go to the object's `values`, as `fact.mapObject.values.rolled` does; what is there already wins.
- `game/heroes/state/fog.js:169`: Scouting in the reward uncovers tiles (`areasSeenWithSkills`), beside what the object itself reveals.

### Who has to listen to something new

| Listener | Hears today | On `fact.mapObject.visited` |
|---|---|---|
| Info box, `info-box.module.js:421-441` | primary and secondary skills, morale and luck, spell points, army | `render` |
| Hero list, `hero-panel.module.js:354` | spell points, primary skills | `renderSpellPoints` |
| Movement maximum, `turn.module.js:174` | a skill learned | the same handler, only when the reward has `secondarySkills` |
| End of the game, `game-end.module.js:59` | resources gained | one more in `CHECKED_AFTER` |

The minimap (`minimap-view.module.js:496`), Quest Log button, puzzle map and revealed places hear it already. The Altar of Sacrifice listens to skills learned (`altar-of-sacrifice-view.module.js:155`), but can't be open during a visit. None of the handlers needs `hearsReplay`.

### Old saves

A visit without `reward` and `rolledValues` gives nothing: the facts saved beside it do, as before.

### Overlap with work in progress

- 8.4.10a (computer heroes wear better artifacts) plans changes in `hero-artifacts.module.js`, `computer-players.module.js` and the top of `app/heroes/events.js`. This part changes none of them.
- PR #500 changes `hero-panel.module.js` around line 240 and `minimap-view.module.js`, this part only the list at `hero-panel.module.js:354`.
- 10.8.1b (Enemy Speed), if started, is about the computer's moves, not its visits.

### Refactor first

None: `rewardOf` and `rewarded` are there from 9.5.3f, and extending them is the part itself.

### Tests

On 2027-01-02, before any change, `behavior.{stat-boosting-objects,bonus-objects,bonus-object-choices,resource-generators,visit-again,town-visit-buildings,creature-banks,computer-objects,fog-of-war,scenario-victory,event-tiles,witch-hut,seers-hut,info-box,hud,reload-property,spell-points,saved-games,logistics}`, `game/heroes/state`, `game/heroes/visitable-objects` and `tests/architecture` pass (881 tests, 59 s). They cover each object's gains, its limits and most reloads. Also run `magic-well`, `shrines`, `timed-events`, `minimap*`, `quest-log`, `persistence`, `save-files` and `computer-*`, and the reload property test on more games than usual.

The new behavior scenarios fill what those don't check. They passed before the change, so each was seen red by leaving out the code it covers.

`tests/behavior/behavior.bonus-objects.test.js`, "An object that drowns part of the army"

- given a hero who lost nobody to the song when they come again before a battle then they get the visited message

`tests/behavior/behavior.witch-hut.test.js`

- given a hut that teaches Logistics when a hero learns it then the movement bar has the higher maximum at once

`tests/behavior/behavior.scenario-victory.test.js`, "gather a resource"

- given the goal is an amount of gold when a Water Wheel takes the player to it then they have collected it at once

`tests/behavior/behavior.event-tiles.test.js`

- given an event with enough experience for a level when its messages are closed then the hero levels up
- given an event that gave skills, a spell, creatures, morale and spell points when the page reloads then the hero still has each of them

An existing test of the Sirens' drowned creatures also gets a reload check.

Helpers: `setupSingersMap` and `readArmy` (`behavior.bonus-objects.test.js:1825`, give it an `eventLog`), `setupHut` and `visitHut` (`behavior.witch-hut.test.js:59`, `:82`), `readMovementPointsOf` and `readHeroListSpellPoints` (`adventure-panels.utils.js:200`, `:663`), `aResourceGenerator` (`builders.js:232`), `aCorridor` and `anEventOnTheWay` (`behavior.event-tiles.test.js`), `createMemoryEventLog` (`app.utils.js`).

Nothing the player sees changes, so there are no screenshots.
