# Creature specialties (2026-12-15)

Roadmap 4.4.2, work order 72. The second part of hero specialties (`2026-12-13-hero-specialties.md`): the 45 heroes of the seven factions built so far whose specialty is a creature (40) or the Ballista (5).

## The rules, as checked

- **A creature specialist's creature and its upgrade get +1 Speed**, whatever the hero's level. Checked against the wiki's `Hero specialty` page ("Standard creature specialties ... provide +1 speed") and the engine's creature specialty (a `STACKS_SPEED` +1 limited to the creature and its upgrade).
- **Their Attack and Defense grow by 5% of the creature's own base value for every n levels of the hero, n being the creature's level, rounded up.** So a level-3 creature gains 5% at hero levels 3–5, 10% at 6–8, ...; a hero below the creature's level gives no Attack or Defense. Checked against the wiki's `Hero specialty` page (5% every n levels, the SoD value; 20% is Horn of the Abyss, left out), the wiki's Edric page ("by 5% for every 3 levels (rounded up)") and the engine (5 × ⌊hero level / creature level⌋ percent of the creature's base stat). Example: Edric at level 6, Griffins (Attack 8): 10% of 8 = 0.8, rounded up to +1; Royal Griffins (9) also +1.
- **Each creature uses its own base stat**: the upgrade's bonus is a percent of the upgrade's Attack, not the basic creature's. Checked against the engine (percent of the stack's own creature ability).
- **The Ballista specialists** (Christian, Torosar, Pyre, Arlach, Gurnisson): Attack and Defense +5% for every 5 levels, rounded up; no speed (the Ballista doesn't move). Checked against the wiki's war machine specialty table ("by 5% for every 5 levels (rounded up)", SoD) and the engine (creature level 5 given for the Ballista; our `monsters.json` has the Ballista at tier 5 already). The game's own description says "for each level attained after 4th level"; the text is kept word for word.
- **The speed counts on the adventure map too**: the specialty's +1 raises the speed of the slowest stack, so the hero's movement points. Checked against the wiki's `Hero specialty` page ("This bonus applies outside of combat and can therefore increase hero's Movement") and the engine (the lowest creature speed is read with the hero's bonuses).
- **The hero's bonus to Attack and Defense comes on top**, as for every stack.
- Not in this part's heroes: Catherine (Crusaders only), Sir Mullich (+2 speed for all), the fixed-stat dragon and elemental specialists, Gelu and Dracon (upgrade specialties): campaign heroes, not in `heroes.json`.

## Decisions

- Data: the specialty gets `"creature": "GRIFFIN"` (the basic creature; its `upgradesTo` is covered too). The creature's level is its `tier` in `monsters.json`, so the Ballista needs nothing more. A new hero of this kind is data only.
- Where it shows: in battle (the stacks' Attack, Defense and Speed, so damage, turn order and reach), in the battle creature window ("8 (9)") and in the creature window opened from the hero's army on the adventure map (Attack, Defense and Speed with the stack's value in brackets, as Attack and Defense already show the hero's). The adventure creature window shows speed as a bare number today (`game/heroes/creature-window.js:56`); it now gets the bracket when the specialty raises it ("4 (5)"), as Attack and Defense do.
- The computer's strength estimate (`computer-strength.js`, `battle-worth.js`) leaves the specialty out for now.

## Left for later

- 4.4.3 secondary skill specialties, 4.4.4 spell specialties.
- Fortress's and Conflux's creature specialists come with their heroes (6.5).
- Specialty pictures (10.1).

## For the build

- Data: `game/data/heroes.json` – add `creature` to the 45 heroes' `specialty` (the list: descriptions starting "Increases the Attack and Defense skill").
- Rules: `game/heroes/hero-specialty.js` (`specialtyOf`, by hero name through `heroOfTheGame`); add `specialtyCreatureBonus(hero, creature, definitions)` giving `{ attack, defense, speed }`, the hero's level from `levelForExperience` (`game/heroes/hero-experience.js`).
- Battle: `createStack` (`game/heroes/battle.js:161`) adds `speedBonus` (`:189`) and the hero's `skills` (`:197`); pass a per-creature specialty bonus there through `traitsOf` (`battle.js:355`), and `heroBattleSide` (`battle.js:288`) carries the hero's name and experience (or the bonus function). War machines get no speed (`:189` already).
- Adventure movement: `slowestSpeed` (`game/heroes/movement-points.js:11`) reads base speed only; `fullMovementPoints` (`:28`) gets the hero's specialty.
- Adventure creature window: `game/heroes/creature-window.js:45-56` (`heroSkill`), battle window `:100-106` reads the stack, so it follows the stack.
- Tests: `tests/behavior/behavior.creature-specialties.test.js` (new), set up like `behavior.artifacts-creature-speed.test.js` (`startBattle`, `isBattleHexReachable`, `holdRightButtonOnBattleHex`, `readCreatureWindowStats` from `creature-window.utils.js`); hero levels through `aHero().withExperience(...)`; a made-up hero definition with `specialty.creature` in `definitions.heroes`. Movement through the helpers of `behavior.army-movement-points.test.js`; the hero screen's army window through `holdRightButtonOnHeroScreen…` (`hero-screen.utils.js`).
