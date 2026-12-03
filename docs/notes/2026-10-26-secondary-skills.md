# Secondary skills (2026-10-26)

Roadmap 4.7.1: the list of secondary skills and each hero's starting skills. Choosing a skill on level-up is 4.7.2; what each skill does is 4.7.3.

## How Heroes 3 does it

Checked against the Heroes 3 wiki (heroes.thelazy.net: Secondary skill, Castle, Knight, Cleric).

- **The skills.** Shadow of Death has 28 (Interference and Runes are Horn of the Abyss only, so we leave them out). In the game's own order: Pathfinding, Archery, Logistics, Scouting, Diplomacy, Navigation, Leadership, Wisdom, Mysticism, Luck, Ballistics, Eagle Eye, Necromancy, Estates, Fire Magic, Air Magic, Water Magic, Earth Magic, Scholar, Tactics, Artillery, Learning, Offense, Armorer, Intelligence, Sorcery, Resistance, First Aid.
- **Levels.** Basic, Advanced, Expert. A hero has at most 8 skills. A skill once learned is never lost.
- **Starting skills** belong to the hero, not the class. Most heroes start with two Basic skills, a few with one Advanced. Every Knight has Basic Leadership:

  | Hero | Starting skills | Specialty (4.4) |
  |---|---|---|
  | Orrin | Basic Leadership, Basic Archery | Archery |
  | Valeska | Basic Leadership, Basic Archery | Archers |
  | Edric | Basic Leadership, Basic Armorer | Griffins |
  | Sylvia | Basic Leadership, Basic Navigation | Navigation |
  | Lord Haart | Basic Leadership, Basic Estates | Estates |
  | Sorsha | Basic Leadership, Basic Offense | Swordsmen |
  | Christian | Basic Leadership, Basic Artillery | Ballista |
  | Tyris | Basic Leadership, Basic Tactics | Cavaliers |

  The Clerics, for when the class comes: Adela (Basic Wisdom, Basic Diplomacy), Cuthbert (Basic Wisdom, Basic Estates), Adelaide (Advanced Wisdom), Ingham (Basic Wisdom, Basic Mysticism), Sanya (Basic Wisdom, Basic Eagle Eye), Loynis (Basic Wisdom, Basic Learning), Caitlin (Basic Wisdom, Basic Intelligence), Rion (Basic Wisdom, Basic First Aid). Sir Mullich, Catherine and Roland are campaign heroes, not in taverns.
- **Hero screen.** Eight slots in two columns under Experience and Spell Points, filled in the order the skills were learned: the skill's icon with its level and name beside it ("Basic" over "Leadership"). Right click shows the skill's picture, "Basic Leadership" and what it does at that level. The status bar says "View Basic Leadership Info".
- **Exchange screen.** A row of small skill icons under each hero's primary skills.
- **The hero box** (right click on the map, in the tavern) shows no secondary skills.

## What we do

- `game/data/secondary-skills.json`: the 28 skills in the game's order, keyed by id (`PATHFINDING`, ..., `FIRST_AID`), each with its name and a description per level. The descriptions are our own words for the effects in the table below; the game's texts aren't available.
- `game/data/heroes.json`: the heroes by id (`ORRIN`, ...), each with name, class and `secondarySkills` (`[{ "skill": "LEADERSHIP", "level": "BASIC" }, ...]`, in order). It holds the six Knights the tavern offered and Lord Haart. `tavern.json` keeps the cost and the rumours; the tavern's pool is the heroes in `heroes.json` (so Lord Haart can be hired once he leaves the map), then the scenario's other heroes.
- The scenario's first hero becomes Lord Haart (was "Hero"). His Basic Leadership and Basic Estates come from `heroes.json`, found by name; a scenario hero may list `secondarySkills` itself to override them. A scenario hero not in `heroes.json` starts with none.
- The `heroDetails` slice keeps each hero's `secondarySkills`. A hired hero gets theirs from `heroes.json` by name, so `fact.hero.hired` stays as it is and a reload replays the same skills. A beaten hero hired again starts with their starting skills, as with their level (2026-10-26-defeated-hero.md).
- The hero screen fills its eight slots: the icon, then the level over the name. Holding the right button on one shows a popup with "Basic Leadership" and its description; the status bar says "View Basic Leadership Info". The exchange screen shows each hero's skill icons, named "Basic Leadership" for screen readers.
- `game/heroes/secondary-skills.js` holds the starting skills and the skill's title and description; `app/heroes/presentation/secondary-skill-icon.js` draws the icon. The icon is a stand-in, the skill's initials (`game/ui/secondary-skill-icon.css`), until there are pictures.
- No skill does anything yet (4.7.3).

