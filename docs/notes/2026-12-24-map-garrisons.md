# Map Garrisons (2026-12-24)

Roadmap 7.17, work order 77: a garrison standing in a pass. Whoever isn't its owner has to beat its creatures to get through.

7.17.1 to 7.17.10 are built; 7.17.6 to 7.17.8 are in `docs/notes/2026-12-25-garrison-window.md`, and 7.17.2 to 7.17.5, 7.17.9 and 7.17.10 have their own sections at the end of this note. The later parts are only outlined below.

## The parts

One small PR each. "Until then" says how the game behaves while a part isn't built.

| Part | Adds | Needs | Until then |
|---|---|---|---|
| 7.17.1 Fighting a neutral garrison | The object, its battle, the winner's flag, and the way open once it is empty | | |
| 7.17.2 Garrisons with an owner | The scenario's `owner`: that player's heroes walk through, others fight; it turns neutral when its owner is out of the game | 7.17.1 | Every garrison starts neutral, and a scenario's `owner` is not read |
| 7.17.3 Taking an empty garrison | A hero who walks onto one takes it | 7.17.1 | Anyone walks through an empty one, and its flag stays as it was |
| 7.17.4 The popup | Its creatures on right-click: exact numbers to its owner, to others what their Taverns show | 7.17.2 | The popup and the status bar say "Garrison" |
| 7.17.5 The minimap | Its tiles in its owner's colour, grey when neutral | 7.17.1 | The minimap doesn't mark it |
| 7.17.6 Leaving creatures | The window between the garrison and the hero, moving whole stacks | 7.17.2, 7.17.3 | A garrison stays empty once won |
| 7.17.7 Splitting stacks in the window | The split button and window, as in a town | 7.17.6 | Only whole stacks move; the hero's last stack leaves one creature behind |
| 7.17.8 Creatures that can't be taken out | The scenario's setting: creatures can be added, not removed | 7.17.6 | The owner can take out any creature |
| 7.17.9 Anti-Magic Garrison: its battles | The object, and no spells by heroes or creatures in its battles | 7.17.1 | There are none on the map |
| 7.17.10 Anti-Magic Garrison: its tile | No adventure spells from its tile, and no magic for a hero attacked there | 7.17.9 | Both work there as anywhere |
| 7.17.11 The computer takes garrisons | Computer heroes attack neutral ones and other computers' when they can win | 7.17.2 | A garrison they would have to fight is a wall to them |
| 7.17.12 The computer attacks the player's | The battle, with the player playing the garrison's side | 7.17.6, 7.17.11 | The player's garrison with creatures is safe |
| 7.17.13 The computer leaves creatures | Dropped: no source has them do it, see the end of this note | 7.17.6, 7.17.11 | Theirs hold only what the scenario gave them |

