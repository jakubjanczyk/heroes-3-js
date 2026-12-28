# Computer heroes and garrisons (2026-12-25)

Roadmap 7.17.11, work order 77. The garrison's own rules are in `docs/notes/2026-12-24-map-garrisons.md`. This part has its own note because 7.17.10 is changing that one at the same time.

Built as planned. Its tests are in `tests/behavior/behavior.computer-garrisons.test.js`.

## The rules, as checked

The Heroes 3 wiki's raw page source (`Garrison`) says enemies have to beat a garrison's army before they pass, and nothing about how the computer plays. A web search found nothing on it either. So this is from an open-source engine's computer player only:

- It goes through a garrison it has to fight only when its hero is strong enough, by the same safe ratio as for monsters.
- A garrison counts as strong as its creatures' total AI value, with nothing added: it has no walls.
- A garrison is never a goal in itself. The computer weighs what lies behind it, and fights the garrison on the way there. An empty one is no obstacle.
- It makes no difference between a neutral garrison and an enemy player's.
- Nothing was found that treats an Anti-Magic Garrison differently.

## What we decided

- **Which garrisons**: a neutral one, or another computer player's, that holds creatures, on a tile the hero's owner has explored.
- **When**: the hero's strength is above the garrison's × 1.1, as for monsters (8.4.5).
- **An Anti-Magic Garrison**: the hero's magic doesn't count towards its strength, since it can't cast there. Our own rule.
- **What it is worth**: the experience for its creatures, as a monster is (8.4.8). This differs from the engine, which looks at what lies behind. Once the garrison is beaten, the way is open and what lies behind becomes a target of its own.
- **Danger**: the hero stays on the tile beside the garrison, so that is the tile weighed for enemy heroes in reach (8.4.8d).
- **The battle** is unseen, as every battle without the player. After a win the garrison is empty and flies the hero's flag; no garrison window opens. After a loss the hero is gone and the garrison keeps its survivors.
- **An empty garrison** isn't a target; a hero takes it when passing through, as now (7.17.3).
- **The player's garrison** with creatures stayed a wall to computer heroes until 7.17.12 (below), when the player could play its side.
- **No new event or saved fact.**
- **Demo map**: a neutral `GARRISON_VERTICAL` with 28 Zombies, its entrance at (52, 49), 6 steps from blue's Sir Mullich, who takes it on day 3. It closes the way to blue's own Archers' Tower at (53, 47) and nothing else that can be visited. The planned 8 Pikemen were worth only 80 experience, so blue passed them by for all of the first five days.

## Left for later

- Leaving creatures in the computer's own garrisons (7.17.13, since dropped).
- Weighing what lies behind a garrison, or behind a monster in a pass (8.4). It needs routes planned as if the garrison were open.
- A hero standing on an Anti-Magic Garrison's tile is still weighed as if the attacker could cast (the tile's rule is 7.17.10).

## For the build

- **Targets**: `targets()` in `app/heroes/modules/computer-players.module.js` keeps the entities whose interaction kind is in `COMPUTER_HERO_TARGET_KINDS` (`game/heroes/computer-heroes.js:46`), so adding `MOVEMENT_INTERACTION_KIND_GARRISON_ATTACK` there is enough. The module, which PR #383 also changes, stays untouched.
- **`game/heroes/computer-heroes.js`**:
  - `isWorthGoingTo` (line 143): `isGarrisonDefendedAgainst(state, id, player)`, the owner isn't `viewingPlayer(state)`, and `canBeat` with `garrisonCreatures`.
  - `standingTile` (line 241): the garrison is attacked from the tile before it.
  - `reachesTarget` (line 170) needs no change: a garrison doesn't guard its surroundings, so `getPathToBattle` gives null unless a monster is on the way.
- **`game/heroes/computer-worth.js`**: `WORTH_OF_KIND` gets the kind, with `armyExperience(garrisonCreatures(...))`.
- **`game/heroes/computer-strength.js`**: `heroStrength` and `canBeat` leave out `magicStrength` when magic is blocked, from `definitions.garrisons[type].blocksMagic`.
- **The battle and capture** work already: `mapGarrison` in `app/heroes/battle-defenders.js`, and `garrisons.module.js` opens its window only for the player's own hero. It names no owner for the defender, so a battle against the player's garrison would be played unseen: hence the check above.
- **Refactor**: none worth doing first.
- **Tests**: a new `tests/behavior/behavior.computer-garrisons.test.js`, with `aGarrison()` and the set-up of `behavior.computer-battles.test.js`. Existing `a blue hero doesn't attack a garrison in its way` in `behavior.computer-turns.test.js:154` goes: its creatures have no AI value, and the "isn't stronger than" test below covers the rule.

## Scenarios

`tests/behavior/behavior.computer-garrisons.test.js`

choosing a garrison
- blue's hero attacks a neutral garrison it is stronger than, which then flies blue's flag
- blue's hero attacks tan's garrison it is stronger than, which then flies blue's flag
- blue's hero leaves alone a garrison it isn't stronger than by more than a tenth
- blue's hero leaves alone the player's garrison, however weak (removed in 7.17.12)
- blue's hero goes to a farther garrison worth more experience than a nearer small pile
- blue's hero doesn't set out for an empty neutral garrison
- blue's hero leaves alone an Anti-Magic Garrison it would beat only with its magic
- blue's hero attacks a plain garrison it beats only with its magic

