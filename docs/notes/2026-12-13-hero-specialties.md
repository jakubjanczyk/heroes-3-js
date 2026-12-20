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

- First Aid (Rion, Gem, Verdish): built in 4.4.5, once the First Aid Tent (5.11.4) was.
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

## 4.4.4 Spell specialties

Twenty-eight heroes built so far specialise in a spell (`specialty.name` in `game/data/heroes.json` is the spell's name; each already starts with that spell in `spells`, as the wiki's "All heroes who specialize in a spell start with it" says). Their specialty has had its text only since 4.4.1. Too big for one PR (damage and healing per target, then the lasting spells' points), so two parts. Neither touches what is in progress: 6.5.26b (the Magic University) works in the town screen and secondary skills; these parts touch the hero's battle casts.

### The rules, as checked

- **The bonus depends on each target's level**, so a spell on several stacks (Fireball, Chain Lightning, Prayer at Expert) gives each its own bonus. A war machine counts as level 1. Checked against the wiki's `Hero specialty` raw page and the reference engine (`getSpellBonus` with the affected stack, its timed-spell script per unit).
- **Common spell specialty** (Ice Bolt: Alagar; Frost Ring: Adelaide; Fireball: Xarfax; Inferno: Xyron; Meteor Shower: Aislinn, Deemer; Chain Lightning: Solmyr; Death Ripple: Septienna; Hypnotize: Astral; Cure: Uland; Resurrection: Alamar, Jeddite; Animate Dead: Thant): the spell's effect, after Power, the school skill, Sorcery and the orbs, is raised by 3% per hero level divided by the target's level. Wiki: `C × (1 + 0.03 × L / n)`. Reference engine: `3 × floor(L / n)` percent ("divide-first rounding", its comments call it the game's), `specialtySpellScaling: 3`. They disagree on the rounding; **decided: round the level ratio down first**, `3 × floor(L / n)` percent. For damage it applies before the target's own protection (Protection from…, Magic Plains, spell damage reduction), as the hero's other damage bonuses do. For Hypnotize it raises the health limit the target must be under; for Cure the hit points healed.
- **The spell book's popup** ("Does N points of damage") stays without the specialty: the reference engine works it out with no target, so no target level and no bonus.
- **Fixed points by the target's level, whatever the hero's level** (wiki, Shadow of Death values, and the reference engine's default bracket, which agree):
  - Haste (Cyra, Terek), Prayer (Loynis), Weakness (Cuthbert, Olema, Mirlanda), Precision (Zubin), Stone Skin (Xsi, Darkstorn, Merist), Bloodlust (Ash): +3 points to each number the spell changes for level 1–2 targets, +2 for 3–4, +1 for 5–6, none for 7. Weakness takes 3/2/1 more Attack away (the sign follows the spell). Prayer gets it on Attack, Defense and Speed alike.
  - Slayer (Coronius): +4 Attack for level 1 targets, +3 level 2, +2 level 3, +1 level 4, none above (wiki SoD; reference engine `spellFixedValues: [4, 3, 2, 1, 0, 0, 0]`). Added to the Attack Slayer gives against the kings.
- **Bless (Adela)**: besides the maximum damage, the blessed stack does 3% more damage per hero level divided by its level (wiki: level 18 Adela gives Halberdiers +54%, Crusaders +13.5%, Archangels "7.1%"; reference engine: `3 × floor(L / n)`, 6% for the Archangels). Rounded down the same way (decided).
- **Fortune (Melodia, Daremyth)**: always +3 luck, whatever the Air Magic level or hero level (wiki; reference engine replaces the spell's value with 3).
- A spell from a scroll or a combination artifact (Armor of the Damned's Weakness for Cuthbert, ...) is still the hero's cast and gets the bonus (wiki); built casts already go through the same path.

### The parts

- **4.4.4a Spells that do more by level**: the common specialty for the damage spells (seven), Cure's healing and Hypnotize's health limit.
- **4.4.4b Spells with extra points**: Haste, Prayer, Weakness, Precision, Stone Skin, Bloodlust, Slayer, Adela's Bless and the Fortune heroes.
- **Later**: Resurrection and Animate Dead specialties (Alamar, Jeddite, Thant) with those spells (5.8, roadmap line "The four Summon Elemental spells, Resurrection and Animate Dead"); a computer hero weighing its own specialty when choosing a spell (5.7b); specialty pictures (10.1).

### What we decided

- Built in 4.4.4a: all twenty-eight spell heroes have `specialty.spell`; the nine common-specialty spells have `"specialty": "scaling"`; `specialtySpellPercent` in `hero-specialty.js`; damage raised per stack in `damageHits`, Cure saves `healings` per stack id (an older fact's one `healing` still goes to every stack, `castHealingSpell` in `battle.js`), Hypnotize's targeting holds `healthBelowByTier`. Tests in `tests/behavior/behavior.spell-specialties.test.js`; the old-fact replay isn't a behavior test (a behavior test can't write a saved fact).
- Data: each spell hero gets `"spell": "ICE_BOLT"` (etc.) in `specialty`, as skill heroes have `secondarySkill`. The kind of bonus is the spell's, not the hero's: `spells.json` marks it (`"specialty": "scaling"` on the common ones, `"specialty": "points"` on the 3/2/1 ones, Slayer's own `[4, 3, 2, 1]`, Bless `"damagePercent"`, Fortune `"fixed": 3`), so a new specialist is only hero data.
- Rules in `game/heroes/hero-specialty.js`: `specialtySpellPercent(hero, spellId, targetLevel, definitions)` and `specialtySpellPoints(...)`.
- The cast's saved fact holds each target's own amount (damage already does, per hit); healing and lasting effects move from one value for the cast to one per target. Facts saved before keep replaying: a fact with the one value gives it to every target.

### For the build

- Damage: `damageHits` (`game/heroes/hero-casts.js:109`) takes one `spellDamage` (`game/heroes/spell-book.js:109`) for all; raise it per stack (its `tier`, `game/heroes/battle.js:227`) before `getSpellDamageTaken`, and before the chain's halving.
- Healing: `castDetail` (`hero-casts.js:98`) → `spellHealing` (`spell-book.js:125`); applied by `healTopCreature` (`battle.js:1930`, the Cure handler near `:1967`).
- Hypnotize: `healthLimit` (`spell-book.js:164`) into `spellTargeting.healthBelow` (`game/heroes/battle-spells.js:67`), checked per target at `battle-spells.js:123`; the limit becomes a function of the target there.
- Lasting (4.4.4b): `spellLasting` / `lastingAt` (`spell-book.js:145`), put on stacks by `putSpellOn` (`battle.js:1815`); Bless's damage in `battle-stats.js:137`, luck `getStackLuck` (`battle-stats.js:180`).
- Hero level: `levelForExperience` (`game/heroes/hero-experience.js`), as `specialtyCreatureBonus` (`hero-specialty.js:28`).
- Tests: `tests/behavior/behavior.spell-specialties.test.js` (new), made-up heroes in `definitions.heroes` and made-up spells as `behavior.creature-specialties.test.js` does; casts with `pickSpell`, `castSpellAt`, `readCombatMessages`, `readBattleStacks` (`tests/behavior/battle.utils.js`), set-ups after `behavior.battle-damage-spells.test.js` and `battle-lasting-spells.fixtures.js`.

## 4.4.4b Spells with extra points (built)

The rules are under "4.4.4 Spell specialties, The rules, as checked" above; nothing new was needed. Picked on 2026-12-20; in progress elsewhere: 7.13.3 (creature banks' artifacts, bonus objects and battle rewards), which this part doesn't touch.

### What the player sees

- Cyra's Haste, Loynis's Prayer, Cuthbert's Weakness, Zubin's Precision, Xsi's Stone Skin and Ash's Bloodlust change each target's numbers by 3 more for a level 1–2 stack, 2 for level 3–4, 1 for level 5–6, none for level 7: shown in the stack's creature window and felt in damage and turn order. Weakness takes more away. Prayer at Expert gives each stack its own amount.
- Coronius's Slayer gives 4/3/2/1 more Attack against the kings to a level 1/2/3/4 stack.
- Adela's Bless also raises the stack's damage by 3 × floor(level / stack level) percent.
- Melodia's and Daremyth's Fortune gives +3 luck at any skill level (the creature window's luck).
- Recast on a stack that has it, the specialist's spell keeps the new amount as any recast does; another hero's cast of the same spell has no bonus.

### What we decided

- `spells.json`: `"specialty": "points"` on the six; Slayer `"specialty": { "points": [4, 3, 2, 1, 0, 0, 0], "effects": ["attackAgainstKings"] }`; Bless `"specialty": "damagePercent"`; Fortune `"specialty": { "fixed": { "luck": 3 } }`. The 3/2/1 table (`[3, 3, 2, 2, 1, 1, 0]` by level) lives in `hero-specialty.js` as `specialtySpellPoints(hero, spellId, targetTier, definitions)`; the points go on every number the spell's `effects` changes, with its sign (Slayer: `attackAgainstKings` only, not `kingsReached`).
- Bless's percent is a new lasting effect `damagePercent`, read where the damage is dealt (`dealtPercent` in `battle-damage.js:79`), for melee and shots alike.
- The saved cast holds `effectsByTarget` (stack id → effects) when the specialty changes them, besides `effects`; `castLastingSpell` takes a stack's own effects, else `effects`, so older facts replay unchanged.
- An enemy hero's casts get it too: computer casts go through the same `heroCastDetail`.

### For the build

- Detail: `castDetail` (`game/heroes/hero-casts.js:113`), the `spell.lasting` branch → `spellLasting` (`spell-book.js:156`); add per-target effects like `healingsOf` (`hero-casts.js:100`).
- Applied: `castLastingSpell` (`game/heroes/battle.js:2058`) → `putSpellOn` (`battle.js:1815`); AI path `battle-ai-spells.js:122`, `:214`; the module's fact handler `app/heroes/modules/battle.module.js` (imports at `:13`, `:105`).
- Stats: `battle-stats.js` (`spellEffect`, `getStackLuck` `:180`, `getCreatureDamage` `:136`); damage `game/heroes/battle-damage.js:60–85`.
- Tests: `tests/behavior/behavior.spell-specialties.test.js` (new describes), made-up heroes as there; stats with `readCreatureWindowStats` / `readCreatureWindowMoraleAndLuck` (`tests/behavior/creature-window.utils.js:32, 47`), damage via `readCombatMessages` and `getBattleStatusBarText`, set-ups after `battle-lasting-spells.fixtures.js` (Slayer `:282`).

## 4.4.5 First Aid specialty

Rion, Gem and Verdish specialise in First Aid. Their data has had `"secondarySkill": "FIRST_AID"` since 4.4.3; the First Aid Tent is built (5.11.4), so this part makes their specialty work. Independent of the one part in progress (7.13.3, creature banks' artifacts): this touches `battle.js` only where a war machine gets its healing (`heroControlOf`).

### The rules, as checked

- **The most the tent heals grows by 5% per hero level**, the skill's 50/75/100 × (1 + 0.05 × level), only while the hero has First Aid. The roll stays 1 to that most, and never more than the top creature lost. Checked against the wiki (Rion's page `s_text`: "Receives a 5% per level bonus to First Aid skill."; the `First Aid` page lists Rion, Gem and Verdish as "Increase Healing by 5% per level") and the reference engine (the skill's `specialty` list is `main`, the healing number 50/75/100; the hero config is `"specialty": { "secondary": "firstAid" }`, the same 5 per level as the other skill specialties).
- **Without the skill** the tent heals its own 1–25 and the specialty adds nothing, as for every skill specialty (4.4.3): the 5% is of the skill's effect.
- **Rounding**: the most is rounded down to a whole number (Basic at level 1: 52.5 → 52). The wiki doesn't say; the reference engine works in whole numbers and rounds down. We round down.

### What we decided

- No data change. `heroControlOf` (`game/heroes/battle.js:141`) takes the side's `specialtySkillPercentOf` (built in 4.4.3, `battle.js:346`) and gives the tent `Math.floor(healing × (100 + percent) / 100)` for its `controlledBy.skill` when the hero has that skill; the stack is built at `battle.js:248` from the side passed at `:431` (`heroSkillLevelOf`). Applying it through `controlledBy.skill` keeps it generic: any war machine's controlling skill specialty.
- A tent rolled and saved before this part keeps its saved healing (the roll is in the fact), so old saves replay as they were.
- Nothing new shown: the skill's popup and the tent's info window keep their texts (as 4.4.3 decided for the other skills).

### For the build

- Rule: `heroControlOf` (`game/heroes/battle.js:141-149`), its caller `:248`, side built by `heroBattleSide` (`:333`), skill level lookup at `:431`. `specialtySkillPercent` in `game/heroes/hero-specialty.js:47`.
- Roll: `planStackHeal` (`battle.js:1953`) uses `stack.healing`; nothing to change there.
- Tests: `tests/behavior/behavior.battle-first-aid-tent.test.js` (set-up: `TEST_TENT` with `healing: [25, 50, 75, 100]`, `aRedHero({ skills: FIRST_AID(level) })`, `HIGHEST_ROLLS`, `healStackOn`, `tentLines`), plus a made-up specialist in `definitions.heroes` and a hero with experience for a level, as `behavior.creature-specialties.test.js:95` does.