7.17.3, 7.17.4, 7.17.5 and 7.17.9 can be built in any order. 7.19.2 (guarding a mine) needs the window of 7.17.6. Border Gates with an army (7.14) can reuse the battle of 7.17.1.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Garrison`, `Translation_Data/ObjNames.txt`, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/advevent.txt`) and an open-source engine's garrison, pathfinding and hero movement code. Footprints from the game's object table (homm3tools' copy).

In both sources:

- It holds up to seven stacks of creatures. No hero can be stationed in it.
- Its owner's heroes walk through it without a fight. Enemies must beat its army first.
- No walls, moat or arrow towers.
- Its name is "Garrison".
- The scenario can say its creatures can't be taken out (then more can be added, but not removed); by default they can (7.17.8).
- The Anti-Magic Garrison: no spells by heroes or creatures in its battles (which creature abilities count is under 7.17.9 below). The wiki adds: no adventure spells on its tile, a hero attacked there fights without magic too, and exceptions for the Angelic Alliance, the Armor of the Damned and Faerie Dragons (7.17.9 and 7.17.10; the two artifacts' spells and Faerie Dragons aren't in the game yet).

In the engine only; the wiki doesn't say:

- A neutral garrison with creatures fights every player.
- The battle starts at once, with no question. `advevent.txt` has no text about garrisons either.
- The hero fights from the tile beside it and stays there after winning. The garrison is then the winner's.
- An empty garrison lets anyone through, and a hero who steps onto it takes it, also on the way to somewhere else. A hero flying over it doesn't.
- It can be entered from above as well as from below, unlike a mine or a town.
- It shows its owner around it to 3 tiles, as a mine does.
- The popup names it and shows its creatures: exact numbers to its owner, size words ("Pack") to anyone else. The wiki's Tavern pages make that depend on the Taverns: see 7.17.4 below.
- A visit by its owner's hero opens the window, titled "Garrison" (`GENRLTXT` 594), but not when the hero only passes through (7.17.6).
- The minimap paints it in its owner's colour, grey when it has none (7.17.5).

**Footprints** (`E` entrance, `#` blocked), the same for the Anti-Magic ones:

```
horizontal    vertical
#E#           #
              E
              #
```

Not checked: the fandom wiki can't be reached from the session, and a web search only led back to the wiki above. What becomes of the garrison of a player who is out of the game is under 7.17.2 below.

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

- **7.17.3**: built, see the end of this note.
- **7.17.4**: built, see the end of this note.
- **7.17.5**: built, see the end of this note.
- **7.17.6 and 7.17.7**: `moveStack` and `splitStack` (`game/heroes/army-exchange.js`) already know a `garrison` army, and `createArmyRearranging` (`app/heroes/presentation/army-rearranging.js`) has a `canSplit` option, so the window starts with it off.
- **7.17.12**: the defender in `app/heroes/battle-defenders.js` needs an `owner`, as `townGarrison` has, for the player to see and play the battle.

## How 7.17.1 is built

- **Rules**: `game/heroes/entity-behaviors/garrison.js` says when it is open and what attacking it does; `garrisonsSlice` in `game/heroes/state/map-objects.js` holds its owner and creatures.
- **Battle**: `mapGarrison` in `app/heroes/battle-defenders.js`, which shares the army, the name in the results window and the Surrender text with the town garrison.
- **Tests**: `tests/behavior/behavior.map-garrisons.test.js` with `aGarrison()`, and the computer hero's in `behavior.computer-turns.test.js`.
- **Demo map**: a neutral `GARRISON_VERTICAL` with its entrance at (9, 20), 8 steps from Valeska. It closes the pocket with the town Brimstone, a gem pile and a sulfur pile, and nothing else. The pass at (18, 17) looks better but would cut the west off from the rest of the map, and the computer can't fight garrisons yet.

## Left

- The parts 7.17.10 to 7.17.13 above.

# 7.17.2 Garrisons with an owner (2026-12-24)

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Garrison`) and an open-source engine's garrison, map loading and end-of-game code. "Engine only" marks what the wiki doesn't say.

- **The owner walks through** without a fight, whatever the garrison holds; enemies have to beat its creatures first (both). The wiki lets allies through too; there are no teams here.
- **The map gives the owner**, or none (engine only; the wiki speaks of "the player that owns the Garrison").
- **A player out of the game** loses all their objects to no one, garrisons included. The creatures stay, so everyone has to fight them, as in a neutral garrison (engine only). A web search found nothing on it, and the fandom wiki can't be reached from the session.
- No text goes with any of this.

## What we decided

- **In the scenario**: `"owner": "blue"`, as a mine or town has. Without it the garrison is neutral, as now.
- **No new saved fact**: the owner at the start comes from the scenario, later ones from `fact.garrison.captured`; `fact.player.vanquished` makes it neutral.
- **The cursor** over the player's own garrison is the horse of a place to visit, as over an empty one now; the swords stay for one the hero has to fight.
- **Computer heroes** walk through their own player's garrisons, since they use the same routes. One they would have to fight they attack when they are strong enough (7.17.11, 7.17.12; see `docs/notes/2026-12-25-computer-garrisons.md`).
- **Not yet**: the popup and the status bar don't name the owner; nor does the minimap (7.17.5).

## How it is built

- **Rules**: `garrisonsSlice` (`game/heroes/state/map-objects.js`) reads the scenario's `owner` and clears it on `fact.player.vanquished`. `isGarrisonDefendedAgainst` says who has to fight; the garrison's `isOpenTo` asks it for the hero's player, the adventure cursor for the player at the screen.
- **The flag** of a player out of the game comes down because the map draws flags only for players still in it (`playerColors`). So nothing the player sees yet shows that the owner is cleared in the state as well, nor does the popup (7.17.4), which doesn't name the owner.
- **Tests**: `aGarrison().ownedBy(player)`.
- **Demo map**:
  - a blue `GARRISON_VERTICAL` at (16, 14), closing the way to the Border Guard at (16, 12) and the Red Keymaster's Tent at (17, 9), and nothing else;
  - a red `GARRISON_VERTICAL` with creatures at (18, 20), 12 steps from Valeska, in the open so that it cuts no one off;
  - `seers-hut-6` moved from (9, 21), which the garrison at (9, 20) blocks, to (13, 22). It stays clear of the Hut of the Magi (7.18.2) at (11, 20) and the Altar of Sacrifice (7.16.10a) at (9, 13).

## Scenarios for 7.17.2

`tests/behavior/behavior.map-garrisons.test.js`

A garrison with an owner
- flies its owner's flag from the start
- lets a hero of its owner walk through without a fight
- shows its owner the visiting cursor, not the swords
- has to be fought by a hero of another player

`tests/behavior/behavior.victory.test.js`

A player vanquished
- a vanquished player's garrison loses its flag
- a vanquished player's garrison still has to be fought

`tests/behavior/behavior.computer-turns.test.js`

- a blue hero walks through blue's own garrison

# 7.17.3 Taking an empty garrison (2026-12-24)

Built.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Garrison`) and an open-source engine's garrison, hero movement and pathfinding code. The wiki says nothing on empty garrisons, a web search found nothing, and the fandom wiki can't be reached from the session. So all of this is from the engine only:

