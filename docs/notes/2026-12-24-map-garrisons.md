# Map Garrisons (2026-12-24)

Roadmap 7.17, work order 77: a garrison standing in a pass. Whoever isn't its owner has to beat its creatures to get through.

Only 7.17.1 is planned in detail.

## The parts

One small PR each. "Until then" says how the game behaves while a part isn't built.

| Part | Adds | Needs | Until then |
|---|---|---|---|
| 7.17.1 Fighting a neutral garrison | The object, its battle, the winner's flag, and the way open once it is empty | | |
| 7.17.2 Garrisons with an owner | The scenario's `owner`: that player's heroes walk through, others fight; it turns neutral when its owner is out of the game | 7.17.1 | Every garrison starts neutral, and a scenario's `owner` is not read |
| 7.17.3 Taking an empty garrison | A hero who walks onto one takes it | 7.17.1 | Anyone walks through an empty one, and its flag stays as it was |
| 7.17.4 The popup | Its owner and its creatures on right-click | 7.17.1; exact numbers for the owner need 7.17.2 | The popup and the status bar say "Garrison" |
| 7.17.5 The minimap | Its tiles in its owner's colour, grey when neutral | 7.17.1, and 7.18.1 merged, which changes the same module | The minimap doesn't mark it |
| 7.17.6 Leaving creatures | The window between the garrison and the hero, moving whole stacks | 7.17.2, 7.17.3 | A garrison stays empty once won |
| 7.17.7 Splitting stacks in the window | The split button and window, as in a town | 7.17.6 | Only whole stacks move; the hero's last stack leaves one creature behind |
| 7.17.8 Creatures that can't be taken out | The scenario's setting: creatures can be added, not removed | 7.17.6 | The owner can take out any creature |
| 7.17.9 Anti-Magic Garrison: its battles | The object, and no spells by heroes or creatures in its battles | 7.17.1 | There are none on the map |
| 7.17.10 Anti-Magic Garrison: its tile | No adventure spells from its tile, and no magic for a hero attacked there | 7.17.9 | Both work there as anywhere |
| 7.17.11 The computer takes garrisons | Computer heroes attack neutral ones and other computers' when they can win | 7.17.2 | A garrison they would have to fight is a wall to them |
| 7.17.12 The computer attacks the player's | The battle, with the player playing the garrison's side | 7.17.6, 7.17.11 | The player's garrison with creatures is safe |
| 7.17.13 The computer leaves creatures | Computer heroes leave guards in their garrisons | 7.17.6, 7.17.11 | Theirs hold only what the scenario gave them |

