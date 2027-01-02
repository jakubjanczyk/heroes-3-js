# A computer player's heroes together (planned 2027-01-02)

Roadmap 8.4.10, work order 83. Since 8.4.9 a computer player often has up to three heroes, but each keeps what it has: an artifact that finds its slot taken stays in the backpack however good it is, and a weak hero keeps the creatures a strong one could use. Builds on worn artifacts (`2026-10-29-artifacts-on-the-map.md`), the hero exchange (`2026-10-25-heroes-meeting.md`, `2026-10-30-artifacts-between-heroes.md`) and weighing targets (`2026-11-15-ai-decision-making.md`).

## Parts

Each a PR of its own:

- **8.4.10a Wearing the better artifact**: a computer hero swaps what it wears for something better from its backpack.
- **8.4.10b Uniting armies**: a computer hero walks to its owner's strongest hero and hands over creatures and artifacts.

## The rules, as checked

| Rule | Sources |
| --- | --- |
| On Normal, computer heroes unite their armies, "making up the most powerful options" | the wiki's Difficulty level page (raw), and an open-source engine's AI, which does it too |
| On Easy they share neither armies nor artifacts | the wiki only; for difficulty (8.4.13) |
| A computer hero puts an artifact on a free slot it fits, or in place of a worn one that is worth less to it, and looks again after its heroes' moves | the engine's AI only |
| What an artifact is worth depends on the hero: a bonus at sea counts nothing on land, and spell damage, spell points back and spell schools nothing without a spell book | the engine's AI only |
| Each artifact's price and bonuses | in the data already, checked with 7.8; Titan's Gladius, the Sea Captain's Hat and the Helm of Chaos read again on the wiki (raw) |

The engine's AI isn't the original game's. Nothing found, a web search included, says how the original's computer players choose between two artifacts.

Where we would differ from the engine in 8.4.10a:

- It rates each bonus with numbers of its own (1000 a skill point, 1500 a point of morale, 8000 a point of creature speed). We go by the price, which already is what an artifact on the map is worth to a computer hero (`computer-worth.js:311`).
- It counts Power and Knowledge for every hero. We count them only for a hero who casts in battle, as at the School of Magic (`computer-choices.js:9`).

## 8.4.10a

### Decisions

