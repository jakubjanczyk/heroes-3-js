# Whirlpools (planned 2026-12-30)

A hero who sails into a whirlpool comes out of another one, and part of the army falls overboard. Roadmap 7.10.9 (and the Whirlpool line of 7.9), work order 61. Boats: `2026-12-26-boats.md`. The similar travel on land: `2026-12-25-monoliths.md`.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Whirlpool`, `Sea_Captain's_Hat`, `Admiral's_Hat`, `AI/Fight_Value`, `Translation_Data/advevent.txt`, `ObjNames.txt`, `artraits.txt`) and an open-source engine's whirlpool, pathfinder and movement code and its tests. The size is from the game's object table (homm3tools' copy). In both sources, unless the line says otherwise:

- **Only a hero in a boat** can enter one. The hero and the boat come out of another whirlpool of the map.
- **Several others**: one is picked at random. (The wiki's "in a fixed order" is Horn of the Abyss.)
- **Size**: three tiles by two, and every tile is an entrance and an exit:

  ```
  EEE
  EEE
  ```

- **The exit tile** is random among the other whirlpools' tiles. The engine draws once from all those tiles together; the wiki only says the tile is random.
- **The loss**: half of the weakest stack, rounded up. The weakest is the one with the lowest Fight Value times its count. So a stack of 10 loses 5, a stack of 5 loses 3, and a weakest stack of 1 is gone.
- **A hero with one creature in all** loses nothing, and no message shows (the message: engine only).
- **The Sea Captain's Hat**, worn, prevents the loss; no message shows (the message: engine only). The Admiral's Hat does too, with 7.8.15.
- **A single whirlpool on the map**: the hero stays where they are and still loses creatures.
- **Arriving is not a visit**: nothing is lost again. Moving on to another tile of the same whirlpool enters it again (the engine; the wiki says a boat may be unable to get out of the whirlpool's tiles without it).
- **Space** enters again without a step and for no movement points.
- **The step in** costs what any step at sea costs and the trip is free (engine only).
- **Entered and left on every side**, the row above included, unlike a building (engine only). A route never goes through a whirlpool: it ends at the first tile.
- **An exit tile with a hero or a boat on it** is left out of the draw, whoever owns the hero, so no battle starts. With all of them taken, the hero stays and still loses creatures. (Both engine only.)

| Where | Text |
|---|---|
| Losing creatures (`advevent` 168) | A whirlpool engulfs your ship.  Some of your army has fallen overboard. |
| Name (`ObjNames`) | Whirlpool |

### Where only one source says, or none

- **The Fight Values themselves** are only in the wiki's table. The engine reads them from the game's own file, which isn't online, and a web search found no other list. All 127 creatures we have are in the wiki's table. Where it gives two values, the first is Horn of the Abyss's and we take the second: Ghost Dragon 3228, Naga Queen 2840, Efreet Sultan 1584, Lizardman 115, Lizard Warrior 130, Firebird 3248.
- **Two stacks equally weak**: the wiki says nothing. The engine takes the first slot's when it is one of them, else the last one's.
- **The picture under the message**: the engine shows the creature with how many were lost. The wiki has only the text.
- The wiki also describes a bug of the original, which spares a weakest stack worth more than 99,999,999 (1776 Azure Dragons, say). Left out.

## Decided

- **The weakest stack goes by Fight Value**, a new `fightValue` on each creature in `game/data/monsters.json`. The AI Value we already have would pick another stack in some armies: 10 Marksmen are weaker than 9 Walking Dead by Fight Value (1150 to 1260) and stronger by AI Value (1840 to 882).
- **Equally weak stacks**: the first slot's.
- **The loss and the trip are saved together, at once**, and the message shows over the place the hero came out. The engine moves the hero only after the message is closed. Doing it at once means a reload with the message open can't leave the hero in the first whirlpool with the creatures already lost.
- **The message** has no title, as our other objects', and the picture under it reads "-5 Pikemen".
- **One kind of whirlpool**: all of a map's whirlpools lead to each other.
- **Computer heroes** don't head for whirlpools; sailing on purpose is 7.10.11.
- **Demo map**: one at (55, 35), in the lake south of the Fortress town, its tiles (53..55, 34..35). The other at (62, 21), its tiles (60..62, 20..21), on eight new water tiles (59..62, 20..21) that lengthen the eastern lake to the north; column 59 leads to it past the Mermaids. All eight are free grass today, and so is the way round them.

## For the build

- **The kind** `WHIRLPOOL`: `game/data/whirlpools.json`, `{ "WHIRLPOOL": { "name": "Whirlpool", "entrances": [five offsets] } }`. The scenario tile is the bottom right one, as in the object table, so the offsets are x -2..0, y -1..0 without (0, 0).
- **Entrances on several tiles exist already**: `entranceOffsets` on the behaviour (`game/domain/entity-behaviors.js:13`, used by `entity-behaviors/bonus-object.js:11`) and `createEntranceAliases` (`game/footprint-utils.js:7`). The visited tile comes as `targetTile`; take where the hero stands from `heroTile`, as the entity's own `tile` is only the corner.
- **Ending a route there from a boat** works: `canEndOn` (`game/systems/hero-routes.js:99`) accepts any visitable object on water.
- **The row above**: `crossesEntranceTop` (`game/systems/movement-system.js:105`) forbids it for every entrance, and would also stop a hero going between the two rows. Let a behaviour say it is open from the top.
- **Behaviour** `game/heroes/entity-behaviors/whirlpool.js`, as `monolith.js`; two names in `game/heroes/interaction-kinds.js`; `game/heroes/content.js`, `data-files.js`, `status-bar-text.js:4`; `app/heroes/presentation/entities/whirlpool.js` and `registry.js`; `game/ui/entities.css:158`. `footprintLayerStyle` (`app/heroes/presentation/entities/shared.js:9`) sizes the picture by `footprint` only: give it the entrances too.
- **The rules**, new `game/heroes/whirlpools.js`: the exit tiles (no hero, no `emptyBoatIdAt`), the weakest stack and the army after the loss, whether the hero is protected (`protectsFromWhirlpools` on the Sea Captain's Hat, `game/data/artifacts.json:522`, worn only).
- **The trip is shared with the monoliths**: `monoliths.module.js` becomes `map-gates.module.js`, with one `command.map-gate.enter.requested` for both. It asks the kind's rules for the exit tiles, draws one and emits `fact.hero.moved` with `teleported: true`. The boat follows a teleported move, as with Dimension Door (7.10.1c). For a whirlpool it also emits the saved `fact.hero.army.changed` in the same `emitAll`, then `ui.notice.opened` for the viewing player only.
- **What differs stays in the rules**: which tiles are exits, an enemy hero on one (a battle at a monolith, left out of the draw at a whirlpool), and the loss.
- **`WHIRLPOOL` stays a kind of its own**: computer heroes plan trips through everything of kind `MONOLITH`, and would weigh a whirlpool as a free one.
- **No new saved fact.** Old saves need nothing.
- **Space** needs nothing new: `visitHere` (`movement-system.js:475`).
- **Tests**: new `tests/behavior/behavior.whirlpools.test.js`, with creatures of its own (`fightValue`, `aiValue`), an `aWhirlpool()` builder beside `aMonolith()` (`builders.js:324`), `whirlpools.json` in `createGameFetch` (`app.utils.js:218`), a hero who starts in a boat (an `aBoat()` on the hero's tile), `config.random` as in `behavior.monoliths.test.js`, `readMessage`, `readMessageRewards`, `readHeroScreenArmy`, `pressKey`.
- **Merges**: 7.10.7b (Sirens) also adds a line to `scenarios/scenario.json`, `docs/ROADMAP.md` and the boats note; put the whirlpools beside the monoliths in the scenario. This note is a file of its own for that reason.
- **Refactor first**: the monolith module becomes the shared one in a commit of its own, checked by the monolith tests.
- **Screenshots**: the whirlpool on the map, the message with its picture, where the hero came out, the army before and after; a recording of sailing in and coming out.

## Scenarios

`tests/behavior/behavior.whirlpools.test.js` (new)

The trip
- a hero who sails into a whirlpool comes out of the other one, in their boat
- with several others, the draw decides which one and which of its tiles
- the trip costs only the step into the whirlpool
- a hero can sail in from the row above
- a hero who came out can sail on from there the same day
- a hero who moves to another tile of the whirlpool they came out of is taken again
- Space takes a hero with no movement points left through again
- a route to a tile beyond a whirlpool goes around it
- a tile with another hero on it is left out of the draw
- a tile with an empty boat on it is left out of the draw
- after a reload the hero is where they came out, with the army they had left

What falls overboard
- the weakest stack loses half, rounded up, and the message says so with the creatures lost
- the weakest stack is the one with the lowest Fight Value for its whole count, though its AI Value is higher
- of two equally weak stacks, the first loses creatures
- a weakest stack of one creature is gone
- a hero with a single creature goes through without a loss or a message
- a hero wearing the Sea Captain's Hat goes through without a loss or a message
- a hero with the hat in the backpack loses creatures
- in the only whirlpool of the map, the hero stays and loses creatures
- with every exit tile taken, the hero stays and loses creatures

Already covered, so no new test: the name in the status bar and popup, that a hero ashore has no route to it, the fog opening at the exit.

## Left for later

- The Admiral's Hat (7.8.15), computer heroes (7.10.11), the picture (10.1) and the sounds (10.4).
