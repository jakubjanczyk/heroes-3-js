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

- Creatures that can't be taken out (7.17.8, planned at the end of this note), computer heroes leaving creatures (7.17.13), guarding a mine with the same window (7.19.2).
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

# 7.17.8 Creatures that can't be taken out (planned 2026-12-25)

Planned; the scenarios and decisions are approved.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Garrison`, its two screenshots of the window, `Translation_Data/TCommand.txt`) and an open-source engine's garrison object, window and army exchange code. A web search led only back to the wiki.

In both sources:

- The scenario can say a garrison's creatures aren't removable. By default they are.
- A hero can still add creatures. Once added, they can't be taken out either.

On the wiki only:

- The owner's flag at the start of the garrison's row is there only when the creatures are removable. In the other screenshot that cell is empty; nothing else in the window differs.

In the engine only:

- Creatures can't go to the hero as a whole stack, by merging, by swapping or by a split.
- A hero's stack goes onto an empty slot or the same creature, not onto another creature, since a swap would take that one out.
- Splitting a hero's stack onto the same creature in the garrison can't leave the garrison fewer than it had.
- Moving, merging, swapping and splitting inside the garrison's own row is allowed.
- Its stacks can't be dismissed.
- The setting belongs to the garrison, so it holds for whoever owns it, also after it is won.
- Its message for a refused move is the engine's own wording, not the game's.

The text: `TCommand` 34 is "%s (cannot remove)". No source says where the game shows it. It sits among the status bar texts for hovering stacks ("Select %s (visiting)", "Select %s (discarded creatures)"), and no other checked rule needs it, so we take it for this one.

## What we decided

- **In the scenario**: `"creaturesStay": true` on the garrison. Without it, nothing changes.
- **The window**: no flag at the start of the garrison's row; the cell stays, empty. The flag on the map stays.
- **A refused move** does nothing: no message, both armies as they were, the stack still selected.
- **The status bar** says "Pikeman (cannot remove)" with the creature that would have to come out: over a garrison stack with nothing selected, over the hero's slots with a garrison stack selected, and over a garrison stack of another creature with a hero's stack selected. Inside the garrison's row, with one of its stacks selected, the texts are the usual ones.
- **The creature window** has no Dismiss for its stacks.
- **The popup and the minimap** are unchanged.
- **No new event or saved fact**: the setting comes from the scenario, as the garrison's `type` does.

## For the build

- **State**: `garrisonsSlice` (`game/heroes/state/map-objects.js:61`) keeps `creaturesStay`, with a query beside `garrisonOwner` (line 378).
- **Rules**: `game/heroes/army-exchange.js`. Pass the setting inside `armies` (`{ garrison, hero, creaturesStay }`), so no signature changes: `copyArmies` spreads it and `isHeroLeftEmpty` skips what isn't an array. One helper says whether a move takes creatures out of the garrison, for:
  - `moveStack` (line 55): null when it does, swaps included;
  - `canSplitStack` (line 72): false from the garrison to the hero, which `mustSplitStack` and `splitStack` follow;
  - `splitStackLimits` (line 95): `rightMin` is the garrison's own count when the hero's stack is split onto it; `splitStack` (line 112) refuses less;
  - `describeSlotHover` (line 211): the text above.
- **Dismissing**: `canDismissStack` (line 232) refuses it, with the setting added to what `viewingPlayersArmy` (`game/heroes/state/armies.js:8`) returns for a `garrisonId`; `stack-dismissal.module.js:20` already passes that on.
- **Modules**: `garrisons.module.js` adds the setting to the armies in `rearrange` and to `ui.garrison.updated` in `showVisit`. `garrison-view.module.js` leaves the crest out in `render`, passes the setting to `rearranging.showArmies`, and gives no Dismiss in `dismissRequestFor`.
- **Tests**: `behavior.garrison-window.test.js`, a `whoseCreaturesStay()` on `aGarrison()` (`tests/behavior/builders.js:238`), and `readGarrisonWindowRowPictures` (`garrison-window.utils.js`), which gives null for a cell without a picture if the empty cell has no `aria-label`.
- **Demo map**: `"creaturesStay": true` on `garrison-4`, the empty blue one at (21, 23): a hero takes it, leaves creatures, and can't get them back. `garrison-3` at (18, 20) stays as the one to compare with.
- **No refactor first**: the rules sit in one file, and the window passes `armies` through untouched.
- PR #383 (architecture clean-ups, open) changes the imports and the replay handling in `garrisons.module.js` and `stack-dismissal.module.js`, and moves the events to `app/heroes/events.js`. This part adds no event and stays out of those lines.

## Scenarios for 7.17.8

`tests/behavior/behavior.garrison-window.test.js`, a garrison whose creatures stay
- shows no flag beside its creatures
- a hero's stack can be left in an empty slot
- a stack just left there can't be taken back
- a garrison stack doesn't move to the hero (three cases: onto an empty slot, the same creature, another creature)
- a hero's stack doesn't swap with another creature in the garrison
- splitting a hero's stack onto the same creature can't leave the garrison fewer than it had
- shift-clicking a hero's slot with a garrison stack selected opens no split window
- two garrison stacks can swap places
- a garrison stack can be split onto an empty garrison slot
- a garrison stack's creature window has no Dismiss
- hovering a garrison stack says "Pikeman (cannot remove)"
- hovering a hero's slot with a garrison stack selected says "Pikeman (cannot remove)"
- hovering another creature in the garrison with a hero's stack selected says "Pikeman (cannot remove)"
- creatures left in one the hero has won can't be taken back

Already covered, so no new test: taking creatures out of a garrison without the setting, and its flag (same file). The setting isn't saved, so a reload has no test of its own.
