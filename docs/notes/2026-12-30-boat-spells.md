# Boat spells and digging at sea (2026-12-30)

What is left of the hero's side of boats: the spells that bring a boat, sink one or walk over water, and what holes and digging have to do with the sea. Roadmap 7.10.10. Boats themselves are in `2026-12-26-boats.md`, casting on the map in `2026-11-06-adventure-map-spells.md`.

## Parts

Each one is a PR of its own (split approved):

- **7.10.10a Summon Boat**. Built 2026-12-30, below.
- **7.10.10b Scuttle Boat**, aimed at a boat on the map, with its own cursor; and the two spells the Sea Captain's Hat gives while worn. Built 2026-12-30, below.
- **7.10.10c Water Walk**. Built 2026-12-30, below.
- **7.10.10d Holes and digging**: no landing on a hole, "Try looking on land!" when digging at sea. Planned 2026-12-30, below.

The hat's spells wait for 7.10.10b because the Whirlpool (7.10.9), built at the same time, may edit the same artifact.

# 7.10.10a Summon Boat

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Summon_Boat`, its "priority scheme" picture, `Boat`, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/SPTRAITS.TXT`) and an open-source engine's spell config and Summon Boat code. In both, unless the line says otherwise:

- **Water, level 1**, 8 / 7 / 7 / 7 spell points (already in `game/data/spells.json`). Cast at once from the book, with no aiming.
- **It works** 50% of the time without Water Magic and at Basic, 75% at Advanced, always at Expert.
- **Where the boat comes**: the first free water tile around the hero, north first and then clockwise (N, NE, E, SE, S, SW, W, NW). The wiki's picture numbers the tiles this way and the engine tries them in the same order.
- **A free tile**: the wiki asks for an unoccupied one. The engine passes over objects, but takes a tile with a boat or another hero on it; we follow the wiki. A tile with an unused event isn't free (`2026-12-25-map-events.md`).
- **Which boats can come**: any boat on the map with nobody aboard, however far and explored or not, that is neutral or the player's own; never another player's. A boat the map maker placed is neutral.
- **No boat to bring**: without Water Magic and at Basic the spell fails; at Advanced and Expert a new boat is made.
- **The order of the checks**: the hero is aboard already; no free water tile; the chance; no boat to bring. So with no boat on the map a hero may lose spell points before being told there is none.
- **Spell points**: spent when it works and when the chance fails, kept in the other three cases. (That being aboard or having no place costs nothing is the engine's; the wiki says only that a failed chance costs and "no boats to summon" doesn't.)

| When (`genrltxt`) | Text |
|---|---|
| Aboard (333) | %s is already in a boat. |
| No free water tile (334) | There is no place to put the boat. |
| No boat to bring (335) | There are no boats to summon. |
| The chance failed (336) | %s tried to summon a boat, but failed. |

Only the engine says:

- **Which of several boats comes**: the one the caster last sailed, else the nearest, counting steps across plus steps down; of equally near ones, the last one on the map's list. The wiki says "one of your hero's boats", else another hero's, and that "the closest unoccupied boat" disappears, which fits but is vaguer.
- It takes no movement points and needs none, has no limit of casts a day, and shows no message when it works.

Left out:

- **The limit of 64 boats on a map** (wiki): no map of ours comes near it.
- **Summon Boat and Scuttle Boat missing from guilds on maps without water**: the wiki gives it as Horn of the Abyss's rule.

## Decided

