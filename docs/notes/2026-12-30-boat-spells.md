# Boat spells and digging at sea (2026-12-30)

What is left of the hero's side of boats: the spells that bring a boat, sink one or walk over water, and what holes and digging have to do with the sea. Roadmap 7.10.10. Boats themselves are in `2026-12-26-boats.md`, casting on the map in `2026-11-06-adventure-map-spells.md`.

## Parts

Each one is a PR of its own (split approved):

- **7.10.10a Summon Boat**. Built 2026-12-30, below.
- **7.10.10b Scuttle Boat**, aimed at a boat on the map, with its own cursor; and the two spells the Sea Captain's Hat gives while worn. Planned 2026-12-30, below.
- **7.10.10c Water Walk**.
- **7.10.10d Holes and digging**: no landing on a hole, "Try looking on land!" when digging at sea.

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

Planned; the scenarios wait for approval.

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

## Decided (to confirm with the scenarios)

- Any player's empty boat can be sunk.
- The boat must stand on a tile the player has explored; over any other tile the cursor is the arrow, so it gives nothing away.
- The hat needs a spell book, as scrolls and Tomes do here.
- Clicking anything else while aiming does nothing; Escape or a right-click stops aiming, as for Dimension Door.
- The caster's planned route is dropped when a boat sinks, as for Summon Boat. Another hero's route to it can't be followed: a stored path is checked again before the walk (`game/systems/movement-system.js:12`).
- The cursor is our own pixel art.

## For the build

First, two refactors, each its own commit:

1. **One function for what an aimed spell does to a tile.** `startAiming` and `castAt` (`app/heroes/modules/adventure-spells.module.js:122`, `:132`) and `aimCursor` (`app/heroes/modules/adventure-cursor.module.js:60`) call Dimension Door's functions directly. Add `aimedSpellAt` to `game/heroes/adventure-spells.js`, which picks by the spell's data and returns the outcome with its cursor. `behavior.dimension-door.test.js` covers it.
2. **`spellSkillLevel(hero, spell)` takes `definitions`** (`game/heroes/spell-book.js:82`; also `spellCost`, `:91`), so an artifact can set the level. Callers: `spell-book.js`, `hero-casts.js`, `visions.js`, `adventure-spells.js`, `adventure-spells.module.js`, `battle.module.js`.

Then:

- **Data**: `"scuttleBoat": { "chance": [50, 50, 75, 100], "range": { "x": 9, "y": 8 } }` on `SCUTTLE_BOAT` (`game/data/spells.json`); `"expertSpells": ["SUMMON_BOAT", "SCUTTLE_BOAT"]` on `SEA_CAPTAINS_HAT` (`game/data/artifacts.json`), which both gives the spells (`artifactSpells`, `game/heroes/artifacts.js:279`) and sets their level.
- **Rules** (`game/heroes/adventure-spells.js`): `canCastOnMap` and `aimsAtTile` learn `scuttleBoat`; the target is `emptyBoatIdAt` (`game/state/queries.js:98`) in range (`isInRange`) and explored (`isTileExplored`).
- **Module**: the roll is `scuttleBoatRandom` in the app's config, beside `summonBoatRandom`. A sunk boat is `fact.entity.removed` with the boat's id, after the cast's fact; no new event.
- **State**: `boatsSlice` (`game/state/core-slices.js:212`) drops only the boat of a removed hero; it must drop a removed boat too. New boats' ids count `addedEntities`, so a sunk boat's id isn't used again.
- **View**: `entity-view.module.js` already removes the element, and `adventure-cursor` already updates on the fact.
- **Cursor**: `scuttle` in `scripts/build-cursors.mjs` (beside `DIMENSION_DOOR_ROWS`, `:338`), `ADVENTURE_CURSOR` and `game/ui/cursors.css`.
- **Tests**: copy the set-up of `behavior.summon-boat.test.js` and the aiming tests of `behavior.dimension-door.test.js`; helpers `castSpellFromMap`, `clickTile`, `hoverTile`, `getMapCursor`, `expectBoatAt`, `readBoatTiles`, `readSpellBookSpells`.
- **Demo map**: nothing to add. The hat lies at (7, 31), three tiles from the small lake's boat at (8, 28).

## Scenarios (proposed)

`tests/behavior/behavior.scuttle-boat.test.js` (new)

Aiming

- over an empty boat in range the cursor is the Scuttle Boat one
- a boat 9 tiles across and 8 down can be sunk; one 10 across or 9 down shows the arrow, and a click keeps it and the spell points
- a boat with a hero aboard, open water and land show the arrow, and a click there casts nothing
- a boat on an unexplored tile shows the arrow, and a click keeps it and the spell points
- after Escape, a click on the boat sends the hero there instead of casting

Casting

- a click on an empty boat sinks it, for its spell points and no movement points
- a boat a computer player's hero landed from can be sunk
- a hero in a boat sinks another, empty one
- it works 50% of the time without Water Magic and at Basic, 75% at Advanced and always at Expert
- when it fails, the message says the hero tried, the boat stays and the spell points are spent
- a planned route to the boat is dropped when it sinks
- after a reload the boat is still gone

`tests/behavior/behavior.artifacts-spells.test.js`

- a hero without Water Magic wearing an artifact that gives a spell at Expert finds it in the book at Expert, at the lower price
- that spell works on a roll that fails without the artifact
- a hero who has learned the spell casts it at Expert only while wearing the artifact

# The later parts, as read so far

Read on the wiki's pages and in the same engine while planning 7.10.10a; checked again when each is planned.

- **Water Walk** (Water, level 4, 12 / 8 / 8 / 8): until the hero's next day, over water with a 40% / 40% / 20% / 0% penalty, ending on free land. The Boots of Levitation give it at Expert (7.8.15).
- **Holes**: a boat can't land on a tile with a hole; a hero can board a boat from one.
- **Digging in a boat**: "Try looking on land!" (`genrltxt` 60).