## For later

**4.7.2: choosing on level-up** (done). One offer is a skill the hero has at Basic or Advanced, drawn by the class's weights; the other is weighted by the class's table. With 8 skills, both are upgrades. A skill banned for the class (Necromancy outside Necropolis) has weight 0 here. The weights:

| Skill | Knight | Cleric | | Skill | Knight | Cleric |
|---|---|---|---|---|---|---|
| Pathfinding | 4 | 2 | | Eagle Eye | 2 | 6 |
| Archery | 5 | 3 | | Necromancy | 0 | 0 |
| Logistics | 5 | 4 | | Estates | 6 | 3 |
| Scouting | 4 | 3 | | Fire Magic | 1 | 2 |
| Diplomacy | 4 | 7 | | Air Magic | 3 | 4 |
| Navigation | 8 | 5 | | Water Magic | 4 | 4 |
| Leadership | 10 | 2 | | Earth Magic | 2 | 3 |
| Wisdom | 3 | 7 | | Scholar | 1 | 6 |
| Mysticism | 2 | 4 | | Tactics | 7 | 2 |
| Luck | 3 | 5 | | Artillery | 5 | 2 |
| Ballistics | 8 | 4 | | Learning | 4 | 4 |
| Offense | 7 | 4 | | Intelligence | 1 | 6 |
| Armorer | 5 | 3 | | Sorcery | 1 | 5 |
| Resistance | 5 | 2 | | First Aid | 2 | 10 |

The wiki's Knight table also lists Interference (5), a Horn of the Abyss skill we leave out.

**4.7.3: the effects**, Basic / Advanced / Expert. Check each skill's wiki page before building its effect:

| Skill | Effect | Needs |
|---|---|---|
| Pathfinding | terrain penalty 25 / 50 / 75 lower, never below 100 | 4.6 |
| Archery | ranged damage +10 / 25 / 50% | 5.6 |
| Logistics | land movement points +10 / 20 / 30% | 4.6 |
| Scouting | vision radius +1 / 2 / 3 | 7.1 |
| Diplomacy | neutral monsters may join; surrender costs 20 / 40 / 60% less | 5.2, 5.7 |
| Navigation | movement at sea +50 / 100 / 150% | 7.10 |
| Leadership | morale +1 / 2 / 3 | morale |
| Wisdom | learn spells of level 3 / 4 / 5 | 4.8 |
| Mysticism | 2 / 3 / 4 spell points back each day, in place of 1 | 4.8 |
| Luck | luck +1 / 2 / 3 | luck |
| Ballistics | control of the catapult, more shots and accuracy | 5.10 |
| Eagle Eye | 40 / 50 / 60% chance to learn a spell cast in battle, up to level 2 / 3 / 4 | 4.8 |
| Necromancy | raise 10 / 20 / 30% of the enemy dead as Skeletons | Necropolis |
| Estates | +125 / 250 / 500 gold a day | 3.2 |
| Fire, Air, Water, Earth Magic | that school's spells cheaper and stronger | 4.8, 5.8 |
| Scholar | teach spells up to level 2 / 3 / 4 to a hero met | 4.8, 4.5.3 |
| Tactics | place the army in the side's first 3 / 5 / 7 columns before battle | 5.11.7 |
| Artillery | control of the ballista, chance of double damage | war machines |
| Learning | experience +5 / 10 / 15% | 4.2 |
| Offense | melee damage +10 / 20 / 30% | 5.6 |
| Armorer | damage taken −5 / 10 / 15% | 5.6 |
| Intelligence | spell points +25 / 50 / 100% | 4.8 |
| Sorcery | spell damage +5 / 10 / 15% | 5.8 |
| Resistance | 5 / 10 / 20% chance an enemy spell fails on a stack | 5.8 |
| First Aid | control of the First Aid Tent, heals up to 50 / 75 / 100 | war machines |

## Choosing on level-up (4.7.2)

How the game does it: each level-up popup ("Christian has gained a level.", "Christian is now a level 21 Knight.", the primary skill gained) shows two skills with "or" between them, the skill's picture over its level and name ("Basic" over "Navigation"). Nothing is picked at first and the checkmark is disabled until the player picks one. When the hero can only learn one skill it is the only one shown; when there is nothing left to learn there is none, and the checkmark just closes the popup. The game also makes sure Wisdom comes up at least every 6 levels and a magic school every 4; that came with 4.8.2.3 (`2026-10-31-mage-guild.md`).

What we do:

- `offerSecondarySkills` (`game/heroes/secondary-skills.js`): the first offer is an upgrade of one of the hero's Basic or Advanced skills, drawn by the class's weights (a skill weighted 0 counts as 1; until 4.8.2.3 it was picked evenly), or a new skill when there is none; the second is a new skill by the class's `secondarySkillWeights` (`hero-classes.json`, the Knight's from the table above), or another upgrade when the hero has 8 skills. A new skill is never one the hero has, nor one weighted 0. The two offers are never the same skill.
- Levels are taken one at a time. `hero-levels.module.js` rolls a level's primary skill and its offers and logs them in `fact.hero.leveledUp` (`skillOffers`), then opens the popup. The pick is logged as `fact.hero.secondarySkill.learned` (`skill`, `level`), which adds the skill in the next slot or raises it in its own; only then is the next level rolled, so its offers count the pick.
- The popup tells the hero-levels module what was picked through `ui.interaction.modal.confirmed`, which the modal sends with the popup's `subject` just before `ui.interaction.modal.closed`. So the next level-up popup is already queued when the interaction module, which waits for every popup to close, would start the next queued battle.
- The `heroDetails` slice keeps each hero's `level` and the `pendingLevelUp` not yet picked. After a reload, a pending level-up's popup opens again with the same offers.
- The popup is the message box's `level-up` variant: the title, the level line and "Knowledge +1" each in a dark bar; the hero between two medals (drawn in SVG), the hero's initial standing in for the portrait; the gained primary skill's hero box icon over its line; the checkmark in the bottom right. Its choices are the chest dialog's, the skill's initials standing in for its picture, with the level over the name under it.

## Estates and Learning (4.7.3)

How the game does it (wiki, checked 2026-12-03): Estates gives +125 / 250 / 500 gold a day for each hero who has it; Learning raises the experience the hero earns by 5 / 10 / 15%. The wiki says nothing on rounding, on which experience sources Learning covers, or whether messages show the raised amount.

What we decide:

- Estates is added to the player's daily income with the towns and mines, one amount per hero who has it, paid with the rest on each new day (not on day 1). Computer players get it too.
- Learning raises every experience gain (battles won, a defending hero's experience, chests and other rewards) in one place, where the gain is applied; rounded down.
- Messages keep the base amount (the chest's "1000 experience", the battle results window); the hero screen's Experience shows the raised total.
- `experienceWithLearning` and `estatesGoldOf` (`game/heroes/secondary-skills.js`); Learning is applied in `hero-levels.module.js`, which saves the raised amount in `fact.hero.experience.gained`; Estates is part of `dailyIncomeOfPlayer` (`game/heroes/state/kingdoms.js`).

## Scouting (4.7.3)

How the game does it (checked 2026-12-03 against the wiki's Scouting and Scouting radius pages and the reference engine's skill data and code):

- A hero sees 5 tiles; Basic Scouting adds 1, Advanced 2, Expert 3, so 6 / 7 / 8. The wiki's +3 / +5 for Advanced and Expert is Horn of the Abyss, which we leave out.
- The radius counts wherever the hero sees: from the start of the game, after every step of a walk and after a teleport.
- Learning the skill or raising it (a level-up pick or a Witch Hut) reveals the tiles in the new radius around where the hero stands at once, without waiting for a step.
- The Speculum and Spyglass add 1 each (up to 10 with Expert Scouting); a scouting specialty is Horn of the Abyss only.

What we decide:

- `fog` reads the hero's radius from their skills: at the start from their starting skills (`startingSecondarySkills`), after a step or teleport (`fact.hero.moved`) from the skills they have, and on `fact.hero.secondarySkill.learned` from the skill just learned, revealing around the hero's tile. A reload replays the same.
- Computer heroes exploring weigh a tile by what their own radius would reveal from it.
- The fog and the minimap redraw on `fact.hero.secondarySkill.learned`, so the new tiles show as the level-up popup or the Witch Hut's message closes.
- Towns and mines see as they did.

Not yet:

- The Speculum and Spyglass, with the artifacts that are not in the data yet (7.8).
- A hired hero who has Scouting revealing more than the town sees: no hero in the tavern can have it until the other classes come (4.5.4) and a retreated hero keeps their skills (4.5.5).

## Not yet

- Skill pictures; the initials stand in.
- The hero's portrait in the level-up popup; the initial stands in.
- Guaranteed Wisdom and magic school offers: 4.8.2.3, see `2026-10-31-mage-guild.md`.
- The other effects (4.7.3; Estates, Learning and Scouting are done), the Witch Hut and other ways to learn a skill (7.7).
- The other Knights (Tyris), the Clerics and the other factions' heroes.
