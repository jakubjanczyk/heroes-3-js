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
- **The player's garrison** with creatures stays a wall to computer heroes until 7.17.12, when the player can play its side.
- **No new event or saved fact.**
- **Demo map**: a neutral `GARRISON_VERTICAL` with 28 Zombies, its entrance at (52, 49), 6 steps from blue's Sir Mullich, who takes it on day 3. It closes the way to blue's own Archers' Tower at (53, 47) and nothing else that can be visited. The planned 8 Pikemen were worth only 80 experience, so blue passed them by for all of the first five days.

## Left for later

- The player's garrisons (7.17.12), and leaving creatures in the computer's own (7.17.13).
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
- blue's hero leaves alone the player's garrison, however weak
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