- A garrison with no creatures lets every player's heroes through.
- A hero who steps onto one that isn't their player's takes it at once, also on the way to somewhere else, since each step of a walk visits the tile.
- A hero flying over it doesn't take it: only the tile they land on is visited.
- There is no message. The engine opens the garrison window next (7.17.6).

## What we decided

- **Walking**: the flag changes as the hero steps on the entrance, neutral or another player's garrison alike. The walk goes on.
- **Flying**: only landing on it takes it.
- **No message**, as winning a garrison has none.
- **Computer heroes** take the empty ones on their way, the player's included. They don't set out for one (7.17.11).
- **No new saved fact**: `fact.garrison.captured`, which the flag, the cursor and the `garrisons` slice already handle.
- Dimension Door can't land on a garrison: its target must hold no object (`isTaken`, `game/systems/hero-routes.js`).

## How it is built

- `app/heroes/modules/garrisons.module.js` captures on each step of a walking hero (`fact.hero.moved`), and on the tile a move ends on (`fact.move.finished`), which is where a flying hero lands.
- It does nothing while the saved facts are replayed, since `fact.hero.moved` is replayed too and each capture would be saved again.
- The demo map has an empty blue garrison with its entrance at (21, 23).

## Scenarios for 7.17.3

`tests/behavior/behavior.map-garrisons.test.js`, an empty garrison
- flies the player's flag once their hero has walked through it (two cases: neutral, blue's)

`tests/behavior/behavior.fly.test.js`, flying
- a hero who flies over an empty garrison doesn't take it
- a flying hero who lands on an empty garrison takes it

`tests/behavior/behavior.computer-turns.test.js`
- a blue hero walking through the player's empty garrison takes it

No reload test of its own: "a garrison the player won is still theirs, and empty" covers the same saved fact.

# 7.17.4 The popup (2026-12-24)

Built.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Garrison`, `Tavern`, `Thieves' Guild`, `Visions`, `Translation_Data/ObjNames.txt`) and an open-source engine's popup and object info code.