- **Another player's boat** is one last sailed by a hero of another player. A computer hero who starts at sea may land to explore (from reading `explorationTiles`, `game/heroes/computer-heroes.js:243`; not tried) and leave one. A boat built in a Shipyard and never sailed counts as neutral, which is the same thing until computer players build boats: 7.10.11 adds the buyer's colour.
- **The boat a hero last sailed** is kept with the boat from this part on. Summoning a boat counts as sailing it, so it becomes the player's (the wiki). In an older save, the replayed moves fill it in.
- **The route planned before the cast is dropped**, as for Fly: it may lead to the boat that just left.
- **The boat appears at once**, without sailing across the map.
- One picture for every boat, as before (the game draws a summoned one as Necropolis's).
- Computer heroes don't cast it (7.10.11).

## How it is built

- **Data**: `summonBoat` on `SUMMON_BOAT` in `game/data/spells.json`: the chance, and whether a new boat is made, by skill level.
- **Rules**: `decideSummonBoat` (`game/heroes/adventure-spells.js`) makes the checks in the order above; `game/heroes/boats.js` has the water beside the hero, which boat comes and the ids of new boats.
- **Free tiles**: `heroRoutes.isClear` (`game/systems/hero-routes.js`): not taken and no event the hero would set off.
- **Saved fact**: `fact.boat.summoned` `{ heroId, boatId, tile }`. A new boat is `fact.entities.added` first, as a Shipyard's.
- **State**: a boat's `lastHeroId` in the `boats` slice, and through that hero its owner. A hero may have sailed several boats: any of them comes before other boats, the nearest first.
- **Tests** set the roll with `summonBoatRandom` in the app's config, and draw their map with `aScenario().withTerrain('gww', …)`.
- The cursor needs nothing: it is worked out again when the mouse comes back from the spell book.
- **Demo map**: Valeska knows the spell. The small lake is at x 4–8, y 28–29, its boat at (8, 28); the big lake's boat is at (59, 24).

## Scenarios (approved)

`tests/behavior/behavior.summon-boat.test.js` (new)

Which boat comes

- a hero next to water summons an empty boat to the water beside them
- the spell costs its spell points and no movement points
- a boat the player hasn't discovered yet comes too
- of two empty boats, the nearest comes
- of two equally near boats, the last one on the map's list comes
- the boat the hero last sailed comes, though another is nearer
- a boat with another hero aboard stays where it is, and an empty one farther away comes
- a boat a computer player's hero landed from stays where it is, and an empty one farther away comes

Where it comes

- the boat comes to the water north of the hero first, then clockwise (one case for each of the eight tiles)
- a water tile with an object, an empty boat, a hero at sea or an unused event on it is passed over
- with no free water beside the hero, "There is no place to put the boat." and the spell points are kept
- a hero in a boat is told they are "already in a boat" and keeps their spell points

When it fails

- the spell works 50% of the time without Water Magic and at Basic, 75% at Advanced and always at Expert
- when it fails, the message says the hero tried, the boat stays and the spell points are spent
- with no empty boat, a hero without Water Magic or with Basic is told there are none, and keeps their spell points
- with no empty boat, a failed try still says the hero tried and spends the spell points
- with no empty boat, a hero with Advanced or Expert Water Magic gets a new one
- with an empty boat on the map, a hero with Advanced Water Magic gets that one, not a new one

Afterwards

- the hero can board the summoned boat the same day
- a route planned before the cast is dropped
- after a reload the summoned boat is where it came
- after a reload the new boat is still there

# 7.10.10b Scuttle Boat, and the Sea Captain's Hat's spells

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Scuttle_Boat`, `List_of_spells`, `Spell`, `Tricks`, `Cursors`, `Sea_Captain's_Hat`, `Combination_artifact`, `Spell_scroll`, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/SPTRAITS.TXT`) and an open-source engine's spell and artifact config and its code for the spell. In both, unless the line says otherwise:

- **Water, level 2**, 8 / 6 / 6 / 6 spell points (already in `game/data/spells.json`).
- **Aimed at a boat with nobody aboard**: the spell book closes and the next click on such a boat casts it.
- **It works** 50% of the time without Water Magic and at Basic, 75% at Advanced, always at Expert. The boat is then gone for good.
- **When it fails**: "%s tried to scuttle the boat, but failed." (`genrltxt` 337); the boat stays. That the spell points are spent all the same is the engine's; the wiki doesn't say.
- **Any player's boat**, not only the caster's: the wiki's `Scuttle_Boat`, `Spell` and `Tricks` pages speak of sinking enemy boats, and the engine doesn't look at whose it is. The spell's own description says "Destroys a boat you own".
- **A cursor of its own** over a boat it can sink (a ship going down).
- **The Sea Captain's Hat** gives Summon Boat and Scuttle Boat while worn, and casts both at Expert whatever the hero's Water Magic: they always work, Summon Boat makes a boat when there is none, and they cost the lower price (7 and 6). Expert is the engine's (its hat gives both at level 3) and the wiki's on `Combination_artifact`, listing what the hat brings to the Admiral's Hat; the wiki's page on the hat names no level.

Only the engine says:

- **The range**: 9 tiles left and right and 8 up and down from the hero, as Dimension Door. The wiki says only "in the visibility zone".
- It takes no movement points and needs none, has no limit of casts a day, and shows no message when it works. It can be cast from a boat.

Not settled:

- **A boat under the fog**: the wiki's "visibility zone" rules it out; the engine's config says the fog counts, but its check skips that for a hero.
- **Without a spell book**: the wiki says artifacts' spells can be cast on the map without one (it names scrolls, Tomes and the Spellbinder's Hat), and so does a comment in the engine's code. Here every artifact's spells need a book (`2026-12-05-spell-scrolls.md`).

Left out: the computer never casts it (wiki); the sound (10.4); the Admiral's Hat (7.8.15).

## Decided

