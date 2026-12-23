# Abandoned Mine (2026-12-22)

Roadmap 7.19. A mine taken over by Troglodytes: a hero fights them, then the mine is flagged and pays like the others (3.3, `docs/notes/2026-10-17-mine-capture-and-income.md`).

Scenarios approved on 2026-12-23, with the resource named in the popup.

## The rules

Checked against the Heroes 3 wiki's raw page source (`Abandoned_Mine`, `Mine`, `Native_terrain`, `Translation_Data/advevent.txt`, `Translation_Data/MINEEVNT.TXT`) and an open-source engine's map object config and mine code. "Engine only" marks what the wiki doesn't say.

- **What it gives.** Not always gold, as the roadmap had it: one resource, drawn at random when the game starts, never wood. The map maker can narrow the draw, down to one resource. Each day it gives what the resource's own mine gives: 1000 gold, 2 ore, or 1 mercury, sulfur, crystal or gems. (The amounts for an Abandoned Mine are engine only.)
- **Guards.** 100 to 249 Troglodytes, drawn when the game starts (both). They fight as one stack (engine only), as a dwelling's guards do here.
- **The visit.** "You come upon an abandoned mine.  The mine appears to be infested with Troglodytes.  Do you wish to enter?", Yes and No, no title (both). No leaves everything as it was; the hero stays on the entrance. Yes starts the battle.
- **The battlefield** is subterranean whatever the mine stands on (both): its ground and its obstacles.
- **Winning**: "You beat the Troglodytes and are able to restore the mine to production." (both), and the mine is flagged. It then gives its income from the next day.
- **Losing or retreating**: the Troglodytes left stay, and the next visit fights only those. They don't come back each week: the wiki's page has that claim commented out as tested and wrong, and the engine has no such rule.
- **Once taken** it has no guards: another player's hero walks in and flags it like any mine (engine).
- **The name** stays "Abandoned Mine" (engine only). The right-click popup of an owned mine also names its resource, "(Gold)" (engine only; see the question).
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

- **7.19.2, new on the roadmap**: leaving creatures in any mine. The game lets the owner's hero do so on a visit to their mine; an enemy hero is then asked "Unfortunately, it appears that the owner has left some guards.  Do you wish to fight them?" (`advevent`). It needs the window for leaving creatures that map garrisons bring (7.17).
- Troglodytes on their own ground: +1 Attack, Defense and Speed in battle for native terrain isn't built for any battle (`docs/notes/2026-12-02-movement-skills-and-native-terrain.md`). The wiki also says neutral creatures have none.
- Its picture (10.1; a tint until then) and sounds (10.4).
- View Earth: the wiki says it leaves out undiscovered Abandoned Mines, perhaps a bug; the engine shows them. To settle with View World (4.8.8.5).

## Open question

Should the right-click popup of a taken Abandoned Mine name its resource on a line of its own, "(Gold)", after the owner's "(Red)"? Engine only. Proposed: yes, for this mine only, as its name doesn't tell.

## For the build

- **State**: `minesSlice` (`game/heroes/state/map-objects.js`, top) gains `income` for a drawn mine. The guards go in `objectGuardsSlice` (same file): it already keeps stacks by entity and is read with `objectGuards`. Its `initial` takes scenario guards by `GUARDED_KINDS`.
- **Events** (`app/events.js`, both saved and replayed): `fact.mines.rolled` `{ mines: { [id]: { income, guards } } }`, heard by both slices, and `fact.mine.guards.changed` `{ entityId, stacks }`.
- **Draw**: `app/heroes/modules/mines.module.js` on `APP_COMMAND_GAME_SETUP_REQUESTED`, only for what is missing, the way `treasure-chests.module.js` does it; the rule in `game/heroes/`.
- **Income**: one helper giving a mine's income (the drawn one, else its type's) in `game/heroes/mine-income.js`, used by `dailyIncomeOfMines`, the info box (`app/heroes/modules/info-box.module.js:467`, which reads the type's `income`) and the computer's weighing.
- **Visit**: `game/heroes/entity-behaviors/mine.js` puts the guards against this hero in its outcome (as `dwelling.js` does). `app/heroes/interaction-outcomes.js` has no effect for `INTERACTION_OUTCOME_KIND_MINE_ENTERED` yet: add the question, like `askToFightGuards`, with `otherPlayersChoice: 'yes'`. `mines.module.js` must not capture a guarded mine when the hero arrives.
- **Battle**: a `mineGuards` defender in `app/heroes/battle-defenders.js`, built on `objectGuards` there: `win` clears the guards and emits `fact.mine.captured`, `afterWin` (only called when the player sees the battle) shows the message with `APP_UI_NOTICE_OPENED`, `lose` keeps the survivors. Add its events to `battleDefenderEvents`.
- **Battlefield terrain**: two places read the tile's terrain, `battlefieldObstaclesOf` (`app/heroes/modules/battle.module.js:391`) and `openBattle` (`app/heroes/modules/battle-view.module.js:835`). Let `fact.battle.started` carry an optional `terrain`, passed on in `ui.battle.updated`, and fall back to the tile's.
- **Computer**: `isWorthGoingTo` (`game/heroes/computer-heroes.js`, `MINE_ENTER`) checks the guards with `canBeat`, sharing the check in `canTakeArtifact`; `WORTH_OF_KIND` (`game/heroes/computer-worth.js:242`).
- **Popup**: `game/heroes/info-popup-text.js` (last lines) and `app/heroes/modules/info-popup.module.js` (`fillLines`; the Seer's Hut branch touches this file too).
- **Look**: a tint `.entity--mine-type-abandoned-mine` in `game/ui/entities.css:76`.
- **Tests**: new `tests/behavior/behavior.abandoned-mine.test.js`, with `aMine()` (`tests/behavior/builders.js:190`) and a made-up mine definition with few guards. `behavior.map-dwellings.test.js:624` shows the whole guards flow (question, win, retreat, reload); `winBattle` and `retreat` in `battle.utils.js`; `readCapturedMine` for the info box; `behavior.battle.test.js:85` for the ground's colour; `behavior.computer-battles.test.js:467` and `:495` for the computer.

## Planned scenarios

`tests/behavior/behavior.abandoned-mine.test.js`

Entering
- asks whether to enter the mine infested with Troglodytes
- No leaves the mine unflagged, with no battle
- Yes starts a battle against its Troglodytes
- the battle is on subterranean ground, though the mine stands on grass
- the battlefield has subterranean obstacles, though the mine stands on grass

Winning
- says the mine is restored to production
- flags the mine for the player
- shows in the info box what the mine gives a day
- pays the income from the next day
- entering it again asks nothing

Losing
- retreating leaves the mine unflagged
- another hero fights only the Troglodytes that survived
- the Troglodytes that survived do not grow or come back in a new week

What the draw gives
- the lowest roll gives the fewest guards and the first resource; the highest the most guards and the last (one test each)
- a scenario naming one resource always gets that one

After a reload
- the mine has the same guards and gives the same resource
- a taken mine is still the player's and still pays

Another player's
- a mine blue has taken is flagged without a fight

Popup
- says only "Abandoned Mine" before it is taken
- names the owner and the resource once taken

`tests/behavior/behavior.computer-battles.test.js`
- blue's hero beats an Abandoned Mine's guards weaker than it and flags the mine, with no question asked
- blue's hero leaves alone an Abandoned Mine whose guards are stronger
