# Creature banks (2026-12-18)

A creature bank is a map object guarded by creatures of its own: the hero fights them on a battlefield where its army stands in the middle and the guards around it, and winning gives the bank's treasure once. Roadmap 7.13.

Checked against the Heroes 3 wiki's raw page source (`Creature_Bank`, `Cyclops_Stockpile`, `Dwarven_Treasury`, `Imp_Cache`, `Medusa_Stores`, `Naga_Bank`, `Griffin_Conservatory`, `Translation_Data/advevent.txt`) and an open-source engine's creature bank config, its battle layouts and its bank code. Footprints from the game's object table (homm3tools' copy).

## Parts

- **7.13.1 The bank's battle and its resources**: the question, the battle with the guards around the army, the resources after a win, the deserted bank afterwards; Cyclops Stockpile, Dwarven Treasury, Imp Cache, Medusa Stores and Naga Bank, which give resources only.
- **7.13.2 Creatures as the treasure**: Griffin Conservatory (Angels) and Dragon Fly Hive (Wyverns), and what happens when the army has no room.
- **7.13.3 Artifacts as the treasure**: Crypt (and its morale loss when searched again) and Dragon Utopia; the right-click popup saying whether the bank has been visited.
- Shipwreck and Derelict Ship: 7.10.8, see `2026-12-30-wrecks.md`.
- **Later**: the computer's heroes weighing a bank (8.4); the guards' preview on right-click is not in the game (the popup shows the name only).

## The rules (7.13.1)

