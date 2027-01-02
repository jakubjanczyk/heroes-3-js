# A computer player's heroes together (planned 2027-01-02)

Roadmap 8.4.10, work order 83. Since 8.4.9 a computer player often has up to three heroes, but each keeps what it has: an artifact that finds its slot taken stays in the backpack however good it is, and a weak hero keeps the creatures a strong one could use. Builds on worn artifacts (`2026-10-29-artifacts-on-the-map.md`), the hero exchange (`2026-10-25-heroes-meeting.md`, `2026-10-30-artifacts-between-heroes.md`) and weighing targets (`2026-11-15-ai-decision-making.md`).

## Parts

Each a PR of its own:

- **8.4.10a Wearing the better artifact** (built 2027-01-02): a computer hero swaps what it wears for something better from its backpack.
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

### How it is built

- `game/heroes/computer-artifacts.js`: `wearBestArtifacts(hero, { definitions, aboard })` goes through the backpack, the artifact worth most first, and puts each one in place of the worn one worth least, if it is worth more. What the hero can use is judged from the hero as they are before the first swap.
- `computer-players.module.js` sends `command.hero.bestArtifacts.wear.requested` before each of a hero's moves and after the last; `hero-artifacts.module.js` answers it, saving today's `fact.hero.artifacts.changed` only when something changed.
- Tests: `tests/behavior/behavior.computer-artifacts.test.js`. The helpers that read blue's hero through Visions, which also works on a hero in a boat, are in `tests/behavior/computer-objects.utils.js`.
- Known edge: a hero whose only battle spells come from a scroll or Tome, with all five misc slots taken, can swap it out for something only a caster uses, and back at the next move.

## 8.4.10b, in outline

To be planned in full when it comes. What the sources say so far:

- **Who gives to whom** (the engine's AI only): heroes are ranked by skills and army, and about one a town is a main hero; armies go to a main hero, never from a better one to a weaker.
- **When it is worth it** (the engine's AI only): the creatures handed over add at least 500 to the receiver's army and at least a tenth of it, or at least 20000.
- **Which creatures** (the engine's AI only): the strongest seven stacks of both armies, same creatures joined, fewer towns when that costs less in morale. The giver keeps one creature, a weak and fast one.
- **Artifacts** (the engine's AI only): at the same meeting the receiver takes the better ones first, then the giver puts on what is left. With `wearBestArtifacts` above.
- It doesn't happen between allied players' heroes (8.6).

For the build: a meeting of two of its own heroes already does nothing but Scholar's teaching (`interaction-outcomes.js:507`), and its own heroes aren't targets today (`enemyHeroTargets`, `computer-heroes.js`). A hero holding a threatened town must not leave its army. The Grail's hand-over (7.11.6's "left for later") belongs here too.