- **A box, not text lines** (engine only): right-clicking a garrison opens the same kind of box as a town: its name and the seven army slots, each stack in its own slot. It has no hall, fort or income. This replaces the text lines this note proposed first.
- **Its owner** sees each stack's exact number (engine only).
- **Anyone else** sees what their Taverns allow. The wiki's `Tavern` and `Thieves' Guild` pages both give this for an enemy "town/garrison": no Tavern, it looks empty; one, its creatures without sizes; two or more, each size as a word. The engine has no such rule and always shows the size words. Towns follow the wiki here (8.1.18).
- **Visions** doesn't help: the wiki names only enemy towns at Expert, and the engine checks only towns.
- **The owner's name** isn't in the box (engine only).
- **The name** is "Garrison" (both).

Not checked: a neutral garrison isn't mentioned on either Tavern page ("enemy", "opponent's").

## What we decided

- **The same Tavern rule as a town's popup**, a neutral garrison included, as agreed for neutral towns in 8.1.18.
- **No owner line**: the flag on the map says whose it is, as for towns. Mines and dwellings keep their "(Blue)" line.
- **A garrison that looks empty but isn't** still has the swords cursor. The `Thieves' Guild` page says the same of towns: "an attack icon will still be shown".
- **The status bar** still says "Garrison".
- **A scenario's own title and description** for a garrison stay, under the box.
- No new event or saved fact.

## How it is built

- **State**: `withState` (`app/heroes/map-objects.js`) gives a map garrison's entity the creatures it holds now, as it does a town's; `garrisonOwner` (`game/heroes/state/map-objects.js`) says whose it is.
- **Popup**: `fillGarrisonBox` in `app/heroes/modules/info-popup.module.js`, sharing the Tavern rule with towns (`getGarrison` and `getGarrisonSeenWithTaverns`, `game/heroes/hero-army.js`).
- **The box**: `garrison-box-template` in `index.html` and `app/heroes/presentation/garrison-box.js`, with the town box's name and slot styles. `fillArmySlots` (`hero-box.js`) fills the slots of all three boxes.
- **Demo map**: `garrison-3` (18, 20) is the player's, `garrison-2` (16, 14) blue's, `garrison-1` (9, 20) neutral. Whitemoon has a Tavern, so building a second one elsewhere shows the size words.

## Scenarios for 7.17.4

`tests/behavior/behavior.map-garrisons.test.js`, the right-click popup
- shows the player's own garrison with the exact number in each stack
- shows another player's garrison as empty when the player has no Tavern
- shows another player's garrison's creatures without their sizes when the player has one Tavern
- shows another player's garrison's sizes as words when the player has two Taverns
- shows a neutral garrison's sizes as words when the player has two Taverns
- shows the creatures left after a hero attacked it and retreated (20 Swordsmen, "Lots", become 18, "Pack")
- shows the scenario's own title and description under the creatures

# 7.17.5 The minimap (2026-12-25)

Built.

## The rules, as checked

From an open-source engine's minimap, garrison and fog code. The game's manual (on the Heroes 3 wiki) says the same of towns, in their owner's colour or gray when neutral, but doesn't mention garrisons on the minimap. The wiki has no page on the minimap and a web search found nothing.

- Every tile a garrison blocks takes its owner's colour, grey (`#848484`) when it has none, as a mine's does.
- The entrance is one of those tiles: the game's object table (homm3tools' copy) marks it as blocked in all four garrisons.
- It makes no difference whether the garrison holds creatures.
- An unexplored tile stays black.
- A garrison shows its owner the 3 tiles around its entrance, as every owned object except towns and heroes does. Taking one reveals nothing by itself.

## What we decided

- **The minimap treats a garrison like a mine or a dwelling**: all three tiles, in play and after a reload.
- **It changes at once** when a garrison is won, taken by walking onto it or landing on it, or loses its owner because that player is out of the game.
- **Sight needs no code.** The fog already gives any object with an `owner` in the scenario 3 tiles (`sightRadiusOf`, `game/heroes/state/fog.js:37`), garrisons too since 7.17.2. A hero who takes one is at most a diagonal step from its entrance and sees 5 tiles, so they have seen those 3 already.
- **No new event or saved fact.**