after the battle
- winning: blue's hero goes through and picks up the pile behind the garrison the same day
- winning: no battle screen, garrison window or other dialog opens for the player
- losing: blue's hero is gone from the map, and the garrison keeps its flag
- after a reload, the garrison blue took still flies blue's flag

`tests/behavior/behavior.computer-turns.test.js`
- removed (the "isn't stronger than" test covers it): a blue hero doesn't attack a garrison in its way

# 7.17.12 Computer heroes attack the player's garrison (2026-12-25)

Built as planned. Its tests are in `tests/behavior/behavior.computer-garrisons.test.js`.

## The rules, as checked

Checked against the Heroes 3 wiki's raw page source (`Garrison`, `Translation_Data/GENRLTXT.TXT`) and an open-source engine's garrison, battle results and computer player code. "Engine only" marks what the wiki doesn't say.

- **Enemies have to beat its creatures** before they pass, and it gives no walls, moat or towers (both).
- **The computer weighs it like any other garrison**: its creatures' total AI value, whoever owns it (engine only).
- **The player plays its side**, with no hero: the battle belongs to the garrison's owner, and only the attacker has a hero (engine only).
- **The results window**: `GENRLTXT` 304, "A glorious victory!", without the experience line, which only a side with a hero gets (that part engine only); 311, "Your forces suffer a bitter defeat." Both as for a town's garrison (8.4.6c).
- **A hero standing on the garrison** fights alone. The wiki says heroes can't occupy a garrison; the engine attacks the hero, not what is under them, and its computer weighs only the hero there. The garrison's creatures are still to be beaten afterwards.
- **No source mentions** a message to the player that a garrison was attacked or lost.

How the original computer player weighs garrisons couldn't be checked: the wiki doesn't say, so the only source is the engine's own computer player.

## What we decided

- **Which of the player's garrisons**: the rule of 7.17.11 for the others, with no exception left. It holds creatures, the hero's owner has explored its tile, and the hero's strength is above the garrison's × 1.1, without the hero's magic for an Anti-Magic Garrison. It is worth the experience for its creatures.
- **The battle** opens during the computer's turn, the computer's hero on the left and the garrison on the right. The player moves its stacks or turns on Auto combat. With no hero there is no spell book, Retreat or Surrender, as for a town's garrison.
- **Winning**: the computer's hero is gone, the garrison keeps its survivors and the player's flag. No garrison window opens, as the player has no hero there.
- **Losing**: the garrison is empty and flies the computer's flag. Its hero stays on the tile beside it and goes on with its turn once the results window is closed.
- **A player's hero on the garrison** is the target, not the garrison (`openTargets` does that already).
- **No message** that a garrison was attacked or lost, as for towns.
- **No new event or saved fact.**
- **Demo map**: a red `GARRISON` with 4 Champions, its entrance at (60, 44), in the open so that it cuts no one off. Blue's Sir Mullich attacks it on day 2 or 3, and it won 4 of 6 trial battles with Auto combat (3 Champions won only 1 of 4). The planned place, (58, 58), didn't work: he recruits elementals at Starcrest's dwellings on day 1 and then goes north, so he never came. By then his army also beats 25 Pikemen with 15 Archers, or 10 Crusaders.

## Left for later

- Computer heroes leaving creatures in their garrisons (7.17.13, since dropped).
- Weighing what lies behind a garrison (8.4).
- A hero standing on an Anti-Magic Garrison's tile is still weighed as if the attacker could cast.

## For the build

- **`game/heroes/computer-heroes.js:126`**: `canTakeGarrison` loses its check on `viewingPlayer`, its comment and the import.
- **`app/heroes/battle-defenders.js:232`**: `mapGarrison` gets `owner: ({ started, state }) => garrisonOwner(state.get(), started.entityId)`, as `townGarrison` has. `sideOfViewingPlayer` (`app/heroes/modules/battle.module.js:377`) then finds the player on the defending side. The two changes go together: with only the first, the battle is played unseen.
- **Works already**: the turn waiting for the battle and its windows, the disabled buttons, the results window and a reload, all shared with 8.4.6c. After a loss `afterWin` asks for the garrison window, and `garrisons.module.js` opens it only for the player's own hero.
- **PR #383** also changes `battle-defenders.js`, so expect a small merge there.
- **Refactor**: none worth doing first. `readGarrisonPopup` (`behavior.map-garrisons.test.js:102`) moves to `garrison-window.utils.js`; `readBattleHeroes`, `readBattleStackNames` and `closeResultsAndWait` (`behavior.computer-town-attacks.test.js:203`) move to `battle.utils.js`, with their other copies.
- **Tests**: `behavior.computer-garrisons.test.js` has the set-up. Its Paper Tiger wins for the garrison and its Knights win for blue.

## Scenarios for 7.17.12

`tests/behavior/behavior.computer-garrisons.test.js`

choosing a garrison
- blue's hero attacks the player's garrison it is stronger than: the battle screen opens during blue's turn, with blue's hero on the left and the garrison's creatures on the right
- the player's hero standing on their garrison is attacked instead of it, and fights without its creatures

the player's garrison defends
- the player moves the garrison's stack
- Cast spell, Retreat and Surrender are disabled
- winning: blue's hero is gone from the map and the garrison still flies the player's flag
- winning: the garrison keeps the creatures that survived
- winning: the results window gives no experience
- losing: the garrison flies blue's flag
- losing: no garrison window opens for the player
- losing: once the results window is closed, blue's hero goes through and picks up the pile behind the garrison
- after a reload during the battle, the player goes on playing the garrison's stack

removed, as the rule changes: blue's hero leaves alone the player's garrison, however weak