7.17.3, 7.17.4, 7.17.5 and 7.17.9 can be built in any order. 7.19.2 (guarding a mine) needs the window of 7.17.6. Border Gates with an army (7.14) can reuse the battle of 7.17.1.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Garrison`, `Translation_Data/ObjNames.txt`, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/advevent.txt`) and an open-source engine's garrison, pathfinding and hero movement code. Footprints from the game's object table (homm3tools' copy).

In both sources:

- It holds up to seven stacks of creatures. No hero can be stationed in it.
- Its owner's heroes walk through it without a fight. Enemies must beat its army first.
- No walls, moat or arrow towers.
- Its name is "Garrison".
- The scenario can say its creatures can't be taken out (then more can be added, but not removed); by default they can (7.17.8).
- The Anti-Magic Garrison: no spells by heroes or creatures in its battles. The wiki adds: no adventure spells on its tile, a hero attacked there fights without magic too, and exceptions for the Angelic Alliance, the Armor of the Damned and Faerie Dragons (7.17.9 and 7.17.10; the two artifacts' spells and Faerie Dragons aren't in the game yet).

In the engine only; the wiki doesn't say:

- A neutral garrison with creatures fights every player.
- The battle starts at once, with no question. `advevent.txt` has no text about garrisons either.
- The hero fights from the tile beside it and stays there after winning. The garrison is then the winner's.
- An empty garrison lets anyone through, and a hero who steps onto it takes it, also on the way to somewhere else. A hero flying over it doesn't.
- It can be entered from above as well as from below, unlike a mine or a town.
- It shows its owner around it to 3 tiles, as a mine does.
- The popup names it and shows its creatures: exact numbers to its owner, size words ("Pack") to anyone else.
- A visit by its owner's hero opens the window, titled "Leave Guards" (`GENRLTXT` 709), but not when the hero only passes through (7.17.6).
- The minimap paints it in its owner's colour, grey when it has none (7.17.5).

**Footprints** (`E` entrance, `#` blocked), the same for the Anti-Magic ones:

```
horizontal    vertical
#E#           #
              E
              #
```

Not checked: the fandom wiki can't be reached from the session, and a web search only led back to the wiki above. Nothing found says what the game does with the creatures of a player who is out of the game.

## What we decided for 7.17.1

- **A new entity kind**, `GARRISON`, named and sized in `game/data/garrisons.json`: `GARRISON` (horizontal) and `GARRISON_VERTICAL`, both named "Garrison".
- **In the scenario**: `"garrison"`, up to seven stacks with `null` for an empty slot, as a town has.
- **State**: a `garrisons` slice, `{ [id]: { type, owner, garrison } }`; `owner` starts as null.
- **Two new saved facts**: `fact.garrison.captured` `{ entityId, owner }` and `fact.garrison.creatures.changed` `{ entityId, garrison }`.
- **Open or closed**: `isOpenTo` on its behavior, as the Border Gate has: open when it holds no creatures (7.17.2 adds: or is the hero's player's). An open one counts as an empty tile, so routes go through it from any side and the hero can stop on it. A closed one is attacked from the tile beside it (`requiresSteppingIntoTarget: false`).
- **The battle** is the town garrison's without walls or the 500 experience for a siege: retreat allowed, "There is no hero to surrender to" for Surrender, the results window naming its strongest creature. The ground is the tile's own.
- **Winning** flags it for the hero's player and leaves it empty; the hero stays beside it. **Losing or retreating** leaves the creatures that survived.
- **The cursor** over a closed one is the swords.

## Agreed or proposed for the later parts

- **7.17.2**: the garrison of a player out of the game keeps its creatures and turns neutral. No source found; to ask.
- **7.17.3**: a hero who only walks through an empty garrison takes it (engine only; to ask). One who is flying takes it only by landing there. A domain module on `fact.hero.moved` and, for a flying hero, `fact.move.finished`. Computer heroes take empty ones too, as the capture is shared.
- **7.17.4**: "Garrison", its owner's colour in brackets, then one line per stack: "15 Pikemen" to its owner, "Pack of Pikemen" to others (engine only; to ask). No creature pictures yet (10.1). `flaggedObjectOwner` (`game/heroes/state/map-objects.js:335`) gives the owner line; the creatures go through `withState` (`app/heroes/map-objects.js`) and `game/heroes/info-popup-text.js`.
- **7.17.5**: `getFlaggedObjectCovering` in `app/heroes/modules/minimap-view.module.js`.
- **7.17.6 and 7.17.7**: `moveStack` and `splitStack` (`game/heroes/army-exchange.js`) already know a `garrison` army, and `createArmyRearranging` (`app/heroes/presentation/army-rearranging.js`) has a `canSplit` option, so the window starts with it off.
- **7.17.12**: the defender in `app/heroes/battle-defenders.js` needs an `owner`, as `townGarrison` has, for the player to see and play the battle.

## For the build of 7.17.1

- **Refactor first**: in `app/heroes/battle-defenders.js`, take `named`, `side` and `surrenderRefusal` out of `townGarrison` for both garrisons to share. Covered by `behavior.town-garrison-battle.test.js`.
- **Behavior**: `game/heroes/entity-behaviors/garrison.js`, after `border-guard.js` (`isOpenTo`) and `town.js` (the arrival outcome with its garrison); listed in `game/heroes/content.js`. New kinds in `game/heroes/interaction-kinds.js`.
- **State**: the slice beside `minesSlice` (`game/heroes/state/map-objects.js:27`).
- **Battle**: the outcome in `app/heroes/interaction-outcomes.js` starts it as a town's garrison does.
- **Views**: `app/heroes/modules/owner-flag-view.module.js` (flag), `adventure-cursor.module.js` (`isDefendedTown`), `game/heroes/status-bar-text.js` (name), `app/heroes/presentation/entities/garrison.js` and its `registry.js`, `game/ui/entities.css`.
- **Data loading**: `game/load.js`, `game/load.test.js`, `tests/behavior/app.utils.js:194`.
- **Events**: `app/events.js`, also in its list of saved facts.
- **Left alone**: `game/heroes/state/fog.js` and `minimap-view.module.js`, which 7.18.1 is changing.
- **Tests**: `aGarrison()` in `tests/behavior/builders.js`; helpers from `behavior.town-garrison-battle.test.js` and `battle.utils.js`.
- **Demo map**: a neutral `GARRISON_VERTICAL` with its entrance at (9, 20), 8 steps from Valeska. It closes the pocket with the town Brimstone, a gem pile and a sulfur pile, and nothing else (checked by searching the map from Valeska's start). The pass at (18, 17) looks better but would cut the west off from the rest of the map, and the computer can't fight garrisons yet.