## How it is built

`app/heroes/modules/minimap-view.module.js` paints a garrison's tiles as it does a mine's, and again on `APP_FACT_GARRISON_CAPTURED`. It asks `garrisonOwner` for the owner: `flaggedObjectOwner` also feeds the right-click popup, which would start naming the owner.

## Scenarios for 7.17.5

`tests/behavior/behavior.minimap.test.js`, objects
- a neutral garrison's three tiles are drawn neutral grey
- another player's garrison is drawn in that player's colour
- a garrison the hero takes by walking through it turns the player's colour

`tests/behavior/behavior.victory.test.js`, a player vanquished
- a vanquished player's garrison turns grey on the minimap

No test of their own, as the code is shared and tested with mines: the fog over an unexplored one, and the 3 tiles around it. Winning one in battle saves the same fact as walking onto it.

# 7.17.9 Anti-Magic Garrison: its battles (2026-12-25)

Built.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Garrison`, `Spell_immunity`, `Orb_of_Inhibition`, `Walking_Dead_and_Zombie`, `Spellcaster`, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/Garrison.txt`) and an open-source engine's garrison, spell casting and battle window code. Footprints from the game's object table (homm3tools' copy).

- **No hero casts a spell** in its battle, attacker or defender (both).
- **Creatures can't cast on their turn** (both; the wiki's `Spell_immunity` table lists them one by one): Master Genies, Ogre Magi, the Storm, Ice, Energy and Magma Elementals' protections, the Pit Lords' summoning, the Archangels' resurrection.
- **What a creature does with a hit still works** (both): Blind, Disease, Curse, Aging, Stone Gaze, Paralyzing Venom, Poison, Weakness and dispelling, the Thunderbirds' lightning, Death Stare. So do life drain, mana drain, regeneration, Death Cloud, the Magogs' fireball, Fire Shield and Rebirth. The `Garrison` page alone reads as if every "spellcasting creature" were stopped; the table and the Zombies' page, which names the garrison, are more exact.
- **Exceptions** (wiki only): Faerie Dragons still cast, and the Angelic Alliance and the Armor of the Damned still cast their spells at the start. None of these is in the game yet.
- **The message** when the player clicks Cast spell: `GENRLTXT` 684, "This garrison has a powerful enchantment that suppresses all other magic." Which text is shown there is the engine's. 699, "An aura of anti-magic prevents spellcasting in this garrison.", also fits; no source says where it is used. It may be the adventure spells' (7.17.10).
- **A hero with no spell book** gets no message (engine only).
- **Clicking the hero's figure** does nothing (engine only).
- **The name** is "Anti-magic Garrison" in `Translation_Data/Garrison.txt`. `ObjNames.txt` has only "Garrison", for both kinds.
- Everything else is as for the plain garrison.

**Footprints**, decoded with Marletto Tower and the Water Wheel as the check, are the plain garrison's:

```
horizontal    vertical
#E#           #
              E
              #
```

Not checked: the other fan wikis, which can't be reached from the session. One web search found nothing on creature abilities or the message.

## What we decided

- **Two new types** in `game/data/garrisons.json`: `ANTI_MAGIC_GARRISON` and `ANTI_MAGIC_GARRISON_VERTICAL`, named "Anti-magic Garrison", with `"blocksMagic": true`. The owner, the flag, the popup, the minimap and the window come with the kind.
- **The window's title** stays "Garrison" (`GENRLTXT` 594).
- **Cast spell** stays enabled when only the garrison stops the hero, and opens the message instead of the spell book.
- **Under Auto combat** neither the hero nor the creatures try to cast; the computer's creatures attack instead.
- **No new event or saved fact**: `fact.battle.started` already holds the garrison's type, so a reload finds the rule again.
- **Demo map**: `garrison-1` (9, 20), 8 steps from Valeska, becomes an `ANTI_MAGIC_GARRISON_VERTICAL`. Valeska has a spell book, Master Genies and Pit Lords, so all three show there. A rough search found no free place within 16 steps of Valeska where a new garrison cuts nothing off. Blue's `garrison-2` (16, 14) remains as a plain one to fight.

