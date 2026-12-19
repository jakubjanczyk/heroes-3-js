# Creature banks (2026-12-18)

A creature bank is a map object guarded by creatures of its own: the hero fights them on a battlefield where its army stands in the middle and the guards around it, and winning gives the bank's treasure once. Roadmap 7.13.

Checked against the Heroes 3 wiki's raw page source (`Creature_Bank`, `Cyclops_Stockpile`, `Dwarven_Treasury`, `Imp_Cache`, `Medusa_Stores`, `Naga_Bank`, `Griffin_Conservatory`, `Translation_Data/advevent.txt`) and an open-source engine's creature bank config, its battle layouts and its bank code. Footprints from the game's object table (homm3tools' copy).

## Parts

- **7.13.1 The bank's battle and its resources**: the question, the battle with the guards around the army, the resources after a win, the deserted bank afterwards; Cyclops Stockpile, Dwarven Treasury, Imp Cache, Medusa Stores and Naga Bank, which give resources only.
- **7.13.2 Creatures as the treasure**: Griffin Conservatory (Angels) and Dragon Fly Hive (Wyverns), and what happens when the army has no room.
- **7.13.3 Artifacts as the treasure**: Crypt (and its morale loss when searched again) and Dragon Utopia; the right-click popup saying whether the bank has been visited.
- **Later**: Shipwreck and Derelict Ship (water, 7.10); the computer's heroes weighing a bank (8.4); the guards' preview on right-click is not in the game (the popup shows the name only).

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
- A computer hero never walks to a bank yet (nothing weighs one), and says No if it ends a move on one; 8.4 makes it weigh a bank.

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
