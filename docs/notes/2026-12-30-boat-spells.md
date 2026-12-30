# Boat spells and digging at sea (2026-12-30)

What is left of the hero's side of boats: the spells that bring a boat, sink one or walk over water, and what holes and digging have to do with the sea. Roadmap 7.10.10. Boats themselves are in `2026-12-26-boats.md`, casting on the map in `2026-11-06-adventure-map-spells.md`.

## Parts

Each one is a PR of its own (split approved):

- **7.10.10a Summon Boat**. Built 2026-12-30, below.
- **7.10.10b Scuttle Boat**, aimed at a boat on the map, with its own cursor; and the two spells the Sea Captain's Hat gives while worn.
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

# The later parts, as read so far

Read on the wiki's pages and in the same engine while planning 7.10.10a; checked again when each is planned.

- **Scuttle Boat** (Water, level 2, 8 / 6 / 6 / 6): aimed at a boat with nobody aboard, any player's; works 50% / 50% / 75% / 100% of the time. "%s tried to scuttle the boat, but failed." (`genrltxt` 337), the spell points spent. Range 9 tiles left and right and 8 up and down, as Dimension Door, and a cursor of its own (the engine only). The aiming code only knows Dimension Door (`startAiming` and `castAt` in `adventure-spells.module.js`, `aimCursor` in `adventure-cursor.module.js`): make it ask one function what the aimed spell does to a tile first.
- **Water Walk** (Water, level 4, 12 / 8 / 8 / 8): until the hero's next day, over water with a 40% / 40% / 20% / 0% penalty, ending on free land. The Boots of Levitation give it at Expert (7.8.15).
- **Sea Captain's Hat**: Summon Boat and Scuttle Boat while worn, whatever the hero has learned.
- **Holes**: a boat can't land on a tile with a hole; a hero can board a boat from one.
- **Digging in a boat**: "Try looking on land!" (`genrltxt` 60).