## Left for later

- The garrison's tile: adventure spells, and a hero attacked on it (7.17.10).
- The exceptions, when Faerie Dragons or the two artifacts' spells are built, and the Archangels' resurrection, which must be stopped here.
- The Orb of Inhibition stops the same magic, so it can set the same battle flag.
- Its own picture (10.1).

## How it is built

- **The rule**: `mapGarrison` (`app/heroes/battle-defenders.js`) says whether its battle blocks magic, from the garrison's type; `createBattle` (`game/heroes/battle.js`) keeps it on the battle as `magicBlocked`.
- **Where it stops casting**, for the player and the computer alike: `canHeroCast` (`game/heroes/hero-casts.js`), `canStackCast` (`game/heroes/battle-spellcasters.js`) and `getSummonCorpses` (`game/heroes/battle-demons.js`). Spells cast by a hit don't ask.
- **The message**: the battle module sends `castSpellRefusal` beside `canCastSpell`, and the battle screen shows it in place of the spell book. Clicking the hero's figure asks only `canCastSpell`, so it does nothing.
- **Tests**: `startBattle` also attacks a garrison.

## Scenarios for 7.17.9

`tests/behavior/behavior.anti-magic-garrison.test.js`

the hero
- clicking Cast spell says the garrison suppresses all other magic, and the spell book stays closed
- Cast spell is disabled for a hero without a spell book
- a hero who knows Magic Arrow doesn't cast it under Auto combat
- a hero can still open the spell book in a plain garrison's battle

creatures
- the player's Master Genies can't cast on another of the hero's stacks
- the player's Pit Lords can't summon Demons from a dead stack
- the garrison's own Master Genies attack instead of casting
- Zombies still spread disease with a hit

after a reload
- the hero still can't cast in the battle under way

# 7.17.10 Anti-Magic Garrison: its tile (2026-12-25)

