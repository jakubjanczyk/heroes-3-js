# Abandoned Mine (2026-12-22)

Roadmap 7.19. A mine taken over by Troglodytes: a hero fights them, then the mine is flagged and pays like the others (3.3, `docs/notes/2026-10-17-mine-capture-and-income.md`).

7.19.1 is built; 7.19.2 is planned at the end of this note.

## The rules

Checked against the Heroes 3 wiki's raw page source (`Abandoned_Mine`, `Mine`, `Native_terrain`, `Translation_Data/advevent.txt`, `Translation_Data/MINEEVNT.TXT`) and an open-source engine's map object config and mine code. "Engine only" marks what the wiki doesn't say.

- **What it gives.** Not always gold, as the roadmap had it: one resource, drawn at random when the game starts, never wood. The map maker can narrow the draw, down to one resource. Each day it gives what the resource's own mine gives: 1000 gold, 2 ore, or 1 mercury, sulfur, crystal or gems. (The amounts for an Abandoned Mine are engine only.)
- **Guards.** 100 to 249 Troglodytes, drawn when the game starts (both). They fight as one stack (engine only), as a dwelling's guards do here.
- **The visit.** "You come upon an abandoned mine.  The mine appears to be infested with Troglodytes.  Do you wish to enter?", Yes and No, no title (both). No leaves everything as it was; the hero stays on the entrance. Yes starts the battle.
- **The battlefield** is subterranean whatever the mine stands on (both): its ground and its obstacles.
- **Winning**: "You beat the Troglodytes and are able to restore the mine to production." (both), and the mine is flagged. It then gives its income from the next day.
- **Losing or retreating**: the Troglodytes left stay, and the next visit fights only those. They don't come back each week: the wiki's page has that claim commented out as tested and wrong, and the engine has no such rule.
- **Once taken** it has no guards: another player's hero walks in and flags it like any mine (engine).
- **The name** stays "Abandoned Mine" (engine only). The right-click popup of an owned mine also names its resource, "(Gold)" (engine only).
- **Footprint**, from the game's object table (homm3tools' copy), the entry without a terrain suffix, the same as the dirt, grass, snow and subterranean ones: `#E#`, as the Gold Mine. The lava, rough, sand and swamp pictures also block one to three tiles above it; we have one picture, so we leave those out.

The game's text for taking it says "You gain control of an Abandoned Gold Mine. It will provide you with 1000 gold per day." whatever it gives. Our mines show the info box with the resource and its amount instead (2.4b), so this one does too, with the right resource.

## Decisions

- It is a mine (`"kind": "MINE"`, `"type": "ABANDONED_MINE"`), so the flag, minimap, fog, cursor, income and losing it with its owner work as they are.
- `game/data/mines.json` entry: no `income`; instead `guards: { "creature": "TROGLODYTE", "min": 100, "max": 249 }` and `incomes`, the list of `{ resource, amount }` it is drawn from.
- A scenario can narrow the draw on the entity with `"resources": ["GOLD_PILE"]` and fix the guards with `"guards": [{ "creature", "count" }]`.
- What it gives isn't told before it is taken: the status bar and popup say "Abandoned Mine" only. The guards aren't counted there either; the question names them.
- The win message is a dialog. The info box shows the mine under it, as after any capture.
- **Computer heroes** go to one only when they can beat its guards, as with a guarded dwelling, and answer Yes. They don't know what it gives: until it is taken they weigh it by the average worth of what it could give.
- The demo map gets one at (21, 19), giving gold: 13 steps from Valeska, free of what the open branches add.

## Left for later

- **7.19.2**: leaving creatures in any mine; see the end of this note.
- Troglodytes on their own ground: +1 Attack, Defense and Speed in battle for native terrain isn't built for any battle (`docs/notes/2026-12-02-movement-skills-and-native-terrain.md`). The wiki also says neutral creatures have none.
- Its picture (10.1; a tint until then) and sounds (10.4).
- View Earth: the wiki says it leaves out undiscovered Abandoned Mines, perhaps a bug; the engine shows them. To settle with View World (4.8.8.5).

## How it is built

- **Draw**: `mines.module.js` rolls what each Abandoned Mine gives and its guards when the game is set up (`game/heroes/abandoned-mine.js`), only for mines not rolled yet, so a saved game gets the demo map's new mine too. A mine the scenario gives an owner has no guards. Saved as `fact.mines.rolled` `{ mines: { [id]: { income, guards } } }`.
- **State**: the income is kept on the mine (`minesSlice`), the guards with the other objects' guards (`objectGuardsSlice`); `fact.mine.guards.changed` `{ entityId, stacks }` keeps the survivors.
- **Income**: `incomeOfMine` (`game/heroes/mine-income.js`) gives the drawn income, else the type's.
- **Battlefield terrain**: a battle defender can name its own `terrain` (`app/heroes/battle-defenders.js`), used for the ground and the obstacles in place of the tile's. It isn't saved with the battle.
- **Popup**: a taken Abandoned Mine names its resource, "(Gold)", under its owner's "(Red)" (engine only; agreed with the user for this mine alone, as its name doesn't tell).

