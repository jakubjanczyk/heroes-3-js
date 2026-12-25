# The garrison window (2026-12-25)

Roadmap 7.17.6 and 7.17.7 in one PR, work order 77. The garrison's other rules and the later parts are in `docs/notes/2026-12-24-map-garrisons.md`; this part has its own note because 7.17.4 and 7.17.5 are changing that one at the same time.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Garrison`, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/TCommand.txt`) and an open-source engine's garrison object, hero movement and garrison window code. A web search found nothing more. The window's look is from a screenshot of the game the user sent, which wins over the other sources.

On the screenshot:

- The title "Garrison" at the top centre, with a picture of the garrison under it: two round towers with flags and a gate between them.
- The top row: the owner's crest in the first cell, then the garrison's seven slots. The bottom row: the hero's portrait, then the hero's seven slots. Counts at the bottom right of a slot.
- Below them a split button on the left, two figures with an arrow between them, dimmed while no stack is selected, and a check mark button on the right.
- An empty strip along the bottom edge: the status bar, with nothing hovered. The engine has its status bar in the same place.

In both sources:

- Up to seven stacks can be left in a garrison.
- By default its owner can add and remove creatures. The scenario's setting against removing is 7.17.8.
- The title is `GENRLTXT` 594 "Garrison" (screenshot and text file). The engine shows 709 "Leave Guards" instead; that one may belong to guarding a mine (7.19.2), not checked. From `TCommand`: 1 "Cannot combine hero's last army", 2 "Combine %s armies", 4 "View %s", 5 "Cannot move last army to garrison", 6 "Move %s", 7 "Exchange %s with %s", 11 "Empty". The text file has the wording; which text the window shows is the engine's.

In the engine only:

- The window opens when the hero's route ends on a garrison that is theirs, or that they have just taken because it was empty. Passing through on the way to somewhere else opens nothing.
- It also opens after the hero wins the battle against its creatures, with the hero still on the tile beside it.
- The hero always keeps one creature; the garrison can be left empty.
- Hovering a stack with none selected says "Move Pikeman" here, where the town says "Select Pikeman (in garrison)" or "(visiting)".
- Clicking the selected stack again opens its creature window, with Dismiss for either army.

## What we decided

- **When it opens**: on the player's own heroes only, when a move ends on their garrison (also when the movement points run out there), and after winning one. Never for a computer hero, nor on a reload. To open it again the hero steps off and back on, as with the Hill Fort.
- **Moving stacks** works as in the town screen: click a stack, then a slot. An empty slot moves it, the same creature merges, another creature swaps.
- **The hero's last stack** moved to an empty slot leaves one creature behind. Onto the same creature it opens the split window, as in a town, since it can't merge whole. The Split button and shift-click split any other stack, as in the town screen.
- **The creature window** (second click, or right click) has Dismiss for either army. The garrison's last stack can be dismissed, the hero's can't.
- **Hovering a stack** with none selected says "Move Pikeman", as in the engine.
- **OK, Enter and Escape** close it.
- **The look** follows the screenshot. The split button is dimmed while no stack is selected.
- **No new saved fact**: `fact.hero.army.changed` and `fact.garrison.creatures.changed`, which are both replayed already.

## Left for later

- Creatures that can't be taken out (7.17.8; the wiki says the flag beside the garrison's row is only shown when they can be), computer heroes leaving creatures (7.17.13), guarding a mine with the same window (7.19.2).
- A garrison with a monster guarding its tile: the hero fights the monster, and the window doesn't open afterwards. The engine opens it then.

## How it is built

- `app/heroes/modules/garrisons.module.js` keeps the open visit: it opens it when a move ends on the garrison or on `ui.garrison.openRequested` (after a win, from `mapGarrison` in `app/heroes/battle-defenders.js`), changes the armies with `army-exchange.js`, and sends `ui.garrison.updated` after every change until `command.garrison.leave.requested`.
- `app/heroes/modules/garrison-view.module.js` draws it, with `createArmyRearranging` for selecting, moving and splitting.
- Dismissing goes through `stack-dismissal.module.js`, which takes a `garrisonId` beside a `heroId` or a `townId`.
- The repo has no image files for the window, so it is all SVG and CSS (`garrison-window-template` in `index.html`, `game/ui/garrison-window.css`). On the map a garrison still shows only its name (10.1).
- On the demo map, the red garrison at (18, 20) is 12 steps from Valeska, and the empty blue one is at (21, 23).

## Scenarios

`tests/behavior/behavior.garrison-window.test.js`

opening
- a hero who ends a walk on their own garrison gets the Garrison window, with the garrison's creatures and the hero's
- the window shows the garrison owner's flag and the hero's portrait
- a hero who takes an empty garrison by stopping on it gets the window
- a hero who only walks through their garrison gets no window
- winning a garrison's battle opens its window, empty, with the hero beside it
- OK closes the window, and the hero can walk on

moving creatures
- a stack of the hero's moves into an empty garrison slot
- a garrison stack moves into an empty slot of the hero's
- the hero's last stack leaves one creature with the hero
- the hero's last stack onto the same creature opens the split window, and OK shares them out as chosen
- hovering a stack offers to move it
- clicking the selected stack again opens its creature window

splitting and dismissing
- the Split button and then an empty slot opens the split window, and OK splits the stack
- shift-clicking a slot opens the split window
- dismissing a garrison stack removes it, even the last one
- the hero's last stack can't be dismissed

afterwards
- the hero's info box shows the army left after closing the window
- after a reload both armies are as they were left, with no window open

`tests/behavior/behavior.computer-turns.test.js`
- a blue hero who stops on blue's own garrison opens no window

Already covered, so no new test: merging, swapping and moving within one row, and the other status bar texts (`behavior.town-garrison-exchange.test.js`, the same code), and that enemies have to fight a garrison with creatures (`behavior.map-garrisons.test.js`).