- **What an artifact is worth to a hero**: its price, of which only what the hero can use counts:
  - Primary skills: the share of its points the hero can use. Power and Knowledge only for a hero who casts in battle (`castsInBattle`). Sandals of the Saint (+2 to all four, 8000) are worth 4000 to one who doesn't, less than Boots of Speed (6000). The Helm of Chaos is worth nothing to them.
  - Spell points back each day and spell damage: only for a hero who casts in battle. Tomes and Spell Scrolls: only with a spell book.
  - Movement at sea (Necklace of Ocean Guidance, Sea Captain's Hat): only in a boat.
  - Cancelling morale or luck in battle (Spirit of Oppression, Hourglass of the Evil Hour): nothing, as it takes the hero's own too.
  - Everything else (morale, luck, movement on land, creature speed, immunities): the whole price.
  - A second copy of an artifact that doesn't add up: nothing.
- **When it swaps**: only for an artifact worth more; a tie keeps the worn one. With several slots of a kind (two rings, five misc) the one worth least goes to the backpack.
- **Combinations**: a worn one is never taken off, nor anything put on the slots its parts take. If a swap completes one, the hero puts it together straight away, as with captured artifacts today.
- **When**: in its owner's turn, before each of the hero's moves and after its last. An artifact picked up is worn the same day, one captured while defending from its owner's next turn.
- **What the player sees**: no window. The hero's skills in its popup with Visions, and in battle.
- War machines and the Grail are left alone. The player's heroes keep what the player put on them.

### Left for later

- Keeping a lesser part on, or putting one on, to complete a combination.
- An artifact on the map still counts its whole price as a target, also when the hero wears something better: with 8.4.10b another hero may use it.
- Selling or sacrificing what nobody uses (8.4.11).

### Refactor first

One, its own commit at the start of the PR, tests only: the helpers for reading blue's hero through Visions (`VISIONS`, `aSeer`, `aBlueHero`, `aBlueSpellcaster`, `anObjectScenario`, `startBlueTurn`, `readBluePrimarySkills`; `tests/behavior/behavior.computer-objects.test.js:38-235`) move to a new `tests/behavior/computer-objects.utils.js`, so the new test file doesn't copy them. The product code needs none: `swapIntoSlot` already swaps and refuses locked slots.

### The build

- **`game/heroes/computer-artifacts.js`** (new, pure): `artifactWorthTo(hero, artifactId, { definitions, aboard })` and `wearBestArtifacts(hero, { definitions, aboard })`, which returns the new artifacts and which were put on, or null when nothing changes. Work out each worth once, from the hero as they are before the first swap, so the swaps can't go round in circles. Uses `swapIntoSlot`, `fitsSlot`, `ARTIFACT_SLOTS`, `lockedSlots`, `layoutOf` and `artifactDefinition` (`game/heroes/artifacts.js`), `castsInBattle` (`computer-strength.js`) and `hasSpellBook` (`spell-book.js:38`).
- **`app/heroes/events.js:16`**: a new `command.hero.bestArtifacts.wear.requested { heroId }`.
- **`app/heroes/modules/hero-artifacts.module.js`**: answers it with `rearrange(..., heroId)` (`:74`), then `assembleOrAsk` (`:136`) with what was put on. `isAboard` is at `game/state/queries.js:94`. Saved as today's `fact.hero.artifacts.changed`, only when something changes, so old saves load as before and a reload needs nothing new.
- **`app/heroes/modules/computer-players.module.js`**: `sendNextHero` (`:308`) sends it before `recruitWhereHeroStands` (`:316`), so the move is weighed with the hero's new strength. It runs again after each finished move. Add the command to `produces` (`:571`).
- Every listener of `fact.hero.artifacts.changed` already hears other players' heroes (captured combinations use it), so none changes.

Open PRs (#326, #430, #478, #493, #495, #498, #500, #502 on 2027-01-02) touch none of these files. 10.8.1b (Enemy Speed), if started, changes `computer-players.module.js` at the monolith's exit (`MONOLITH_EXIT_SHOWN_MS`), not here.

### Tests

On 2027-01-02, before any change (on 54e2341), `behavior.{computer-objects,computer-turns,computer-weighing,computer-attacks,computer-boats,artifacts-combinations}` and `tests/architecture` pass (229 tests, 25 s). Also run the other `computer-*` files, `artifacts*`, `hero-screen-artifacts`, `hero-exchange-artifacts`, and the reload property test on more games than usual.

`withArtifacts([...])` puts on the first artifact of a slot and the next ones go to the backpack. Artifacts are built with `anArtifactDefinition()` (`builders.js:424`), with the price each case needs. `aBlueSpellcaster` casts in battle, `aBlueHero` doesn't.

`tests/behavior/behavior.computer-artifacts.test.js` (new)

- given a better weapon in blue's hero's backpack when blue's turn comes then the hero wears it
- given blue's hero picks up a better weapon than it wears then it wears it the same day
- given both of blue's hero's ring slots are taken when it has a better ring then the ring takes the place of the lesser one
- given `<artifact>` in the backpack when blue's turn comes then blue's hero keeps what it wears: a weapon worth less; a costlier helmet of Knowledge, for a hero who can't cast in battle; a costlier hat that only helps at sea, for a hero on land
- given a hero who casts in battle when a costlier helmet of Knowledge is in its backpack then it wears it
- given blue's hero is in a boat when a costlier hat that helps at sea is in its backpack then it wears it
- given the better artifact is the last part of a combination when blue's hero puts it on then it has the whole combination's bonus
- given blue's hero wears a combination when a costlier artifact for one of the slots it takes is in the backpack then it keeps the combination
- given a better weapon in the player's hero's backpack when the day passes then the hero still wears what the player put on

Without a test of their own: no window opens (covered for pick-ups in `behavior.computer-objects.test.js`), and worn artifacts after a reload (the same fact as the player's).

**Screenshots**: on a small map made for it, the popup of a blue hero under Visions before and after it picks up a better weapon.

## 8.4.10b, in outline

To be planned in full when it comes. What the sources say so far:

- **Who gives to whom** (the engine's AI only): heroes are ranked by skills and army, and about one a town is a main hero; armies go to a main hero, never from a better one to a weaker.
- **When it is worth it** (the engine's AI only): the creatures handed over add at least 500 to the receiver's army and at least a tenth of it, or at least 20000.
- **Which creatures** (the engine's AI only): the strongest seven stacks of both armies, same creatures joined, fewer towns when that costs less in morale. The giver keeps one creature, a weak and fast one.
- **Artifacts** (the engine's AI only): at the same meeting the receiver takes the better ones first, then the giver puts on what is left. With `wearBestArtifacts` above.
- It doesn't happen between allied players' heroes (8.6).

For the build: a meeting of two of its own heroes already does nothing but Scholar's teaching (`interaction-outcomes.js:507`), and its own heroes aren't targets today (`enemyHeroTargets`, `computer-heroes.js`). A hero holding a threatened town must not leave its army. The Grail's hand-over (7.11.6's "left for later") belongs here too.
