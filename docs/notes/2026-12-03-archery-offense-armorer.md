# Archery, Offense and Armorer (4.7.3, 5.6)

The three combat skills a hero already learns on level-up and starts with (Orrin, Valeska, Edric, Sorsha), whose descriptions the hero screen already shows, start to change battle damage.

## The rules

Checked against the Heroes 3 wiki (the Archery, Offense, Armorer and Damage pages, raw source) and the reference engine's `skills.json`; both agree on every number.

- **Archery**: a ranged attack by the hero's stack does +10 / 25 / 50% (Basic / Advanced / Expert). It counts for war machines too: the Ballista's shots.
- **Offense**: a melee attack by the hero's stack does +10 / 20 / 30%, retaliation and a shooter's halved melee attack included.
- **Armorer**: every creature attack on the hero's stacks, melee or ranged, does 5 / 10 / 15% less. Not spells, not a Fire Shield's burn (spell damage).
- **Where they go in the formula.** Archery or Offense adds to the attack bonus next to luck, the Ballista's double damage and hatred (I2), outside the +300% cap of the Attack difference. Armorer is a factor of its own, `× (1 − 0.05 …)` (R2), multiplied with the Defense reduction and with Shield / Air Shield (R4), not added to them.
- Only one of Archery or Offense ever counts for a strike: a shot is ranged, everything else melee.
- A monster has no hero and so none of them.

## What we decided

- Each side's stacks get the three percentages from their hero's skills when the battle starts (`game/heroes/battle.js`, the numbers next to the code, as Pathfinding's and Logistics' are), so creatures summoned later in the battle have them too; `game/heroes/battle-damage.js` uses them.
- Monsters can't cast spells yet, so the check that Armorer leaves spell damage alone is done with a creature's Fire Shield burn.
- Arrow towers' shots are neither lowered by Archery nor raised by Armorer: the original game's bugs there are left out, as Horn of the Abyss fixed them.
- Armorer's extra 1 off a damage that is an exact whole number before rounding (100 Peasants on Peasants with Basic Armorer: 94, not 95) is left out.
- The status bar's "Attack X (damage a-b)" range counts them, as it counts the Attack difference.

## Left for later

- Artifacts adding to Archery (Bow of Elven Cherrywood +5%, Bowstring of the Unicorn's Mane +10%, Angel Feather Arrows +15%, Bow of the Sharpshooter +30%; only with the skill): with the artifacts that have them (7.8).
- Orrin, Gundula, Crag Hack's Offense / Archery specialty and Mephala, Neela, Tazar's Armorer specialty (+5% of the skill per level): hero specialties (4.4).
- Jousting: its own part of 5.6 (needs the hexes a Cavalier travelled).

