# Abandoned Mine (2026-12-22)

Roadmap 7.19. A mine taken over by Troglodytes: a hero fights them, then the mine is flagged and pays like the others (3.3, `docs/notes/2026-10-17-mine-capture-and-income.md`).

7.19.1 is built; 7.19.2 is left.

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

- **7.19.2, new on the roadmap**: leaving creatures in any mine. The game lets the owner's hero do so on a visit to their mine; an enemy hero is then asked "Unfortunately, it appears that the owner has left some guards.  Do you wish to fight them?" (`advevent`). It needs the window for leaving creatures that map garrisons bring (7.17.6).
- Troglodytes on their own ground: +1 Attack, Defense and Speed in battle for native terrain isn't built for any battle (`docs/notes/2026-12-02-movement-skills-and-native-terrain.md`). The wiki also says neutral creatures have none.
- Its picture (10.1; a tint until then) and sounds (10.4).
- View Earth: the wiki says it leaves out undiscovered Abandoned Mines, perhaps a bug; the engine shows them. To settle with View World (4.8.8.5).

## How it is built

- **Draw**: `mines.module.js` rolls what each Abandoned Mine gives and its guards when the game is set up (`game/heroes/abandoned-mine.js`), only for mines not rolled yet, so a saved game gets the demo map's new mine too. A mine the scenario gives an owner has no guards. Saved as `fact.mines.rolled` `{ mines: { [id]: { income, guards } } }`.
- **State**: the income is kept on the mine (`minesSlice`), the guards with the other objects' guards (`objectGuardsSlice`); `fact.mine.guards.changed` `{ entityId, stacks }` keeps the survivors.
- **Income**: `incomeOfMine` (`game/heroes/mine-income.js`) gives the drawn income, else the type's.
- **Battlefield terrain**: a battle defender can name its own `terrain` (`app/heroes/battle-defenders.js`), used for the ground and the obstacles in place of the tile's. It isn't saved with the battle.
- **Popup**: a taken Abandoned Mine names its resource, "(Gold)", under its owner's "(Red)" (engine only; agreed with the user for this mine alone, as its name doesn't tell).