# 7.19.2 Leaving creatures in a mine

Planned 2026-12-25.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Mine`, `Garrison`, `Translation_Data/advevent.txt`, `Translation_Data/GENRLTXT.TXT`) and an open-source engine's mine object, map object config and garrison window code. Two web searches found nothing on the mine's window or on how the computer uses it.

In both sources:

- Creatures can be stationed in a mine, much as in a garrison.
- An enemy hero who visits is asked (`advevent` 187): "Unfortunately, it appears that the owner has left some guards.  Do you wish to fight them?"
- A battle in a Crystal Cavern, Gold Mine or Abandoned Mine is on subterranean ground, whatever the mine stands on. The other mines' are on the terrain they stand on (the wiki names only the three; the engine gives only them a battlefield of their own).

In the engine only:

- The window opens when a hero visits a mine that is already their player's. Taking a mine only flags it: the hero has to visit again to leave creatures.
- The hero always keeps one creature; the mine can be left empty.
- No leaves everything as it was. Yes starts the battle against the creatures, with no hero on their side.
- Beating them flags the mine, and no window opens after it.
- The status bar text over a mine ends with `GENRLTXT` 202, "Guarded by", and its creatures with size words, whoever owns it.
- Its computer player never leaves creatures in a mine. In its own mines and garrisons it takes out the best ones.

Not confirmed:

- **The window's title.** `GENRLTXT` 709 is "Leave Guards". The engine shows it over every such window, but a screenshot of the game's garrison window says "Garrison", so 709 is most likely the mine's. No picture of the mine's window was found.
- **How the original computer player treats mines and garrisons.**

## What we decided (7.19.2)

- **Every kind of mine**, an Abandoned Mine once it is taken included.
- **Opening**: when the player's own hero walks onto a mine that was theirs before the visit. Not on taking one, not after a battle, never for a computer hero, not on a reload. To open it again the hero steps off and back on, as with a garrison.
- **The window** is the garrison's (7.17.6, 7.17.7): moving, merging, swapping, splitting, dismissing, OK, Enter and Escape. Its title is "Leave Guards", and its picture is a mine entrance in place of the towers.
- **An enemy hero** is asked the question above. No leaves them on the entrance with nothing changed. A computer hero always answers Yes.
- **The battle**: the stacks as they were left, named by the strongest one in the results window, no surrender ("There is no hero to surrender to"), as for a garrison. The ground is subterranean for the three mines above, from the data.
- **Winning** empties and flags the mine, with the info box as after any capture. There is no Troglodyte message: that one is for the infested mine.
- **Losing or retreating** leaves the survivors in their slots.
- **Computer heroes** go for the player's guarded mine only when they beat its creatures, by the usual margin of a tenth. The player plays the creatures' side, as with a garrison (7.17.12). They leave none themselves.
- **A player out of the game**: the mine loses its flag and keeps its creatures; the next hero is asked the same question.
- **The popup** gets a "Guarded by" line: "Guarded by 20 Pikemen" with exact numbers on the player's own mine, size words ("Guarded by a pack of Pikemen") on another's. The status bar stays as it is, as for garrisons.
- **In the scenario**: `"garrison": [{ "creature", "count" }]` on a mine with an owner, as on a garrison. The game's map maker probably has no such setting (not checked), but without it the player never meets a guarded enemy mine, since computers leave no creatures.
- **Demo map**: Valeska can guard the Gold Mine at (14, 16) once she has it. A new blue mine with a few weak creatures goes within two days' walk of her; choose the tile in the build with `scripts/demo-map.mjs`.

## Left for later

- Computer heroes leaving creatures in mines, if ever: no source has them do it (see the dropped 7.17.13 in `docs/notes/2026-12-24-map-garrisons.md`).
- Bonuses for creatures on their native terrain, which no battle has yet.

## For the build (7.19.2)

- **State**: `minesSlice` (`game/heroes/state/map-objects.js:43`) keeps `garrison`, from the scenario or `[]`, with queries `mineGarrison` and `isMineDefendedAgainst(state, mineId, player)` beside `isGarrisonDefendedAgainst`. Not in `objectGuards`: that holds the Troglodytes, has no empty slots, and its `GUARDED_KINDS` line is being changed by 7.22.2b.
- **One new saved fact**, `fact.mine.garrison.changed` `{ entityId, garrison }`, in `app/events.js` and its list of saved facts. An old save has none, so its mines are empty.
- **Refactor first** (small, its own commit in the same PR): `garrisons.module.js`, `viewingPlayersArmy` (`game/heroes/state/armies.js:8`) and `stack-dismissal.module.js:43` each read a garrison's creatures, owner and `creaturesStay` themselves. Give them one query, `stationedArmy(state, entityId)`, and one helper that names the fact for a changed army. The mine is then a second case in those two places. `behavior.garrison-window.test.js` covers it.
- **Opening**: on `fact.interaction.reached`, `mines.module.js` emits `ui.garrison.openRequested` when the mine was already the hero's player's, but not during a restore. `openVisit` in `garrisons.module.js` already keeps other players' heroes out.
- **The window**: `ui.garrison.updated` gets the title and which picture to show; `garrison-view.module.js` and `garrison-window-template` (`index.html`) use them for the dialog's name, the heading and the row's label.
- **The question**: `resolveArrivalOutcome` in `game/heroes/entity-behaviors/mine.js` (it gets `heroId`) adds the creatures left there when the hero isn't the owner's. `INTERACTION_OUTCOME_KIND_MINE_ENTERED` in `app/heroes/interaction-outcomes.js:481` then asks, beside `askToEnterAbandonedMine` (`:142`), with `otherPlayersChoice: 'yes'`. `captureOnArrival` (`mines.module.js`) must not take a mine with creatures.
- **The battle**: a new defender, `BATTLE_DEFENDER_MINE_GARRISON`, in `app/heroes/battle-defenders.js`, from `anyGarrison` and `garrisonAfter`, with `owner` so that the player plays its side. The ground: `"battleTerrain": "subterranean"` in `game/data/mines.json` for the three mines. `battleTerrainOf` (`app/heroes/modules/battle.module.js:389`) reads a fixed `terrain` today, so it has to be worked out from the mine's type.
- **The computer**: `MOVEMENT_INTERACTION_KIND_MINE_ENTER` in `isWorthGoingTo` (`game/heroes/computer-heroes.js:161`) also weighs the creatures left there.
- **The popup**: `getInfoPopupLines` (`game/heroes/info-popup-text.js:8`), called by `info-popup.module.js:206`; size words from `game/heroes/monster-count.js` (`inText`).
- **Tests**: `aMine()` (`tests/behavior/builders.js:190`) gets `withCreatures`. `garrison-window.utils.js` finds the dialog by the name "Garrison" and has to take the mine's title too. `readCapturedMine` is in `adventure-panels.utils.js`; the computer's set-up is in `behavior.computer-garrisons.test.js`.
- **Work in progress**: 7.22.2b changes another part of `map-objects.js` and `builders.js`, and no other file here but the shared lists (`scenario.json`, the roadmap). PR #383 changes the imports in most of these files, moves the events to `app/heroes/events.js` and the restore handling into the module runtime; whichever merges second needs a small merge.

## Scenarios (7.19.2)

`tests/behavior/behavior.mine-guards.test.js` (new)

Leaving creatures
- a hero who visits their player's mine gets the Leave Guards window, with the mine's creatures and the hero's
- a hero who takes a mine gets no window, and gets it on the next visit
- a stack of the hero's moves into the mine
- a stack in the mine moves back to the hero
- the hero's last stack leaves one creature with the hero
- a stack in the mine can be dismissed

An enemy's guarded mine
- a visiting hero is asked whether to fight the guards the owner left
- No leaves the mine with its owner, and starts no battle
- Yes starts a battle against each stack left there
- the guards don't accept surrender
- a Gold Mine's battle is on subterranean ground (parametrized: Crystal Cavern, Abandoned Mine)
- a Sawmill's battle is on the ground it stands on

After the battle
- winning flags the mine for the player
- winning opens no window, and the next visit shows the mine empty
- after a retreat the mine keeps its owner, and the next hero fights only the survivors

The computer
- blue's hero attacks the player's guarded mine it is stronger than, and the player moves the guards
- blue's hero leaves alone a guarded mine it isn't stronger than by more than a tenth
- the guards win: the mine still flies the player's flag, with the creatures that survived
- the guards lose: the mine flies blue's flag
- a blue hero who visits blue's own mine opens no window

The popup
- the player's own mine says what guards it, with exact numbers
- another player's mine says it with size words
- a mine with no creatures says nothing about guards

After a reload
- the creatures left in the mine are still there, with no window open

Already covered, so no new test: merging, swapping, splitting and the status bar texts of the window (`behavior.garrison-window.test.js`, the same code), an empty mine taken without a question (`behavior.mines.test.js`), and the Troglodytes' question and message (`behavior.abandoned-mine.test.js`).