- Visiting: "You have found a {name}.  Do you wish to attack the guards?" (`advevent` text 32; the wiki's page for each bank quotes it). Yes and No. No does nothing; the bank stays.
- Yes: the battle against the guards starts straight away (no "you are attacked" line, unlike a guarded Pandora's Box).
- The guards: five stacks of one creature, the same count each. Each bank has four levels, rolled once per bank: 30%, 30%, 30%, 10% (both sources). The third stack is the upgraded creature half the time (the engine's `upgradeChance: 50`; the wiki's "Upgraded stack" column shows one stack of the upgrade).
- The battlefield (the wiki: "the hero's troops are located in the middle of the battlefield surrounded by enemies", no war machines on the field though they still give their passive bonuses, no Tactics; the engine: no obstacles either):
  - The hero's army, slot by slot (slot 1 first), on (row, column) (3,5), (3,9), (5,4), (5,7), (5,10), (7,5), (7,9). Each slot keeps its own hex, whatever the other slots hold.
  - The five guard stacks on (0,14), (10,14), (10,1), (0,1), (5,14); a double-wide guard (Medusas, Nagas, Griffins) one column further left, at column 0, its back half on column 1.
  - Rows 0-10 and columns 0-14 as in our battlefield; converted from the engine's hex numbers (17 to a row, column 0 and 16 off the field).
- Winning: "Having defeated the {guards}, you discover {loot}." (`advevent` 34): `{guards}` is the strongest guard stack (by fight value) with its count as the game names a stack ("Cyclopes", the plural), `{loot}` the resources, "4 Wood, 4 Mercury, …". The resources go to the hero's player, shown under the message as a found resource is. Normal battle experience (the wiki: the experience shown is the guards' health, not a reward of its own).
- Losing or retreating: the guards that survived stay; the next visit asks again and fights only those (the wiki: "slain enemies do not respawn").
- A beaten bank stays on the map. Visiting it again: "You have found what was once a {name}, but it has been deserted for some time." (`advevent` 33), OK only.

| Bank | Guards (each of 5 stacks), levels 1-4 | Upgrade | Treasure, levels 1-4 | Wide | Footprint |
|---|---|---|---|---|---|
| Cyclops Stockpile | 4 / 6 / 8 / 10 Cyclopes | Cyclops King | 4 / 6 / 8 / 10 each of Wood, Mercury, Ore, Sulfur, Crystal, Gems | no | `E#` |
| Dwarven Treasury | 10 / 15 / 20 / 30 Dwarves | Battle Dwarf | 2500 gold + 2 Crystal / 4000 + 3 / 5000 + 5 / 7500 + 10 | no | `#E#` |
| Imp Cache | 20 / 30 / 40 / 60 Imps | Familiar | 1000 gold + 2 Mercury / 1500 + 3 / 2000 + 4 / 3000 + 6 | no | `#E` |
| Medusa Stores | 4 / 6 / 8 / 10 Medusas | Medusa Queen | 2000 gold + 5 Sulfur / 3000 + 6 / 4000 + 8 / 5000 + 10 | yes | `E#` |
| Naga Bank | 2 / 3 / 4 / 6 Nagas | Naga Queen | 4000 gold + 8 Sulfur / 6000 + 12 / 8000 + 16 / 12000 + 24 | yes | `E#` |

Footprints are one row, `E` the entrance (the game's object table, homm3tools' copy): the Cyclops Stockpile, Medusa Stores and Naga Bank block the tile right of the entrance, the Imp Cache the tile left of it, the Dwarven Treasury both.

### Where the sources disagree

- **Imp Cache, level 1**: the wiki gives 1000 gold and 2 Mercury; the engine 1000 gold only. We follow the wiki.
- **Naga Bank**: the wiki says the game gives Sulfur, and that the HD mod changes it to Gems; the engine gives Gems. We follow the wiki: Sulfur.

### Not confirmed

- How `{loot}` lists the resources (commas, order): the engine lists them in resource order as "4 Wood"; the game's exact joining isn't online. Our wording: resource order (Wood, Mercury, Ore, Sulfur, Crystal, Gems, Gold), ", " between.

## Decisions

- Banks are bonus objects (`"kind": "BONUS_OBJECT"`), data in `game/data/bonus-objects.json`: `visits: "oncePerGame"`, `asksFirst: "always"`, a `rolls.level` per game (`weighted` 30/30/30/10, or the scenario's `level`), and a new `bank` field: `{ "layout": "bank", "levels": [{ "guards": { "creature", "count" }, "upgrade", "resources" }, …] }`. A new bank of a built kind is data only.
- The level (`level`) and whether the third stack is upgraded (`upgraded`) are rolled when the game starts, like the other per-game rolls; a scenario can set either. Until the guards first fight, they are worked out from those values (`game/heroes/visitable-objects/banks.js`); after a battle `objectGuardsSlice` holds what is left (`fact.box.guards.changed`), none once beaten.
- The battle gets a `layout: 'bank'` from the defender: start hexes by slot for both sides, no obstacles, no war machine stacks, no Tactics phase.
- The results window names the guards by their first stack, as for other object guards.
- The computer's heroes say No to a bank for now (8.4).
- The demo map gets a Cyclops Stockpile near the starting hero.

## Left for later

- A full army loses a bank's creatures; the exchange window that lets the player make room comes later in 5.2.
- A computer hero never walks to a bank yet (since 7.10.8a; before, one with nothing better in sight walked there and stayed), and says No if it ends a move on one; 8.4 makes it weigh a bank.

## For the build

- Data: `game/data/bonus-objects.json` (the Pandora's Box entry, `:495`, is the closest: `asksFirst: "always"`, `holdsContents`, `messages.attacked`). `game/heroes/visitable-objects/check-definition.js` (+ its test) learns the `bank` field and its messages (`offer`, `gives`, `visited`).
- Rolls: `rollMissingValues` / `scenarioValues` (`game/heroes/visitable-objects/definitions.js:142`, `:151`).
- Visit: `resolveAcceptedOffer` (`game/heroes/visitable-objects/visits.js:247`): a bank with guards left returns `attacked` (`:297`) without a message; with none left, a new `looted` result once (the resources and the `gives` message) and afterwards `visited`. Unlike the box (`opened`, `:307`) it never `removesEntity`.
- Starting the battle: `app/heroes/modules/visitable-objects.module.js:347` (the box's `fact.battle.started` with `BATTLE_DEFENDER_BOX_GUARDS`); a bank defender beside `boxGuards` in `app/heroes/battle-defenders.js:153` (`afterWin` asks to loot it, as `APP_COMMAND_BOX_OPEN_REQUESTED`), registered at `:302`.
- Battle layout: `createBattle` (`game/heroes/battle.js:354`), `createStacks` (`:262`, start hexes from `getStartHexes`, `game/heroes/battlefield.js:22`), war machines (`:309`, `:406`), Tactics (`tacticsOf`, `:1084`); obstacles passed at `app/heroes/modules/battle.module.js:1516`. The layout has to survive a reload (`reloadBattle`): it comes from `fact.battle.started`'s defender.
- Tests: `tests/behavior/behavior.creature-banks.test.js` (new), with `aBonusObject()` (`tests/behavior/builders.js:224`) and a made-up bank definition; battle helpers from `battle.utils.js` (`readBattleStacks`, `readBattleObstacles`, `waitForBattleResults`, `closeBattleResults`, `retreat`, `reloadBattle`); the guarded box tests (`behavior.bonus-objects.test.js:1587`) show the flow.

## The rules (7.13.2)

Checked against the wiki's raw page source (`Griffin_Conservatory`, `Dragon_Fly_Hive`, `Creature_Bank`, `Translation_Data/advevent.txt`) and the open-source engine's creature bank config and reward code. Footprints from the game's object table (homm3tools' copy).

| Bank | Guards (each of 5 stacks), levels 1-4 | Upgrade | Treasure, levels 1-4 | Wide | Footprint |
|---|---|---|---|---|---|
| Griffin Conservatory | 10 / 20 / 30 / 40 Griffins | Royal Griffin | 1 / 2 / 3 / 4 Angels | yes | `#E` |
| Dragon Fly Hive | 6 / 9 / 12 / 18 Dragon Flies | none (the wiki's `noupgrade`; the engine has no upgrade chance) | 4 / 6 / 8 / 12 Wyverns | no | `E` |

- Levels rolled 30/30/30/10 as the other banks (both sources). The wiki gives the guards as totals (50/100/150/200, 30/45/60/90); the engine as five equal stacks; they agree.
- The Dragon Fly Hive's guards are Dragon Flies, the upgraded creature, in every stack; there is no upgraded third stack (both sources). Our data: a bank with no `upgrade` roll, or a creature with no `upgradesTo`, keeps five plain stacks; the Hive gets no `upgraded` roll.
- Messages as the other banks: `advevent` 32, 33, 34. In the win message `{loot}` names the creatures, "2 Angels", "1 Angel" (the engine fills it from the reward's creatures; the game's own wording for creatures isn't online, so this is **our wording**: the count and the creature's name, singular for one).
- The creatures join the hero's army when the message closes: onto a stack of the same creature, else the first free slot (the engine's join rule). They show under the message as joined creatures do (the Pandora's Box picture).
- **A full army** (no stack of that creature, no free slot): the engine opens an exchange window to make room; the wiki says nothing, and no source tells what the original game does. Proposed until the exchange window comes (5.2 later): the creatures are lost, as for a Pandora's Box and for monsters joining a full army; the message is still shown. Agreed with the user.
- Experience as usual (the wiki's XP column is the guards' total health).

## Decisions (7.13.2)

- A bank level gets `creatures: [{ "creature", "count" }]` beside or instead of `resources`; `bankTreasure` returns both, `describeLoot` lists resources then creatures. A new creature bank is data only.
- `looted` (`game/heroes/visitable-objects/visits.js:334`) adds a `creatures` gain `{ type: 'creatures', army, joined }` built with `addToArmy` (`game/heroes/creature-recruitment.js:87`), the same gain the box gives (`box-contents.js:106`); the module already turns it into the army fact (`app/heroes/modules/visitable-objects.module.js:95`) and its picture (`app/heroes/presentation/visit-rewards.js:63`). With no room, no creatures gain.
- `startingBankGuards` (`game/heroes/visitable-objects/banks.js:27`) already keeps the plain creature when there is no upgrade; the Hive's data simply has no `upgraded` roll.
- Both banks go into `game/data/bonus-objects.json` with their footprints (`{x:-1,y:0}` for the Conservatory, none for the Hive).

## For the build (7.13.2)

- Tests: `tests/behavior/behavior.creature-banks.test.js` (the bank builder and `beatBank` helper at `:125-135`), a made-up bank whose level gives creatures.
- Data checker: `game/heroes/visitable-objects/check-definition.js:35` (`loot` placeholder already allowed for banks).

## The rules (7.13.3)

Checked against the wiki's raw page source (`Crypt`, `Dragon_Utopia`, `Creature_Bank`, `Translation_Data/advevent.txt`, `Translation_Data/ARRAYTXT.TXT`) and the open-source engine's creature bank config (`objects/creatureBanks.json`), its battle layouts (`gameConfig.json`) and its rewardable object code. Footprints from the game's object table (homm3tools' copy). The engine's message numbers count `advevent` rows from 0 one row later than the note's 7.13.1 numbers; the texts below are quoted, so the numbering doesn't matter.

These two banks differ from the earlier ones: their guards are **mixed stacks of different creatures** (four or five, by level), never upgraded (the wiki's `noupgrade`, no upgrade chance in the engine), and their treasure holds **artifacts of a class**, rolled like the Warrior's Tomb's.

### Crypt

| Level (chance) | Stacks A-E | Treasure |
|---|---|---|
| 1 (30%) | 10 Skeletons, 10 Walking Dead, 10 Walking Dead, 10 Skeletons, 10 Skeletons | 1500 gold |
| 2 (30%) | 13 Skeletons, 10 Walking Dead, 5 Wights, 10 Walking Dead, 12 Skeletons | 2000 gold |
| 3 (30%) | 20 Skeletons, 20 Walking Dead, 10 Wights, 5 Vampires | 2500 gold, 1 Treasure artifact |
| 4 (10%) | 20 Skeletons, 20 Walking Dead, 10 Wights, 10 Vampires | 5000 gold, 1 Treasure artifact |

The wiki's per-hex list and the engine's guard lists agree stack by stack.

- Offer: "You tentatively approach the burial crypt of ancient warriors.  Do you want to search the graves?" (both sources; the game shows it under the title "Crypt").
- Winning, at every level: "Upon defeating the undead guardians you search the graves and find something!" — no `{guards}` or `{loot}`; the gold and artifact show as pictures under it.
- Visiting the beaten Crypt again: "Upon defeating the undead guardians you spend several hours searching the graves and find nothing.  Such a despicable act reduces your army's morale." with **-1 morale until the next battle**, no question asked. It does not add up: a hero who already has it, from this Crypt or another, gets no more (wiki: "Visiting additional crypts will not further decrease morale"; engine: one stacking key for all crypts). The hero who beat the guards gets it too on a later visit; the visit that loots it does not (engine: the morale is on `onVisited` only).
- The morale popup line, in the game: "Sepulcher Visited -1" (`ARRAYTXT`; the engine points the bonus at it). Ours today reads "<object name> Visit" for every such bonus (the Warrior's Tomb shows "Warrior's Tomb Visit", the game "Warrior Tomb Visited -3"). See the open questions.
- Narrow layout: the same hexes as the other banks (the engine's `creatureBankNarrow`); levels 3 and 4 leave the fifth hex (middle right) empty.
- Footprint: `#E#` (the tiles left and right of the entrance), same in every terrain variant.

### Dragon Utopia

| Level (chance) | Stacks A-D | Treasure |
|---|---|---|
| 1 (30%) | 8 Green, 5 Red, 2 Gold, 1 Black Dragons | 20000 gold; 1 Treasure, 1 Minor, 1 Major, 1 Relic artifact |
| 2 (30%) | 8 Green, 6 Red, 3 Gold, 2 Black | 30000 gold; 1 Minor, 1 Major, 2 Relic |
| 3 (30%) | 8 Green, 6 Red, 4 Gold, 3 Black | 40000 gold; 1 Major, 3 Relic |
| 4 (10%) | 8 Green, 7 Red, 6 Gold, 5 Black | 50000 gold; 4 Relic |

Wiki and engine agree.

- Offer: "You stand before the Dragon Utopia, a place off-limits to mere humans.  Do you wish to violate this rule and challenge the Dragons to a fight?" (title "Dragon Utopia").
- Winning: "Having defeated the {guards}, you discover {loot}." as the other banks; `{guards}` the strongest stack (the Black Dragons). `{loot}`: **our wording**, the gold then each artifact's name, ", " between ("20000 Gold, Badge of Courage, …"); how the game lists artifacts there isn't online.
- Beaten: "You have found what was once a Dragon Utopia, but it has been deserted for some time." No morale loss.
- Wide layout: the dragons are double-wide; the four stacks stand on the first four bank hexes, moved one column left as the Medusas' and Nagas' (7.13.1's rule).
- Footprint (bottom row last):

  ```
  ..####
  #####.
  ..##E.
  ```

  As offsets from the entrance: `{-2,0} {-1,0}`, `{-4,-1} … {0,-1}`, `{-2,-2} … {1,-2}`.

### Both

- Artifacts rolled when the bank is looted, one per class listed, as the Warrior's Tomb rolls its own (`randomArtifactOfClass`). Our decision: no artifact twice in one treasure (the sources don't say; four Relics with a repeat would look like a bug).
- They go into the hero's backpack, shown under the message as found artifacts are. A hero with a full backpack (64) gets the gold and no artifacts, as for the Pandora's Box; the bank is looted all the same.
- Right-click popup and status bar: "(Not visited)" until a hero of the player has been inside, "(Visited)" after (the engine's `VISIT_ONCE` tooltip, per player). This already follows from `visits: "oncePerGame"` (`game/heroes/visitable-objects/visits.js:437`); 7.13.3 only adds a test for a bank.
- Experience as usual.

## Decisions (7.13.3)

- A bank level can list its stacks: `guards: [{ "creature", "count" }, …]` in place of the bank's `creature` and the level's `count`. `startingBankGuards` (`game/heroes/visitable-objects/banks.js:27`) returns that list as it is (no upgraded stack); the older banks keep their data.
- A level's `artifacts: ["TREASURE", …]` (classes). `bankTreasure` returns them; `looted` (`visits.js:334`) rolls each into an `{ type: 'artifact' }` gain unless the backpack is full; `describeLoot` lists resources, creatures, then artifact names.
- The Crypt's later-visit morale is its `rewards: [{ "type": "battleBonus", "morale": -1, "everyVisit": true }]`, as the Warrior's Tomb's; the `visited` refusal already gives `everyVisit` rewards (`visits.js:133`) and `withoutLastingBonus` keeps it from adding up. `looted` must not give it.
- `messages.gives` with no placeholders is allowed (the Crypt's).
- Demo map: a Crypt at (12, 11), south of the town; a Dragon Utopia at (33, 2) (its battle can't be won with the starting army, but its offer and popup can be shown).
- Found artifacts are picked up as any other: worn when their slot is free, else into the backpack.

## Left for later (7.13.3)

- The other banks with artifacts that come with water (Shipwreck, Derelict Ship, 7.10).
- The game's own morale popup lines for object bonuses ("Sepulcher Visited", "Warrior Tomb Visited"): the generic "<name> Visit" stays for now.
- A backpack with room for fewer artifacts than the treasure holds keeps the first ones listed; the rest are lost until the exchange window (5.2).

## For the build (7.13.3)

- Data: `game/data/bonus-objects.json`, two entries after the Dragon Fly Hive (`:958`); `check-definition.js:35` (placeholders; a bank level with `guards` and no bank `creature`).
- Rules: `banks.js` (`startingBankGuards`, `bankTreasure`, `describeLoot`), `visits.js` (`looted` `:334`, `refusalOf` `:131`), `randomArtifactOfClass` and `hasFullBackpack` (`game/heroes/artifacts.js:27-35`).
- The artifact gain is already turned into its fact (`app/heroes/modules/visitable-objects.module.js:104`) and its picture (`app/heroes/presentation/visit-rewards.js:55`).
- Morale popup line: `objectBonusModifiers` (`game/heroes/morale-and-luck.js:103`).
- Tests: `tests/behavior/behavior.creature-banks.test.js`, a third `describe` with made-up banks: a mixed-stack bank (e.g. Monks and Zealots) and one whose levels give artifact classes; test artifact definitions with one artifact per class so the roll is known. `setupBankMap`, `beatBank`, `guardStacks`, `GUARD_HEXES` at `:86-200`.