- Any player's empty boat can be sunk.
- The boat must stand on a tile the player has explored; over any other tile the cursor is the arrow, so it gives nothing away.
- The hat needs a spell book, as scrolls and Tomes do here.
- Clicking anything else while aiming does nothing; Escape or a right-click stops aiming, as for Dimension Door.
- The caster's planned route is dropped when a boat sinks, as for Summon Boat. Another hero's route to it can't be followed: a stored path is checked again before the walk (`game/systems/movement-system.js:12`).
- The cursor is our own pixel art.

## How it is built

- **What an aimed spell does to a tile** is one function, `aimedSpellAt` (`game/heroes/adventure-spells.js`): it returns the outcome and its cursor, or nothing. The casting and the cursor modules both ask it, so a new aimed spell is added there.
- **An artifact's spells at Expert** are its `expertSpells` (`game/data/artifacts.json`): they are in the book while it is worn, and `spellSkillLevel` (`game/heroes/spell-book.js`) gives Expert for them. A spell given at the hero's own level stays in `spells`.
- **The roll** is `scuttleBoatRandom` in the app's config.
- **A sunk boat** is saved as `fact.entity.removed` with the boat's id, with no new event; `boatsSlice` drops it. A new boat never takes its id.
- **Tests**: `behavior.scuttle-boat.test.js`, and "spells at Expert" in `behavior.artifacts-spells.test.js`.
- **On the demo map** the hat lies at (7, 31), three tiles from the small lake's boat at (8, 28).

# 7.10.10c Water Walk

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Water_Walk`, `Fly`, `Terrain`, `Boots_of_Levitation`, `Tricks`, `Restoration_of_Erathia_Manual`, `Translation_Data/SPTRAITS.TXT`, `GENRLTXT.TXT`) and an open-source engine's spell config, pathfinder and hero movement code. In both, unless the line says otherwise:

- **Water, level 4**, 12 / 8 / 8 / 8 spell points; the costs, texts and Mage Guild chances are already in `game/data/spells.json`.
- **Lasts one day**, until the hero's next day starts.
- **Over water only**, on foot: rock and objects still block the way. Movement on land doesn't change.
- **Penalty over water**: 40% without Water Magic and at Basic, 20% at Advanced, none at Expert. (The manual words it as moving "up to 60%" and "80%" of the hero's movement; it does the same for Fly, where we follow the wiki too.)
- **Ends on land**: "You must end your movement on dry land." (the spell's text); the wiki adds "an unoccupied location". A lake too wide for what is left today can't be crossed.
- **No text of its own** for a refusal or for casting: `GENRLTXT` has none.

Only the engine says:

- It is cast at once from the book, takes no movement points and has no limit of casts a day.
- Nothing can be visited or attacked from the water, and no boat boarded from it: the hero has to be on land.
- A water tile guarded by a monster at sea, or with something blocking on it, can't be walked over.
- Whatever else lies on the water under the route isn't visited.
- A stop asked for over the water waits until the hero is on land.

The sources disagree, or only one says:

- **Water under the fog**: the wiki's `Terrain` page says the hero can walk or fly over unexplored water when both shores are explored. The engine doesn't let them, and Fly here doesn't either.
- **Landing on a shore tile a monster guards**: the engine gives no route there from the water. The wiki doesn't say, except that Horn of the Abyss makes a hero land and fight first before taking a guarded object.
- **Cast in a boat**: the engine allows it. The wiki rules out Fly in a boat and says nothing of Water Walk.
- **Which step pays the penalty**: the engine takes it on the step onto a water tile, as a share of the cost of the tile left; the wiki's table for Fly takes it on the step off water.

## Decided

- **The penalty is on steps off water**, 140 / 120 / 100 and × √2 on a diagonal, as for Fly (agreed with the user then). The step from the shore onto water costs what the shore's terrain does.
- **Objects on water** are walked around, those a boat would sail onto (Buoy, Whirlpool) too.
- **An event on water** the route goes over doesn't happen, as under a flying hero.
- **With Fly cast too**, the hero flies, and pays the lower of the two penalties off water.
- **The planned route is dropped** on casting, as for Fly.
- **Computer heroes** don't cast it (7.10.11).

Agreed with the user:

- **Unexplored water** can't be crossed.
- **A guarded shore tile** can be landed on, and the battle starts, as walking or flying there does.
- **In a boat** it can be cast, for its spell points, with no effect at sea. It is no use after landing either, as landing takes the rest of the day.

Decided while building:

- **An occupied shore tile** (a garrison, a mine's entrance) can't be landed on from the water, as the wiki's "unoccupied location" and the engine say. The hero lands next to it and walks on.
- **A stop asked for** over water, or in flight, takes effect on the first tile where nothing waits: not over water, an object, a guarded tile or an event. Before this a flying hero could be left standing on a lake.

## How it is built

- **Data**: `"waterWalk": { "penalty": [40, 40, 20, 0] }` on `WATER_WALK` in `game/data/spells.json`, as `fly` has.
- **Saved** on the cast fact as `waterWalk: { penalty }`, like `flight`; the hero keeps it until their next day (`game/heroes/state/hero-details.js`).
- **Costs**: `straightStepCost` in `game/heroes/movement-rules.js`.
- **Routes**: `getCrossing()` in `game/systems/hero-routes.js` is the one description of what the hero can cross today, `FLYING` or `WALKING_ON_WATER`; the movement system knows neither by name.
- **Tests**: `behavior.water-walk.test.js`; the stop also in `behavior.fly.test.js`.
- **On the demo map** Valeska knows the spell. The small lake's row y = 29 is free water from x 4 to 8, between free land at (3, 29) and (9, 29).

## Left for later

- **Boots of Levitation and Angel Wings (7.8.15)**. `movementOf` in `game/heroes/movement-rules.js` is the only place that says a hero walks on water or flies: have it also return `waterWalk: { penalty: 0 }` for a hero wearing the Boots (`flight` for the Wings), and routes, costs, landing and stopping follow. Tried in a throwaway copy: the hero crossed without casting, that day and the next. Two things to settle then:
  - a lake reached only on a later day gets no route, because a crossing counts for today alone (`crosses: day === 1` in `travelDays`, and `getStepCost`, both in `hero-routes.js`). A spell ends with the day; a worn artifact doesn't;
  - `garrisons.module.js` reads the hero's `flight` from the state, which the Wings don't set.
- Computer heroes casting it (7.10.11); its sound (10.4).

# 7.10.10d Holes and digging at sea

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Boat`, `Hole`, `Grail`, `Translation_Data/GENRLTXT.TXT`) and an open-source engine's pathfinder, hero movement and digging code. In both, unless the line says otherwise:

- **A boat can't land on a tile with a hole.** The wiki's `Hole` page calls digging along the shore a way to keep enemy heroes from landing.
- **A hero standing on a hole can board a boat** next to it. The wiki says so; the engine checks for a hole only when landing.
- **Holes stop boats only**: a hero on foot walks over them (built in 7.11.2a). That one flying or walking on water may land on them is the engine's; the wiki names only boats.
- **Digging in a boat**: "Try looking on land!" (`genrltxt` 60). The text is on the wiki; that it answers digging on water is the engine's.

Only the engine says:

- **The order of the checks**: movement points already spent, then a full backpack, then being at sea, then clear ground. So a hero who has sailed today is told to try again tomorrow, and one on a Buoy or Mermaids to look on land rather than on clear ground.
- **Nothing is said about landing on a hole**: there is just no route, as for any shore tile that can't be landed on.

## Decided

- The rule is the same for every player's heroes: computer heroes use the same routes.
- "(digging ok)" needs nothing: it is already left off over water, which isn't passable on foot.
- Dimension Door needs nothing: cast from a boat onto land it always fails.

Left out: holes the map maker places (the wiki's `Hole`), as a scenario can't hold any yet; with the map editor (9.6.2).

## How to build it

- **Landing**: `canEndOn` in `game/systems/hero-routes.js:111` decides it, in its last line. Core code can't import the `holes` slice, so `movementRules` gets `canLandFromBoat(state, tile)`: true by default in `game/domain/movement/movement-rules.js` (`resolveMovementRules` and the comment over it), `!isHoleAt(state, tile)` in `game/heroes/movement-rules.js`. All six `createHeroRoutes` calls already pass `movementRules`, so routes, the cursor and the computer follow. Not in `isClear`, which Summon Boat uses for water.
- **Digging**: `reasonNotToDig` in `game/heroes/digging.js:32` returns the new text when `isAboard(state, heroId)` (`game/state/queries.js:94`), after the backpack check and before the clear ground one.
- **No new event, saved fact or markup.** Old saves need nothing.
- **Tests**: `behavior.boats.test.js` has `setupHeroAtSea`, `aShoreScenario`, `anEdric` and `aReefScenario` (local to "things on the water", so move it up; the hero needs a day's end on the reef before digging); `dig` is in `adventure-panels.utils.js:730`, `clickHeroInHeroList` in `hero-screen.utils.js`. For a hole on the shore, Edric digs on day 1 at (2, 0) of `gwgg` and walks off on day 2, before the hero at sea goes there.
- **Demo map**: the small lake (x 4 to 8, y 28 and 29) has its boat at (8, 28); (9, 29) is a free shore tile beside it to dig on.

## Scenarios

`tests/behavior/behavior.boats.test.js`

Holes on the shore

- given a hole on the shore when a hero at sea is sent there then there is no route
- given a hero standing on a hole when they go to a boat next to it then they board it

Digging at sea

- given a hero in a boat when they dig then they are told to look on land and keep their movement points
- given a hero in a boat on an object when they dig then they are told to look on land
