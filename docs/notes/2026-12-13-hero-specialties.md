# Hero specialties (2026-12-13)

Roadmap 4.4, work order 72. Every hero of the game has a specialty: a bonus of their own, named in the hero screen's specialty box. This note plans them in parts, by kind, so each kind is built once and a hero is only data.

## The rules, as checked

- **Every hero has one specialty**, with three texts: a short name drawn in the box ("+350 Gold", "Archery"), a long name ("+350 Gold each day", "Secondary Skill Bonus: Archery") and the text the box's popup shows ("Increases kingdom's income by 350 gold per day."). Checked against the wiki's copy of `HeroSpec.txt` (`Translation_Data/HeroSpec.txt`, one row per hero in the game's hero order, Orrin first) and the engine's hero loader, which reads the same file into name, tooltip and description in that order.
- **The hero screen** draws the specialty box at (18, 180), 136 × 42, with the specialty's picture and its short name under it; hovering it says "View Special Ability Info" (`HeroScrn.txt` row 27, already in `2026-10-23-hero-screen.md`); clicking or right-clicking it shows the description. Checked against the engine's hero window and the hero-screen note. The repo has no specialty pictures: the box shows the short name only, like the other boxes before their art (10.1).
- **The kinds**, counted over the 112 heroes of the seven factions built so far (checked against the engine's hero configs and the wiki's `Hero specialty` page):
  - a creature (40, plus 5 with the Ballista): Attack and Defense of that creature and its upgrade grow with the hero's level, and +1 Speed;
  - a secondary skill (26, three of them Mysticism with 1 more spell point a day): +5% of that skill's effect per level;
  - a spell (23): the spell does more by the hero's level, a few by a fixed amount;
  - resources (12): +350 gold a day (Caitlin, Jenova, Aine, Octavia, Clavius, Nagash, Damacon), or +1 of one rare resource a day (Rissa mercury, Calid sulfur, Sephinroth crystal, Saurug gems);
  - one-offs: Sylvia (Navigation, more movement at sea, needs boats 7.10), Adela (Bless does 3% more per level), Melodia and Daremyth (Fortune always at Expert).
- **Resource specialties** add to the kingdom's daily income, paid with the rest at the start of each day, for as long as the hero is the player's (not in a tavern or prison, not beaten). Checked against the wiki's hero pages (Caitlin: "Increases kingdom's income by 350 gold per day.") and the engine's `GENERATE_RESOURCE` bonus (gold 350, rare resources 1).

## The parts