Built 2026-12-25.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Garrison`, `Terrain`, `Orb_of_Inhibition`, `Translation_Data/GENRLTXT.TXT`), an open-source engine's garrison and adventure spell code, and a published header describing the original program's data (H3API).

- **No adventure spells** for a hero standing on the garrison's tile (the wiki). The header agrees that the map has such a rule: a tile has a "magic restricted" mark, explained as "cursed ground or antimagic garrison". The engine doesn't have the rule: its garrison only blocks magic in its own battle.
- **A hero attacked on the tile** fights without magic: "if a hero is attacked while on a garrison tile, magic is also suppressed for the defending hero" (the wiki only).
- **Whether the attacker can still cast there** isn't clear. The wiki names only the defending hero. The header has a single "anti-magic garrison" mark for a whole battle, not one per side, but doesn't say when it is set. In every other battle at this garrison, and under the Orb of Inhibition, neither side casts.
- **The message on the map**: no source says which text the game shows, or whether the spell book opens first. `GENRLTXT` 699, "An aura of anti-magic prevents spellcasting in this garrison.", stands right after the one for Cursed Ground (698) and fits; 684 is the battle's (7.17.9).

Not checked: the other fan wikis, which can't be reached from the session. One web search led only back to the wiki.

## What we decided

Agreed with the suggestions, where the sources are silent:

- **On the map**: the spell book opens as usual, so the player can still read it. Clicking any adventure spell the hero could otherwise cast closes it and shows text 699. Nothing is cast: no spell points, no movement points, no aiming, no town window.
- **Only the hero's own tile counts**, whoever owns the garrison. A hero beside it casts as usual, and a flight cast earlier in the day goes on over it.
- **A hero attacked on it**: neither side casts, heroes or creatures, exactly as in the garrison's own battle (7.17.9), with the same message (684) under Cast spell.
- **A hero on the tile who attacks** something beside it can cast: the battle isn't at the garrison. No source says otherwise.
- **The garrison's creatures** still don't join a hero attacked on it, as now.
- **No new event or saved fact**: the garrison's tile and type come from the scenario, and the defending hero's tile from the state, so a reload finds the rule again.
- **Demo map**: Valeska (`hero-2`) also knows Town Portal. She can beat `garrison-1` (9, 20), 8 steps away, walk onto it and try the spell.

## How to build it

No refactor needed first: the battle flag of 7.17.9 and the Sanctuary's mark in the state (`sheltering`, `game/heroes/state/map-objects.js:191`) are the patterns to follow.

- **State**: `garrisonsSlice` (`game/heroes/state/map-objects.js:61`) also keeps each garrison's `tile` and, from its definition, `blocksMagic`. A new query, `isMagicBlockedAt(state, tile)`, looks like `townIdAt` (`game/heroes/state/towns.js:266`).
- **On the map**: `cast` (`app/heroes/modules/adventure-spells.module.js:178`) is the one way in for all four spells (Town Portal, Dimension Door, Fly, Visions) and for the town picked in the window. After `castableSpell` (`:79`) finds the hero can cast, it asks the query for `heroTile` and sends `APP_UI_NOTICE_OPENED` with the text, as the other failures do. The text goes with the others at the top of `game/heroes/adventure-spells.js`.
- **In battle**: `enemyHero` (`app/heroes/battle-defenders.js:308`) gets a `blocksMagic` that asks the query for the defending hero's tile. The battle module's call (`app/heroes/modules/battle.module.js:1544`) must pass `state` too, so `mapGarrison`'s (`:234`) takes the same arguments. Everything after `magicBlocked` is built.
- **Tests**: `behavior.anti-magic-garrison.test.js` has the creatures, spells and garrison types. `startBattle` attacks the first enemy on the map, so a blue hero on the garrison's tile works as it is. `castSpellFromMap` (`adventure-spells.utils.js`) and `readMessage` (`adventure-panels.utils.js`) do the map part; `behavior.sanctuary.test.js` shows a blue hero attacking the player's on an object, and `behavior.adventure-spells.test.js` the Town Portal definition.

## Left for later

- A computer hero weighing that it can't cast there, when it decides to attack or retreat (with 7.17.11).
- The exceptions listed under 7.17.9.
- View Air, View Earth and the boat spells follow the rule when they are built, as they are cast the same way.
- Cursed Ground, which limits spells to level 1 on its tiles, can use the same two checks.

## Scenarios for 7.17.10

`tests/behavior/behavior.anti-magic-garrison.test.js`

a hero standing on the garrison's tile
- casting an adventure spell only says that an aura of anti-magic prevents it, and costs no spell points (four cases: Town Portal, Dimension Door, Fly, Visions)
- a hero beside the garrison can cast Town Portal
- a hero standing on a plain garrison can cast Town Portal

a hero attacked on the garrison's tile
- the player attacking a blue hero there can't cast: Cast spell says the garrison suppresses all other magic
- the blue hero there doesn't cast its Magic Arrow
- the player's hero attacked there by a blue hero can't cast
- a hero attacking a blue hero on a plain garrison can open the spell book
- a hero on the garrison's tile who attacks a monster beside it can open the spell book
- after a reload, the hero still can't cast in the battle against a blue hero there

No test of its own for creatures casting in these battles: the flag is the one 7.17.9 tests.

# 7.17.13 Computer heroes leaving creatures: dropped

Checked 2026-12-25 while planning 7.19.2. No source has the computer do this:

- An open-source engine's computer player does the opposite. When its hero visits its own garrison, it takes the best creatures out of it, unless the game's settings or the campaign forbid it. It never leaves any.
- The Heroes 3 wiki (`Garrison`, `Mine`) says nothing about the computer, and two web searches found nothing.

So the part would have been a rule of our own, and we dropped it.