- **4.4.1 The specialty shown, and resources a day** (this part): every hero's specialty name and description in `game/data/heroes.json`; the hero screen's specialty box shows the name, says "View Special Ability Info" on hover and shows the description in its right-click popup; the twelve resource heroes add their gold or resource to the daily income (so the Thieves' Guild's income and the computer's planning count it too, as they read `dailyIncomeOfPlayer`).
- **4.4.2 Creature specialties**, the Ballista ones with them (the Ballista is built, 5.11.3).
- **4.4.3 Secondary skill specialties**, for the skills whose effects are built; Mysticism's extra spell point.
- **4.4.4 Spell specialties**, and Adela's Bless, Melodia's and Daremyth's Fortune.
- **Later**: Sylvia's sea movement with boats (7.10); Fortress's and Conflux's heroes bring theirs with their factions (6.5); the specialty box in the meeting window (it has no frame yet, `2026-10-25-heroes-meeting.md`); pictures for spell specialties (with 4.4.4, or 10.1); resource specialties already show their resource.

## Decisions

- The data: each hero in `heroes.json` gets `"specialty": { "name", "description" }`, and the resource heroes also `"dailyIncome": { "GOLD_PILE": 350 }` (or `{ "MERCURY_PILE": 1 }`, ...). Later kinds add their own field (`creature`, `secondarySkill`, `spell`), so a new hero of a built kind needs no code. Texts taken word for word from `HeroSpec.txt` (short name, right-click text).
- A scenario hero not in `heroes.json` (found by name, as their skills are) has no specialty: the box stays empty and pays nothing.
- The popup shows on right-click like the hero screen's other boxes, and a left click shows the description in a message box with OK, as the game does.

## For the build

- Data: `game/data/heroes.json` (112 heroes, keyed `ORRIN`, ...; hero i is row i of `HeroSpec.txt`).
- Finding a hero's data by name: `heroOfTheGame` (`game/heroes/secondary-skills.js:3`); a `specialtyOf(hero, definitions)` beside it or in a new `game/heroes/hero-specialty.js`.
- Income: `dailyIncomeOfPlayer` (`game/heroes/state/kingdoms.js:37`) sums towns, mines and `estatesIncomeOf` (`kingdoms.js:32`); add the specialty income of `heroIdsOf(state, player)` the same way. Paid in `payIncome` (`kingdoms.js:57`) on `fact.turn.ended`. No new fact.
- Hero screen: the box is `index.html:903` (`hero-screen__specialty`, `aria-hidden` now: give it `role="group"`, `aria-label="Specialty"`, `data-status="View Special Ability Info"` and a value span like Experience at `index.html:905`); drawn in `app/heroes/modules/hero-screen-view.module.js` near the experience box (`:195`); popups through `popupSourceAt` (`:127`) and `renderPopupFor` (`:350`) with `renderDescriptionPopup`. CSS `game/ui/hero-screen.css:196`.
- Tests: `tests/behavior/behavior.hero-specialties.test.js` (new), with `readHeroScreenBox`, `hoverOnHeroScreen`, `holdRightButtonOnHeroScreenBox` (`tests/behavior/hero-screen.utils.js:45, 57, 130`) and `endTurns` / `expectResourceTotal` (`adventure-panels.utils.js`), set up like `behavior.estates.test.js`. The heroes' definitions are built in the test (a `heroes` entry with a made-up hero and specialty), not read from `heroes.json`.

## 4.4.3 Secondary skill specialties

Thirty-seven heroes in the data specialise in a secondary skill (Orrin's Archery, Crag Hack's Offense, Sandro's Sorcery, ...). Their specialty has had its text only since 4.4.1; this part makes it work for the eleven skills whose effects are built. It needs nothing unmerged: 6.5.25c (in progress) touches `battle.js`'s deaths and `monsters.json`, 6.5.26a the town data, 7.13.2 the creature banks; this part touches `battle.js` only at `combatSkillsOf` (`:157`).

### The rules, as checked

- **The skill's effect grows by 5% of itself per hero level**: effect × (1 + 0.05 × level), only while the hero has the skill (a specialist without it gets nothing). Level 20 with Expert Offense: 30% × 2 = 60%. Checked against the wiki's `Hero specialty` raw page ("Common secondary skill specialties", the formula and that example), the heroes' pages (`s_text`, e.g. Orrin "Receives a 5% per level bonus to Archery skill percentage.") and the reference engine (a skill specialty is 5 per level, a percent added to the bonus that skill gives, and to no other source of the same bonus; `specialtySecondarySkillGrowth: 5`).
- **Which part of the skill grows**, per the reference engine's skill config (its `specialty` list) and the wiki's list of common specialties, which agree:
  - Offense (melee damage +10/20/30%), Archery (shot damage +10/25/50%), Armorer (damage taken −5/10/15%);
  - Resistance (5/10/20% chance to resist), Logistics (land movement +10/20/30%), Intelligence (spell points +25/50/100%), Sorcery (spell damage +5/10/15%);
  - Eagle Eye: the chance to learn (40/50/60%), not the highest spell level;
  - Necromancy: the skill's 10/20/30%, not the Necromancy Amplifiers' 10% each; the 100% cap stays;
  - Estates: the gold a day (125/250/500);
  - Mysticism: the spell points back a day (2/3/4).
- **Mysticism specialists** (Halon, Axsis, Jaegar, Rosic) also get 1 more spell point back a day: the reference engine's config gives each of them a flat +1 beside the 5% per level. The wiki's pages say only "5% per level bonus to Mysticism skill". Only one source has it; we keep it.
- **Rounding**:
  - Estates: the wiki's Lord Haart table rounds to the nearest gold (125 at level 3 is 143.75 → 144; level 2 137.5 → 138). The reference engine rounds down (143). We round to the nearest, as the wiki's table does.
  - Percent skills (Offense, Archery, Armorer, Resistance, Logistics, Intelligence, Sorcery, Eagle Eye, Necromancy): the percent is not rounded; the amount it makes is rounded as each skill already rounds it (damage, movement points `Math.floor`, spell points `Math.floor`, skeletons). The reference engine rounds the percent down to a whole number first (Basic Archery at level 5: 12, not 12.5). We follow the wiki's formula and don't round the percent.
  - Mysticism: the spell points rounded down (Basic at level 9: 2 × 1.45 = 2.9 → 2, +1 = 3).

### Left for later

- First Aid (Rion, Gem, Verdish): the skill's effect on the First Aid Tent isn't built (5.11); their specialty comes with it.
- Navigation (Sylvia, Voy): with boats (7.10).
- Learning and Diplomacy have no specialist among the 128 heroes built; Learning's would work by the same rule once a hero has it (Conflux's heroes, 6.5.27, to be checked then).
- The skill's popup text stays the skill's own (the game doesn't show the boosted number there).

### What we decided

- Data: the thirty-seven heroes get `"secondarySkill": "ARCHERY"` (etc.) in `specialty`, as creature heroes have `creature`; Mysticism specialists also `"spellPointsBackADay": 1`. First Aid and Navigation heroes get the field too (their skill's effect just isn't built), so 5.11 and 7.10 need no data change.
- One rule in `game/heroes/hero-specialty.js`: `specialtySkillPercent(hero, skill, definitions)` gives 5 × level when the specialty is that skill (0 otherwise), and the skills apply `effect × (100 + it) / 100` to their own number. Each skill's call site gets `definitions` where it has none yet.

- The Specialty box and its popup show the skill's icon, the same one the hero's skill slots show (its initials until there are skill pictures).

### For the build

- Hero level: `levelForExperience(hero.experience)` (`game/heroes/hero-experience.js`), as `specialtyCreatureBonus` does (`hero-specialty.js:28`).
- Call sites:
  - Offense, Archery, Armorer: `combatSkillsOf(hero)` (`game/heroes/battle.js:157`), percents `OFFENSE_PERCENT`, `ARCHERY_PERCENT`, `ARMORER_PERCENT` (`:152-154`); find its callers for `definitions`.
  - Resistance: `heroMagicResistance(hero)` (`game/heroes/spell-resistance.js:8`).
  - Logistics: `fullMovementPoints(hero, definitions)` (`game/heroes/movement-points.js:33`), definitions already there.
  - Intelligence and Mysticism: `maxSpellPoints` and `spellPointsOnNewDay` (`game/heroes/spell-points.js:11, 25`), definitions already there.
  - Sorcery: `sorceryPercentOf(hero)` (`game/heroes/spell-book.js:94`), its caller `spellDamage` has definitions.
  - Eagle Eye: `spellsLearnedByEagleEye` (`game/heroes/eagle-eye.js:18`), `CHANCES` (`:5`).
  - Necromancy: `necromancyPercent(hero, amplifiers)` (`game/heroes/necromancy.js:13`).
  - Estates: `estatesGoldOf(heroes)` (`game/heroes/secondary-skills.js:160`), read by `estatesIncomeOf` (`game/heroes/state/kingdoms.js:32`).
- Data: `game/data/heroes.json`, the thirty-seven heroes listed by `specialty.name` (Archery, Navigation, Estates, First Aid, Eagle Eye, Armorer, Resistance, Logistics, Intelligence, Mysticism, Sorcery, Necromancy, Offense).
- Tests: in each skill's own behavior test file (`behavior.battle-combat-skills`, `battle-magic-resistance`, `battle-spells`, `logistics`, `spell-points`, `estates`, `necromancy`, `eagle-eye`), where its set-up already is. Built: the battle side carries `specialtySkillPercentOf` beside `specialtyBonusOf`, and Resistance's percent moved into `battle.js` with the combat skills. Was planned as `tests/behavior/behavior.skill-specialties.test.js` (new), with made-up heroes in `definitions.heroes` as `behavior.creature-specialties.test.js` and `behavior.hero-specialties.test.js:41` do; helpers from `battle.utils.js` (`startBattle`, the combat log), `adventure-panels.utils.js` (`readMovementPointsOf`, `endTurns`, `expectResourceTotal`), `hero-screen.utils.js` (`readHeroScreenBox` for spell points); set-ups copied from `behavior.battle-combat-skills.test.js`, `behavior.logistics.test.js`, `behavior.estates.test.js`, `behavior.spell-points.test.js`, `behavior.eagle-eye.test.js`, `behavior.necromancy.test.js`, `behavior.battle-magic-resistance.test.js`.
