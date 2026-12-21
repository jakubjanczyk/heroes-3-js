# Town factions

Roadmap 6.5: the eight other town types, and the parts of the Castle town still missing. Only the Castle exists so far: its creatures, buildings, Hall, picture, moat and arrow towers are data (`monsters.json`, `towns.json`, `buildings.json`), its picture's art is `app/heroes/presentation/castle-town-art.js`, and its heroes are the Knights of `heroes.json` and `hero-classes.json`.

## Parts

Too large for one PR. Proposed split:

- **6.5.1 Castle's own buildings**: the town's Stables, and the Tavern's and Brotherhood of the Sword's morale for the town's defenders. The Lighthouse waits for water and boats (7.10), the Colossus for the Grail (7.11).
- **6.5.2 A second town type from the data alone**: whatever still assumes the Castle (the picture's art, a hero's class, the Hall, the town picked for the tavern's first hero of the week) read from the town type, so a new faction is its data, its art and the code for what no faction has yet. Proven with a small test town built by the builders.
- **6.5.3 Special buildings as data** (split from 6.5.2, which was too large for one PR with it). Most of the other factions' special buildings are of three kinds: a bonus to the town's defenders (Fountain of Fortune's luck, Brimstone Stormclouds' Spell Power, Glyphs of Fear's Defense, Blood Obelisk's Attack, like the Brotherhood's morale), a bonus once per visiting hero (Wall of Knowledge, Order of Fire, Hall of Valhalla, Cage of Warlords, Academy of Battle Scholars), and one that lasts the week (Mana Vortex, like the Stables). 6.5.1 has only `defenderMorale` and `weekBonus` (movement points). The plan: a building's `visit` in the map objects' reward format, run through their reward types and visit limits (now keyed by the object on the map, so once per hero needs a key for a town's building), and one `defenderBonuses` for every defenders' bonus. The buildings with their own screen or rule (Castle Gate, Skeleton Transformer, Magic University, Freelancer's Guild, Library, Lookout Tower, Cover of Darkness, Necromancy Amplifier) stay code.
- **Then each faction in three parts**, in the order Rampart, Tower, Inferno, Necropolis, Dungeon, Stronghold, Fortress, Conflux:
  - its creatures: stats, and each ability none of ours has yet;
  - its town: buildings, Hall, picture, special buildings, Mage Guild (highest level, odds, spells it never gets), walls (moat or land mines, arrow towers);
  - its heroes and hero classes, and its creature dwellings on the map.

## Adding a town

A town type is data and art. Code is only for a rule no town has yet. Follow the `game-sources` skill for every number and text, and write them in this note under the faction's parts.

1. **Creatures**: each one in `monsters.json` with `faction` set to the town type. An ability that no creature has yet is code, with its own part (as 6.5.4b to 6.5.4f).
2. **The town**: an entry in `towns.json`, keyed by the type the scenario's town uses (`"type": "RAMPART"`):
   - `buildings`: the town's own buildings, on top of those every town has (`buildings.json`). An entry here with a shared building's id replaces the shared data. A dwelling names its `creature` and a horde building its `horde`. A building that replaces another names it in `upgrades`. A building that upgrades another doesn't count toward the town's structures. Set `structure` only to change that, either way.
   - What special buildings give is data, in fields the code already reads: `visit` (a once-per-hero or weekly bonus, in the map objects' reward format), `defenderBonuses`, `income`, `creatureGrowthPercent`, `weeklyResources`, `weeklyInterest`, `extraSpellsOnEachGuildLevel` (the Library), `sightRadius` (the Lookout Tower). See 6.5.3, 6.5.5 and 6.5.9.
   - `hall`: the Hall's rows. Each row is a list of chains, and a chain is the buildings one slot shows in turn. The highest Mage Guild level in the rows is the town's highest level. Leave out a building the town lacks, as Rampart leaves out the Shipyard.
   - `picture`: `{ x, y, z }` on the 800x374 picture for every building drawn.
   - `moat` and `arrowTowers`, with the town's own names and damage.
3. **Mage Guild odds**: `mageGuildChances.<TYPE>` on every spell the town's Mage Guild can offer, in `spells.json`. A spell without one is never offered there.
4. **Heroes**: the town's two classes in `hero-classes.json` (`town` set to the type) and its heroes in `heroes.json`. A hero's own `startingArmy`, `spellBook` and `spells` override their class's.
5. **Map dwellings**: one entry in `dwellings.json` per creature tier, with a `footprint` when it blocks more than the tile left of its entrance (the `new-map-object` skill).
6. **Art**: `app/heroes/presentation/<town>-town-art.js` exports one `<TOWN>_TOWN_ART` object: `backdropName`, `backdrop`, `buildings` (art keyed by building id), `houses` when village houses come with the hall, and `guildWindow`. Add it to `TOWN_ART` in `town-art.js`. Shapes shared by every town go in `town-art-shapes.js`. Until its art exists, a town is drawn with the plain backdrop and plain blocks, so the art can be its own part.
7. **Demo map**: turn one of the neutral towns in `scenarios/scenario.json` into the new type, and place its creatures and map dwellings where the first hero can reach them.
8. **Tests**: behavior tests build their own test town with the builders (`tests/behavior/builders.js`). Test only rules that are new: a town that is all data needs no new tests.

## 6.5.1 Castle's own buildings

Checked against the Heroes 3 wiki's raw page source (Stables, Brotherhood of the Sword, Tavern, Morale, `Translation_Data/GENRLTXT.TXT`) and against the reference engine's Castle town data and its town code.

### The Stables in the town

- Needs the Barracks; 10 wood and 2000 gold (both sources; already in `towns.json`).
- A hero who walks into a Castle town with the Stables gets +400 movement points now and at the start of each day until the end of the week, the same bonus as the map's Stables (both sources). Not cumulative: a hero who has a Stables bonus this week, from the town or the map, gets nothing more from another (wiki: "Visiting another Stables or Castle town with built Stables in the same week will not give any extra movement points"; the engine gives both bonuses one shared stacking).
- It doesn't upgrade Cavaliers; only the map's Stables do (wiki; the engine's town Stables have only the movement points).
- The message opens over the town screen as it opens (our choice; the sources don't say).
- Message: "The head groom approaches leading a fine looking war horse. "This steed will help speed you in your travels. Alas, his endurance will wane with a lot of heavy riding, and you must return for a fresh mount at the start of the week."" (`core.genrltxt.580`, the engine's Stables reward, the wiki's GENRLTXT copy).
- When: on walking into the town, and when the Stables are built while a hero is in the town (the engine). The engine shows no message when the hero already has the bonus; we show none either.
- Any owner's hero gets it in the engine, the computer's too. Here only the player's heroes do for now: a computer hero's walk into a town doesn't count as a visit yet (it doesn't learn the Mage Guild's spells either).

### The Tavern and the Brotherhood of the Sword

- The Tavern: +1 morale for the defenders of the town (wiki Tavern: "Increases morale of the defending hero's army by +1"; wiki Morale: "when defending against siege"; the engine: +1 morale on the town, for its garrison and the hero in it).
- The Brotherhood of the Sword (needs the Tavern; 5 wood and 500 gold): +2 morale for the defenders (both sources).
- They add up: +3 with both (agreed). The wiki's Morale page says the Brotherhood's +2 is "in addition to Tavern"; the engine instead makes the Brotherhood's bonus replace the Tavern's (+2 in all).
- In any battle for the town, walls or none (agreed; the engine adds it in any battle in the town, the wiki's Morale page says "when defending against siege").
- Morale stays within -3 and +3, and undead still have none (as now).
- It counts for a garrison without a hero too (the engine; the game's manual: "all garrisoned creatures during a siege").
- Not shown in the hero screen's morale popup, which shows the hero's morale outside battle.

### How it is built

- The Stables' data says what it gives: its `visit` in `towns.json` (since 6.5.3; a `weekMovementPoints` reward of 400, the message, and `sharesBonusWith: "STABLES"`, the map object whose bonus it shares). The hero's week bonus is saved with `fact.hero.weekBonus.gained` as the map's Stables' is, so the map's Stables see it and the next days add it.
- The Tavern's and the Brotherhood's morale (`defenderBonuses` since 6.5.3) in `buildings.json` and `towns.json` are added to the defending side's morale when the battle is for a town: a garrison or a hero in it, walls or none.

### Left for later (6.5.1)

- A computer hero walking into a town with the Stables (with computer heroes' town visits); a hero hired in a town with the Stables (the engine gives the bonus as the hired hero appears in the town; not checked against a second source).

- The Lighthouse's sea movement (7.10); the Colossus (with the Grail, 7.11); the Tavern's better troop estimates of enemy towns (with Visions and the Thieves' Guild, already in 8.1).

## 6.5.2 A second town type from the data alone

Checked against the Heroes 3 wiki's raw page source (Tavern, Hero class) and against the reference engine's hero classes and its tavern code.

### What already comes from the town type

- Its buildings, the Hall's rows, where the picture places each building (`picture`), its creatures and dwellings, its moat and arrow towers, its Mage Guild's spell odds (`mageGuildChances` by town type): all in `towns.json`, `buildings.json`, `monsters.json` and `spells.json`.
- Still the Castle's whatever the type: the town picture's backdrop and building art (`castle-town-art.js` is imported by the town screen), and the tavern, which offers any hero.

### The town picture

- The backdrop and each building's art are looked up by the town's type. Castle keeps its art.
- A type without art of its own (a new faction before its art, or a test town) shows a plain backdrop and each building as the plain block a building without art has now, at the place its type's `picture` gives. Never the Castle's backdrop (our choice).
- The Mage Guild's room stays the Castle's for every type until a faction's town part draws its own.

### Hero classes and their town

- Every hero class belongs to one town type, two per town (wiki Hero class: "two for every town"; the engine's hero classes each have a faction). `town` in `hero-classes.json`: the Knight's is Castle.
- Only the Knight is in the data so far; the Cleric and the other factions' classes come with each faction's heroes part.

### The tavern's first hero of the week

- At the start of each week (and of the game), the left-most hero in the tavern is of the town type the player started as, whatever the tavern (wiki Tavern: "At the beginning of each week, the left-most hero in the Tavern will belong to the faction the player started as, regardless of the Tavern they are hired from."; the engine picks that slot from the player's starting faction's classes).
- The other hero is any free hero, as now (both sources).
- A hero who takes a hired one's place may be of any town type, in either slot (the engine; the wiki speaks only of the week's start).
- With no free hero of that town type, the slot takes any free hero (the engine).
- The town type the player started as: the type of the player's town at the game's start; the first of them in the scenario if they own several types (our choice: our scenarios have no chosen faction per player). A player who starts with no town started as the town type of their first hero's class (agreed).

### How it is built

- `app/heroes/presentation/town-art.js` holds each town type's backdrop and building art; the town screen picks it by the town's type and draws it anew when a town of another type opens. A type missing from it gets the plain backdrop and plain building blocks.
- The tavern works out each player's starting town type when the world is ready, from the scenario's entities (the town's owner and type, the hero's owner and class), so a reload gives the same answer whatever was captured since.

### Left for later (6.5.2)

- The engine weighs each class's chance to be offered by the player's town type, and never offers two heroes of one class at once. Neither is on the wiki's Tavern page; left until the other factions' heroes exist (each faction's heroes part), when it would matter.
- Each faction's Mage Guild room (its town part).

## 6.5.3 Special buildings as data

Checked against the Heroes 3 wiki's raw page source (Wall of Knowledge, Order of Fire, Hall of Valhalla, Cage of Warlords, Mana Vortex, Fountain of Fortune, Brimstone Stormclouds, Glyphs of Fear, Blood Obelisk, `Translation_Data/GENRLTXT.TXT`), the game's manual (quoted in a web search) and the reference engine's town data.

### The kinds of special building

- **A bonus once per visiting hero**: Wall of Knowledge (Tower, +1 Knowledge), Order of Fire (Inferno, +1 Power), Hall of Valhalla (Stronghold, +1 Attack), Cage of Warlords (Fortress, +1 Defense), Academy of Battle Scholars (Dungeon, +1000 experience). Their messages are `core.genrltxt.581` to `585`. All five agree in both sources; the Academy has no wiki page of its own, only its text.
  - Once per hero for each town: a hero who used one town's Wall of Knowledge still gets +1 from another town's (the manual: "once per hero per scenario for each Wall of Knowledge visited"; the engine keeps each town's building's visitors).
  - Given on walking into the town, and on building it while a hero is in the town, as the Stables (the engine runs a town building's visit both times).
  - A hero who already used it gets no message (the engine shows nothing then; as the Stables).
- **A bonus that lasts the week**: the Stables (6.5.1); the Mana Vortex (Dungeon) is once a week for the first hero, not once per hero (wiki: "Only one hero per week can use this effect"; the engine resets its visitors each week). Its reward, spell points to twice the maximum (`core.genrltxt.579`), is a new reward type and comes with Dungeon's town part; this part only brings the once-a-week limit for a town building.
- **A bonus to the town's defenders**: the Tavern (+1 morale) and the Brotherhood of the Sword (+2 morale, 6.5.1), Fountain of Fortune (Rampart, +2 luck), Brimstone Stormclouds (Inferno, +2 Power), Glyphs of Fear and Blood Obelisk (Fortress, +2 Attack and +2 Defense; the wiki and the engine swap which gives which, settled in Fortress's town part).
- **Their own screen or rule**, staying code: Castle Gate, Skeleton Transformer, Magic University, Freelancer's Guild, Library, Lookout Tower, Cover of Darkness, Necromancy Amplifier, Mystic Pond, Treasury, Portal of Summoning, Escape Tunnel, the Grail buildings.

### What we decided

- A building's `visit` in its data has the map objects' fields: `visits` (`oncePerHero`, `whileBonusLasts`, `oncePerWeek`), `rewards` (the map objects' reward types: `primarySkills`, `experience`, `weekMovementPoints`, ...) and `messages.gives`. The Stables become `"visits": "whileBonusLasts"` with a `weekMovementPoints` reward and `sharesBonusWith: "STABLES"`, so the map's Stables and the town's still share one bonus.
- `oncePerHero` and `oncePerWeek` are kept for each town's building, not for the building type.
- `defenderMorale` becomes `defenderBonuses`: `{ morale, luck, attack, defense, power }`, any of them. They count in any battle for the town, as the morale does (6.5.1): for the garrison and for a hero in the town. Morale and luck stay within -3 and +3. Not shown on the hero screen, as the morale isn't.
- Proven with a test town type built by the builders: no real faction's building is added in this part (each comes with its faction's town part).

- A garrison without a hero gets them too, as it gets the morale (agreed). The wiki gives Attack, Defense, Power and luck to "defending heroes" ("the hero defending the town" for luck); the engine puts them on the town, which its garrison's creatures take too.

### How it is built

- A building's `visit` (`towns.json` or `buildings.json`) is read as a map object's data. Each town's building is a visitable object of its own, `<town id>/<building id>` (kind `TOWN_BUILDING`), kept in the `visitableObjects` slice from the start for every building of the town's type with a `visit`, so `oncePerWeek` and `oncePerHero` count it apart from the same building in another town. Its type is its `sharesBonusWith`, or the building's id.
- The `town-visit-bonuses` module asks for a visit (`command.townBuilding.visit.requested`) of each such building when a hero walks into the town, and of the one just built while a hero is there; the `visitable-objects` module decides and gives it as for a map object, with the same facts.
- `defenderBonuses` are worked out as the battle for the town starts: morale and luck join the defending side's, Attack and Defense its skills, and Power the player's defending hero's as they cast.

### Left for later (6.5.3)

- The Mana Vortex's reward (Dungeon's town part); which hero gets it with two in the town (the garrisoned one, wiki) waits for a garrisoned hero.
- A hero hired in a town with one of these buildings (the engine gives nothing until the hero walks in again; not checked against a second source).
- A computer hero's town visit (as 6.5.1).

## 6.5.4 Rampart's creatures

The first of Rampart's three parts. Too large for one PR with every ability, so in seven:

- **6.5.4a The creatures**: the thirteen creatures not yet in `monsters.json` (the Centaur is), the Dragons' spell immunity, and the Dragons as kings for Slayer: data the battle already reads.
- **6.5.4b Magic resistance**: the Dwarves' own, and the Unicorns' aura.
- **6.5.4c Magic damper**: the Pegasi.
- **6.5.4d Binding**: the Dendroids.
- **6.5.4e Blinding attack**: the Unicorns.
- **6.5.4f Breath**: the Dragons.

Until its part, a creature fights without that ability.

The demo map gets a few stacks of Rampart's creatures as map monsters (agreed), so they can be met and seen.

Rampart's creatures meet the player as map monsters and in a scenario's armies; recruiting them comes with Rampart's town (6.5.5) and its map dwellings (6.5.6).

### The creatures

Checked against the Heroes 3 wiki's raw page source (each creature's `Template:Creature/<name>`, the creature pages and `Translation_Data/CRTRAITS.TXT` for names and plurals) and the reference engine's Rampart creature data (levels, upgrades, double-wide, shots and abilities). The engine's data holds no stats, so attack, defense, damage, health, speed, growth, cost and AI value are checked against the wiki only, as the Castle's were; the Dragons' also against the wiki's Dragon page's own table.

| Creature | Tier | Att | Def | Damage | HP | Speed | Growth | Cost | AI value | Abilities |
|---|---|---|---|---|---|---|---|---|---|---|
| Centaur (have) | 1 | 5 | 3 | 2–3 | 8 | 6 | 14 | 70 | 100 | double-wide |
| Centaur Captain | 1 | 6 | 3 | 2–3 | 10 | 8 | 14 | 90 | 138 | double-wide |
| Dwarf | 2 | 6 | 7 | 2–4 | 20 | 3 | 8 | 120 | 138 | 20% magic resistance |
| Battle Dwarf | 2 | 7 | 7 | 2–4 | 20 | 5 | 8 | 150 | 209 | 40% magic resistance |
| Wood Elf | 3 | 9 | 5 | 3–5 | 15 | 6 | 7 | 200 | 234 | shoots, 24 shots |
| Grand Elf | 3 | 9 | 5 | 3–5 | 15 | 7 | 7 | 225 | 331 | shoots twice, 24 shots |
| Pegasus | 4 | 9 | 8 | 5–9 | 30 | 8 | 5 | 250 | 518 | flies, double-wide, magic damper |
| Silver Pegasus | 4 | 9 | 10 | 5–9 | 30 | 12 | 5 | 275 | 532 | flies, double-wide, magic damper |
| Dendroid Guard | 5 | 9 | 12 | 10–14 | 55 | 3 | 3 | 350 | 517 | binds (6.5.4d) |
| Dendroid Soldier | 5 | 9 | 12 | 10–14 | 65 | 4 | 3 | 425 | 803 | binds (6.5.4d) |
| Unicorn | 6 | 15 | 14 | 18–22 | 90 | 7 | 2 | 850 | 1806 | double-wide, aura of magic resistance, blinding attack (6.5.4e) |
| War Unicorn | 6 | 15 | 14 | 18–22 | 110 | 9 | 2 | 950 | 2030 | double-wide, aura of magic resistance, blinding attack (6.5.4e) |
| Green Dragon | 7 | 18 | 18 | 40–50 | 180 | 10 | 1 | 2400 + 1 crystal | 4872 | flies, double-wide, immune to spells of level 1–3, breath (6.5.4f) |
| Gold Dragon | 7 | 27 | 27 | 40–50 | 250 | 16 | 1 | 4000 + 2 crystal | 8613 | flies, double-wide, immune to spells of level 1–4, breath (6.5.4f) |

- The Centaur gets `upgradesTo: CENTAUR_CAPTAIN`, and each basic creature its upgrade.
- Growth bonuses from the Miners' Guild and the Dendroid Saplings come with Rampart's town.

### Magic resistance (Dwarves, 6.5.4b)

- A Dwarf stack resists a hostile spell with a 20% chance, a Battle Dwarf stack 40%, rolled as the Resistance skill's chance is now: the same log line, the same "resisted" sign on the stack, each stack in an area spell rolling on its own (wiki Magic resistance; the engine's creature data).
- It is the creature's own, so it counts with no hero too: map monsters resist the player's spells.
- With a hero's Resistance the two add up (a Battle Dwarf under Expert Resistance: 60%), at most 100% (the engine sums them; the wiki doesn't say how they combine).

### Aura of magic resistance (Unicorns, 6.5.4b)

- A stack standing next to one of the side's Unicorns or War Unicorns (next to either of its two hexes) gets a 20% chance to resist hostile spells; not the Unicorn itself (wiki: "does not apply to the creature itself"). Several Unicorns next to a stack still give 20% (wiki: "does not stack with multiple units of Unicorns"; the engine takes the highest).
- Only the Unicorns' own side's stacks (the engine; the wiki says "nearby units"). A hypnotized Unicorn protects the side that controls it (the engine).
- With the stack's own resistance, the aura is a second roll: a Dwarf next to a Unicorn resists 1 − 0.8 × 0.8 = 36% (the engine; the wiki doesn't say).
- It follows where the stacks stand when the spell is cast.

### How it is built (6.5.4b)

- A creature's `magicResistance` in `monsters.json` (20 for the Dwarf, 40 for the Battle Dwarf) is added to its hero's Resistance as its stacks are made, at most 100: one roll, as the hero's Resistance is now.
- A creature's `magicResistanceAura` (20 for both Unicorns) is a second roll for each stack of the same side standing next to one of its hexes, worked out where the stacks stand as the spell is cast; the highest aura counts when several touch a stack. The side is the one the Unicorn fights for now, so a hypnotized Unicorn protects its new side.
- Both only against hostile spells, as Resistance now (`isResistible`): Bless, Dispel and the other spells on one's own side never fail.
- The creature popup shows no abilities yet, so it doesn't list the resistance (as with the Dragons' immunity).

### Magic damper (Pegasi, 6.5.4c)

- A hero facing an army that had Pegasi or Silver Pegasi at the start of the battle pays 2 more spell points for each spell, until the battle ends, even after the Pegasi die (wiki; the engine counts dead stacks too).
- 2 in all, however many Pegasus stacks (the engine takes the highest; the wiki: "2 extra spell points").
- Only the other side's hero: the Pegasi's own hero pays the normal cost (both sources).
- The battle's spell book shows and checks the raised cost: a hero with 5 points can't cast a 5-point spell against Pegasi ("not enough spell points", as now).
- A hypnotized Pegasus still raises the costs of the side it came with, not of its new side's enemy: the engine compares the stack's owner, which Hypnotize doesn't change (the wiki doesn't say).
- Outside battle the spell book shows the hero's usual costs.

### How it is built (6.5.4c)

- A creature's `magicDamper` in `monsters.json` (2 for both Pegasi) is copied onto its battle stacks, as `magicResistanceAura` is.
- A spell's cost in battle is its cost for the hero plus the highest `magicDamper` among the other side's stacks, by the side each stack came with (`side`, not who it fights for now), dead stacks included: a battle keeps its dead stacks with a count of 0, so "at the start of the battle" needs nothing more. A clone is the caster's own side, so it never counts.
- The battle module checks and saves that cost in the spell-cast fact, as it saves the cost now, so a reload spends the same points; the battle's spell book shows it on each spell and in "That spell costs …".

### Spell immunity (Dragons, 6.5.4a)

- Green Dragons can't be the target of spells of level 1–3, Gold Dragons of level 1–4, either side's spells, helpful ones too, as the Power of the Dragon Father's immunity works now (wiki Spell immunity and the creature texts "Immune to spell levels 1-3." / "1-4."; the engine's creature data).
- Area spells of those levels leave them out; Armageddon (level 4) hits Green Dragons, not Gold.

### Kings (Slayer, 6.5.4a)

- Both Dragons are kings of the first group: Slayer's +8 Attack reaches them from no skill up (wiki King and Slayer pages, the engine's creature data), where the Angels need Advanced.

### How it is built (6.5.4a)

- The creatures are entries in `monsters.json`, with the abilities the battle already reads (`flying`, `doubleWide`, `ranged`, `shootsTwice`); an ability that comes in a later part is added to the data with that part.
- A creature's `spellLevelImmunity` (3 for Green Dragons, 4 for Gold) is its stacks' immunity to spells of that level and below, the higher of it and an artifact's (the Power of the Dragon Father's 4), so targeting, Expert's all-stacks spells and Armageddon treat it as they treat the artifact's.
- The Dragons' `king: 1` is the first group, which Slayer already reaches from no skill.
- The demo map has Dwarves, Wood Elves, Unicorns, Pegasi and Green Dragons east of the first hero.

### Left for later (6.5.4a to 6.5.4c)

- The binding, blinding attack and breath: 6.5.4d to 6.5.4f.
- The player's Pegasi raising a computer hero's spell costs: computer heroes don't cast yet (5.8 later).
- Growth bonuses, recruiting: Rampart's town (6.5.5) and dwellings (6.5.6).
- The Orb of Vulnerability cancelling magic resistance (7.8, with the artifact).
- The player's stacks of Dwarves, or next to Unicorns, resisting a computer hero's spells: computer heroes don't cast yet (5.8 later). The Unicorns' blinding attack meeting magic resistance comes with it (6.5.4e).

## 6.5.4d The Dendroids' binding

Checked against the Heroes 3 wiki's raw page source (Dendroid Guard and Dendroid Soldier, Teleport, Cure, Dispel, Anti-Magic, `GENRLTXT.TXT`) and an open-source engine's creature and spell config (`creatures/rampart.json`, `spells/ability.json`, `spells/timed.json`) and its battle code (casting after an attack, when a binding breaks, a bound stack's movement).

### The rules

- **What binds**: a Dendroid Guards' or Dendroid Soldiers' hit, by their attack or their strike back (wiki: "Dendroids' attacks"; the engine casts the binding after every one of their strikes, a strike back too). A stack the hit kills isn't bound. Any stack they hit, their own side's too when they are berserk (wiki fan opinion; the engine binds whatever they hit).
- **What it does**: the bound stack can't move: no hex to walk or fly to (the engine gives it no movement). It can still attack a stack next to it from where it stands, shoot, wait and defend.
- **When it ends**: once the Dendroids that bound it are no longer next to it: they moved away, were killed or were teleported (wiki: "until the stack of Dendroids that entangled them moves or perishes"; the engine checks after every action and as the bound stack's turn starts). Coming back next to it doesn't bind it again; only a new hit does. Bound by two stacks of Dendroids, it stays bound while either is next to it (engine).
- **Spells**: Dispel takes it off (wiki, engine), and a bound stack with no other spell can be Dispelled. Teleport frees it (wiki), as the Dendroids are then no longer next to it. Cure doesn't (wiki, engine). Anti-Magic on the stack doesn't keep it from being bound (wiki); immunities don't either (the engine's binding ignores them). Anti-Magic cast on a stack already bound frees it, as it takes off every spell that isn't helpful (the engine; the wiki says nothing, agreed to follow the engine).
- **Combat log**: "Roots and vines bind the %s to the ground!" (`core.genrltxt.560`, wiki copy), with the stack's plural name, after the hit's damage line; written each time they bind, a stack already bound too (engine).
- Nothing else shows it: the battle has no creature window yet; the bound stack's turn shades no hex to move to.
- A bound shooter has the Dendroids next to it, which already keeps it from shooting; it shoots while bound only when its own berserk Dendroids bound it, and a bound computer stack always has the Dendroids to attack. Neither gets a test of its own.

### What we decided

- A creature's `binds: true` in `monsters.json`, on both Dendroids.
- A bound stack carries the binding as a spell with no rounds, harmful and removable, naming the stacks that bound it, so Dispel takes it off as it takes off the others; Teleport takes it off too.
- A bound computer stack attacks a stack next to it or else lets its turn pass, as a computer stack with nowhere to go does now.
- A binding is checked as each action ends (a walk, an attack, a shot, a spell, the moat) and as each turn ends, and dropped for good once broken.
- The demo map gets a stack of Dendroid Guards near the others of Rampart, so binding can be met and seen.

### Left for later (6.5.4d)

- The count box of a stack that is only bound shows the harmful spells' colour; the engine has a neutral picture for it, not checked against the game.

- Harpies (Dungeon) striking Dendroids and flying back: see `docs/notes/2026-12-06-dungeon-creatures.md`, 6.5.16b.
- A creature window in battle showing the binding: not built for any spell yet.

## 6.5.4e and 6.5.4f Rampart's attack abilities (planned)

Checked so far against the wiki and the engine; planned in full when it is next.

- **Blinding attack** (6.5.4e, Unicorns): after an attack or retaliation, a 20% chance to Blind the target for 3 rounds; dragons, undead and other creatures immune to Blind aren't blinded, and magic resistance can stop it (the engine). The wiki says Basic Blind (the target strikes back at 50%), the engine casts it at Expert (no retaliation): to be asked.
- **Breath** (6.5.4f, Green and Gold Dragons): planned in full below.

## 6.5.4e The Unicorns' blinding attack

Checked against the Heroes 3 wiki's raw page source (Unicorn and War Unicorn, Blind, Damage, Retaliation, Magic resistance, `GENRLTXT.TXT`), the game's manual as the wiki quotes it ("This attack has a 20% chance of blinding an opponent"), a web search, and an open-source engine's creature and spell config (`creatures/rampart.json`, `spells/timed.json`) and its battle code (spells cast after an attack, the caster's spell level, the duration of a creature's spell, magic resistance).

### The rules

- **When**: after a Unicorns' or War Unicorns' hit, a 20% chance to cast Blind on the stack they hit (wiki, manual, engine). A stack the hit kills isn't blinded (engine). Their strike back counts too: the engine casts after every strike, the wiki says "after attacking them".
- **How long**: 3 rounds (wiki: "for 3 rounds"; the engine gives a creature's spells a power of 3), unless the stack is attacked or Dispelled or Cured first, as the hero's Blind (4.8.7.1a).
- **Its strength**: the wiki gives Basic Blind (Unicorn page; Damage page: "Unicorns and War Unicorns cast Blind with basic proficiency, unless the battle takes place on Magic Plains"): the stack strikes back at 50% when attacked and woken. The engine casts it at Expert (spell level 3 in its data): no strike back at all. Agreed to follow the wiki: Basic.
- **The strike back to the Unicorns' own attack**: the engine casts the Blind right after the Unicorns' hit, before the stack strikes back; it then strikes back as a blind stack does (none at Expert, 50% at Basic) and stays blind, since striking back isn't being attacked. The wiki's Retaliation page: "can Blind on attack which prevents creatures from acting and decreases damage of their first retaliation by 50%". Agreed: the stack is blinded before it strikes back, strikes back at 50% and stays blind.
- **Who can't be blinded**: whoever the hero's Blind can't reach: the undead and creatures immune to mind spells, Dragons' level immunity (Blind is level 2), the Pendant of Second Sight; no roll is made then (engine: it checks the spell can be cast before rolling).
- **Resistance**: the target's magic resistance (the Dwarves', the hero's Resistance skill, a Unicorn aura next to it) can resist it, as a hostile spell (engine: a creature's spell is resisted as a hero's). The wiki says nothing. Neither source gives a combat log line for it, so a resisted blinding leaves no line (our choice).
- **Combat log**: "The %s cannot see!" (`core.genrltxt.556`, the Blind spell's line, wiki copy), with the stack's plural name, after the hit's damage line (engine).
- Magic Plains and the Fiery Fields don't exist yet (battlefield terrain later).

### What we decided

- A creature's `spellAfterAttack` in `monsters.json`: `{ spell: "BLIND", chance: 20, rounds: 3, skill: 1 }` (Basic), on both Unicorns, so the next creature that casts a spell after its hit (Medusas' Stone Gaze, Scorpicores' Paralyze, ...) is only data if its spell is a lasting one. The spell's effects are its data's at that skill, for that many rounds.
- The roll is planned with the strikes, as the damage rolls are, and saved with the attack (`castsSpell` on the strike), so a reload shows the same battle. The stack's strike back is worked out with the spell already on it.
- The demo map's Unicorns already stand east of the first hero; no change.

### Left for later (6.5.4e)

- Magic Plains (expert) and Fiery Fields, with battlefield terrain.
- A creature window listing the ability.

## 6.5.4f The Dragons' breath

Checked against the Heroes 3 wiki's raw page source (Breath attack, Green Dragon and Gold Dragon, Blind, `GENRLTXT.TXT`), a web search (nothing more on luck or the log), and an open-source engine's creature config (`creatures/rampart.json`) and its battle code (which hexes an attack reaches, the secondary targets' damage, luck and log).

### The rules

- **What it hits**: a Green or Gold Dragons' melee hit also hits the stack on the hex behind the struck hex, in the direction of the attack: from the Dragons' hex the attack is made from, through the struck hex, one hex further (wiki: "also attacks the hex behind, in the direction of the attack"; the engine steps twice in that direction).
- **Friend or foe**: whatever living stack stands there, the Dragons' own side's too (wiki: "will also damage the hero's own troops if they are standing directly behind the attacked hex"; the engine's breath reaches friendly hexes). Nothing when the hex is empty, off the battlefield or holds only a corpse.
- **A double-wide target isn't hit twice**: struck along its length, the hex behind is its own other half and nothing further burns (wiki: "Creatures that are two hexes wide do not suffer double damage"; the engine never hits the struck stack again). A double-wide stack behind is hit once.
- **Its strike back breathes too** (the engine runs the same attack for a strike back; the Green and Gold Dragon page's advice of making them hit their own troops by retaliation).
- **Even when the hit kills the target** the hex behind is burnt (the engine works out both targets before the hit).
- **Damage**: worked out on its own for the stack behind: its own damage roll, against its Defense and its spells (wiki: "Damage for each attacked stack is calculated separately"; the engine rolls each target). The stack behind doesn't strike back.
- **Luck**: a lucky strike doubles only the target's damage, not the breath's (the engine, which says so of the original game and offers the other as an option). The wiki says nothing; agreed to follow the engine.
- **What being hit does to the stack behind**: it is woken from Blind (or Stone Gaze, Paralyze later) as any damage wakes it (the engine takes those spells off on any loss of health; wiki Blind: until attacked). Its Fire Shield doesn't burn the Dragons, which never struck it (the engine's Fire Shield answers only a stack that could strike it from where it stands).
- **Combat log**: one line for the attack's whole damage, "The Green Dragons do 450 damage." (`core.genrltxt.377`), then, when the breath hit a stack, the deaths of both counted together as creatures: "12 creatures perish." / "One creature perishes." (`core.genrltxt.379`, `378`, with `42`/`43` "creature(s)"), as an area spell's line now. Without a stack behind, the line names the target as now. The texts are the wiki's copy; how they combine is the engine's only.

### The Dragons above or below a target

- A double-wide Dragon right above or below a target can touch it with both its hexes. The wiki: the hex behind is on the side the Dragons came from, or by the army's facing when they came straight down. The engine: the Dragons' front hex.
- Agreed: the hex the attack is made from is the one the sword cursor shows (`fromHex`, as now), and the breath goes on through the target from there. It agrees with the wiki when the Dragons come from the left of an attacker's army, and with the engine when they stand still; it differs from the wiki for Dragons coming from the right.
- A strike back has no cursor: the Dragons breathe from their front hex when both touch the attacker (the engine).
- A double-wide target touched by one Dragon hex at both its halves (the Dragon right above its middle): the struck hex is its back half (the engine prefers it; the wiki doesn't say).

### What we decided

- A creature's `breath: true` in `monsters.json`, on both Dragons.
- The breath's hit is saved with the strike it comes from (`breath: { defenderId, damage }` on the strike), so a reload shows the same battle.

### How it is built

- `getHexBeyond(from, through)` in `battlefield.js` gives the hex on the other side of `through`, seen from `from`.
- `battle-breath.js` finds the stack beyond: from the hex the attack is made from, or the striking-back stack's front hex that touches the attacker, through the struck stack's hex next to it (its back half when both touch).
- The strike sequence rolls the breath's damage right after the strike's, without luck, and keeps the stack beyond as it is hurt, so a second breath in the same attack (two breathing stacks fighting) counts what the first did.
- The combat log puts both hits in one line, as an area spell's.

### Left for later (6.5.4f)

- The computer weighing the breath when it picks a target (smarter combat AI, 5.7b); its Dragons breathe already.
- The other breathing creatures (Red and Black Dragons, Firebirds and Phoenixes) with their factions: data only.
- The hover's damage estimate shows only the target's, as now.
- A creature window listing the ability.

## 6.5.5 Rampart's town

The second of Rampart's three parts, in two:

- **6.5.5a Rampart's town and its buildings**: the town type in `towns.json` (its buildings, Hall, where the picture places each building, Mage Guild to level 5 with Rampart's spell odds, moat and arrow towers), so a Rampart town can be built up and its creatures recruited; and the two buildings no town has yet: the Mystic Pond and the Treasury. Drawn with the plain backdrop and plain building blocks a type without art gets (6.5.2).
- **6.5.5b Rampart's town picture**: its backdrop, its buildings' art and its Mage Guild room.

Checked against the Heroes 3 wiki's raw page source (Rampart, the `RampartBuildingsDwellings` template, Mystic Pond, Fountain of Fortune, Treasury, Miners' Guild, Dendroid Saplings, Moat, Arrow tower, Mage Guild and its Spell probability table, `Translation_Data/BldgSpec.txt`, `Walls.txt` and `GENRLTXT.TXT`), the reference engine's Rampart town data, moat data, new-week income code and town screen code, and web search results quoting other fan sites (the fan sites themselves can't be fetched from here).

### The buildings

The buildings every town has keep their data (`buildings.json`). Rampart has no Shipyard (both sources).

| Building | Cost | Requires | Gives |
|---|---|---|---|
| Centaur Stables | 5 wood, 500 gold | Fort | Centaurs |
| Upg. Centaur Stables | 5 wood, 1000 gold | Centaur Stables | Centaur Captains |
| Dwarf Cottage | 5 wood, 1000 gold | Centaur Stables | Dwarves |
| Upg. Dwarf Cottage | 5 wood, 1000 gold | Dwarf Cottage | Battle Dwarves |
| Homestead | 10 wood, 1500 gold | Centaur Stables | Wood Elves |
| Upg. Homestead | 10 wood, 1500 gold | Homestead | Grand Elves |
| Enchanted Spring | 10 crystal, 2000 gold | Homestead | Pegasi |
| Upg. Enchanted Spring | 5 crystal, 2000 gold | Enchanted Spring | Silver Pegasi |
| Dendroid Arches | 2500 gold | Homestead | Dendroid Guards |
| Upg. Dendroid Arches | 1500 gold | Dendroid Arches | Dendroid Soldiers |
| Unicorn Glade | 5 wood, 5 ore, 10 gems, 4000 gold | Enchanted Spring, Dendroid Arches | Unicorns |
| Upg. Unicorn Glade | 5 gems, 3000 gold | Unicorn Glade | War Unicorns |
| Dragon Cliffs | 30 ore, 20 crystal, 10000 gold | Unicorn Glade, Mage Guild Level 2 | Green Dragons |
| Upg. Dragon Cliffs | 30 ore, 20 crystal, 20000 gold | Dragon Cliffs, Mage Guild Level 3 | Gold Dragons |
| Miners' Guild | 1000 gold | Dwarf Cottage | +4 Dwarves a week (horde) |
| Dendroid Saplings | 2000 gold | Dendroid Arches | +2 Dendroids a week (horde) |
| Mystic Pond | 2 of each resource but gold, 2000 gold | — | 1–4 of a rare resource each week |
| Fountain of Fortune | 10 crystal, 1500 gold | Mystic Pond (upgrades it) | +2 luck for the town's defenders |
| Treasury | 5 wood, 10 ore, 5000 gold | Miners' Guild | 10% interest on gold each week |

- Costs: the wiki (its dwelling template and building pages; the totals on its Rampart page add up to them) and web search results quoting two other fan wikis. They differ on two: one search result gives the Centaur Stables 10 wood, and one gives the Upg. Dwarf Cottage 1500 gold; we take the wiki's, which the other results share. The upgraded Unicorn Glade's and the special buildings' costs are in the wiki only.
- Requirements: the engine's town data, and the web search results for the dwellings (the wiki's dwelling template has none). The special buildings' requirements are on their wiki pages too, and agree.
- Hall, five rows (the engine's town data): Village Hall to Capitol, Fort to Castle, Tavern, Blacksmith; Marketplace and Resource Silo, Mage Guild 1–5, Mystic Pond and Fountain of Fortune; Treasury, Dendroid Saplings, Miners' Guild; dwellings 1–4; dwellings 5–7.
- Structures for the arrow towers: the Mystic Pond and the Treasury are, the Fountain of Fortune, Miners' Guild and Dendroid Saplings aren't (wiki Arrow tower; our rule already says a building that upgrades another isn't, and the horde buildings say `structure: false` as the Griffin Bastion does).
- Where the picture places each building is ours, as the Castle's is; the engine's positions are the starting point. The art comes in 6.5.5b.
- The Resource Silo's crystal (6.2, which brings the Silo) waits for that feature; the Blacksmith sells the First Aid Tent (5.11.6).

### Mage Guild

- Up to level 5 (both sources).
- The spells' weights per slot are the wiki's Spell Slot Probabilities table, Rampart's column; each level adds up to 100. Never: Bloodlust, Curse, Death Ripple, Animate Dead, Armageddon, Summon Air Elemental, Summon Fire Elemental, Sacrifice (the table's zeros, and the wiki's Rampart page lists the same). The weights are in the wiki only (the engine reads them from the game's files, which aren't online).
- Level 5 offers the Earth and Water Elementals and Magic Mirror, which can't be cast yet (5.8), as Castle's guild offers Resurrection now.
- The Mage Guild room stays the Castle's until 6.5.5b.

### Walls

- The moat: brambles, 70 damage, Defense -3, the Castle's hexes and rules (wiki Moat; the engine's Rampart moat has the Castle's damage, Defense loss and hexes). Its name in the game's text is "Moat", as the Castle's (`Walls.txt`).
- The arrow towers as the Castle's (wiki Arrow tower: the same for every town). The Keep is called "Main Building" in Rampart's walls text (`Walls.txt`; one source, as the engine has no texts); we use that name (agreed).

### The Mystic Pond

- At the start of each week, each Rampart town with a Mystic Pond gives its owner 1–4 of one of mercury, sulfur, crystal or gems, picked at random each week (wiki: "Produces 1–4 Mercury, Sulfur, Crystal, or Gems on the first day of every week"; the engine rolls the resource, then 1–4, at the new week and adds it to the owner's income).
- A pond built during a week gives nothing until the next week starts. A neutral town's pond gives nothing (the engine pays only players' towns).
- It keeps producing once the Fountain of Fortune is built over it (the engine checks the pond is built, which it still is).
- Clicking the pond (or the Fountain) on the town picture shows its description and what it made: "The pond produced 3 Gems this week." (`core.genrltxt.678`, "The pond produced %d %s this week."), or "The pond has not produced anything yet." (`core.genrltxt.677`) before its first week (the engine's town screen; the texts from the wiki's `GENRLTXT.TXT`). With the Fountain, the Fountain's description comes first, then the pond's (the engine). Descriptions from `BldgSpec.txt`: "The Mystic Pond produces a small random number of resources each week." and "The Fountain of Fortune increases the luck of the garrison hero by +2 when defending against a siege."

### The Treasury

- At the start of each week, each Treasury gives its owner 10% of the gold they had at the end of the last day, rounded down; two Treasuries give 20% (wiki: "extra gold equal to 10% of the player's total gold they had on the seventh day of the last week", "cumulative"; the engine adds gold / 10 per Treasury before the day's income).
- Counted before the new day's income is added (both sources).

### The Fountain of Fortune

- +2 luck for the town's defenders: data only (`defenderBonuses`, 6.5.3). The wiki says "the hero defending the town"; a garrison without a hero gets it too, as decided for every defenders' bonus in 6.5.3.

### What we decided

- A Rampart town in the demo map: the neutral town south-east of the first hero (`town-2`) becomes a Rampart, so it can be taken and built up (agreed).
- The Mystic Pond's data says what it makes (`weeklyResources`, with the map objects' `anyOf` and `amount`); the Treasury's says its interest (`weeklyInterest: { "GOLD_PILE": 10 }`). Another town's building of the same kind is then data.
- The pond's roll is saved as a fact at the week's start, so a reload gives the same resources and the same message.

### How it is built (6.5.5a)

- Rampart is an entry in `towns.json`; its dwellings, hordes, Fountain and Mage Guild levels use what the town code already reads. Its spells' weights are `mageGuildChances.RAMPART` in `spells.json`.
- A building's `weeklyResources` (the map objects' `anyOf` and `amount`) is rolled for each owned town as the week starts, by the `town-weekly-resources` module, and saved as `fact.town.resources.produced` (the town, its owner, the resources). The kingdoms slice adds them to the owner, the towns slice keeps them for the pond's message until the next week starts.
- A building's `weeklyInterest` (`{ "GOLD_PILE": 10 }`, in percent) is paid by the kingdoms slice as the new week's first day comes, on the resources the player held, before the day's income; rounded down for each building.
- Clicking a building with weekly resources, or one built over it, opens the town's message with the descriptions (a building's `description`) of the building and those under it, then what the pond made.

### Left for later (6.5.5a)

- The computer weighing the Mystic Pond and the Treasury when it picks what to build (8.4): until then it sees them as buildings with no income.
- The Resource Silo's crystal (6.2), the Grail's Spirit Guardian (7.11).
- Rampart's heroes, hero classes and map dwellings: 6.5.6.

## 6.5.5b Rampart's town picture

Stand-ins drawn in SVG, as the Castle's are, laid out after the game's Rampart: its backdrop, each of its buildings' art at the places 6.5.5a gave them, the village houses that come with the hall, and the view from its Mage Guild's window.

Checked against the Heroes 3 wiki's raw page source (Rampart: its gallery's town background and building renders) and the reference engine's Rampart and Castle town data (the backdrop, the structures and their places, the Mage Guild room, window and scroll places) and its Mage Guild screen code. A web search found nothing more on the town screen.

### What the game shows

- **The backdrop**: a wide green meadow in a valley, forested hills on both sides, mist over the far end of the valley, a few rocks in the grass on the left and on the right (the wiki's town background, 800 x 374, the size of ours). No houses in it, unlike the Castle's.
- **The buildings**: timber and thatch, with stone at the base of the bigger ones (the wiki's renders): the castle a stone keep with timber upper floors, the halls and the Tavern thatched timber houses, the Marketplace tents and stalls, the Resource Silo a wooden cart, the Homestead an elven house with stone chimneys. The Mage Guild is a pagoda standing in a lake, one storey per level (the wiki's render; the engine gives each level its own picture at a place a little higher and further left, 454,200 to 384,104, as our data already has). The other buildings have no render on the wiki; they are drawn after their names (the Dragon Cliffs a rock face, the Unicorn Glade a glade, the Enchanted Spring a spring, the Dendroid Arches trees bent into arches, the Mystic Pond a pond, the Fountain of Fortune a fountain in it).
- **The village houses**: Rampart's houses aren't in the backdrop; small thatched houses are added as the hall grows: a group with the Town Hall (at 293,235), more with the City Hall (295,191) and with the Capitol (260,171) (the engine's town data; the wiki's "Houses" render). They can't be clicked or hovered (the engine gives them no outline or area). The Castle has none: its houses are in its backdrop.
- **The Mage Guild room is the same for every town** (the engine: one room picture, `guildBackground`, for all, and the same scroll places for all): only the window's view of the land outside is the town's own, at the same place (332,76). So Rampart's Mage Guild is the Castle's room with Rampart's view through the window. What that view shows isn't online; ours is a small copy of Rampart's backdrop, the misty valley between its forested hills, so the window shows the land the player saw on the town screen (agreed).

### What we decided

- The backdrop is named "Rampart's misty valley" for the player who can't see it, as the Castle's is "The Castle by the sea" (our wording, agreed).
- The houses come in this part (agreed). They are part of the town type's art, drawn with the hall level that brings them and kept with every hall above it (our reading of the engine's data: each group stays once built).
- The Mage Guild window's view is named too ("View of Rampart's valley", "View of the Castle's land"); a type without art gets a plain sky and grass view.

### How it is built

- `rampart-town-art.js` next to `castle-town-art.js`, the SVG shapes both use in `town-art-shapes.js`. `town-art.js` gives each town type its backdrop, buildings, `houses` (each group's place, its drawing and the halls it stands with, `hallsShowingThem`, drawn behind the buildings and not clickable) and `guildWindow` (its view's name and drawing).
- The Mage Guild's update carries the town's type, and the view draws that type's window.

### Left for later (6.5.5b)

- Animation (10.3): the engine has an animated detail on Rampart's picture (`extraAnimation`, 327,236), as the Castle's waterfall; not drawn.
- The Grail's building (7.11), as for the Castle.

## 6.5.6 Rampart's heroes and map dwellings

Rampart's two hero classes, its sixteen heroes, and its seven creature dwellings on the adventure map. One PR: both halves are mostly data.

Checked against the Heroes 3 wiki's raw page source (Ranger, Druid, Hero class, and each hero's page), the game's hero class and hero tables (`HCTRAITS.TXT` and `HOTRAITS.TXT`, an English copy of the original files on GitHub), the reference engine's hero class, hero and dwelling configs, and the game's object table (homm3tools' copy) for the dwellings' footprints.

### The hero classes

| | Ranger | Druid |
|---|---|---|
| Kind | Might | Magic |
| Attack / Defense / Power / Knowledge at the start | 1 / 3 / 1 / 1 | 0 / 2 / 1 / 2 |
| A level up to 9 (Attack / Defense / Power / Knowledge, %) | 35 / 45 / 10 / 10 | 10 / 20 / 35 / 35 |
| From level 10 | 30 / 30 / 20 / 20 | 20 / 20 / 30 / 30 |

- Secondary skill weights (Ranger / Druid): Pathfinding 7 / 5, Archery 8 / 5, Logistics 5 / 5, Scouting 7 / 2, Diplomacy 4 / 4, Navigation 3 / 2, Leadership 6 / 2, Wisdom 3 / 8, Mysticism 3 / 6, Luck 6 / 9, Ballistics 4 / 4, Eagle Eye 2 / 7, Necromancy 0 / 0, Estates 2 / 3, Fire Magic 0 / 1, Air Magic 1 / 2, Water Magic 3 / 4, Earth Magic 3 / 4, Scholar 1 / 8, Tactics 5 / 1, Artillery 6 / 1, Learning 4 / 4, Offense 5 / 1, Armorer 8 / 3, Intelligence 2 / 7, Sorcery 2 / 6, Resistance 9 / 1, First Aid 3 / 7. The wiki and the game's table agree on every number (the wiki's Interference is Horn of the Abyss's and is left out).
- The Druid is a magic class, so Wisdom and the magic schools are offered on level-up as for magic heroes already (every 3 levels).
- The tavern's odds for each class differ by the town the tavern is in (the game's class table, out of 100). For the Knight, Cleric, Ranger and Druid they are 6 in a Castle and in a Rampart alike, so nothing changes yet; they matter once Tower, Inferno and the rest have heroes.

### The heroes

| Hero | Class | Skills | Spell | Starting army |
|---|---|---|---|---|
| Mephala | Ranger | Basic Leadership, Basic Armorer | – | Centaurs 12–24, Dwarves 3–5, Wood Elves 3–6 |
| Ufretin | Ranger | Basic Luck, Basic Resistance  | – | Dwarves 3–5, Dwarves 3–5, Dwarves 3–5 |
| Jenova | Ranger | Advanced Archery | – | Centaurs, Dwarves, Wood Elves |
| Ryland | Ranger | Basic Leadership, Basic Diplomacy | – | Centaurs, Dwarves, Wood Elves |
| Thorgrim | Ranger | Advanced Resistance | – | Centaurs, Dwarves, Wood Elves |
| Ivor | Ranger | Basic Archery, Basic Offense | – | Centaurs 12–24, Wood Elves 3–6, Wood Elves 3–6 |
| Clancy | Ranger | Basic Resistance, Basic Pathfinding | – | Centaurs, Dwarves, Wood Elves |
| Kyrre | Ranger | Basic Logistics, Basic Archery | – | Centaurs, Dwarves, Wood Elves |
| Coronius | Druid | Basic Wisdom, Basic Scholar | Slayer | Centaurs, Dwarves, Wood Elves |
| Uland | Druid | Advanced Wisdom, Basic Ballistics | Cure | Centaurs, Dwarves, Wood Elves |
| Elleshar | Druid | Basic Wisdom, Basic Intelligence | Curse | Centaurs, Dwarves, Wood Elves |
| Gem | Druid | Basic Wisdom, Basic First Aid  | Summon Boat | Centaurs 12–24, First Aid Tent, Wood Elves 3–6 |
| Malcom | Druid | Basic Wisdom, Basic Eagle Eye | Magic Arrow | Centaurs, Dwarves, Wood Elves |
| Melodia | Druid | Basic Wisdom, Basic Luck | Fortune | Centaurs, Dwarves, Wood Elves |
| Alagar | Druid | Basic Wisdom, Basic Sorcery | Ice Bolt | Centaurs, Dwarves, Wood Elves |
| Aeris | Druid | Basic Wisdom, Basic Scouting | Protection from Air | Centaurs, Dwarves, Wood Elves |

- Skills and spells: each hero's wiki page and the reference engine's hero config agree, except the order of two heroes' skills: the wiki lists Ufretin's Resistance before Luck and Gem's First Aid before Wisdom, the engine the other way round.
- Starting army: the game's hero table (Centaurs 12–24, Dwarves 3–5, Wood Elves 3–6 unless the table says otherwise), and the wiki's Shadow of Death numbers on each hero's page agree. Horn of the Abyss's (Dwarves 5–7, Wood Elves 2–4) are left out.
- **The starting army belongs to the hero, not the class.** The game's table gives each hero their own three stacks: Ufretin three of Dwarves, Ivor two of Wood Elves, Gem a First Aid Tent in the second, and among the Knights Valeska three of Archers 4–7 (Orrin's, Tyris's and the rest's are the class's). We kept one army per class (`startingArmy` in `hero-classes.json`); it moves to each hero, the class's staying as the default for a hero without one.
- Gelu, a Ranger of the campaigns, isn't offered in taverns; left out.
- Every Druid starts with a spell book holding their spell (the wiki: magic heroes start with one; a hero's `spellBook` and `spells` in `heroes.json`, which the hero's details already read by name). Summon Boat can't be cast until water and boats (7.10); it shows in the book.

### The map dwellings

Growth and price are the creature's; levels 5–7 are guarded by three weeks of their creature, level 1 is free (the rules of 7.4, which read the creature's level and the dwelling's `guards`).

| Dwelling | Creature | Guards | Footprint (bottom row last) |
|---|---|---|---|
| Centaur Stables | Centaur | – | `#E` |
| Dwarf Cottage | Dwarf | – | `E#` |
| Homestead | Wood Elf | – | `E#` |
| Enchanted Spring | Pegasus | – | `#E` |
| Dendroid Arches | Dendroid Guard | 9 | `#E` |
| Unicorn Glade | Unicorn | 6 | `#E` |
| Dragon Cliffs | Green Dragon | 3 | `#E` |

- Footprints from the game's object table (homm3tools' copy), decoded as the Castle's were (the Guardhouse came out `#.` over `#E` and the Archers' Tower `E#`, as we have them). The Unicorn Glade has a second, larger picture (`##` over `#E#`) that random maps never place; we take the usual one.
- Names: the game's object names, as on the wiki's Rampart page and the engine's dwelling config.
- A footprint other than `#E` is a table in the dwelling's code (`GUARDHOUSE`, `ARCHERS_TOWER`); it moves to `footprint` in `dwellings.json`, as bonus objects have it, so the Dwarf Cottage and Homestead are data.

### Castle's missing heroes (agreed to come in this part)

- Tyris, a Knight: Basic Leadership, Basic Tactics.
- The Cleric, a magic class: Attack / Defense / Power / Knowledge 1 / 0 / 2 / 2 at the start; a level up to 9 20 / 15 / 30 / 35 %, from level 10 20 / 20 / 30 / 30; skill weights Pathfinding 2, Archery 3, Logistics 4, Scouting 3, Diplomacy 7, Navigation 5, Leadership 2, Wisdom 7, Mysticism 4, Luck 5, Ballistics 4, Eagle Eye 6, Necromancy 0, Estates 3, Fire Magic 2, Air Magic 4, Water Magic 4, Earth Magic 3, Scholar 6, Tactics 2, Artillery 2, Learning 4, Offense 4, Armorer 3, Intelligence 6, Sorcery 5, Resistance 2, First Aid 10 (the wiki and the game's class table agree).
- The eight Clerics (wiki pages and the engine's hero config agree): Rion (Basic Wisdom, Basic First Aid; Stone Skin), Adela (Basic Wisdom, Basic Diplomacy; Bless), Cuthbert (Basic Wisdom, Basic Estates; Weakness), Adelaide (Advanced Wisdom; Frost Ring), Ingham (Basic Wisdom, Basic Mysticism; Curse), Sanya (Basic Wisdom, Basic Eagle Eye; Dispel), Loynis (Basic Wisdom, Basic Learning; Prayer), Caitlin (Basic Wisdom, Basic Intelligence; Cure).
- Their armies are the Knights' (Pikemen 10–20, Archers 4–7, Griffins 2–3), except in the game's table Rion's second stack is a First Aid Tent; among the Knights Edric's is Pikemen, Griffins 2–3, Griffins 2–3 and Christian's second stack is a Ballista.

### What we decided

- The Clerics and Tyris come with this part, as data (agreed).
- Ufretin's and Gem's skills in the wiki's order: Resistance then Luck, First Aid then Wisdom (our pick where the two sources differ).
- The demo map gets the Centaur Stables, the Dwarf Cottage and the Dendroid Arches near Elfwind; no Rampart hero, as the tavern offers them (agreed).
- A war machine in a starting army is in the data (`warMachine` in place of `creature`) and left out until war machines (5.11).

### How it is built

- `hero-classes.json` has the Cleric, Ranger and Druid; `heroes.json` the Clerics, Tyris, the Rangers and the Druids, a Druid's or Cleric's spell as `spellBook` and `spells`.
- A hero's `startingArmy` in `heroes.json` takes the place of the class's. A stack with `warMachine` in place of `creature` keeps its place in the roll (the second stack on 88 or less, the third on 25 or less) and is left out of the army. A hero taking a hired one's place, or back after retreating, brings one creature of the first creature stack of their own starting army.
- A dwelling's `footprint` in `dwellings.json` (offsets from the entrance, as the bonus objects' are); without one it blocks the tile left of the entrance.
- The demo map has the Centaur Stables, the Dwarf Cottage and the Dendroid Arches south of Elfwind.

### Left for later (6.5.6)

- Specialties and portraits (4.4), war machines in a starting army (5.11: Gem's First Aid Tent until then is left out, her Wood Elves still coming on the third stack's roll).
- The tavern's class odds by town, and never offering two heroes of one class at once (the engine's rule, not on the wiki): with the next faction's heroes.

## 6.5.7 Tower's creatures

The first of Tower's three parts. Like Rampart's creatures, too large for one PR with every ability, so in four:

- **6.5.7a The creatures**: the fourteen creatures, with the abilities the battle already reads (flying, shooting, shots, double-wide, no melee penalty) and four small rules that are new: the Giants' and Titans' immunity to mind spells, Giants and Titans as kings for Slayer, the Nagas' attacks that get no retaliation, and the Magi's shots that the walls don't halve.
- **6.5.7b Golems and Gargoyles**: the Golems' spell damage reduction, and what being non-living means (below).
- **6.5.7c Magic channeler**: the Magi lower their own hero's spell costs by 2.
- **6.5.7d The Master Genies' spells**: a random helpful spell on a stack of their side, three times a battle.

Hate (Genies and Efreet, Titans and Black Dragons, and the Angels and Devils already in the data) does nothing until a hated creature exists: it comes with Inferno's creatures, the first faction to have one, and Dungeon's Black Dragons add the Titans' to it.

Until its part, a creature fights without that ability. The demo map gets a few stacks of Tower's creatures as map monsters, as it got Rampart's. Recruiting them comes with Tower's town and its map dwellings.

### The creatures (6.5.7a)

Checked against the Heroes 3 wiki's raw page source (each creature's `Template:Creature/<name>`, the creature pages and `Translation_Data/CRTRAITS.TXT` for names, plurals and ability texts) and the reference engine's Tower creature data (levels, upgrades, double-wide, shots and abilities). The engine's data holds no stats, so attack, defense, damage, health, speed, growth, cost and AI value are checked against the wiki only, as the Castle's and Rampart's were. Where the wiki gives a Horn of the Abyss value beside the original's, the original's is used (the Nagas' AI value: 2016, not 1814).

| Creature | Tier | Att | Def | Damage | HP | Speed | Growth | Cost | AI value | Abilities |
|---|---|---|---|---|---|---|---|---|---|---|
| Gremlin | 1 | 3 | 3 | 1–2 | 4 | 4 | 16 | 30 | 44 | |
| Master Gremlin | 1 | 4 | 4 | 1–2 | 4 | 5 | 16 | 40 | 66 | shoots, 8 shots |
| Stone Gargoyle | 2 | 6 | 6 | 2–3 | 16 | 6 | 9 | 130 | 165 | flies, non-living (6.5.7b) |
| Obsidian Gargoyle | 2 | 7 | 7 | 2–3 | 16 | 9 | 9 | 160 | 201 | flies, non-living (6.5.7b) |
| Stone Golem | 3 | 7 | 10 | 4–5 | 30 | 3 | 6 | 150 | 260 | non-living, spell damage −50% (6.5.7b) |
| Iron Golem | 3 | 9 | 10 | 4–5 | 35 | 5 | 6 | 200 | 412 | non-living, spell damage −75% (6.5.7b) |
| Mage | 4 | 11 | 8 | 7–9 | 25 | 5 | 4 | 350 | 570 | shoots, 24 shots, no melee penalty, no wall penalty, hero's spells cost 2 less (6.5.7c) |
| Arch Mage | 4 | 12 | 9 | 7–9 | 30 | 7 | 4 | 450 | 680 | as the Mage |
| Genie | 5 | 12 | 12 | 13–16 | 40 | 7 | 3 | 550 | 884 | flies, hates Efreet (later) |
| Master Genie | 5 | 12 | 12 | 13–16 | 40 | 11 | 3 | 600 | 942 | flies, hates Efreet (later), casts helpful spells (6.5.7d) |
| Naga | 6 | 16 | 13 | 20–20 | 110 | 5 | 2 | 1100 | 2016 | double-wide, no enemy retaliation |
| Naga Queen | 6 | 16 | 13 | 30–30 | 110 | 7 | 2 | 1600 | 2840 | double-wide, no enemy retaliation |
| Giant | 7 | 19 | 16 | 40–60 | 150 | 7 | 1 | 2000 + 1 gem | 3718 | immune to mind spells, king of the third group |
| Titan | 7 | 24 | 24 | 40–60 | 300 | 11 | 1 | 5000 + 2 gems | 7500 | shoots, 24 shots, no melee penalty, immune to mind spells, king of the third group, hates Black Dragons (later) |

- Each basic creature gets `upgradesTo` its upgrade.
- The Sculptor's Wings' +4 Gargoyles a week comes with Tower's town.

### Immunity to mind spells (Giants and Titans, 6.5.7a)

- Giants and Titans can't be the target of mind spells (Berserk, Blind, Forgetfulness, Frenzy, Hypnotize, Mirth, Sorrow), either side's, helpful ones too (wiki Mind spell page and the creature texts "Mind spell immunity"; the engine's creature data). That is how the undead and an artifact's immunity to mind spells work now, so a Giant is treated as a Skeleton is: the cursor is blocked over it, a click cancels the spell, and Expert's all-stacks Mirth or Sorrow leaves it out.
- The Unicorns' blinding attack is a mind spell: it doesn't blind a Giant or a Titan (the blinding attack already checks the target's immunities, 6.5.4e).

### Kings of the third group (Giants and Titans, 6.5.7a)

- Slayer's +8 Attack reaches them only at Expert (wiki Slayer page: Expert "also affects Giants"; the engine's creature data `KING_3`). Slayer already reaches the third group at Expert.

### No enemy retaliation (Nagas, 6.5.7a)

- A stack the Nagas or Naga Queens attack doesn't strike back (wiki "No enemy retaliation", both creature texts; the engine's `BLOCKS_RETALIATION`, which skips the defender's retaliation when the attacker has it). Its retaliation isn't used up: it can still strike back at the next stack that attacks it this round (the engine never counts a retaliation that didn't happen).
- The Nagas themselves strike back as any stack does.
- A Fire Shield on the stack they attack still burns them: the burn isn't a retaliation (the wiki's Fire Shield page; it comes with any melee hit now).

### No wall penalty (Magi, 6.5.7a)

- In a siege, a Mage's or Arch Mage's shot at a stack behind the walls does full damage (wiki Obstacle penalty page, both creature templates "No barrier penalty"; the engine's `NO_WALL_PENALTY` on both). The RoE manual names only the Arch Magi; the creature data of both sources gives it to both, so both have it.
- A shot from far away is still halved by the distance penalty (both sources: the wall penalty is the only one they lose).

### How it is built (6.5.7a)

- The creatures are entries in `monsters.json`, with the abilities the battle already reads (`flying`, `doubleWide`, `ranged`, `noMeleePenalty`, `shots`); an ability that comes in a later part is added to the data with that part.
- `immuneToMindSpells` in a creature's abilities makes its stacks immune to mind spells, as the undead and the artifact's immunity are.
- The Giants' and Titans' `king: 3`.
- `noRetaliation` in the attacker's abilities: the attacked stack doesn't strike back.
- `noWallPenalty` in a shooter's abilities: its shots aren't halved by the walls.
- The demo map has Master Gremlins, Stone Gargoyles, Stone Golems, Magi, Nagas and Giants east of the first hero, beyond Rampart's.

### Non-living (Golems and Gargoyles, 6.5.7b)

Checked against the wiki's Non-living, Undead vs Unliving, Spell damage reduction, Sacrifice, Resurrection, Death Ripple and Fire Shield pages and the engine's creature data (`NON_LIVING` on the Golems, `GARGOYLE` on the Gargoyles, `SPELL_DAMAGE_REDUCTION` 50 and 75) and spell data (Sacrifice's and Resurrection's targets leave out `NON_LIVING` and `GARGOYLE`; the mind spells leave out `NON_LIVING`; neutral morale is for `NON_LIVING`, war machines and the undead, not `GARGOYLE`; Death Ripple leaves out only the undead and war machines; Cure leaves out no one).

- Golems take 50% (Stone) or 75% (Iron) less damage from spells: every damage spell, Armageddon, Death Ripple, Chain Lightning's jump and the Titan's Lightning Bolt included, and a Fire Shield's burn when a Golem strikes a shielded stack (wiki; the engine applies it to every spell, none being marked as non-magical, and its Fire Shield test has a Golem taking less burn). The Tower's land mines too, once siege land mines exist.
- Rounding: the damage after a Protection from Fire, Water, Air or Earth is taken first, rounded down, then the Golems' reduction, rounded down again (the engine; the wiki doesn't say). A Stone Golem hit for 25 takes 12; under Expert Protection from Fire (50% less) a Fireball of 60 is 30, then 15.
- Golems have neither good nor bad morale and are immune to mind spells. Gargoyles have morale and mind spells work on them (wiki; the engine).
- Neither can be sacrificed, nor raised by Sacrifice (wiki Sacrifice page: "non-undead, non-bloodless"; the engine). Resurrection, Animate Dead and the Archangels' resurrection don't raise them either, once those exist.
- Death Ripple, Bless and Curse work on both (only the undead are immune), the Golems taking less Death Ripple damage.
- Cure and the First Aid Tent heal both, as they heal the undead now (the engine; 5.11 decided the tent heals every creature).
- Golems don't count as undead: no "Undead in army" morale penalty.

### What we decided (6.5.7b)

- The rounding order and the Golems taking less Fire Shield burn follow the engine (decided with the user).
- The Golems' and Gargoyles' own abilities are data a later faction reuses: the elementals are non-living with neutral morale and immune to mind spells, as the Golems are.

### How it is built (6.5.7b)

- `nonLiving` in a creature's abilities (all four): its stacks can't be sacrificed or raised by Sacrifice. Sacrifice's `notOnUndead` becomes `livingOnly`, which leaves out undead and non-living stacks; Bless, Curse and Death Ripple keep `notOnUndead`.
- `neutralMorale` in a creature's abilities (both Golems): its stacks' morale is 0, as the undead's and the war machines' is now.
- The Golems also get `immuneToMindSpells`, which the Giants already have.
- A creature's `spellDamageReduction` in `monsters.json` (50 for the Stone Golem, 75 for the Iron Golem) is copied onto its stacks, and every spell's damage to the stack and a Fire Shield's burn on it is lowered by it, after a school protection.
- The creature popup shows no abilities yet, so it doesn't list them (as with the Dragons' immunity).

### Left for later (6.5.7b)

- Resurrection, Animate Dead and the Archangels' resurrection leaving them out: when those come (5.8 later, Castle's Archangels).
- The Tower's land mines and the Golems taking less from them: Tower's town.
- The Orb of Vulnerability cancelling the Golems' reduction (7.8, with the artifact).

### Magic channeler (Magi, 6.5.7c)

Checked against the wiki's raw page source (Mage and Arch Mage, both creature templates "Hero's spells cost 2 spell points less in combat", Pegasus and Silver Pegasus, Spell Point) and the engine's Tower creature data (`CHANGES_SPELL_COST_FOR_ALLY` 2 on both) and its battle code (the spell's cost in battle).

- A hero whose army had Magi or Arch Magi at the start of the battle pays 2 spell points less for each spell until the battle ends, even after they die (wiki: "Even if all the Mages die during the battle, the spells will cost 2 less points until the end of combat"; the engine counts dead stacks).
- 2 in all, however many stacks or creatures (wiki: "does not depend on number stacks in army or number of troops in stack"; the engine takes the highest).
- Only the Magi's own hero: the enemy hero pays the normal cost (both sources). A hypnotized Mage still lowers the costs of the side it came with (the engine compares the stack's owner, which Hypnotize doesn't change; the wiki doesn't say), as with the Pegasi.
- It adds up with the school skills' lower costs (wiki: "cumulative with other cost reductions, like from Basic X Magic"), and the enemy's Pegasi cancel it out (wiki: "-2 and +2 adjustments equal 0"; the engine adds both).
- Never below 0 (the engine: the cost is at least 0; the wiki doesn't say; agreed with the user).
- Not on the adventure map (wiki: "Mages cannot reduce the hero's mana cost when casting adventure map spells"; the engine changes the cost only in battle).

### How it is built (6.5.7c)

- A creature's `magicChanneler` in `monsters.json` (2 for both Magi) is copied onto its battle stacks, as `magicDamper` is.
- The battle's change to a spell's cost becomes one function of the stacks and the caster's side: the highest `magicDamper` of the other side minus the highest `magicChanneler` of the caster's own, both by `side` and dead stacks included. It takes `magicDamperAgainst`'s place where the battle checks, saves and shows the cost, so the book, "That spell costs …" and a reload need nothing new.
- `spellCost` keeps the cost at 0 or more.
- The demo map's Valeska (hero-2) gets 6 Magi, so the lower costs can be seen in a battle there.

### Left for later (6.5.7c)

- A computer hero's Magi lowering its costs: computer heroes don't cast yet (5.8 later).

### The Master Genies' spells (6.5.7d)

Checked against the wiki's raw page source (Genie and Master Genie, Spellcaster, and the pages of each spell, which list the Master Genies among their casters), the RoE manual's text quoted there, `GENRLTXT.TXT` for the texts, and the engine's Tower creature data (`RANDOM_SPELLCASTER` 2, `CASTS` 3, `CREATURE_ENCHANT_POWER` 6) and its battle code (the random spell action, the list of spells it rolls from and its checks).

- Instead of acting, a stack of Master Genies casts a spell on another stack of its side, three times a battle; then it fights as a Genie (wiki; the engine). Casting takes its turn, as an attack does.
- The spell is rolled, each one usable on the target equally likely; the player picks only the target (wiki: "Spells cast by Master Genie are random"; the engine rolls one of the usable spells).
- Cast at Advanced in its school, with Spell Power 6, so a spell lasts 6 rounds; the number of Genies doesn't matter (wiki; the engine). Advanced never casts on all stacks, so every spell goes on the one target. The hero's skills, Power, Sorcery and artifacts play no part (Fire Shield's burn is 20%).
- It isn't the hero's cast: the hero can still cast that round, and it costs no spell points.
- The spells: Air Shield, Anti-Magic, Bless, Bloodlust, Counterstrike, Cure, Fire Shield, Fortune, Haste, Magic Mirror, Mirth, Prayer, Precision, Protection from Air, Fire, Water and Earth, Shield, Slayer and Stone Skin (both sources), and Frenzy (the wiki's Genie and Frenzy pages; the engine's list leaves it out; we follow the wiki, agreed with the user). Magic Mirror waits for enemy heroes casting (8.1), as the hero's does.
- A spell is left out when (the engine's checks; the wiki's caveats name the immunities, Slayer and Cure, and its players' notes Air Shield, Bloodlust, Anti-Magic and Magic Mirror):
  - the target is immune to it (Dragons to levels 1-3, Giants to mind spells, a stack under Anti-Magic) or the spell's own rule turns it away (Precision on a stack that doesn't shoot);
  - it is already on the target;
  - Cure on a stack whose top creature has lost no health;
  - Bloodlust on a shooter;
  - Shield and Fire Shield when every enemy stack shoots;
  - Air Shield when no enemy stack shoots;
  - Anti-Magic and the four Protections when the enemy side has no hero;
  - Slayer when the enemy has no king its Advanced reaches (the first and second groups). The engine checks for any king; we decided on the ones it reaches, as the wiki says it won't cast a spell with no effect (agreed with the user).
- Not on itself, nor on a stack with no spell left to give: those get the usual cursor (the engine refuses both; the wiki says "an allied troop"; agreed with the user).
- Hovering a stack it can cast on shows the spell cursor and "Cast a spell on Pikemen" (`core.genrltxt.301`, the plural name as the game gives it). Hovering an enemy still attacks it and an empty hex still moves there.
- The log: "The Master Genies cast Bless" (`core.genrltxt.566`), "The Master Genie casts Bless" for one (`core.genrltxt.565`), then the spell's own line as for the hero's cast where it has one.
- A computer's Master Genies cast while they can, on the stack of theirs worth the most (AI value times count) that has a spell left to give; otherwise they fight. Our decision: the engine's battle AI weighs every possible action, which comes with the smarter AI's later parts (5.7b).

### How it is built (6.5.7d)

- The Master Genie's `casts` in `monsters.json` (`{ "times": 3, "skillLevel": 2, "power": 6, "spells": [...] }`), copied onto its battle stacks; the Ogre Magi and the elementals reuse it with one spell each.
- A refactor first: the lasting spells' effects and rounds and Cure's healing are worked out from a skill level and a Power, which the hero's cast takes from the hero and the stack's from its `casts`.
- A spell's `usefulWhen` in `spells.json` names the check beyond its targets: `targetWalks` (Bloodlust), `enemyWalks` (Shield, Fire Shield), `enemyShoots` (Air Shield), `enemyHasHero` (Anti-Magic, Magic Mirror, the Protections) and `enemyKingReached` (Slayer, by its `kingsReached` at the caster's level). Immunities, Precision's shooters and Cure's hurt stacks come from the spell's targets, as for the hero.
- One function lists the spells a stack can give a target (the checks above), used by the view's cursor, the cast and the computer.
- A saved fact, `fact.battle.stack.cast` (the stack, target, spell, and its effects and rounds or its healing, as rolled); each stack's casts left are counted down as the facts replay, so a reload keeps them.
- The demo map's Valeska (hero-2) gets 4 Master Genies.

### Left for later (6.5.7d)

- Magic Mirror among the spells, with enemy heroes casting (8.1).
- Cure also leaving out a stack with no harmful spell, once Cure removes them (8.1).
- The Ogre Magi's Bloodlust and the elementals' Protections, with their creatures (Stronghold, Conflux).
- A computer hero's Master Genies choosing by what helps most: the smarter AI (5.7b).

### Left for later (6.5.7a)

- Hate: with Inferno's creatures (the Efreet), and the Titans' with Dungeon's Black Dragons.
- Growth bonuses, recruiting: Tower's town and its map dwellings.
- The player's Giants resisting a computer hero's mind spells: computer heroes don't cast yet (5.8 later).

## 6.5.8 Inferno's creatures

The first of Inferno's three parts. Like Rampart's and Tower's, too large for one PR with every ability, so in five:

- **6.5.8a The creatures**: the fourteen creatures, with the abilities the battle already reads (flying, shooting, shots, double-wide, no enemy retaliation), and four small rules that are new: Hate, the Efreet's immunity to Fire spells, the Devils lowering the enemy's luck, and the Devils as kings for Slayer.
- **6.5.8b The Efreet Sultans' Fire Shield**: a Fire Shield of their own, as the spell's at Basic.
- **6.5.8c The Cerberi's three-headed attack**.
- **6.5.8d The Magogs' fireball attack**.
- **6.5.8e The Pit Lords' demon summoning**.

The Familiars' magic channel (20% of the spell points the enemy hero spends go to their own hero) waits for computer heroes casting (5.8 later): until then no hero casts against the player's Familiars, and what a computer hero's Familiars would gain can't be used.

Until its part, a creature fights without that ability. The demo map gets a few stacks of Inferno's creatures as map monsters, as it got Rampart's and Tower's. Recruiting them comes with Inferno's town and its map dwellings.

### The creatures (6.5.8a)

Checked against the Heroes 3 wiki's raw page source (each creature's `Template:Creature/<name>` and the creature pages) and the reference engine's Inferno creature data (levels, upgrades, double-wide, shots and abilities). The engine's data holds no stats, so attack, defense, damage, health, speed, growth, cost and AI value are checked against the wiki only, as the other factions' were. Where the wiki gives a Horn of the Abyss value beside the original's, the original's is used (the Efreet Sultans' AI value: 1848, not 2343; the Arch Devils' luck: −1, not −2).

| Creature | Tier | Att | Def | Damage | HP | Speed | Growth | Cost | AI value | Abilities |
|---|---|---|---|---|---|---|---|---|---|---|
| Imp | 1 | 2 | 3 | 1–2 | 4 | 5 | 15 | 50 | 50 | |
| Familiar | 1 | 4 | 4 | 1–2 | 4 | 7 | 15 | 60 | 60 | magic channel (later) |
| Gog | 2 | 6 | 4 | 2–4 | 13 | 4 | 8 | 125 | 159 | shoots, 12 shots |
| Magog | 2 | 7 | 4 | 2–4 | 13 | 6 | 8 | 175 | 240 | shoots, 24 shots, fireball attack (6.5.8d) |
| Hell Hound | 3 | 10 | 6 | 2–7 | 25 | 7 | 5 | 200 | 357 | double-wide |
| Cerberus | 3 | 10 | 8 | 2–7 | 25 | 8 | 5 | 250 | 392 | double-wide, no enemy retaliation, three-headed attack (6.5.8c) |
| Demon | 4 | 10 | 10 | 7–9 | 35 | 5 | 4 | 250 | 445 | |
| Horned Demon | 4 | 10 | 10 | 7–9 | 40 | 6 | 4 | 270 | 480 | |
| Pit Fiend | 5 | 13 | 13 | 13–17 | 45 | 6 | 3 | 500 | 765 | |
| Pit Lord | 5 | 13 | 13 | 13–17 | 45 | 7 | 3 | 700 | 1224 | summons Demons (6.5.8e) |
| Efreeti (plural Efreet) | 6 | 16 | 12 | 16–24 | 90 | 9 | 2 | 900 | 1670 | flies, immune to Fire spells, hates Genies |
| Efreet Sultan | 6 | 16 | 14 | 16–24 | 90 | 13 | 2 | 1100 | 1848 | as the Efreeti, Fire Shield (6.5.8b) |
| Devil | 7 | 19 | 21 | 30–40 | 160 | 11 | 1 | 2700 + 1 mercury | 5101 | teleports, no enemy retaliation, enemy luck −1, hates Angels, king of the second group |
| Arch Devil | 7 | 26 | 28 | 30–40 | 200 | 17 | 1 | 4500 + 2 mercury | 7115 | as the Devil |

- Each basic creature gets `upgradesTo` its upgrade.
- The Devils teleport: anywhere within their speed, over stacks, obstacles, the moat and the walls. It is flying under another picture: the wiki's Flying page says teleporting gives "the same mechanical benefit" and puts it with flying, and the engine's teleporting is its flying with only the animation changed. So they are `flying`, with the fly cursor and "Fly Devils here" (`core.genrltxt.295`; the game's texts have only "Move" and "Fly" for a stack's move, "Teleport Here" being the spell's). Vanishing and appearing in place of the flight waits for animations (10.3).
- The Birthing Pool's +8 Imps and the Cages' +3 Hell Hounds a week come with Inferno's town.

### Hate (6.5.8a)

Checked against the wiki's Hate and Damage pages and the engine's creature data (`HATE` 50 on each creature, naming each hated creature).

- Genies and Master Genies hate Efreet and Efreet Sultans, and the other way round; Angels and Archangels hate Devils and Arch Devils, and the other way round (both sources). Titans and Black Dragons wait for Dungeon's Black Dragons.
- A creature hitting one it hates does 50% more base damage: +50% added to the bonuses beside the Attack bonus, as a lucky strike's +100% is, not under the Attack bonus's cap (wiki Damage page: I5 = 0.50 for hate, added with the other I's).
- Every hit: an attack, a strike back, a shot, a second strike; the hovering estimate ("Attack Devils (damage …)") includes it (the engine's estimate uses the same damage).
- Only creatures' hits: spells, a Fire Shield's burn and the arrow towers don't hate.
- It does nothing else: hated creatures still fight in one army, Master Genies still cast on Efreet (wiki Hate page).

### Immunity to Fire spells (Efreet, 6.5.8a)

Checked against the wiki's Efreeti and Efreet Sultan page and its Spell immunity table ("Fire spells"; "Fire spell immunity also makes the unit immune to Magic Arrow"; the Fire Shield ability doesn't reach the Fire-immune), and the engine's creature data (`SPELL_SCHOOL_IMMUNITY` fire) and spell targeting (a stack immune to any one of a spell's schools is immune to the spell, helpful spells too).

- Efreet and Efreet Sultans can't be the target of any spell of the Fire school, either side's, helpful ones too: Bloodlust, Curse, Protection from Fire, Fire Shield, Misfortune, Blind, Berserk, Frenzy, Slayer, Sacrifice, Fireball, Inferno and Armageddon (Fire Wall and Land Mines too, once they exist). Nor of Magic Arrow, which is of all four schools.
- Area spells leave them out; Armageddon does them no damage.
- A Fire Shield's burn doesn't hurt them when they strike a shielded stack.
- The Master Genies' spells leave out the Fire spells on them (Bloodlust, Fire Shield, Protection from Fire, Slayer, Frenzy), as the Genies' list already leaves out what a target is immune to.
- The cursor and the click work as for the other immunities: blocked over them, a click cancels the spell and spends nothing.
- The Magogs' fireball attack isn't a spell and hurts them (wiki fan opinion; settled in 6.5.8d).

### The Devils' luck (6.5.8a)

Checked against the wiki's Devil and Arch Devil and Luck pages ("reduce enemy Luck by one when they appear on the battlefield"; −1 for both outside Horn of the Abyss) and the engine's creature data (`LUCK` −1 on the opposite side, battle-wide, one bonus however many Devil stacks).

- An army facing Devils or Arch Devils has its luck lowered by 1 for the whole battle: −1 in all, however many stacks.
- Luck below 0 still does nothing, so it takes away good luck only: a hero with +1 luck never strikes lucky against Devils, +2 is +1.
- It counts with no hero too, for map monsters' Devils against the player; the Devils' own side is unchanged.
- Counted when the battle starts, as the side's luck is now, so it lasts after the Devils die (the engine keeps a dead stack's bonuses; the wiki says only "when they appear").
- Hourglass of the Evil Hour already cancels the side's good luck; with it, Devils change nothing.

### Kings of the second group (Devils, 6.5.8a)

- Devils and Arch Devils are kings of the second group, with the Angels: Slayer's Attack reaches them from Advanced (wiki Slayer page: Advanced "also affects Angels and Devils"; the engine's `KING_2`).

### What we decided (6.5.8a)

- Agreed with the user: the Efreet are immune to every Fire spell, Fire Shield on the Efreet Sultans included (the engine and the wiki's Spell immunity table; the wiki's Efreet page says Fire Shield can be cast on them).
- Agreed with the user: the Devils' −1 luck lasts the whole battle, after they die too.
- The Devils' teleport is drawn as a flight until animations (10.3).

### How it is built (6.5.8a)

- The creatures are entries in `monsters.json`, with the abilities the battle already reads (`flying`, `doubleWide`, `ranged`, `noRetaliation`, `shots`) and `king: 2` on the Devils.
- A creature's `hates` (`["EFREETI", "EFREET_SULTAN"]` on both Genies, and so on) is copied onto its stacks; a hit on a stack of a hated creature adds 500 thousandths to the bonus beside the Attack bonus, as the lucky strike does. The Angels' `hatesDevils` ability becomes `hates`.
- A creature's `spellSchoolImmunity` (`["FIRE"]` on both Efreet) makes its stacks immune to any spell with one of those schools, in the one immunity check every spell, area and Fire Shield burn goes through.
- A creature's `enemyLuck` (−1 on both Devils) lowers the other side's luck as the battle starts, the lowest one counting.
- The demo map has Imps, Gogs, Hell Hounds, Demons, Pit Fiends, Efreet and Devils east of the first hero, beyond Tower's.

### Left for later (6.5.8a)

- The Efreet Sultans' Fire Shield, the Cerberi's heads, the Magogs' fireball and the Pit Lords' summoning: 6.5.8b to 6.5.8e (all built).
- The Familiars' magic channel: with computer heroes casting (5.8 later).
- Hate between Titans and Black Dragons: Dungeon's creatures.
- The creature popup shows no abilities yet, so it lists none of these.
- Growth bonuses, recruiting: Inferno's town and its map dwellings.

### The Efreet Sultans' Fire Shield (6.5.8b)

Checked against the engine's creature data (the Efreet Sultans' `fireShield` combat trigger, value 20, stacking as `fireShield`, "only the strongest fire shield is active, so the spell does not add to this one") and its fire shield rule (the same rule the spell's shield goes through), and against the Fire Shield spell's rules already in `docs/notes/2026-11-05-protective-spells.md`, which were checked against the wiki. The wiki answered 503 while this was planned and built (its Efreet Sultan and Fire Shield pages), so the part rests on the engine and the spell's checked rules.

- The Efreet Sultans always have a Fire Shield of 20%, from the start of the battle to its end, on either side and with no hero: the stack striking them in melee takes 20% of the damage back, as the spell at Basic does.
- Everything else is the spell's rule, the same code: worked out from the damage without the Sultans' defences, at most their health, rounded down, after each melee strike (strikes back and second strikes too) and before the strike back, Protection from Fire and a creature's own spell damage reduction lower it, the Fire-immune (other Efreet) take none, shots and a breath's second stack don't burn, the same combat log line "The Fire Shield does %d damage." (`core.genrltxt.376`) and the same burst over the Sultans.
- Sorcery doesn't raise it: the shield isn't cast by the hero (the engine raises a unit's spell damage by nothing; the spell's Sorcery is taken from the hero at the cast). Decided with the user.
- When the spell's share equals the creature's own, the spell's counts, raised by Sorcery. Decided with the user.
- Only the strongest Fire Shield counts: the spell cast on a stack with its own shield doesn't add to it (the engine's stacking). The Sultans are immune to Fire spells (6.5.8a), so no spell reaches them; this shows only for a creature built with its own shield and no Fire immunity.
- A clone of the Sultans burns nothing: a clone is an illusion (the engine's rule; kept with the user). Any damage dispels it anyway.
- Not a spell on the stack: their count box keeps its colour and Dispel doesn't take it off (the engine's ability is a creature bonus, not a timed spell effect).
- The combat AI already counts a Fire Shield's burn in an attack's worth, so it weighs attacking the Sultans in melee.

### How it is built (6.5.8b)

- A creature's `fireShieldPercent` in `monsters.json` (20 on the Efreet Sultans) is copied onto its stacks; the shield's share is the higher of it and the spell's, and the spell's Sorcery is added only when the spell's share is the one used.
- A clone's share is 0.
- The demo map gets a stack of Efreet Sultans beside the Efreet.

### Left for later (6.5.8b)

- The creature popup listing the ability, with the creature popups' abilities.
- The flame animation and sound of the burn, with the spells' animations (10.3, 10.4).

### The Cerberi's three-headed attack (6.5.8c)

Checked against the Heroes 3 wiki's raw page source (Hell Hound and Cerberus, its "Special Ability: 3-Headed Attack", and the Restoration of Erathia manual quoted there: "can attack three adjacent enemies in a single attack") and the reference engine's creature data (`THREE_HEADED_ATTACK` on the Cerberi only) and battle code (which hexes the heads reach, who is hit, luck, strike backs and the Fire Shield).

- **What it hits**: a Cerberi's melee hit also hits the two hexes either side of the struck hex: the hexes that touch both the struck hex and the Cerberi (wiki: "the target hex, and the ones to the left and to the right to it", "determined from the direction of the attack"; the engine turns the attack's direction one step each way from the hex it attacks from, and for Cerberi touching the target with both halves takes the hex beside the target in front of their other half, which is the same rule).
- **Enemies only**: a stack of the Cerberi's own side beside the target isn't hit (the manual's "three adjacent enemies"; the engine counts only hostile stacks for the heads, unlike the Dragons' breath). Berserk Cerberi attacking their own side's stack still bite only the other side's stacks beside it (the engine goes by the side the stack belongs to). Nothing on an empty hex, off the battlefield or a corpse.
- **A double-wide stack isn't hit twice**: when the hex beside is the target's other half, nothing more (wiki: "creatures that are two hexes wide do not suffer double damage"; the engine never hits a stack twice). A double-wide stack beside, on either of its halves, is hit once.
- **Damage**: each stack beside takes its own roll, against its own Defense and spells (wiki: "causing individual damage to the hexes"; the engine rolls each target).
- **Luck**: a lucky strike doubles only the target's damage (wiki: "the effect applies only to the creature that directly attacks"; the engine by default).
- **No strike back** from any of the three: the target already doesn't strike back at Cerberi (6.5.8a), and the stacks beside never do (wiki; the engine strikes back only from the target).
- **Even when the hit kills the target** the heads beside still bite (the engine finds all targets before the hit), as the breath.
- **Being hit wakes** a stack beside from Blind, as any damage does (as the breath).
- **Its strike back bites three too**: Cerberi striking back at a stack that attacked them also hit the enemies beside it (the engine runs the same attack for a strike back). The wiki says nothing; the breath's strike back already does the same.
- **Fire Shield**: a stack beside with a Fire Shield (the spell, or the Efreet Sultans' own) burns the Cerberi too, for its share of the damage it was dealt, as the target's does (the engine's Fire Shield burns a striker that stands next to it, and the heads' stacks always do; the breath's stack beyond never does). The wiki says nothing.
- **Combat log**: as the breath's: one line for the whole damage, "The Cerberi do 90 damage." (`core.genrltxt.377`), then, when a head hit a stack beside, all the deaths counted together as creatures: "12 creatures perish." (`core.genrltxt.379`, `378`); each Fire Shield's burn on its own line after it (`core.genrltxt.376`).
- **The computer's Cerberi** attack from where the heads hit the most, as its Dragons breathe from where the breath hits an enemy, since it weighs the whole attack's damage.

### What we decided (6.5.8c)

- A creature's `threeHeads: true` in `monsters.json`, on the Cerberi.
- A strike saved with every stack beside it hits (`alsoHits: [{ defenderId, damage }]`, the breath's one stack beyond becoming a list), so a reload shows the same battle; a strike saved before this part with `breath` replays as one hit, as a bolt saved before area damage did.

### How it is built (6.5.8c)

- Prepared first: the strike's `breath` became `alsoHits`, a list; the strike sequence gets the stacks also hit from one finder, which gives the breath's stack beyond and the heads' stacks beside, each saying whether it stands next to the striker; the log, the reload and the computer's weighing go through the list.
- `battle-three-heads.js` finds the stacks beside: the stacks fighting against the striker on the hexes next to both the struck hex and the striker, other than the target.
- The strike sequence rolls each stack also hit right after the strike's own, without luck; after the target's Fire Shield, each one standing next to the striker burns it with its own.
- The demo map gets a stack of Cerberi east of the other Inferno creatures.

### Left for later (6.5.8c)

- The hover's damage estimate shows only the target's, as for the breath.
- A creature window listing the ability.

### The Magogs' fireball attack (6.5.8d)

Checked against the Heroes 3 wiki's raw page source (Gog and Magog, its "Special Ability: Fireball Attack", and the Restoration of Erathia manual quoted there: "Magog fireblasts affect the target hex and its surrounding hexes like a Fireball spell") and the reference engine's creature data (the Magogs' `SPELL_LIKE_ATTACK` with its `fireballAbility`: range 0–1, no magic school, not magical), its attack code (which stacks are hit, luck, shots only) and its damage code (each stack's damage worked out from where it stands).

- **What it hits**: a Magogs' shot also hits every stack on the six hexes around the struck hex (both sources). Friend or foe: the Magogs' own side's stacks too (wiki: "it can hit allied troops next to the target"; the engine). Each stack once, a double-wide one standing on two of the hexes too. The Magogs themselves are never next to their target, as a stack with an enemy next to it can't shoot.
- **Shots only**: Magogs fighting in melee (an enemy next to them) hit only their target, and so does their strike back (the engine's "TODO: make it work in melee?"; the wiki speaks of hurling fireballs). Gogs have no fireball.
- **A stack, not an empty hex**: the Magogs shoot at a stack as now (the engine's setting for shooting at an empty hex is off, as in the original game; that is Horn of the Abyss).
- **Not a spell**: it is the Magogs' shot, so nothing that stops spells stops it. The Efreet are hit (the Fire spell immunity of 6.5.8a doesn't count: the ability has no school), so are the Dragons with their spell immunity, the Dwarves' and the Unicorns' magic resistance don't save a stack, and the Golems' spell damage reduction and Protection from Fire don't lower it (the engine's ability is "not magical" and its damage is the creature's damage; the wiki's Fire-immune stacks hit only on the centre hex is Horn of the Abyss's).
- **Damage**: each stack around takes its own roll, against its own Defense and Air Shield, as the breath's stack beyond. Luck doubles only the target's (the engine's rule for the original game, as for the breath and the heads).
- **Halving**: each stack hit is halved for the distance and the walls as a shot at it would be, from where it stands (the engine works out each stack's damage from its own hex). The wiki says nothing.
- **Even when the shot kills the target** the stacks around are still hit (the engine finds them before the hit), as the breath and the heads.
- **No strike back** from any of them (it is a shot), and no Fire Shield burns (a shot doesn't burn).
- **Being hit wakes** a stack around from Blind, as any damage does.
- **The burst**: one fireball over the hex aimed at and the six around it, the whole area at once, not a burst on each stack hit (the user, from the game).
- **Combat log**: as the breath's and the heads': one line for the whole damage, "The Magogs do 90 damage." (`core.genrltxt.377`), then, when a stack around was hit, all the deaths counted together as creatures: "12 creatures perish." (`core.genrltxt.379`, `378`).
- **The computer's Magogs** shoot at the target worth the most counting the whole fireball, its own side's losses taken off, as the battle AI already weighs a shot by its whole outcome; a Magogs' shot that would hurt its own side more than the enemy is passed over.

### What we decided (6.5.8d)

- Agreed with the user: a shot at a double-wide stack bursts around the half of it the cursor points at (the engine: the hovered hex is the target hex; the wiki says "the target hex" only). The computer aims at the stack's front hex.
- Agreed with the user: each stack hit is halved for the distance and the walls from where it stands (the engine).

### How it is built (6.5.8d)

- A creature's `fireball: true` in `monsters.json`, on the Magogs.
- The shot command carries the hex aimed at, `targetHex`; the saved shot holds each stack it hit, so the hex itself isn't saved.
- The shot sequence takes the stacks also hit from a finder, as the strike sequence does: the stacks around the struck hex, each with whether it is halved. Each is saved in the shot's `alsoHits`, so the log and the reload work as for the breath and the heads. The roll of a stack also hit is shared by the strike and the shot sequence.
- A Magogs' shot is saved with the hex the fireball bursts on (`fireball: { row, column }`), so the burst shows there when it is replayed.
- The demo map gets a stack of Magogs beside the Gogs.

### Left for later (6.5.8d)

- The hover's damage estimate shows only the target's, as for the breath and the heads.
- A creature window listing the ability.

### The Pit Lords' demon summoning (6.5.8e)

Checked against the Heroes 3 wiki's raw page source (Pit Fiend and Pit Lord, its "Special Ability: Demon Summoning", the Restoration of Erathia manual quoted there: "Once per combat, pit lords are able to resurrect dead allied troops as demons in place of another action. The number raised cannot be higher than the number of pit lords performing the resurrection", and Summon demons with its formula and table), the wiki's copy of `GENRLTXT.TXT` for the texts, and the reference engine's Inferno creature data (the Pit Lords' summoning, 50 per creature, cast once) and its summoning rule (which corpses can be raised, how many Demons, where they rise, that they stay after the battle).

- **Once a battle**, instead of acting, a stack of Pit Lords turns a dead stack of its own side into Demons (both sources). It takes the Pit Lords' turn. Pit Fiends can't.
- **Which corpse**: a stack of its own side killed outright, not one partly alive; not one a living stack stands on (any of its hexes); not a clone, a sacrificed stack or a war machine; not a non-living or undead creature (Golems, Gargoyles, the undead: the wiki's "non-living and war machines cannot be converted", the engine leaves out non-living, mechanical, siege weapons, undead and Gargoyles). Demons' own corpse can be raised again (wiki).
- **How many**: the Pit Lords' count × 50 health of Demons, no more than the dead stack's health (its count at the start of the battle × its creature's health) and no more Demons than that count; Demons have 35 health, rounded down (both: `min(floor(min(dead × health, lords × 50) / 35), dead)`). A corpse that gives no Demon can't be chosen: 1 Pikeman (10 health) gives none, 4 give 1.
- **Basic Demons**, never Horned Demons (both).
- **Where**: on the corpse's hex; on a double-wide corpse, its back hex (the engine). The corpse is gone.
- **They stay**: the Demons are a stack of the army, in the slot of the stack they came from, after the battle too (the engine: not summoned, permanent; wiki: "demon herding"). The creatures they came from still count as lost in the results window, and the enemy's experience still counts them as killed.
- **Map monsters and dwelling guards keep only their own creature**: Demons raised by a map monster's Pit Lords go when the battle ends; if none of the monster's own creatures are left, it is gone (the engine). A defending hero or garrison keeps them.
- **Clone**: a clone of the Pit Lords can summon too, as its own once (wiki: "cloning hero's pit lords will grant an extra number of Demon summonings"; the engine's clone is a new stack with its own casts).
- **The Demons act in the round they rise**, when their turn comes (the engine; the wiki doesn't say).
- **A corpse that gives no Demon** is an empty hex: the usual cursor, and a click moves there (the engine). The game's refusals ("Can only summon %s from the corpses of living creatures", "The dead %s does not have sufficient life-force to summon %s", `core.genrltxt.701` to `703`) aren't shown.
- **Hover**: over a corpse the Pit Lords can raise, the spell cursor and "Summon demons from the Pikemen" (`core.genrltxt.300`, the plural name). An enemy is still attacked, an empty hex without such a corpse is still moved to.
- **Log**: "4 Demons rise from the dead!" (`core.genrltxt.116`), "1 Demon rises from the dead!" for one (`117`): the game's resurrection line. Our choice; the engine writes no line for it, and "The %s cast %s" (`566`) has no spell name to give.
- **The computer's Pit Lords** summon when a corpse gives at least one Demon, from the one giving the most; otherwise they fight, as its Master Genies do. Weighing it against an attack is the smarter AI's (5.7b).

Not built: Cursed Ground stopping it (no Cursed Ground yet); health artifacts raising the dead stack's health (with the artifacts that raise health); the resurrection animation and sound (10.3, 10.4).

### What we decided (6.5.8e)

- Agreed with the user: the Demons act in the round they rise; a clone gets its own casts, the Pit Lords' summon and the Master Genies' three alike; a corpse that gives no Demon is an empty hex; the log line is the game's resurrection line; the cursor is the spell cursor.

### How it is built (6.5.8e)

- A creature's `summonsDemons` in `monsters.json` on the Pit Lords: `{ "creature": "DEMON", "healthPerCreature": 50, "times": 1 }`; its stacks count down their summons as the facts replay.
- The corpse rule Sacrifice already has (a dead stack no living stack stands on) is shared, so both raise the same corpses.
- A saved fact, `fact.battle.demons.summoned` (the Pit Lords, the corpse, and the Demons' count and hex as worked out). The dead stack stays, hidden, with `raisedAs` naming the Demons, for the casualties and the experience; the Demons stack has `raisedFrom`, and the army after the battle follows `raisedAs` from the slot's stack to the Demons. Map monsters, dwelling guards and artifact guards drop stacks with `raisedFrom`.
- A new stack mid-battle gets its side's hero skills, morale and luck, kept on the battle as each side's traits when it starts.
- A clone's casts and summons are counted from its creature, not copied from the original.
- The demo map's Valeska (hero-2) gets 4 Pit Lords and 15 Imps.

### Left for later (6.5.8e)

- Cursed Ground stopping the summon, with Cursed Ground.
- Health artifacts (Ring of Vitality and the others) raising the dead stack's health, with them.
- The resurrection animation and sound (10.3, 10.4).
- The computer weighing a summon against an attack: the smarter AI (5.7b).
- A creature window listing the ability.

## 6.5.9 Tower's town

The second of Tower's three parts, in three, as Rampart's town was split (6.5.5a and 6.5.5b), with the land mines on their own because they are a siege rule no town has yet:

- **6.5.9a Tower's town and its buildings**: the town type in `towns.json` (its buildings, Hall, picture places, Mage Guild to level 5 with Tower's spell odds, arrow towers), so a Tower town can be built up and its creatures recruited; the Sculptor's Wings and the Wall of Knowledge as data; and the two buildings no town has yet: the Library and the Lookout Tower. Drawn with the plain backdrop and blocks.
- **6.5.9b Land mines**: the Tower's siege has hidden land mines where other towns have a moat.
- **6.5.9c Tower's town picture**: its backdrop, its buildings' art, its Mage Guild window.

Checked against the Heroes 3 wiki's raw page source (Tower, `TowerBuildingsDwellings`, Library, Lookout Tower, Wall of Knowledge, Sculptor's Wings, Artifact Merchants, Land Mine, Mage Guild, the Spell Slot Probabilities table, `BldgSpec.txt`, `Walls.txt`, `GENRLTXT.TXT`), the reference engine's Tower town data, moat data, Mage Guild and new-building code, and a web search.

### The buildings (6.5.9a)

The wiki's dwelling template gives the HotA cost first and the original's second (`swh`); we take the original's.

| Building | Cost | Requires | Gives |
|---|---|---|---|
| Workshop | 5 wood, 5 ore, 300 gold | Fort | Gremlins |
| Upg. Workshop | 1000 gold | Workshop | Master Gremlins |
| Parapet | 10 ore, 1000 gold | Workshop | Stone Gargoyles |
| Upg. Parapet | 5 ore, 1500 gold | Parapet | Obsidian Gargoyles |
| Golem Factory | 5 wood, 5 ore, 2000 gold | Workshop | Stone Golems |
| Upg. Golem Factory | 5 wood, 5 ore, 5 mercury, 2000 gold | Golem Factory | Iron Golems |
| Mage Tower | 5 of each resource but gold, 2500 gold | Mage Guild 1, Parapet, Golem Factory | Magi |
| Upg. Mage Tower | 5 wood, 2000 gold | Mage Tower, Library | Arch Magi |
| Altar of Wishes | 5 wood, 5 ore, 6 crystal, 6 gems, 3000 gold | Mage Tower | Genies |
| Upg. Altar of Wishes | 5 wood, 2000 gold | Altar of Wishes | Master Genies |
| Golden Pavilion | 5 wood, 5 ore, 2 of each rare resource, 4000 gold | Mage Tower | Nagas |
| Upg. Golden Pavilion | 3 of each rare resource, 3000 gold | Golden Pavilion | Naga Queens |
| Cloud Temple | 10 wood, 10 ore, 10 gems, 5000 gold | Altar of Wishes, Golden Pavilion | Giants |
| Upg. Cloud Temple | 5 wood, 5 ore, 30 gems, 25000 gold | Cloud Temple | Titans |
| Sculptor's Wings | 1000 gold | Parapet | +4 Gargoyles a week (horde) |
| Library | 5 of each resource but gold, 1500 gold | Mage Guild 1 | one more spell on each guild level |
| Wall of Knowledge | 5 ore, 1000 gold | Mage Guild 1 | +1 Knowledge once per visiting hero |
| Lookout Tower | 5 wood, 1000 gold | Fort | the town sees 20 tiles around it |
| Artifact Merchants | 10000 gold | Marketplace | buy and sell artifacts |

- Costs: the wiki (template and building pages). Requirements: the engine's town data and the wiki's building pages for the special buildings; for the dwellings a web search confirms the Cloud Temple's and the Upg. Mage Tower's (Library). The Mage Tower's (Mage Guild 1, Parapet, Golem Factory) is in the engine only; taken (agreed).
- Hall, five rows (the engine): halls, forts, Tavern, Blacksmith; Marketplace and Resource Silo, Mage Guild 1–5, Library, Wall of Knowledge; Artifact Merchants, Lookout Tower, Sculptor's Wings; dwellings 1–4; dwellings 5–7. No Shipyard.
- The Blacksmith sells the Ammo Cart (engine data; wiki Tower page).
- The Resource Silo's gem a day waits for the Silo's production (6.2), as Rampart's crystal does.
- Descriptions (`BldgSpec.txt`): "The library provides your mage guild with additional spells.", "The lookout tower extends the visible distance around your city.", "The Wall of Knowledge increases the Knowledge skill of any visiting hero by +1.", "The Sculptor's Wings increase Stone Gargoyle production by 4 per week."
- The Wall of Knowledge's message (`core.genrltxt.581`): "You study the glyphs on the Wall of Knowledge and gain insight into the workings of various magics (+1 Knowledge)."

### The Library

- Each Mage Guild level holds one spell more: 6, 5, 4, 3, 2 (wiki Library and Mage Guild; the engine adds one place per level when the town has it). Our guild room already has these places.
- Built after a level was filled, the level gets one more spell drawn from those it doesn't hold, and a hero in the town learns it at once (the engine gives spells to the visiting and garrison hero when a guild level or the Library is built).

### The Lookout Tower

- The town's sight becomes 20 tiles, from the town's tile (wiki: "radius of 20 squares", measured from the town; the engine: 5 + 15). It reveals as soon as it is built, and again when the town is captured or a scenario town starts with it.

### Mage Guild

- Up to level 5. Weights per slot: the wiki's Spell Slot Probabilities table, Tower's column (each level adds to 100). Never: Bloodlust, Death Ripple, Animate Dead, Armageddon, Sacrifice, Summon Fire Elemental (the table's zeros and the wiki's Tower page agree). Tower is the only town so far offering Curse (3) and Summon Air Elemental (14), which get their first `mageGuildChances`.

### Walls

- Arrow towers as Rampart's; the keep is "Main Building" and the moat "Moat" in Tower's walls text (`Walls.txt`).
- No moat until 6.5.9b (agreed): the Tower's is land mines (wiki Land Mine; engine moat data): 150 damage on the moat's hexes, hidden from the attacker, removed once triggered, fire damage that the immune (level 1–3 spell immunity, Fire immunity) don't take and the Golems' reduction applies to; the town's own creatures cross them safely.

### How it is built (6.5.9a)

- Tower is an entry in `towns.json`; its dwellings, Sculptor's Wings (`horde`) and Wall of Knowledge (`visit`) use what the town code already reads. Its spells' weights are `mageGuildChances.TOWER` in `spells.json`.
- A building's `extraSpellsOnEachGuildLevel` adds places to every guild level. When it is built, each level already rolled is topped up: the same `fact.mageGuild.spellsRolled`, carrying the level's old spells and the new one, so a reload gives the same guild. A hero in the town then learns the new spells as for a new guild level.
- A building's `sightRadius` widens its town's sight (5 otherwise). The fog reveals it when the building is built, when the town is captured, and for a scenario town that starts with it.
- The demo map's neutral town in the south-east (`town-3`) becomes a Tower, Cloudspire.
- The Wall of Knowledge and Sculptor's Wings get no tests of their own: once-per-hero visits and hordes are already tested.

### Left for later (6.5.9)

- The Artifact Merchants' window: with artifact trading (7.16's Black Market); until then left out of the Hall.
- Land mines: 6.5.9b, below (done).
- The Grail's Skyship (7.11), the Silo's gem (6.2), the computer weighing Library and Lookout Tower (8.4).
- Tower's heroes, classes and map dwellings: 6.5.10.

## 6.5.9b Land mines

Checked against the Heroes 3 wiki's raw page source (Moat, its "Tower's Land Mines" section; Land Mine) and the reference engine (Tower's moat data, the land mine trigger spell, the obstacle caster's minimum damage, the battle's movement and obstacle triggers). Where the two agree it is written as a rule; where they don't, or neither says, it is an open question below.

### The rules

- Where: the ten hexes the Castle's moat takes (the engine's Tower moat hexes are the Castle's, each its own mine). Only with a Citadel or a Castle, as every moat (the engine's town fortifications; the wiki's Moat page counts the mines as Tower's moat).
- Who: only the attacker's stacks. "All defending creatures" are unaffected (wiki Moat); the engine casts the mine for the defending side and spares it. A defending stack walks over them and they stay.
- Hidden from the attacker, seen by the defender (engine: hidden, shown to the caster's side; wiki Land Mine: "invisible" to the enemy). Native terrain makes no difference for the town's mines (wiki Land Mine and Moat).
- Each mine goes off once: as an attacker's stack steps onto its hex it explodes and is gone (engine: removed on trigger; wiki: "they will not explode" for those unaffected, so a mine is used up by exploding).
- It does not stop the walk and does not lower Defense (engine: no trap, no Defense bonus, unlike the Castle's moat; the wiki lists neither for the mines). A walk over two mines takes both. A stack killed by a mine stops there; one walking to attack and killed on the way doesn't strike.
- Walkers set off every mine on their way, the last hex included; a flyer only the one it lands on (engine: every hex walked through triggers, the final hex for both). A two-hex stack sets one off with either of its hexes (engine).
- A stack teleported onto a mine is hit by it (agreed; neither source says).
- Not hit as a turn starts, and a mine can't hit twice: it is gone.
- Damage: the most of 150 and the defending hero's Land Mine damage, 10 × Power + 25 with no or Basic Fire Magic, 50 at Advanced, 100 at Expert (wiki Moat: "minimum damage for the mines of 150", the formula and the power thresholds; engine: the trigger spell's power 10 per Power plus 25/25/50/100 and a minimal damage of 150). With no defending hero, 150. Sorcery raises the hero's figure (wiki Moat; engine: the caster's spell bonus).
- It is Fire, level 3 spell damage (wiki Moat and Land Mine; engine: a Fire level 3 spell): a stack immune to Fire or to level 1–3 spells takes nothing and the mine doesn't explode (stays); Protection from Fire and the Golems' reduction lower it, as for any spell.
- Worked out when the battle starts, from the defending hero then, with the walls.

### Decided for this part

- Data: Tower's `moat` in `towns.json`, the same keys as the other moats (`from: CITADEL`, the ten `hexes`, `affects: ["attacker"]`, `stopsWalkers: false`, `hitsOnEntering: true`, `hitsAsTurnStarts: false`, `defensePenalty: 0`, `damage: 150`), plus what no moat has yet: `hiddenFromAttacker: true`, `goesOffOnce: true` and the defending hero's damage as a spell (`heroDamage: { "schools": ["FIRE"], "level": 3, "damage": { "base": [25, 25, 50, 100], "perPower": 10 } }`), so `damage` becomes the least it does. Not on `LAND_MINE` in `spells.json`: a `damage` there would make the unbuilt spell castable as a damage spell (`canCastInBattle`, `game/heroes/battle-spells.js:22`).
- Name and log line: `"name": "Land Mine"`, "The Land Mine does 150 damage." and the losses, as the moat's line (our wording; the game's text files have no line for it).
- Drawn on its hexes for a player who defends, as the moat is; not drawn for an attacking player. An exploded mine is no longer drawn.
- Nothing new is saved: the mines come from the town when the battle starts, and the moves replayed on load set the same ones off again.

### Where it lands

- `app/heroes/battle-defenders.js:272` `moatOfTown` and `:281` `siegeWallsOf`: the defending hero's damage folded into the moat's `damage` at battle start (`spellDamage`, `spellSkillLevel` in `game/heroes/spell-book.js:52,72` work on a spell-shaped object).
- `game/heroes/siege-walls.js:106-117`: `isMoatHex`, `describeMoat` (hidden for the attacking player), `isAffectedByTheMoat`; the mines left kept in `walls.moat.hexes`.
- `game/heroes/battle.js:764-805` (`placeOn`, `entersTheMoat`, `hitByTheMoat`, `moveStack`): the moat's hit goes through `getSpellDamageTaken` (`game/heroes/battle-stats.js:106`) and the level 1–3 immunity when the moat is a spell; each mine hex hit is dropped from the walls.
- Preparatory refactor: `moveStack(battle, stackId, hex)` takes the walked path instead of its last hex, so the mines on the way go off and a stack killed on one stops there. Callers: `game/heroes/battle.js:988,1172,1776`, `app/heroes/modules/battle.module.js:657,1382`. Small; covered by the moat and movement behavior tests.
- The walk's animation stops on the hex where a mine kills the stack (`app/heroes/modules/battle-view.module.js`, `showMoat` at `:920`).
- Tests: a new `tests/behavior/behavior.battle-siege-land-mines.test.js`, built as `behavior.battle-siege-moat.test.js` (its `definitionsWith`, `moveAndWait`, `defendAndWait`), with `aMoat()` (`tests/behavior/builders.js:166`) given the new keys; `readBattleMoat` (`tests/behavior/battle.utils.js:215`) reads the drawn mines.

### Left for later (6.5.9b)

- Built as planned. The walk's path is what the pathfinder chose, so a walker may cross several mines on a way another route would have spared it; the computer doesn't steer around them either.

- The Orb of Tempestuous Fire's +50% and the Recanter's Cloak making every stack immune: with those artifacts (7.8).
- Expert Dispel clearing the mines: with Dispel's obstacles (5.8 later).
- The Land Mine spell itself: with the spells left to build (5.8 later).
- The explosion's animation and sound (10.3, 10.4).
- The computer steering its attackers around mines it can't see: nothing to do; a computer defender gains nothing from them either.

## 6.5.9c Tower's town picture

The last of Tower's town parts. Stand-ins drawn in SVG, as the Castle's and Rampart's are, laid out after the game's Tower: its backdrop, each of its buildings' art at the places 6.5.9a gave them (`towns.json`, `TOWER.buildings.*.picture`, already the game's), and the view from its Mage Guild's window. Art only: no rule changes.

Checked against the Heroes 3 wiki's raw page source (Tower, its gallery's town background `Tower-in-background.png`, 800 x 374; the building pages, Library, Lookout Tower, Golden Pavilion, Cloud Temple and the others, which have no renders of the original's buildings) and the reference engine's Tower town data (the backdrop, the structures and their places, no village houses and no extra animation, the Mage Guild room and window place).

### What the game shows

- **The backdrop**: snow-capped grey mountains on both sides under a blue sky with white clouds, a green valley far off between them, snow on the slopes and the ground, a blue lake in the bottom middle with rocks along its shore (the wiki's town background). Small stone houses with dark green roofs and chimneys stand on the slopes and the snow, left and right: they are part of the backdrop, as the Castle's houses are.
- **No village houses with the hall**: the engine's Tower data has no house structures (Rampart's has them), and the backdrop already has its houses. So `houses` stays empty for Tower, as for the Castle.
- **No extra animation** (Rampart's waterfall-like `extraAnimation`): the engine's Tower data has none.
- **The buildings**: the wiki has no renders of the original's Tower buildings, so they are drawn after their names and the town's look (pale stone, blue and gold, domes and spires, the "white city" of Bracada): the castle a white keep with blue-roofed spires at the top middle (301,0), the halls a long stone hall with a golden roof at the bottom left (as the backdrop shows a hall there), the Mage Guild a slim tower gaining a storey per level (597,82 up to 593,14), the Library a domed building with books, the Wall of Knowledge a carved stone wall, the Lookout Tower a tall thin tower with a platform, the Workshop a workshop with gears, the Parapet a stone parapet on a cliff with Gargoyles, the Golem Factory a forge, the Mage Tower a tall blue-roofed tower, the Altar of Wishes an altar with a lamp, the Golden Pavilion a golden pavilion, the Cloud Temple a temple on a cloud, the Sculptor's Wings a sculptor's yard of stone wings beside the Parapet. Our choice; marked as such (no source shows them).
- **The Mage Guild room is the same for every town**; only the window's view is the town's own (engine: Tower's `guildWindow` is its own picture, at the same place 332,76, as Rampart's). Ours is a small copy of the backdrop: snowy peaks over the lake (agreed for Rampart, same here).

### What we decided

- The backdrop is named "Tower's snowy peaks" for the player who can't see it (our wording), as "The Castle by the sea" and "Rampart's misty valley".
- The Mage Guild window's view is named "View of Tower's peaks" (our wording).
- Buildings the data has no place for (the Artifact Merchants, the Grail's Skyship) aren't drawn: they come with their parts.

### How it is built

- `app/heroes/presentation/tower-town-art.js` next to `rampart-town-art.js` (its shape, `app/heroes/presentation/rampart-town-art.js:417` to `:549`): `TOWER_TOWN_ART` with `backdropName`, `backdrop`, `buildings` keyed by the 34 building ids `TOWER.buildings` places (`game/data/towns.json`), no `houses`, and `guildWindow`. Shapes both towns use move to `town-art-shapes.js`.
- Add `TOWER: TOWER_TOWN_ART` to `TOWN_ART` in `app/heroes/presentation/town-art.js:4`. The town screen (`app/heroes/modules/town-screen-view.module.js:194`, `:216`, `:231`) and the Mage Guild view (`app/heroes/modules/mage-guild-view.module.js:73`) already read it by type; no module changes.
- Tests: `tests/behavior/behavior.town-picture.test.js` (a "Tower town" describe next to "a Rampart town", `:354`, with a Tower town built like `anElfwind`, `:123`, and `startInElfwind`, `:131`) and `tests/behavior/behavior.mage-guild.test.js:242` (next to the Rampart window test). Helpers already there: `readTownBackdrop`, `readTownHouses` (`tests/behavior/town-screen.utils.js:274`, `:280`) and `readMageGuildWindowView` (`:518`).
- The demo map's Cloudspire (`town-3`, `scenarios/scenario.json:146`) is a Tower already, for the screenshots.

### Left for later (6.5.9c)

- Built as planned. The building art is our own (no source shows the original's buildings).

- The Artifact Merchants (the engine's `special1`, 674,276) with trading (7.16); the Grail's Skyship (7.11).
- Animation (10.3) and real sprites (10.1).
- Tower's heroes, classes and map dwellings: 6.5.10.

## 6.5.10 Tower's heroes and map dwellings

Tower's two hero classes, its sixteen heroes, and six of its seven creature dwellings on the adventure map. All data, as Rampart's (6.5.6) were.

Checked against the Heroes 3 wiki's raw page source (Alchemist, Wizard, and each hero's page with its `nmb_` and `chance_` numbers, whose `{{swh|…|…}}` gives Horn of the Abyss's first and Shadow of Death's second; Golem Factory; Tower creature dwellings), the game's hero class and hero tables (`HCTRAITS.TXT` and `HOTRAITS.TXT`, an English copy of the original files on GitHub), the reference engine's hero class, Tower hero and dwelling configs, and the game's object table (homm3tools' copy) for the dwellings' footprints.

### The hero classes

| | Alchemist | Wizard |
|---|---|---|
| Kind | Might | Magic |
| Attack / Defense / Power / Knowledge at the start | 1 / 1 / 2 / 2 | 0 / 0 / 2 / 3 |
| A level up to 9 (Attack / Defense / Power / Knowledge, %) | 30 / 30 / 20 / 20 | 10 / 10 / 40 / 40 |
| From level 10 | 30 / 30 / 20 / 20 | 30 / 20 / 20 / 30 |

- Secondary skill weights (Alchemist / Wizard): Pathfinding 4 / 2, Archery 5 / 2, Logistics 6 / 2, Scouting 4 / 2, Diplomacy 3 / 4, Navigation 3 / 1, Leadership 3 / 4, Wisdom 6 / 10, Mysticism 4 / 8, Luck 2 / 4, Ballistics 6 / 4, Eagle Eye 3 / 8, Necromancy 0 / 0, Estates 4 / 5, Fire Magic 1 / 2, Air Magic 4 / 6, Water Magic 2 / 3, Earth Magic 3 / 3, Scholar 3 / 9, Tactics 4 / 1, Artillery 4 / 1, Learning 10 / 4, Offense 6 / 1, Armorer 8 / 1, Intelligence 4 / 10, Sorcery 3 / 8, Resistance 5 / 0, First Aid 2 / 7. The wiki and the game's table agree on every number (the wiki's Interference is Horn of the Abyss's and is left out).
- **Alchemists are a might class that starts with a spell book** (the wiki's Alchemist page; every Alchemist has a spell in both the wiki and the engine). Nothing new in code: a hero's `spellBook` and `spells` in `heroes.json` already give it whatever the class. Being might, Wisdom is offered at least every 6 levels and a magic school every 4, as for Knights and Rangers.
- The tavern's odds: the Alchemist and Wizard are 6 in a Castle, a Rampart and a Tower, as the Knight, Cleric, Ranger and Druid are (the game's class table), so the tavern's pick stays even; odds by town wait for Inferno's heroes, whose classes have 5 there.

### The heroes

| Hero | Class | Skills | Spell | Starting army (Shadow of Death) |
|---|---|---|---|---|
| Piquedram | Alchemist | Basic Mysticism, Basic Scouting | Shield | Stone Gargoyles 3–5 three times |
| Thane | Alchemist | Advanced Scholar | Magic Arrow | the class's |
| Josephine | Alchemist | Basic Mysticism, Basic Sorcery | Haste | Gremlins 30–40, Stone Golems 2, Stone Golems 2–3 |
| Neela | Alchemist | Basic Scholar, Basic Armorer | Shield | Gremlins 30–40, Stone Gargoyles 3–5, Stone Golems 2–3 |
| Torosar | Alchemist | Basic Mysticism, Basic Tactics | Magic Arrow | Gremlins 30–40, Ballista, Stone Golems 2–3 |
| Fafner | Alchemist | Basic Scholar, Basic Resistance | Haste | the class's |
| Rissa | Alchemist | Basic Mysticism, Basic Offense | Magic Arrow | the class's |
| Iona | Alchemist | Basic Scholar, Basic Intelligence | Magic Arrow | the class's |
| Astral | Wizard | Advanced Wisdom | Hypnotize | the class's |
| Halon | Wizard | Basic Wisdom, Basic Mysticism | Stone Skin | the class's |
| Serena | Wizard | Basic Eagle Eye, Basic Wisdom | Dispel | the class's |
| Daremyth | Wizard | Basic Wisdom, Basic Intelligence | Fortune | the class's |
| Theodorus | Wizard | Basic Wisdom, Basic Ballistics | Shield | the class's |
| Solmyr | Wizard | Basic Wisdom, Basic Sorcery | Chain Lightning | the class's |
| Cyra | Wizard | Basic Wisdom, Basic Diplomacy | Haste | the class's |
| Aine | Wizard | Basic Wisdom, Basic Scholar | Curse | the class's |

- The classes' army: Gremlins 30–40, Stone Gargoyles 3–5, Stone Golems 2–3 (the game's hero table; the wiki's Shadow of Death numbers on each hero's page). Horn of the Abyss's (Gargoyles 5–7, Golems 4–5) are left out.
- Skills and spells: the wiki and the engine agree, except the order of two heroes' skills: the wiki lists Piquedram's Mysticism before Scouting and Serena's Eagle Eye before Wisdom, the engine the other way round. As with Ufretin and Gem, we take the wiki's order.
- Josephine's second stack is 2 Stone Golems, never 3: both sources (the wiki calls it a Shadow of Death bug that Horn of the Abyss fixed).
- **Neela's second stack differs**: the game's table (this copy) says 4 Stone Gargoyles, the wiki 3–5. We take the wiki's 3–5.
- Torosar's Ballista comes on the second stack's roll (88 or less, the wiki's 88%), as Christian's does; war machines in a starting army already work (5.11.1).
- Dracon, a Wizard of the campaigns, isn't offered in taverns (not in the engine's Tower heroes); left out.

### The map dwellings

| Dwelling | Creature | Guards | Footprint (bottom row last) |
|---|---|---|---|
| Workshop | Gremlin | – | `#E` |
| Parapet | Stone Gargoyle | – | `#E` |
| Mage Tower | Mage | – | `#E` |
| Altar of Wishes | Genie | 9 | `#E` |
| Golden Pavilion | Naga | 6 | `##` over `#E` |
| Cloud Temple | Giant | 3 | `#.` over `#E` |

- Footprints from the game's object table (homm3tools' copy), decoded as the earlier dwellings were (Marletto Tower `#E`, Centaur Stables `#E`, Dwarf Cottage `E#` as we have them).
- Names and creatures: the game's object names and the engine's dwelling config agree.
- Guards: three weeks of the creature for levels 5–7 (Genies 3, Nagas 2, Giants 1 a week), the rule of 7.4 the code already applies through `guards`.
- **The Golem Factory is not a plain dwelling**: Tower has no single-creature map dwelling for Stone Golems; the Golem Factory sells Stone, Iron, Gold and Diamond Golems (growth 6 / 6 / 3 / 2), guarded by 9 Gold and 6 Diamond Golems (the wiki and the engine agree). It needs a dwelling with several creatures and the neutral Gold and Diamond Golems; left out (below).

### What we decided

- Neela's second stack: the wiki's 3–5.
- Piquedram's and Serena's skills in the wiki's order (as decided for Ufretin and Gem).
- The demo map gets the Workshop, the Parapet and the Cloud Temple south of Cloudspire (`town-3`, tile 42,35; row 41 is free). No Tower hero, as the tavern offers them.

### How it is built

- `game/data/hero-classes.json`: `ALCHEMIST` and `WIZARD` with `town: "TOWER"`, their start, chances, weights and `startingArmy` (`GREMLIN`, `STONE_GARGOYLE`, `STONE_GOLEM`).
- `game/data/heroes.json`: the sixteen heroes, each with `spellBook: true` and `spells`; `startingArmy` only for Piquedram, Josephine, Neela and Torosar (`{ "warMachine": "BALLISTA" }` on the second stack, as Christian's).
- `game/data/dwellings.json`: the six dwellings, `footprint` for the Golden Pavilion and Cloud Temple, `guards` for the top three.
- `scenarios/scenario.json`: three `DWELLING` entities south of Cloudspire.
- No code and no new tests: a town's heroes and dwellings that are all data need none ("Adding a town", step 8). Hiring a hero with a spell book (`tests/behavior/behavior.town-tavern.test.js:369`), a hero's own starting army and war machine (`:285`, `:326`), and dwellings with footprints and guards (`tests/behavior/behavior.map-dwellings.test.js`) are already tested. The screenshots show Solmyr or another Tower hero in a tavern, and the three dwellings on the demo map.

### Left for later (6.5.10)

- Specialties and portraits (4.4).
- The Golem Factory: with a dwelling that sells several creatures, which the Elemental Conflux (Conflux) and the computer's dwelling choice also need, and the neutral Gold and Diamond Golems (with the neutral creatures, 5.1).
- The tavern's class odds by town: with Inferno's heroes.

## 6.5.11 Inferno's town

The second of Inferno's three parts, in two:

- **6.5.11a Inferno's town, its buildings and the Castle Gate**: the town type in `towns.json` (its buildings, Hall, picture places, Mage Guild to level 5 with Inferno's spell odds, the lava moat, arrow towers), so an Inferno town can be built up and its creatures recruited; the Birthing Pools, Cages, Brimstone Stormclouds and Order of Fire as data; and the one building no town has yet: the Castle Gate. Drawn with the plain backdrop and blocks.
- **6.5.11b Inferno's town picture**: its backdrop, its buildings' art, its Mage Guild window.

Checked against the Heroes 3 wiki's raw page source (Inferno, `InfernoBuildingsDwellings`, Castle Gate, Birthing Pool, Cages, Brimstone Stormclouds, Order of Fire, Moat, the Spell probability table, `BldgSpec.txt`, `Walls.txt`, `GENRLTXT.TXT`, `JKTEXT.TXT`) and the reference engine's Inferno town data, moat data, town screen and hero teleport code.

### The buildings (6.5.11a)

The wiki's dwelling template gives the HotA cost first and the original's second (`swh`); we take the original's.

| Building | Cost | Requires | Gives |
|---|---|---|---|
| Imp Crucible | 5 wood, 5 ore, 300 gold | Fort | Imps |
| Upg. Imp Crucible | 1000 gold | Imp Crucible | Familiars |
| Hall of Sins | 5 ore, 1000 gold | Imp Crucible | Gogs |
| Upg. Hall of Sins | 5 mercury, 1500 gold | Hall of Sins | Magogs |
| Kennels | 10 wood, 1500 gold | Imp Crucible | Hell Hounds |
| Upg. Kennels | 5 sulfur, 1500 gold | Kennels | Cerberi |
| Demon Gate | 5 wood, 5 ore, 2000 gold | Hall of Sins | Demons |
| Upg. Demon Gate | 5 wood, 5 ore, 2000 gold | Demon Gate | Horned Demons |
| Hell Hole | 3000 gold | Demon Gate | Pit Fiends |
| Upg. Hell Hole | 5 mercury, 5 sulfur, 3000 gold | Hell Hole, Mage Guild 2 | Pit Lords |
| Fire Lake | 10 ore, 3 mercury, 3 sulfur, 3 gems, 4000 gold | Mage Guild 1, Demon Gate | Efreeti |
| Upg. Fire Lake | 5 ore, 5 mercury, 5 sulfur, 5 gems, 3000 gold | Fire Lake | Efreet Sultans |
| Forsaken Palace | 10 wood, 10 ore, 20 mercury, 15000 gold | Hell Hole, Fire Lake | Devils |
| Upg. Forsaken Palace | 5 wood, 5 ore, 20 mercury, 20000 gold | Forsaken Palace | Arch Devils |
| Birthing Pools | 1000 gold | Imp Crucible | +8 Imps a week (horde) |
| Cages | 1000 gold | Kennels | +3 Hell Hounds a week (horde) |
| Brimstone Stormclouds | 5 sulfur, 1000 gold | Fort | +2 Spell Power for the town's defenders |
| Order of Fire | 5 wood, 1000 gold | Mage Guild 1 | +1 Spell Power once per visiting hero |
| Castle Gate | 5 wood, 5 ore, 10000 gold | Citadel | a visiting hero goes to another of the player's Inferno towns with a Castle Gate |

- Costs: the wiki (dwelling template and building pages). Requirements: the engine's town data and the wiki's building pages, which agree for the special buildings (the dwelling template has none).
- Hall, five rows (the engine): halls, forts, Tavern, Blacksmith; Marketplace and Resource Silo, Mage Guild 1–5, Order of Fire, Brimstone Stormclouds; Castle Gate, Birthing Pools, Cages; dwellings 1–4; dwellings 5–7. No Shipyard (the engine has none for Inferno).
- The Blacksmith sells the Ammo Cart; the Resource Silo makes 1 mercury a day (engine data).
- Descriptions (`BldgSpec.txt`): "The Birthing Pools increase Imp production by 8 per week.", "The Cages increase Hell Hound production by 3 per week.", "The Brimstone Stormclouds boost a garrison hero's power by +2 during any siege defense.", "The Order of Fire increases the Power skill of any visiting hero by +1.", "Allows travel between Inferno towns containing Castle Gates. Destination town must be unoccupied."
- The Order of Fire's message (`core.genrltxt.582`): "The Order of Fire teaches you new ways to focus your magical powers (+1 Power)."
- Structures for the arrow towers: Castle Gate, Order of Fire and Brimstone Stormclouds are; the hordes say `structure: false` as the Griffin Bastion does.

### Mage Guild

- Up to level 5. Weights per slot: the wiki's Spell Slot Probabilities table, Inferno's column (each level adds to 100). Never: Bless, Ice Bolt, Death Ripple, Animate Dead, Frost Ring, Prayer, Magic Mirror, Summon Air and Water Elemental (the table's zeros and the wiki's Inferno page agree).
- Inferno is the first town offering Bloodlust (10), Armageddon (5), Summon Fire Elemental (16) and Sacrifice (20). Those not castable yet are offered anyway, as Castle's guild offered Resurrection.

### Walls

- Lava moat: 90 damage, Defense -3, the Castle's hexes and rules (wiki Moat; engine moat data). Named "Moat", the keep "Main Building", in Inferno's walls text (`Walls.txt`).
- Arrow towers as Rampart's.

### The Castle Gate

- Clicking the Castle Gate on the town picture (or its Hall slot once built) with a hero in the town's entrance opens the "Town Gate" window, "Select a town through the gate." (`JKTEXT.TXT`): the player's other Inferno towns that have a Castle Gate and no hero in their entrance, by name, with OK and Cancel (the engine's town screen).
- With no visiting hero: "Only visiting heroes may use the Town Gate." (`core.genrltxt.126`), and no window.
- Picking a town moves the hero into that town's entrance at no movement point cost (wiki: "Does not cost a hero any movement points"); the hero visits the town there, so its screen opens with the hero visiting (the engine moves the hero onto the town as a visit).
- Only from and to a town of the same type: an allied town's gate waits for allies (8.x).

### What we decided

- The Castle Gate comes with the town (6.5.11a) rather than in a part of its own: the town itself is all data and needs no tests, the gate is the part's rule.
- The window is the Town Portal window's look (`index.html:680`, `town-portal-template`), with the gate's title and prompt.
- The demo map: two neutral Inferno towns, Brimstone (`town-5`, at 7,18, with a Castle Gate) and Ashenfell (`town-6`, at 15,19, with a Citadel, so the gate can be built there).
- With no town to go to, the window opens with an empty list, as in the engine.
- The lava moat hurts fire-immune creatures too, as the other moats do; the sources don't say otherwise.
- Built: the gate's towns come from `game/heroes/town-gate.js`; `app/heroes/modules/town-gate.module.js` checks the click and the trip (`command.townGate.open.requested`, `command.townGate.requested`) and emits `fact.town.left`, `fact.hero.moved` (teleported) and `fact.town.visited`; the Town Portal window (`town-portal-view.module.js`) shows the gate's list under the title "Town Gate".

### How it is built (6.5.11a)

- Inferno is an entry in `towns.json`; its dwellings, hordes (`horde: { tier: 1, amount: 8 }`, `{ tier: 3, amount: 3 }`), Order of Fire (`visit`) and Brimstone Stormclouds (`defenderBonuses: { power: 2 }`, which `game/heroes/town-visit-bonuses.js:38` already adds up) use what the town code already reads. Its spells' weights are `mageGuildChances.INFERNO` in `game/data/spells.json`; its moat is `moat` with `damage: 90`.
- The Castle Gate building has `townGate: true`. A view module `app/heroes/modules/castle-gate-view.module.js` opens the window on a click on such a building, as `mage-guild-view.module.js:222` and `marketplace-view.module.js:258` do for theirs, and the towns it lists come from a query on the state (the player's towns of the same type with the building and an empty entrance; `game/heroes/` rules).
- Going through: a new `command.townGate.requested` `{ heroId, fromTownId, toTownId }` checked by the town domain module (`app/heroes/modules/town.module.js`), which then asks `APP_COMMAND_HERO_TELEPORT_REQUESTED` (`app/events.js:8`, handled at `app/modules/movement.module.js:49`) with the destination town's entrance, as Town Portal does (`app/heroes/modules/adventure-spells.module.js:149`), and opens that town (`APP_COMMAND_TOWN_OPEN_REQUESTED`).
- Tests: `tests/behavior/behavior.town-castle-gate.test.js`, a test town built with the builders with a `townGate` building; helpers in `tests/behavior/town-screen.utils.js` (`clickBuildingOnPicture`, `:321`; a new `queryTownGate()` beside it).

### Left for later (6.5.11)

- Inferno's town picture: 6.5.11b (built).
- The Grail's Deity of Fire (7.11); the computer using the Castle Gate and weighing Inferno's buildings (8.4); an ally's gate (allies).
- Inferno's heroes, classes and map dwellings: 6.5.12.

## 6.5.11b Inferno's town picture

The last of Inferno's town parts. Stand-ins drawn in SVG, as the Castle's, Rampart's and Tower's are: its backdrop, each of its buildings' art at the places 6.5.11a gave them (`towns.json`, `INFERNO.picture`, already the game's), and the view from its Mage Guild's window. Art only: no rule changes.

Checked against the Heroes 3 wiki's raw page source (Inferno, its gallery's town background `Inferno-in-background.png`, 800 x 374, and the RoE manual's sketch of the Upg. Fire Lake, `Lake-of-fire.jpg`; no renders of the other buildings) and the reference engine's Inferno town data (backdrop, structures and their places, no village houses, no extra animation, the Mage Guild window at 332,76).

### What the game shows

- **The backdrop**: a dark red, smoky sky with a low yellow sun on the left, black mountains along the horizon, and below them a scorched plain of red rock ridges and dark lava fields cut by glowing cracks. Small huts with pointed brown roofs and lit yellow windows stand in clusters in the bottom middle and right: they are part of the backdrop, as Tower's houses are.
- **No village houses with the hall** (the engine's Inferno data has no house structures) and **no extra animation**: `houses` stays empty, as for the Castle and Tower.
- **The buildings**, drawn after their names and the town's look (black and red stone, lava, fire; our choice where no source shows them, which is all but the Fire Lake): the castle a black spiked fortress at the top middle (222,44; 222,18 for the Castle), the halls a dark temple with horns at the left (0,174; 0,131 for the Capitol), the Mage Guild a dark tower gaining a storey per level (667,127 up to 667,35), the Tavern, Blacksmith, Marketplace and Resource Silo (a pool of mercury), the Brimstone Stormclouds a black cloud with lightning over the castle (297,0), the Castle Gate a burning arch (227,174), the Order of Fire a flaming brazier on a tower (593,104), the Imp Crucible a bubbling cauldron, the Hall of Sins a squat red hall, the Kennels a walled yard of kennels, the Demon Gate a gate of horns, the Hell Hole a glowing pit, the Fire Lake a lake of fire with rock spires and a domed tower on its shore (the manual's sketch), the Forsaken Palace a dark spired palace; the Birthing Pools steaming pools beside the Imp Crucible (614,256), the Cages iron cages beside the Kennels (10,301). Each upgrade draws its dwelling bigger, as the other towns' do.

### What we decided

- The backdrop is named "Inferno's burning plain" for the player who can't see it, and the Mage Guild window "View of Inferno's lava fields" (our wording, as the other towns').
- The Mage Guild window's view is a small copy of the backdrop (red sky, black peaks, lava), as agreed for Rampart and Tower.
- The hordes are drawn at the one place each has (the Imp Crucible's 614,256, the Kennels' 10,301). The engine also places them over the upgraded dwelling (614,221; 9,273); that waits for buildings that upgrade themselves (6.1), as the Griffin Bastion does.
- The Grail's Deity of Fire (the engine's place 24,10) isn't drawn: it comes with the Grail (7.11).

### How it is built

- `app/heroes/presentation/inferno-town-art.js` next to `tower-town-art.js` (its shape, `app/heroes/presentation/tower-town-art.js:396`): `INFERNO_TOWN_ART` with `backdropName`, `backdrop`, `buildings` keyed by the 35 building ids `INFERNO.picture` places, no `houses`, and `guildWindow`. Shapes it shares with the others come from `town-art-shapes.js`.
- Add `INFERNO: INFERNO_TOWN_ART` to `TOWN_ART` in `app/heroes/presentation/town-art.js:4`. The town screen (`app/heroes/modules/town-screen-view.module.js:194`, `:229`) and the Mage Guild view already read it by type; no module changes.
- Tests: `tests/behavior/behavior.town-picture.test.js` (an "Inferno town" describe next to "a Tower town", `:432`, with a town built like `aCloudspire`, `:144`, and `startInCloudspire`, `:152`) and `tests/behavior/behavior.mage-guild.test.js` (next to the Tower window test, `:251`). Helpers already there: `readTownBackdrop`, `readTownHouses` and `readMageGuildWindowView` (`tests/behavior/town-screen.utils.js`).
- The demo map's Brimstone and Ashenfell (`town-5`, `town-6`, `scenarios/scenario.json:148`) are Inferno towns already, for the screenshots.

### Left for later (6.5.11b)

- The hordes' place over an upgraded dwelling (6.1); the Grail's Deity of Fire (7.11).
- Animation (10.3) and real sprites (10.1).
- Inferno's heroes, classes and map dwellings: 6.5.12.

## 6.5.12 Inferno's heroes and map dwellings

Inferno's two hero classes, its sixteen heroes and its seven creature dwellings on the adventure map, all data as Tower's (6.5.10) were; and the one rule they bring: the tavern's odds for each class differ by the town type the player started as, now that two classes have odds other than the rest.

Checked against the Heroes 3 wiki's raw page source (Demoniac, Heretic, and each hero's page with its `nmb_` numbers, `{{swh|…|…}}` giving Horn of the Abyss's first and Shadow of Death's second), the game's hero class and hero tables (`HCTRAITS.TXT` and `HOTRAITS.TXT`, an English copy of the original files on GitHub), the reference engine's Inferno hero config, dwelling config and tavern code, and the game's object table (homm3tools' copy) for the dwellings' footprints.

### The hero classes

| | Demoniac | Heretic |
|---|---|---|
| Kind | Might | Magic |
| Attack / Defense / Power / Knowledge at the start | 2 / 2 / 1 / 1 | 1 / 1 / 2 / 1 |
| A level up to 9 (Attack / Defense / Power / Knowledge, %) | 35 / 35 / 15 / 15 | 15 / 15 / 35 / 35 |
| From level 10 | 30 / 30 / 20 / 20 | 20 / 20 / 30 / 30 |

- Secondary skill weights (Demoniac / Heretic): Pathfinding 4 / 4, Archery 6 / 4, Logistics 10 / 3, Scouting 5 / 3, Diplomacy 4 / 3, Navigation 4 / 2, Leadership 3 / 2, Wisdom 4 / 8, Mysticism 2 / 10, Luck 2 / 2, Ballistics 7 / 6, Eagle Eye 3 / 4, Necromancy 0 / 0, Estates 3 / 2, Fire Magic 4 / 5, Air Magic 2 / 3, Water Magic 1 / 2, Earth Magic 3 / 4, Scholar 2 / 5, Tactics 6 / 4, Artillery 5 / 4, Learning 4 / 4, Offense 8 / 4, Armorer 7 / 4, Intelligence 2 / 6, Sorcery 3 / 6, Resistance 6 / 3, First Aid 2 / 5. The wiki and the game's table agree on every number (the wiki's Interference is Horn of the Abyss's and is left out).
- Demoniacs are a might class with no spell book; every Heretic starts with one holding their spell.

### The tavern's odds

The game's class table gives each class its odds in each town type (out of 100); the engine's config holds the same numbers.

| Class | Castle | Rampart | Tower | Inferno |
|---|---|---|---|---|
| Knight, Cleric, Ranger, Druid, Alchemist, Wizard | 6 | 6 | 6 | 5 |
| Demoniac, Heretic | 5 | 5 | 5 | 6 |

- The town type is the one the player started as (the engine reads the player's starting faction, not the town the tavern is in), the same one the week's left-most hero already comes from (6.5.2, `startingTownTypes` in `game/heroes/tavern.js:111`).
- The engine picks a class by these odds among the classes with a free hero, then one of its free heroes evenly. The wiki says nothing on how heroes for hire are picked.
- The left-most hero of the week is picked the same way among the starting town type's classes, where the odds are even (two classes of 6 in their own town type).

### The heroes

| Hero | Class | Skills | Spell | Starting army (Shadow of Death) |
|---|---|---|---|---|
| Fiona | Demoniac | Advanced Scouting | – | Imps 15–25, Hell Hounds 3–4, Hell Hounds 3–4 |
| Rashka | Demoniac | Basic Scholar, Basic Wisdom | – | the class's |
| Marius | Demoniac | Advanced Armorer | – | the class's |
| Ignatius | Demoniac | Basic Tactics, Basic Resistance | – | Imps 15–25 three times |
| Octavia | Demoniac | Basic Scholar, Basic Offense | – | the class's |
| Calh | Demoniac | Basic Archery, Basic Scouting | – | Gogs 4–7 three times |
| Pyre | Demoniac | Basic Logistics, Basic Artillery | – | Imps 15–25, Ballista, Hell Hounds 3–4 |
| Nymus | Demoniac | Advanced Offense | – | the class's |
| Ayden | Heretic | Basic Wisdom, Basic Intelligence | View Earth | the class's |
| Xyron | Heretic | Basic Wisdom, Basic Scholar | Inferno | the class's |
| Axsis | Heretic | Basic Wisdom, Basic Mysticism | Protection from Air | the class's |
| Olema | Heretic | Basic Wisdom, Basic Ballistics | Weakness | the class's |
| Calid | Heretic | Basic Wisdom, Basic Learning | Haste | the class's |
| Ash | Heretic | Basic Wisdom, Basic Eagle Eye | Bloodlust | the class's |
| Zydar | Heretic | Basic Wisdom, Basic Sorcery | Stone Skin | the class's |
| Xarfax | Heretic | Basic Wisdom, Basic Leadership | Fireball | the class's |

- The class's army: Imps 15–25, Gogs 4–7, Hell Hounds 3–4 (the game's hero table and the wiki's Shadow of Death numbers agree). Horn of the Abyss's (Imps 20–30, Gogs 5–7, Hell Hounds 4–5) are left out.
- Skills and spells: the wiki and the engine agree, except the order of two heroes' skills: the wiki lists Rashka's Scholar before Wisdom and Pyre's Logistics before Artillery, the engine the other way round. As with Ufretin, Gem, Piquedram and Serena, we take the wiki's order.
- Pyre's Ballista comes on the second stack's roll, as Christian's and Torosar's do (the wiki gives 100% for all three; the repo's roll was decided in 5.11.1).
- Ayden's View Earth shows in his spell book and can't be cast until View World (4.8.8.5), as Gem's Summon Boat.
- Specialties (Fiona's Hell Hounds, Ayden's Intelligence, ...) wait for 4.4.

### The map dwellings

| Dwelling | Creature | Guards | Footprint (bottom row last) |
|---|---|---|---|
| Imp Crucible | Imp | – | `#E` |
| Hall of Sins | Gog | – | `E#` |
| Kennels | Hell Hound | – | `#E` |
| Demon Gate | Demon | – | `#E` |
| Hell Hole | Pit Fiend | 9 | `#E` |
| Fire Lake | Efreeti | 6 | `E#` |
| Forsaken Palace | Devil | 3 | `#E` |

- Footprints from the game's object table (homm3tools' copy), decoded as the earlier dwellings were (the decoder gives Marletto Tower `#E` and the Water Wheel `###` over `##E`, as we have them).
- Names and creatures: the game's object table and the engine's dwelling config agree.
- Guards: three weeks of the creature for levels 5–7 (Pit Fiends 3, Efreeti 2, Devils 1 a week), the rule of 7.4.

### What we decided

- Rashka's and Pyre's skills in the wiki's order.
- The tavern picks a class by its odds in the player's starting town type, then one of the class's free heroes evenly; a class with no odds for that town type, or a player with no starting town type, counts every class evenly.
- The demo map gets the Imp Crucible, the Hall of Sins, the Kennels and the Fire Lake on row 25 south of Brimstone and Ashenfell (entrances 6,25, 8,25, 11,25 and 14,25; the row is free). No Inferno hero, as the tavern offers them.

### How it is built

- `game/data/hero-classes.json`: `DEMONIAC` and `HERETIC` with `town: "INFERNO"`, their start, chances, weights and `startingArmy` (`IMP`, `GOG`, `HELL_HOUND`); every class gets `tavernChances` by town type (`{ "CASTLE": 6, "RAMPART": 6, "TOWER": 6, "INFERNO": 5 }`).
- `game/data/heroes.json`: the sixteen heroes; the Heretics with `spellBook: true` and `spells` (`VIEW_EARTH`, `INFERNO`, `PROTECTION_FROM_AIR`, `WEAKNESS`, `HASTE`, `BLOODLUST`, `STONE_SKIN`, `FIREBALL`); `startingArmy` only for Fiona, Ignatius, Calh and Pyre (`{ "warMachine": "BALLISTA" }` on the second stack).
- `game/data/dwellings.json`: the seven dwellings, `footprint` (`{ x: 1, y: 0 }`) for the Hall of Sins and Fire Lake, `guards` for the top three.
- `scenarios/scenario.json`: four `DWELLING` entities on row 25.
- The rule: `rollHeroForHire` in `game/heroes/tavern.js:67` picks a hero evenly from the free candidates (`pick(candidates, random)`). It becomes: the classes among the candidates, one picked by `heroClasses[class].tavernChances[startingTownType]`, then a hero of it. `startingTownType` already reaches `rollHeroesForHire` (`:136`) from `app/heroes/modules/tavern.module.js:84`; pass it on to `rollHeroForHire`.
- Tests: `tests/behavior/behavior.town-tavern.test.js`, in "the week's first hero" block's setup (`:531`, two test classes with their own town types) or a new "the tavern's odds" block beside it; the tests pick heroes with `random` in `appConfig` (`LOWEST_ROLLS`, `HIGHEST_ROLLS`, `() => roll`). The existing tests that expect a hero by roll keep their results where the classes have even odds. The heroes and dwellings themselves need no tests ("Adding a town", step 8).

### Left for later (6.5.12)

- Specialties and portraits (4.4).
- Never offering two heroes of one class at once (the engine's rule, not on the wiki): left out.
- The Demon Gate, Hell Hole and Forsaken Palace aren't on the demo map.
- Necropolis's and the later classes' odds: with their heroes.

## 6.5.13 Necropolis's creatures

The first of Necropolis's three parts (Inferno's town and heroes, 6.5.11 and 6.5.12, are planned on another branch). Too large for one PR with every ability, so in seven:

- **6.5.13a The creatures**: the twelve creatures beside the Skeletons and Skeleton Warriors we have, with the abilities the battle already reads (undead, flying, shooting, shots, double-wide, no enemy retaliation, a spell after the attack), and two small rules that are new: the Bone and Ghost Dragons lowering the enemy's morale, and the Dragons as kings for Slayer.
- **6.5.13b Regenerating and mana drain**: Wights and Wraiths back to full health at the start of their turn, the Wraiths taking 2 spell points from the enemy hero each round.
- **6.5.13c The Vampire Lords' life drain**.
- **6.5.13d The Liches' death cloud**.
- **6.5.13e The Dread Knights' death blow**.
- **6.5.13f The Zombies' disease**.
- **6.5.13g The Ghost Dragons' aging**.

Until its part, a creature fights without that ability. The demo map gets a few stacks of Necropolis's creatures as map monsters, as it got the other factions'. Recruiting them comes with Necropolis's town and its map dwellings. Necromancy waits for Necropolis's heroes.

### The creatures (6.5.13a)

Checked against the Heroes 3 wiki's raw page source (each creature's `Template:Creature/<name>` and the pages "Black Knight and Dread Knight" and "Bone Dragon and Ghost Dragon") and the reference engine's Necropolis creature data (levels, upgrades, double-wide, shots and abilities). The engine's data holds no stats, so attack, defense, damage, health, speed, growth, cost and AI value are checked against the wiki only, as the other factions' were. Where the wiki gives a Horn of the Abyss value beside the original's, the original's is used (the Ghost Dragons' AI value: 4696, not 4919).

| Creature | Tier | Att | Def | Damage | HP | Speed | Growth | Cost | AI value | Abilities |
|---|---|---|---|---|---|---|---|---|---|---|
| Skeleton (have) | 1 | 5 | 4 | 1–3 | 6 | 4 | 12 | 60 | 60 | undead |
| Skeleton Warrior (have) | 1 | 6 | 6 | 1–3 | 6 | 5 | 12 | 70 | 85 | undead |
| Walking Dead | 2 | 5 | 5 | 2–3 | 15 | 3 | 8 | 100 | 98 | undead |
| Zombie | 2 | 5 | 5 | 2–3 | 20 | 4 | 8 | 125 | 128 | undead, disease (6.5.13f) |
| Wight | 3 | 7 | 7 | 3–5 | 18 | 5 | 7 | 200 | 252 | undead, flies, regenerating (6.5.13b) |
| Wraith | 3 | 7 | 7 | 3–5 | 18 | 7 | 7 | 230 | 315 | as the Wight, mana drain (6.5.13b) |
| Vampire | 4 | 10 | 9 | 5–8 | 30 | 6 | 4 | 360 | 555 | undead, flies, no enemy retaliation |
| Vampire Lord | 4 | 10 | 10 | 5–8 | 40 | 9 | 4 | 500 | 783 | as the Vampire, life drain (6.5.13c) |
| Lich | 5 | 13 | 10 | 11–13 | 30 | 6 | 3 | 550 | 848 | undead, shoots, 12 shots, death cloud (6.5.13d) |
| Power Lich | 5 | 13 | 10 | 11–15 | 40 | 7 | 3 | 600 | 1079 | undead, shoots, 24 shots, death cloud (6.5.13d) |
| Black Knight | 6 | 16 | 16 | 15–30 | 120 | 7 | 2 | 1200 | 2087 | undead, double-wide, curses |
| Dread Knight | 6 | 18 | 18 | 15–30 | 120 | 9 | 2 | 1500 | 2382 | as the Black Knight, death blow (6.5.13e) |
| Bone Dragon | 7 | 17 | 15 | 25–50 | 150 | 9 | 1 | 1800 | 3388 | undead, flies, double-wide, enemy morale −1, king of the first group |
| Ghost Dragon | 7 | 19 | 17 | 25–50 | 200 | 14 | 1 | 3000 + 1 mercury | 4696 | as the Bone Dragon, aging (6.5.13g) |

- Each basic creature gets `upgradesTo` its upgrade (both sources agree on the pairs).
- Undead already does all it does here: −1 morale for an army with undead, no morale of their own, immune to mind spells, Destroy Undead, and the spells that leave undead out.
- The Unearthed Graves' +6 Skeletons a week come with Necropolis's town.

### The Knights' curse (6.5.13a)

- The wiki ("Black Knight and Dread Knight", Special Ability: Curse): a 20% chance to put Advanced Curse on the struck stack for 3 rounds after attacking it.
- The reference engine: a spell after the attack, Curse, with a chance of **25**, and no level or rounds given.
- The battle's `spellAfterAttack` (the Unicorns' Blind, `game/heroes/battle.js:1245`) already casts any lasting spell with a chance, rounds and skill level, rolls the target's resistance and leaves out what is immune (undead can't be cursed, `notOnUndead` on Curse). So the curse is data: `{ "spell": "CURSE", "chance": 20, "rounds": 3, "skill": 2 }` (the wiki's 20%, agreed over the engine's 25%).

### The Dragons' morale (6.5.13a)

Checked against the wiki ("Bone Dragon and Ghost Dragon": the enemy's morale −1 "until the end of combat, even if all Ghost Dragons die", "not cumulative") and the engine's creature data (`MORALE` −1, battle-wide, on the opposite side, one bonus however many stacks).

- An army facing Bone or Ghost Dragons has its morale lowered by 1 for the whole battle: −1 in all, however many stacks.
- It counts with no hero too, for map monsters' Dragons against the player; the Dragons' own side is unchanged.
- Counted when the battle starts, as the side's morale is now, so it lasts after the Dragons die (the wiki says so).
- Stacks with no morale (undead, non-living, war machines) are unaffected, as for any morale.
- Built as the Devils' luck is (`enemyLuckOf`, `game/heroes/battle.js:301`): a creature's `enemyMorale` (−1 on both Dragons), the lowest counting, added where the side's morale is worked out (`game/heroes/battle.js:337`). The battle's hero window (`game/heroes/battle-hero-window.js:24`) shows neither the Devils' luck nor this, as now.
- Morale can go below 0 here and freeze a stack, unlike luck below 0, which does nothing.

### Kings of the first group (Dragons, 6.5.13a)

- Bone and Ghost Dragons are kings of the first group, as the Green and Gold Dragons: Slayer's Attack reaches them from Basic (the engine's `KING` 0 "affected by Slayer with no expertise"; the wiki's Slayer page lists dragons). `king: 1`, as on the Green Dragons.

### How it is built (6.5.13a)

- The creatures are entries in `game/data/monsters.json` with `faction: "NECROPOLIS"`, the abilities the battle already reads (`undead`, `flying`, `doubleWide`, `ranged`, `noRetaliation`, `shots`), `spellAfterAttack` on both Knights and `king: 1` and `enemyMorale: -1` on both Dragons.
- `enemyMoraleOf` beside `enemyLuckOf` in `game/heroes/battle.js`.
- The demo map gets Walking Dead, Wights, Vampires, Liches, Black Knights and Bone Dragons as map monsters near the Inferno ones (`node scripts/demo-map.mjs` for free tiles).
- Tests:
  - `tests/behavior/behavior.battle-morale-and-luck.test.js`, a `describe("the enemy's Bone Dragons")` beside the Devils' (`:393`), with a builder creature that has `enemyMorale: -1`.
  - The curse: the Unicorns' `spellAfterAttack` tests (`tests/behavior/behavior.battle-blinding-attack.test.js`) cover the rule; one test that a creature whose attack casts Curse makes the struck stack do its minimum damage shows the ability isn't tied to Blind.
  - No tests for the creature data itself (AGENTS.md).

### Left for later (6.5.13a)

- Regenerating and mana drain, life drain, the death cloud, the death blow and disease, aging: 6.5.13b to 6.5.13g.
- The creature popup shows no abilities yet, so it lists none of these.
- The battle hero window's morale and luck with the enemy's Devils and Dragons.
- Necropolis's town (Unearthed Graves, Skeleton Transformer, Necromancy Amplifier, Cover of Darkness) and its heroes and map dwellings, Necromancy with them.

## 6.5.13b Regenerating and mana drain

### The rules

Checked against the Heroes 3 wiki's raw page source ("Wight and Wraith", "Regeneration", the Restoration of Erathia manual quoted there) and the reference engine (its Necropolis creature data, and the battle flow that applies both at a stack's turn).

- **Regenerating** (Wights and Wraiths): the top creature of the stack gets back up to 50 health as the stack's turn starts (the wiki's "Regeneration": "regain 50 health each combat round"; the engine: 50, clamped to the health lost). Wights and Wraiths have 18 health, so in practice the top one is back to full. Creatures already killed stay dead.
- Once a round: not again when a stack that waited gets its turn back (the engine: "only during first turn attempt in each round").
- **Mana drain** (Wraiths): as a Wraith stack's turn starts, the enemy hero loses 2 spell points, or what is left if fewer (the wiki: "2 spell points per round from the enemy hero ... per Wraith stack", 7 stacks drain 14; the engine: 2, at most the hero's spell points, once a round per stack).
- With no enemy hero (the player's Wraiths against map monsters), nothing is drained.
- Neither has a combat log line in either source (the engine shows only an animation and a sound).
- The points are gone after the battle too: spell points are the hero's, as a spell cast in battle.

### What we decided (6.5.13b)

- Both are checked as the stack's turn starts, before the bad morale roll, so a Wraith that freezes still regenerates and drains (the engine runs its turn effects before fear and morale).
- A blind or paralysed stack gets no turn here, so it neither regenerates nor drains; the engine still regenerates it. Left as it is: our blind stacks are skipped in the turn order (open question to the user).
- No log line, as the game shows none. Each has its own animation on the stack: green light rising for regeneration (only when the top creature was wounded), a violet swirl for the drain. A stack's animations play one after another, so the drain follows the regeneration.

### How it is built (6.5.13b)

- Data: `regeneration: 50` on Wights and Wraiths, `manaDrain: 2` on Wraiths in `game/data/monsters.json`; read into the stack beside `magicDamper` (`game/heroes/battle.js:99`).
- Regenerating is worked out from the battle alone, so it is no new fact: in `startTurnOf` (`game/heroes/battle.js:616`), when the starting stack has `regeneration` and hasn't waited (`hasWaited`, `:587`), its `topHealth` goes up to the health lost, at most the regeneration (as `healTopCreature`, `:1528`). `startTurnOf` runs at every turn start, from `endTurn` (`:643`) and `waitStack`.
- Mana drain changes the hero's spell points, kept by `game/heroes/state/hero-details.js` (spent by `fact.battle.spell.cast`, `:225`), so it is a new saved fact, `fact.battle.spellPoints.drained` `{ heroId, stackId, spellPoints }` in `app/events.js` beside `APP_FACT_BATTLE_SPELL_CAST` (`:154`):
  - `battle.module.js`'s `continueBattle` (`app/heroes/modules/battle.module.js:812`) emits it before `freezesInPanic` when the active stack drains, hasn't drained this round and the enemy hero has spell points.
  - The battle remembers `drainedStackIds`, cleared with the round in `endTurn` as `moraleStackIds` is (`game/heroes/battle.js:654`).
  - `hero-details.js` takes the points off, as `spendSpellPoints`.
- Tests: `tests/behavior/behavior.battle-regeneration.test.js` and `tests/behavior/behavior.battle-mana-drain.test.js`, with builder creatures (`aCreatureDefinition().withRegeneration(50)`, `.withManaDrain(2)`); the health is read from the creature window (`tests/behavior/creature-window.utils.js`), the spell points with `readBattleSpellPoints` and `readBattleHeroSpellPoints` (`tests/behavior/battle.utils.js:532`, `:591`).

### Left for later (6.5.13b)

- The Trolls' regeneration comes with Stronghold's creatures, and the Elixir of Life's with the combination artifacts that are still missing; both reuse `regeneration`.
- The creature popup lists no abilities yet.

## 6.5.13c The Vampire Lords' life drain

### The rules

Checked against the Heroes 3 wiki's raw page source ("Vampire and Vampire Lord", Special Ability: Life Drain; `Translation_Data/GENRLTXT.TXT`) and the reference engine (its Necropolis creature data, `lifeDrain` at 100%, and the script and battle log line that apply it).

- After the Vampire Lords strike, and before the struck stack retaliates, they get back as much health as the strike did damage (100%): the top creature is healed, then dead Vampire Lords of the stack rise, never more than the stack started the battle with (both sources; the wiki likens it to Animate Dead / Resurrection, which `raiseStack` already does).
- At most the health the struck stack had left can be drained (the wiki); damage beyond what kills it gives nothing.
- Only from the living: nothing is drained from undead, non-living creatures (Golems, Gargoyles, Elementals) or war machines (wiki list; the engine counts only damage to living targets).
- A stack at full health drains nothing and shows nothing (the engine).
- Fire Shield burns the Vampire Lords after the drain, so it can kill risen ones (the wiki).
- The log line (`core.genrltxt.361`/`362`, then `363`/`364` when some rise), naming the drainers by their count before the drain and the struck stack by what is left of it:
  - "The Vampire Lord drains 25 life from the Pikemen." / "The Vampire Lords drain 40 life from the Pikemen."
  - followed on the same line by " and one rises from the dead." or " and 2 rise from the dead." (the game's text begins with two spaces; we drop the first sentence's full stop: "...from the Pikemen and 2 rise from the dead.", agreed with the user).
- The engine plays an animation (`SP06_`, the drain life sound) on the Vampire Lords.

### What we decided (6.5.13c)

- Worked out from the strikes already saved in `fact.battle.stack.attacked`, so no new fact: the drain is part of applying a strike, as binding and the spell after an attack are.
- An animation on the Vampire Lords, a red light drawn in, as the regeneration's green one; only when something was drained.

### How it is built (6.5.13c)

- Data: `lifeDrain: 100` on `VAMPIRE_LORD` in `game/data/monsters.json`, read into the stack beside `regeneration` and `manaDrain` (`turnStartTraitsOf`, `game/heroes/battle.js:106`, or a trait of its own beside `binds`, `:215`).
- `applyStrike` (`game/heroes/battle.js:1411`): when the striker has `lifeDrain`, the strike isn't a Fire Shield burn, the struck stack is living (not `undead`, `nonLiving` or `warMachine`) and the striker is wounded, drain `min(damage, health the struck stack had left) * lifeDrain / 100` with `raiseStack` (`:1780`, which caps at `initialCount`), push a `lifeDrain` effect on the striker and the log line after the damage line. Retaliation strikes go through the same function, so a retaliating Vampire Lord drains too (the engine runs the same after-attack step for a retaliation; the wiki says nothing; agreed with the user). A Clone counts as living and can be drained, capped at its health (agreed with the user).
- The view: a `lifeDrain` entry beside `regeneration` in `app/heroes/modules/battle-view.module.js:85`, with its CSS.
- Tests: `tests/behavior/behavior.battle-life-drain.test.js`: the player's stack (no retaliation of its own, so the drainers aren't wounded again) wounds builder drainers, which drain on their own turn.

### Left for later (6.5.13c)

- The creature popup lists no abilities yet.
- Soul steal and the drain of other creatures (Horn of the Abyss) are left out.

## 6.5.13d The Liches' death cloud

### The rules

Checked against the Heroes 3 wiki's raw page source ("Lich and Power Lich", Special Ability: Death Cloud, and the Restoration of Erathia manual quoted there: "always causes damage in the target hex but also attacks all non-undead creatures in adjacent hexes"; `Translation_Data/GENRLTXT.TXT` for the log) and the reference engine (the Liches' `SPELL_LIKE_ATTACK` with its `deathCloud` ability: range 0–1, damage, "not magical", and its target condition leaving out non-living, mechanical, siege weapons, undead and gargoyles). It is the Magogs' fireball (6.5.8d) with one difference: who the cloud spares.

- **What it hits**: a shot of Liches or Power Liches also hits every stack on the six hexes around the struck hex, friend or foe, each stack once, a double-wide one standing on two of them too (both sources).
- **Only the living around**: undead and non-living creatures (Golems, Gargoyles, later the Elementals) on the hexes around take nothing (the wiki's immunity list; the engine's target condition). Both sources also spare war machines; we decided against them (below). The struck stack itself always takes the shot, undead or not (the wiki: "the immunity only concerns the Cloud").
- **Shots only**: Liches in melee and their strike back hit only their target (the wiki: "only works when they attack at range"; the engine, as for the Magogs).
- **Not a spell**: spell immunity, magic resistance, the Golems' spell damage reduction and the Protection spells don't stop or lower it (the engine's "not magical"; the wiki says nothing beyond its immunity list).
- **Damage**: each stack around takes its own roll against its own Defense, halved for distance and walls from where it stands; luck doubles only the target's; the stacks around are hit even when the shot kills the target; no strike back, no Fire Shield burn (as the fireball, the engine; the wiki: "the amount is calculated individually").
- **Combat log**: as the Magogs': "The Liches do 90 damage." (`core.genrltxt.377`), then "12 creatures perish." (`378`, `379`) when a stack around was hit.
- **The burst**: one cloud over the struck hex and the six around it (the engine's `SP04_`, the death cloud sound), labelled "Death Cloud".
- **The computer's Liches** weigh a shot by the whole cloud, as the Magogs; their own undead stacks next to the target cost nothing.
- Necropolis's arrow towers shoot without the cloud (the wiki); they come with Necropolis's town.

### What we decided (6.5.13d)

- Refactor first: the Magogs' `fireball: true` becomes `areaShot: { "name": "Fireball" }`, and the Liches get `areaShot: { "name": "Death Cloud", "livingOnly": true }`, so the two share one finder (`fireballTargetFinder`, `game/heroes/battle.js:1938`), one saved field (`fireball`, `game/heroes/battle-damage.js:305`, renamed `areaShot` with its hex and name) and one burst effect (`fireballEffects`, `game/heroes/battle.js:1397`, which hard-codes `'Fireball'`). Saved games keep loading: a saved `fireball` hex is read as a Fireball burst.
- War machines on the hexes around are hit by the cloud, against both sources: the owner's call.
- `livingOnly` leaves out the undead and the non-living around (not `isLiving`, `game/heroes/battle.js:1415`, which also leaves out war machines).

### How it is built (6.5.13d)

- Data: `areaShot` on `MAGOG`, `LICH`, `POWER_LICH` in `game/data/monsters.json`; read at `game/heroes/battle.js:219` in place of `fireball`.
- The view: `areaBurst` (`app/heroes/modules/battle-view.module.js:1059`) already labels the burst with its `spellName`; a dark-green colour for the Death Cloud beside the fireball's CSS.
- Tests: `tests/behavior/behavior.battle-death-cloud.test.js`, built as `behavior.battle-fireball.test.js` (`aFight`, `aCaster` from `battle-lasting-spells.fixtures.js`; `shootAt`, `readBattleStacks`, `readBattleEffects`, `readCombatMessages` from `battle.utils.js`), with a builder creature `.withAreaShot({ name: 'Death Cloud', livingOnly: true })`; the fireball tests move to `.withAreaShot({ name: 'Fireball' })`.

### Left for later (6.5.13d)

- The hover's damage estimate shows only the target's, as for the fireball.
- The creature popup lists no abilities.
- Necropolis's arrow towers (with its town).

## 6.5.13e The Dread Knights' death blow and 6.5.13f the Zombies' disease

One section for both, built in two PRs: the death blow (6.5.13e), then the disease (6.5.13f). The rules, decisions and build steps below say which part each belongs to.

### The rules

Checked against the Heroes 3 wiki's raw page source ("Black Knight and Dread Knight", Special Ability: Death Blow; "Walking Dead and Zombie", Special Ability: Disease; the Restoration of Erathia manual quoted on both; `Translation_Data/GENRLTXT.TXT` for the log) and the reference engine (the Necropolis creature data: the Dread Knights' double damage chance 20, the Zombies' spell after the attack, Disease, chance 20; the Disease ability spell; the attack flags rolled for every attack and the damage factors).

**Death blow** (Dread Knights, 6.5.13e):

- Each attack has a 20% chance of doubling the **base** damage (both sources). The wiki: Offense, luck and the Attack-Defense difference are not doubled; the engine: one more +100% added beside luck's, not multiplied. So it is built as the Ballista's double damage and luck already are (`DOUBLED_BONUS`, `LUCKY_BONUS`, `game/heroes/battle-damage.js:20`): a lucky death blow does three times the base damage.
- Rolled for every attack, the strike back included (the engine rolls the attack flags for each attack, a counter too; the wiki says "when attacking a creature stack" and nothing more).
- The log, before the damage line, as the luck line is: "The Dread Knights do double damage!" / "The Dread Knight does double damage!" (`core.genrltxt.366` / `365`, the engine prints it before the hit).
- The engine shows a death blow burst over the struck stack (its `DEATHBLO` sound).
- It works on any target, undead and non-living too (neither source limits it).

**Disease** (Zombies, 6.5.13f):

- After a Zombie attack, a 20% chance that the struck stack falls ill: Attack −2 and Defense −2 for 3 rounds (both sources).
- Before the struck stack strikes back (the wiki), so the sick stack strikes back with −2 Attack.
- Living targets only: not undead, non-living or war machines (the wiki: "the living target"; the engine's Disease: not non-living, mechanical, undead or siege weapons).
- It counts as a level 2 spell: creatures immune to level 2 spells are spared (the wiki; the engine's Disease is level 2). Removed by Cure and Dispel (the wiki), as any removable spell is here.
- The log, after the damage line: "The Pikemen suddenly become very ill!" / "The Pikeman suddenly becomes very ill!" (`core.genrltxt.554` / `553`, the engine's Disease log lines).
- The engine plays the Disease animation (`SP05_`) on the struck stack.

### What we decided (6.5.13e, 6.5.13f)

- Death blow is a creature's `deathBlowChance` (20 on the Dread Knights), not the Ballista's `doubleDamageChance`, which comes from the hero's Artillery and has no log line. Both add `DOUBLED_BONUS`; the strike saves `deathBlow: true` in `fact.battle.stack.attacked`, so the log line and the burst come back on reload with no new fact.
- 6.5.13f: Disease is a spell entry `DISEASE` in `game/data/spells.json` with `special: true` (no spell book, Mage Guild, scroll or shrine gets it, as the Titans' bolt), `level: 2`, `livingOnly`, `notOnWarMachines`, `lasting.effects` `attack: -2`, `defense: -2`, and the Zombies' `spellAfterAttack: { "spell": "DISEASE", "chance": 20, "rounds": 3, "skill": 0 }`. The castMessage needs a singular form, so `castMessage` gets a one-creature text beside it (`castMessageOne`, or the message as `[one, many]`), read where `describeCastAfterHit` (`game/heroes/battle.js:1412`) names the stack.
- 6.5.13f: the Unicorns' and Knights' spell after the attack already rolls the target's magic resistance (`castAfterHit`, `game/heroes/battle.js:1302`); Disease goes through the same, so Dwarves can resist it. Neither source says; kept.
- 6.5.13f: Cure now also takes harmful spells off (the wiki's Cure; held back in `2026-11-01-lasting-spells.md` while no own stack could carry one). A stack with a harmful spell can be cured at full health. The Dendroids' binding is not a spell Cure ends (`curable: false`), as tested with binding.

### How it is built (6.5.13e, 6.5.13f)

- Data: `deathBlowChance: 20` on `DREAD_KNIGHT`, `spellAfterAttack` with Disease on `ZOMBIE` (`game/data/monsters.json:371`, `:392`), the `DISEASE` spell in `game/data/spells.json`.
- `deathBlowChance` read into the stack beside `spellAfterAttack` (`game/heroes/battle.js:222`).
- `rollStrike` (`game/heroes/battle-damage.js:104`) rolls `deathBlowChance` with `abilityRandom` and returns `deathBlow: true`. The melee `strike` (`:217`) doesn't pass `abilityRandom` yet (only shots do, for the Ballista); it does now, for the strike and the strike back.
- `strikeStack` (`game/heroes/battle.js:1471`): the line before the damage line, beside the luck one, and a `deathBlow` effect on the struck stack in `strikeEffects` (`:1389`).
- The view: a `deathBlow` entry beside `goodLuck` in `app/heroes/modules/battle-view.module.js:93` (label "Death blow"), with its CSS.
- Tests, with builder creatures (`aCreatureDefinition().withDeathBlowChance(20)`, `.withSpellAfterAttack({ spell: 'DISEASE', ... })` and a builder Disease-like spell in the definitions if the real one isn't loaded), the roll set by `appConfig: { abilityRandom }` as in `tests/behavior/behavior.battle-ballista.test.js:171`, fights from `battle-lasting-spells.fixtures.js` (`aFight`, `aCaster`, `stack`):
  - 6.5.13e: `tests/behavior/behavior.battle-death-blow.test.js`
  - 6.5.13f: `tests/behavior/behavior.battle-disease.test.js`, built as `behavior.battle-blinding-attack.test.js`; the sick stack's Attack and Defense read from the creature window (`readCreatureWindowStats`, `readCreatureWindowSpells`, `tests/behavior/creature-window.utils.js:32`, `:38`).

### Planned scenarios (6.5.13f)

`tests/behavior/behavior.battle-disease.test.js`, with a builder Zombie-like creature (`withSpellAfterAttack({ spell: 'DISEASE', chance: 20, rounds: 3, skill: 0 })`) and the roll set by `abilityRandom`:

- the Zombies hit the Pikemen with the roll under 20%: the log says "The Pikemen suddenly become very ill!" after the damage line
- the same with one Pikeman left: "The Pikeman suddenly becomes very ill!"
- the roll at 20%: no disease line, and the Pikemen's creature window shows no Disease
- the sick Pikemen's creature window shows Disease, Attack and Defense 2 lower
- the sick Pikemen strike back at the Zombies with Attack 2 lower (the disease lands before the strike back)
- the Swordsmen attack the Zombies and are struck back with the roll under 20%: the Swordsmen fall ill
- the Zombies hit undead (Skeletons) or non-living (Golems) with the roll under 20%: no disease
- a creature immune to level 2 spells is not made ill
- the Zombies' hit kills the whole stack: no disease line
- after three rounds the Pikemen are well again: their Attack and Defense are back, Disease gone from the creature window
- Cure on the sick Pikemen takes the Disease off
- the sick Pikemen after a reload: still ill, Attack and Defense still lower

Disease never shows in a spell book, Mage Guild or scroll: `special: true` is already tested for the Titans' bolt, so no test of its own.

### Left for later (6.5.13e, 6.5.13f)

- The computer doesn't weigh the death blow's or the disease's chance when it picks a target.
- The hover's damage estimate leaves the death blow out, as it leaves luck out.
- Disease's own picture over the stack and its sound (10.4).
- The death blow's sound (10.4); its burst is drawn (6.5.13e).

## 6.5.13g The Ghost Dragons' aging

### The rules

Checked against the Heroes 3 wiki's raw page source ("Bone Dragon and Ghost Dragon", Special Ability: Aging, and the Restoration of Erathia manual quoted there; `Translation_Data/GENRLTXT.TXT` for the log; `Translation_Data/SPTRAITS.TXT` for the name) and the reference engine (the Ghost Dragons' spell after the attack, Age, chance 20; the Age ability spell: level 5, −50% health to every creature, not on non-living, mechanical, war machines, undead or gargoyles; its log line takes the hit points one creature loses).

- After a Ghost Dragon attack, a 20% chance that the struck stack is aged: every creature's health is halved, rounded up (200 → 100, 25 → 13), for 3 rounds (both sources).
- Before the struck stack strikes back (the wiki), as Disease.
- Health already lost stays lost: the top creature keeps what it had minus the hit points taken off each creature, never below 1 (the wiki's Angel: 200 health, 60 taken → 40 left; 130 taken → 1 left).
- Living targets only: undead, non-living (Golems, Gargoyles, Elementals) and war machines are spared (both sources).
- A level 5 spell (the engine; the wiki lists the Black Dragons, immune to spells up to level 5, among the immune). Removed by Cure and Dispel (the wiki).
- The name is "Age" (`SPTRAITS.TXT`).
- The log, after the damage line: "The Pikemen shrivel with age, and lose 5 hit points." / "The Pikeman shrivels with age, and loses 5 hit points." (`core.genrltxt.552` / `551`); the number is what one creature loses (old health − new health).
- The engine plays the Age animation (`SP01_`) on the struck stack.

### What we decided (6.5.13g)

- Age is a spell entry `AGE` in `game/data/spells.json`, as Disease: `special: true`, `level: 5`, `livingOnly`, `notOnWarMachines`, `lasting.effects` `healthPercent: [-50, -50, -50, -50]`, and the Ghost Dragons' `spellAfterAttack: { "spell": "AGE", "chance": 20, "rounds": 3, "skill": 0 }`.
- The stack's `health` is read in many places (damage, kills, healing, Sacrifice, experience). Rather than have them all read an effect, putting Age on changes the stack's own `health` and `topHealth` (`putSpellOn`, `game/heroes/battle.js:1590`), and taking it off (rounds over, `countDownSpells` `:668`; Cure, Dispel, `removeSpellsFrom` / `removeHarmfulSpellsFrom` `:1632`) gives them back. Experience and the losses after the battle use the creature's own health, not the aged one.
- When Age ends the top creature gets back what it lost to Age, as the wiki's Cure example (min(200, 31 + 100) = 131). Neither source says what happens when the rounds run out; the engine works the same way there, so the same rule.
- A stack aged again is not halved again: its rounds start over (the engine's timed spells don't add up). Neither source says it outright.
- The cast message gets the number: `castMessage` "The %s shrivel with age, and lose %d hit points." and `castMessageOne`; `describeCastAfterHit` (`game/heroes/battle.js:1422`) fills `%d` with the hit points one creature lost.
- Magic resistance is rolled as for Disease (`castAfterHit`, `:1304`): neither source says otherwise.

### How it is built (6.5.13g)

- Data: `spellAfterAttack` with Age on `GHOST_DRAGON` (`game/data/monsters.json:613`), the `AGE` spell in `game/data/spells.json` beside `DISEASE` (`:1682`).
- `putSpellOn` and the three places spells come off (above) apply and undo `healthPercent` on `health` / `topHealth`; keep the creature's own health on the stack (`creatureHealth`, read from the definition at `game/heroes/battle.js:193`) for the undo and for experience (`:2112`).
- The creature window shows "Health 200 (100)" through `withStackValue` (`game/heroes/creature-window.js:104`) with no change.
- Tests: `tests/behavior/behavior.battle-aging.test.js`, built as `behavior.battle-disease.test.js`, with a builder Age spell and a builder dragon-like creature (`withSpellAfterAttack({ spell: 'AGE', chance: 20, rounds: 3, skill: 0 })`), the roll set by `appConfig: { abilityRandom }`; health read with `readCreatureWindowStats` (`tests/behavior/creature-window.utils.js:32`).

### Planned scenarios (6.5.13g)

`tests/behavior/behavior.battle-aging.test.js`:

- the dragons hit 10 Pikemen (health 10) with the roll under 20%: the log says "The Pikemen shrivel with age, and lose 5 hit points." after the damage line
- the same with one Pikeman left: "The Pikeman shrivels with age, and loses 5 hit points."
- an odd health is rounded up: a creature with health 25 shows Health 25 (13)
- the roll at 20%: no aging line, Health unchanged
- the aged stack's creature window shows Age and Health halved
- health already lost stays lost: a top creature at 60 of 200 keeps 60 − 100 → 1, one at 160 keeps 60
- the next hit on the aged stack kills by the halved health: the Ager's strike back of 6 on aged Pikemen (top creature 1, health 5) kills 2, not 1
- the dragons hit undead or non-living creatures with the roll under 20%: no aging
- after three rounds Health is back and the top creature has the lost hit points back
- Dispel on the aged stack takes Age off and gives the top creature its lost health back (Cure also heals, which would hide it)
- aged a second time: still halved once, Age lasts three rounds from the second hit
- after a reload: still aged, Health still halved

### Left for later (6.5.13g)

- The Wyvern Monarchs' poison, which halves health with Age (with Fortress's creatures).
- The Black Dragons' immunity comes with Dungeon's creatures (their spell immunity already spares them by level).
- The computer doesn't weigh Age's chance when it picks a target, nor see an aged stack as worth less.
- Age's own picture over the stack and its sound (10.4).

## 6.5.14 Necropolis's town

The second of Necropolis's three parts, in two:

- **6.5.14a Necropolis's town, its buildings and the Skeleton Transformer**: the town type in `towns.json` (its buildings, Hall, picture places, Mage Guild to level 5 with Necropolis's spell odds, the moat, arrow towers), so a Necropolis town can be built up and its creatures recruited; the Unearthed Graves as data; the Necromancy Amplifier and Cover of Darkness built with their descriptions only (below); and the one building no town has yet: the Skeleton Transformer. Drawn with the plain backdrop and blocks.
- **6.5.14b Necropolis's town picture**: its backdrop, its buildings' art, its Mage Guild window.

It needs only Necropolis's creatures from 6.5.13a, merged; the creatures' abilities still being built (6.5.13e on) change the battle, not the town.

Checked against the Heroes 3 wiki's raw page source (Necropolis, the `NecropolisBuildingsDwellings` template, Skeleton Transformer, Unearthed Graves, Necromancy Amplifier, Cover of Darkness, Moat, the Spell probability table, `BldgSpec.txt`, `Walls.txt`, `GENRLTXT.TXT`) and the reference engine's Necropolis town data, moat data, creature data, Skeleton Transformer window and its transform code.

### The buildings (6.5.14a)

The wiki's dwelling template gives the HotA cost first and the original's second (`swh`); we take the original's, as for Inferno.

| Building | Cost | Requires | Gives |
|---|---|---|---|
| Cursed Temple | 5 wood, 5 ore, 400 gold | Fort | Skeletons |
| Upg. Cursed Temple | 5 wood, 5 ore, 1000 gold | Cursed Temple | Skeleton Warriors |
| Graveyard | 5 ore, 1000 gold | Cursed Temple | Walking Dead |
| Upg. Graveyard | 5 wood, 5 ore, 1000 gold | Graveyard | Zombies |
| Tomb of Souls | 5 wood, 5 ore, 1500 gold | Cursed Temple | Wights |
| Upg. Tomb of Souls | 5 mercury, 1500 gold | Tomb of Souls | Wraiths |
| Estate | 5 wood, 5 ore, 2000 gold | Graveyard | Vampires |
| Upg. Estate | 10 wood, 10 crystal, 10 gems, 2000 gold | Estate, Necromancy Amplifier | Vampire Lords |
| Mausoleum | 10 ore, 10 sulfur, 2000 gold | Mage Guild 1, Graveyard | Liches |
| Upg. Mausoleum | 5 ore, 5 sulfur, 2000 gold | Mausoleum | Power Liches |
| Hall of Darkness | 10 wood, 10 ore, 6000 gold | Estate, Mausoleum | Black Knights |
| Upg. Hall of Darkness | 5 ore, 2 mercury, 2 sulfur, 2 crystal, 2 gems, 3000 gold | Hall of Darkness | Dread Knights |
| Dragon Vault | 5 wood, 5 ore, 5 of each rare resource, 10000 gold | Hall of Darkness | Bone Dragons |
| Upg. Dragon Vault | 5 wood, 5 ore, 20 mercury, 15000 gold | Dragon Vault | Ghost Dragons |
| Skeleton Transformer | 1000 gold | Cursed Temple | turns a stack into Skeletons (below) |
| Unearthed Graves | 1000 gold | Skeleton Transformer | +6 Skeletons a week (horde) |
| Necromancy Amplifier | 1000 gold | Mage Guild 1 | +10% Necromancy for every hero of the owner (with Necromancy, 6.5.15) |
| Cover of Darkness | 1000 gold | Fort | shrouds 20 tiles around the town from the other players (later, below) |

- Costs: the wiki (dwelling template and building pages). Requirements: the engine's town data and the wiki's building pages, which agree for the special buildings (the dwelling template has none). The Upg. Estate needing the Necromancy Amplifier is the engine's; the wiki's Estate page doesn't say (to check while building: the wiki's Vampire Lord / Estate page).
- Hall, five rows (the engine): halls, forts, Tavern, Blacksmith; Marketplace and Resource Silo, Mage Guild 1–5, Necromancy Amplifier, Shipyard; Cover of Darkness, Skeleton Transformer, Unearthed Graves; dwellings 1–4; dwellings 5–7. Necropolis has a Shipyard (shared `buildings.json` entry).
- The Blacksmith sells the First Aid Tent; the Resource Silo makes 1 wood and 1 ore a day, as the Castle's (engine data).
- Descriptions (`BldgSpec.txt`): "The Skeleton Transformer allows you to convert any creature into a skeleton.", "The Unearthed Graves increase Skeleton production by 6 per week.", "The Necromancy Amplifier increases the Necromancy skill of all heroes you control (with the Necromancy skill) by 10%.", "The Cover of Darkness covers your city with a permanent shroud to all other players." Dwellings: "The <dwelling> allows you to recruit <creatures>." as the other towns'.
- Structures for the arrow towers: Skeleton Transformer, Necromancy Amplifier and Cover of Darkness are; the Unearthed Graves say `structure: false` as the other hordes do.

### Mage Guild

- Up to level 5. Weights per slot: the wiki's Spell Slot Probabilities table, Necropolis's column (each level adds to 100). Never: Bless, Cure, Destroy Undead, Hypnotize, Prayer, Magic Mirror, Summon Fire and Water Elemental (the table's zeros and the wiki's Necropolis page agree).
- Necropolis is the only town offering Death Ripple (50 of level 2) and Animate Dead (16 of level 3). Spells not castable yet are offered anyway, as before.

### Walls

- Moat (a boneyard): 70 damage, Defense -3, the Castle's hexes and rules (wiki Moat; engine moat data, same hexes as the Castle's). Named "Moat", the keep "Main Building" (`Walls.txt`, Necropolis's rows), as Inferno's.
- Arrow towers as Rampart's and Inferno's.

### The Skeleton Transformer

Checked in the engine's transformer window and transform code; the wiki gives what each creature becomes. The original's window isn't described in any source we can read.

- **Opening it.** Clicking the Skeleton Transformer on the town picture (or its Hall slot once built) opens the "Skeleton Transformer" window over the town screen. Its army is the visiting hero's; with no visiting hero, the town's garrison (the engine).
- **The window.** Two areas: "Holding Area" on the left with "Move creatures to the Transformer to create Skeletons", "Skeleton Transformer" on the right with "Creatures in the Transformer will become Skeletons" (`core.genrltxt.485` to `488`). Each of the army's stacks starts in the holding area, its creature and count; clicking a stack moves it to the other side. Buttons: Move all (every stack to the transformer), Convert, Cancel. Their tooltips are the game's help texts, which can't be read from here: our wording.
- **Convert.** Every stack in the transformer becomes the same number of Skeletons, in its slot. Green and Gold Dragons become Bone Dragons; Bone and Ghost Dragons become Skeletons, as every other creature does, Skeleton Warriors and other undead included (the wiki; the engine marks the living dragons, Hydras, Sea Serpents and Couatls, of which we have only the two Rampart dragons; a creature's data says what it becomes, so later dragons and Hydras are data).
- It is free, and works any number of times a day.
- After Convert the window stays open with the army redrawn, every stack back in the holding area (agreed with the user). Cancel closes it with nothing changed.
- Saved as the army's change: `fact.hero.army.changed` or `fact.town.garrison.changed`, as the stack upgrade does (`app/heroes/modules/stack-upgrade.module.js:46`).

### What we decided

- The Transformer comes with the town (6.5.14a) rather than in a part of its own, as the Castle Gate came with Inferno's.
- The Necromancy Amplifier is built and listed with its description, but does nothing until Necromancy exists (6.5.15). The Cover of Darkness likewise does nothing until another player's fog of war can be covered again (with the Cover of Darkness map object, 7.18): our computer players don't read fog yet beyond exploring.
- The demo map: one neutral Necropolis town near the first hero with a Fort and Cursed Temple, so the Transformer can be built; place it with `node scripts/demo-map.mjs`.

### How it is built (6.5.14a)

- Necropolis is an entry in `towns.json` beside `INFERNO`; its dwellings, horde (`horde: { tier: 1, amount: 6 }`) and the two buildings with no effect yet are data. Its spells' weights are `mageGuildChances.NECROPOLIS` in `game/data/spells.json`; its moat is `moat` with `damage: 70`.
- The Skeleton Transformer building has `skeletonTransformer: true`; `openedBy` in `game/heroes/town-picture.js:50` returns `{ opens: 'skeleton-transformer' }` for it, so the town screen marks it `data-town-action` (`app/heroes/modules/town-screen-view.module.js:211`), as the Castle Gate is.
- What a creature becomes: `skeletonTransformsTo: "BONE_DRAGON"` on `GREEN_DRAGON` and `GOLD_DRAGON` in `monsters.json`; otherwise `SKELETON`. A pure rule in `game/heroes/skeleton-transformer.js` (the army after transforming the given slots).
- A view module `app/heroes/modules/skeleton-transformer-view.module.js` (window in `index.html`, one `role="dialog"` section) listens for the click as `marketplace-view.module.js:207` does, and on Convert emits `command.skeletonTransformer.requested { townId, heroId, slots }`; a domain module `app/heroes/modules/skeleton-transformer.module.js` checks the town is the viewing player's, has the building, and the hero is visiting it, then emits the army's fact (`viewingPlayersArmy`, `game/heroes/state/armies.js:7`).
- Tests: `tests/behavior/behavior.town-skeleton-transformer.test.js`, with a test town built with `aTownDefinition()` and a `skeletonTransformer` building, as `behavior.town-castle-gate.test.js` builds its gate town; helpers beside `clickBuildingOnPicture` (`tests/behavior/town-screen.utils.js:321`): `readTransformerHoldingArea()`, `readTransformerSide()`, `clickTransformerStack()`, `convertInTransformer()`; armies read with `readVisitingHeroArmy` and `readGarrison`.

- Built: the town is `NECROPOLIS` in `game/data/towns.json` (picture places from the game's town data, the Castle's moat hexes with 70 damage, Inferno's arrow towers); Necropolis's spell odds are `mageGuildChances.NECROPOLIS` in `spells.json`, checked against the wiki's slot table (each level adds to 100). The Transformer's rule is `game/heroes/skeleton-transformer.js`; `skeleton-transformer.module.js` answers `command.skeletonTransformer.open.requested` with `ui.skeletonTransformer.opened` and `command.skeletonTransformer.requested` with the army's fact, then reopens the window; `skeleton-transformer-view.module.js` draws the window (`skeleton-transformer-template` in `index.html`). Demo map: neutral Gravemoor (`town-7`, at 17,24) with a Fort and Cursed Temple.

## 6.5.14b Necropolis's town picture

The last of Necropolis's town parts. Stand-ins drawn in SVG, as the other four towns' are: its backdrop, each of its buildings' art at the places 6.5.14a gave them (`towns.json`, `NECROPOLIS.picture`, already the game's), the village houses that come with the hall, and the view from its Mage Guild's window. Art only: no rule changes.

Checked against the Heroes 3 wiki's raw page source (Necropolis, its gallery's town background `Necropolis-in-background.png`, 800 x 374, and its renders of the Castle, Mage Guild and Town Hall) and the reference engine's Necropolis town data (backdrop, structures and their places, three village house groups, one extra animation, the Mage Guild window at 332,76, the same for every town).

### What the game shows

- **The backdrop** (checked against an in-game screenshot the user gave, 802 x 376): a night scene. A dark, stormy blue-grey sky with heavy clouds; dark mountains along the horizon; a tall jagged brown-grey crag on the right reaching the top of the picture; rocky slopes behind the buildings; and across the whole lower third a graveyard: grey tombstones, crosses and small crypts on dark earth, thickest at the bottom. The stone pier of the Shipyard runs into dark water at the bottom right.
- **The village houses**: like Rampart, Necropolis adds groups of houses as the hall grows: one with the Town Hall (at 0,241), one with the City Hall (321,255) and one with the Capitol (475,257) (the engine's town data). Not clickable, not hovered, as Rampart's. Drawn as dark stone houses with grey roofs (our choice: no render).
- **The buildings**, drawn after the user's in-game screenshot (every building in it, matched by the places in `NECROPOLIS.picture`):
  - Cover of Darkness (18,0): a plume of grey-black smoke rising from the castle into the sky.
  - Castle (34,18) and Fort/Citadel (138,66): a grey stone keep with tall square towers, pointed spires and arched gates, standing on the rocks left of centre.
  - Hall of Darkness (0,31): a black gothic hall with spired towers and a big pointed window at the far left.
  - Tomb of Souls (0,187): a ruined grey stone tower with tall arched windows at the bottom left.
  - Cursed Temple (80,222): a pale stone temple with columns, a pediment and steps, skeletons at its sides; the Unearthed Graves are open graves in front of it.
  - Mausoleum (222,171): a stepped stone pyramid with a great skull on top and glowing orange windows.
  - Necromancy Amplifier (307,61): a slim tower with a glowing red glass column and a dome.
  - Mage Guild (341,116 to 343,35): a stepped grey stone tower, each level a narrower storey with arched windows.
  - Resource Silo (276,185) and Marketplace (347,215): small stone shrines and arched gateways below the Mage Guild.
  - Blacksmith (382,252) and Skeleton Transformer (247,275): a glowing red altar/pit in the middle of the graveyard and a dark stone grinder.
  - Halls (468,76 to 481,26): a dark gothic cathedral with a tall spire; the Capitol is the full cathedral.
  - Tavern (508,189): a low stone house with lit, stained-glass windows.
  - Graveyard (502,223): a fenced field of tombstones and coffins.
  - Estate (607,212): a manor of pale stone with dark red, flared roofs on the right.
  - Dragon Vault (663,25): a crypt cut into the crag at the top right, with a dragon's bones over its doors.
  - Upgrades draw the same building bigger, as the other towns' do.
  - Not drawn: the glowing obelisk with the golden pyramid in the middle, which is the Grail's Soul Prison (7.11).
- **The Unearthed Graves**: the engine puts the horde at the Cursed Temple's own place (80,222), drawn over it: open graves around the temple. Our data has it there already. As for the other towns' hordes, its place over the upgraded temple (64,222) waits for buildings that upgrade themselves (6.1).
- **The Shipyard** (617,265) is drawn as a stone pier, as the other towns' with a Shipyard.

### What we decided

- The backdrop is named "Necropolis's graveyard at night" for the player who can't see it, and the Mage Guild window "View of Necropolis's graveyard" (our wording, as the other towns').
- The Mage Guild window's view is a small copy of the backdrop (night sky, the crag, tombstones), as agreed for the other towns.
- The houses come in this part, as Rampart's did.
- The Grail's Soul Prison (the engine's place 410,88) isn't drawn: it comes with the Grail (7.11). The extra animation (25,279) waits for animation (10.3).

### How it is built

- `app/heroes/presentation/necropolis-town-art.js` next to `inferno-town-art.js` (its shape, `app/heroes/presentation/inferno-town-art.js:399`): `NECROPOLIS_TOWN_ART` with `backdropName`, `backdrop`, `buildings` keyed by the building ids `NECROPOLIS.picture` places (35), `houses` with `hallsShowingThem` as Rampart's (`app/heroes/presentation/rampart-town-art.js:460`), and `guildWindow`. Shapes it shares with the others come from `town-art-shapes.js`.
- Add `NECROPOLIS: NECROPOLIS_TOWN_ART` to `TOWN_ART` in `app/heroes/presentation/town-art.js:6`. The town screen (`app/heroes/modules/town-screen-view.module.js:37`, `:194`, `:221`) and the Mage Guild view already read it by type; no module changes.
- Tests: `tests/behavior/behavior.town-picture.test.js` (a "Necropolis town" describe after "an Inferno town", `:488`, with a town built like `aBrimstone`, `:165`, and `startInBrimstone`, `:173`; the houses' `test.each` as Rampart's, `:402`) and `tests/behavior/behavior.mage-guild.test.js` (next to the Inferno window test, `:260`). Helpers already there: `readTownBackdrop`, `readTownHouses` (`tests/behavior/town-screen.utils.js:274`, `:280`) and `readMageGuildWindowView` (`:518`).
- The demo map's Gravemoor (`town-7`, `scenarios/scenario.json:150`) is a neutral Necropolis town; for the screenshots a hero walks in to take it, or the screenshot run gives it more buildings.

### Left for later (6.5.14b)

- The Unearthed Graves over the upgraded temple (6.1); the Soul Prison (7.11).
- Animation (10.3) and real sprites (10.1).
- Necropolis's heroes, classes, Necromancy and map dwellings: 6.5.15.

### Left for later (6.5.14)

- Necropolis's town picture: 6.5.14b.
- The Necromancy Amplifier's effect, with Necromancy: 6.5.15 (Necropolis's heroes and map dwellings).
- The Cover of Darkness's shroud: with the Cover of Darkness map object (7.18).
- The Grail's Soul Prison (7.11); the computer using the Transformer and weighing Necropolis's buildings (8.4).

## 6.5.15 Necropolis's heroes, map dwellings and Necromancy

Too large for one PR with Necromancy, a battle rule of its own. Proposed split:

- **6.5.15a Necropolis's heroes and map dwellings**: its two hero classes, its sixteen heroes and its seven creature dwellings on the adventure map, and Necropolis's column in every class's tavern odds. All data, as Inferno's (6.5.12) were.
- **6.5.15b Necromancy and the Necromancy Amplifier**: raising Skeletons after a won battle, the Amplifier's +10%; planned with its own sources check when it comes.

## 6.5.15a Necropolis's heroes and map dwellings

Checked against the Heroes 3 wiki's raw page source (Death Knight, Necromancer, and each hero's page, `{{swh|…|…}}` giving Horn of the Abyss's first and Shadow of Death's second), the game's hero class and hero tables (`HCTRAITS.TXT` and `HOTRAITS.TXT`, an English copy of the original files on GitHub), the reference engine's Necropolis hero config, hero class config and dwelling config, and the game's object table (homm3tools' copy) for the dwellings' footprints.

### The hero classes

| | Death Knight | Necromancer |
|---|---|---|
| Kind | Might | Magic |
| Attack / Defense / Power / Knowledge at the start | 1 / 2 / 2 / 1 | 1 / 0 / 2 / 2 |
| A level up to 9 (Attack / Defense / Power / Knowledge, %) | 30 / 25 / 20 / 25 | 15 / 15 / 35 / 35 |
| From level 10 | 25 / 25 / 25 / 25 | 25 / 25 / 25 / 25 |

- Secondary skill weights (Death Knight / Necromancer): Pathfinding 4 / 6, Archery 5 / 2, Logistics 5 / 4, Scouting 4 / 2, Diplomacy 2 / 4, Navigation 8 / 5, Leadership 0 / 0, Wisdom 6 / 8, Mysticism 4 / 6, Luck 1 / 1, Ballistics 7 / 5, Eagle Eye 4 / 7, Necromancy 10 / 10, Estates 0 / 3, Fire Magic 1 / 2, Air Magic 2 / 3, Water Magic 3 / 3, Earth Magic 4 / 8, Scholar 2 / 6, Tactics 5 / 2, Artillery 5 / 3, Learning 4 / 4, Offense 7 / 3, Armorer 5 / 2, Intelligence 5 / 6, Sorcery 4 / 6, Resistance 5 / 1, First Aid 0 / 0. The wiki and the game's table agree on every number (the wiki's Interference is Horn of the Abyss's and is left out).
- Leadership and First Aid at 0: a Necropolis hero is never offered them on level-up, by the weights alone (no rule of its own).
- Unlike other might classes, every Death Knight starts with a spell book holding their spell (the wiki's class page; every Death Knight in the engine's config has a spell).
- The class's army (both classes): Skeletons 20–30, Walking Dead 4–6, Wights 4–6 (the game's hero table and the wiki's Shadow of Death numbers agree; Horn of the Abyss gives Walking Dead 6–8).

### The tavern's odds

The game's class table, Necropolis's column (and the Inferno column the new classes need):

| Class | Castle | Rampart | Tower | Inferno | Necropolis |
|---|---|---|---|---|---|
| Knight, Cleric, Ranger, Druid, Alchemist, Wizard | 6 | 6 | 6 | 5 | 5 |
| Demoniac, Heretic | 5 | 5 | 5 | 6 | 6 |
| Death Knight, Necromancer | 5 | 5 | 5 | 6 | 6 |

The rule is 6.5.12's; only the data grows. The engine's `defaultTavern` of 5 for both classes is its fallback, not these odds.

### The heroes

| Hero | Class | Skills | Spell | Starting army (Shadow of Death) |
|---|---|---|---|---|
| Straker | Death Knight | Basic Necromancy, Basic Resistance | Haste | Walking Dead 4–6 three times |
| Vokial | Death Knight | Basic Necromancy, Basic Artillery | Stone Skin | the class's |
| Moandor | Death Knight | Basic Necromancy, Basic Learning | Slow | the class's |
| Charna | Death Knight | Basic Necromancy, Basic Tactics | Magic Arrow | Skeletons 20–30, Wights 4–6, Wights 4–6 |
| Tamika | Death Knight | Basic Necromancy, Basic Offense | Magic Arrow | the class's |
| Isra | Death Knight | Advanced Necromancy | Magic Arrow | the class's |
| Clavius | Death Knight | Basic Necromancy, Basic Offense | Magic Arrow | the class's |
| Galthran | Death Knight | Basic Necromancy, Basic Armorer | Shield | Skeletons 20–30 three times |
| Septienna | Necromancer | Basic Necromancy, Basic Scholar | Death Ripple | the class's |
| Aislinn | Necromancer | Basic Necromancy, Basic Wisdom | Meteor Shower | the class's |
| Sandro | Necromancer | Basic Necromancy, Basic Sorcery | Slow | the class's |
| Nimbus | Necromancer | Basic Necromancy, Basic Eagle Eye | Shield | the class's |
| Thant | Necromancer | Basic Necromancy, Basic Mysticism | Animate Dead | the class's |
| Xsi | Necromancer | Basic Necromancy, Basic Learning | Stone Skin | the class's |
| Vidomina | Necromancer | Advanced Necromancy | Curse | the class's |
| Nagash | Necromancer | Basic Necromancy, Basic Intelligence | Protection from Air | the class's |

- Skills, spells and armies: the wiki, the engine's config and the game's hero table agree on every hero (skill order too).
- Necromancy shows on the hero screen with its description, and does nothing until 6.5.15b.
- Specialties (Straker's Walking Dead, Isra's and Vidomina's Necromancy, Thant's Animate Dead, ...) wait for 4.4.

### The map dwellings

| Dwelling | Creature | Guards | Footprint (bottom row last) |
|---|---|---|---|
| Cursed Temple | Skeleton | – | `#E` |
| Graveyard | Walking Dead | – | `#E` |
| Tomb of Souls | Wight | – | `E#` |
| Estate | Vampire | – | `E#` |
| Mausoleum | Lich | 9 | `#E` |
| Hall of Darkness | Black Knight | 6 | `#E` |
| Dragon Vault | Bone Dragon | 3 | `E#` |

- Footprints from the game's object table (homm3tools' copy), decoded as before (the decoder gives Marletto Tower `#E` and the Water Wheel `###` over `##E`).
- Names and creatures: the game's object table and the engine's dwelling config agree.
- Guards: three weeks of the creature for levels 5–7 (Liches 3, Black Knights 2, Bone Dragons 1 a week), the rule of 7.4.

### What we decided

- The demo map gets the Cursed Temple, the Graveyard, the Tomb of Souls and the Estate on row 28 south of Gravemoor (entrances 15,28, 18,28, 20,28 and 22,28; the row from x 13 to 23 is free, and row 29 below it too). No Necropolis hero, as the tavern offers them.

### How it is built

- `game/data/hero-classes.json`: `DEATH_KNIGHT` and `NECROMANCER` with `town: "NECROPOLIS"`, their start, chances, weights and `startingArmy` (`SKELETON` 20–30, `WALKING_DEAD` 4–6, `WIGHT` 4–6), `tavernChances` with the five columns above; every other class gets `"NECROPOLIS"` in its `tavernChances`.
- `game/data/heroes.json`: the sixteen heroes after Inferno's (`:605`), all with `spellBook: true` and `spells` (`HASTE`, `STONE_SKIN`, `SLOW`, `MAGIC_ARROW`, `SHIELD`, `DEATH_RIPPLE`, `METEOR_SHOWER`, `ANIMATE_DEAD`, `CURSE`, `PROTECTION_FROM_AIR`); `startingArmy` only for Straker, Charna and Galthran.
- `game/data/dwellings.json` (after `FORSAKEN_PALACE`, `:44`): the seven dwellings, `footprint` `[{ "x": 1, "y": 0 }]` for the Tomb of Souls, Estate and Dragon Vault, `guards` for the top three.
- `scenarios/scenario.json`: four `DWELLING` entities (`dwelling-15` to `dwelling-18`) on row 28.
- No code: the tavern's odds (`classOdds` in `game/heroes/tavern.js:67`) already read `tavernChances[startingTownType]`.
- Tests: none ("Adding a town", step 8: a part that is all data needs no new tests). The full suite proves the data loads; the screenshots show a Necropolis hero in the tavern and a dwelling visited.

### Left for later (6.5.15a)

- Necromancy and the Amplifier: 6.5.15b.
- Specialties and portraits (4.4).
- The Mausoleum, Hall of Darkness and Dragon Vault aren't on the demo map.
- Dungeon's and the later classes' odds: with their heroes.

## 6.5.15b Necromancy and the Necromancy Amplifier

A hero with Necromancy who wins a battle raises some of the enemy's dead as Skeletons, which join the army. Each Necromancy Amplifier the hero's owner has adds to the skill.

### Rules, as checked

Checked against the Heroes 3 wiki's raw page source (Necromancy, Necromancy Amplifier, `Translation_Data/GENRLTXT.TXT`), the skill's descriptions already in `game/data/secondary-skills.json:110`, and an open-source engine's skill config (`skills.json`), Necropolis town config and its necromancy and battle result code.

- **Percentage.** Basic 10%, Advanced 20%, Expert 30% (skill descriptions, engine config; the wiki gives these as the original game's, 5/10/15% being Horn of the Abyss's). Each Necromancy Amplifier the owner has built adds 10% (wiki: cumulative over towns; engine: a player-wide bonus per building). The total is capped at 100% (wiki, engine).
- **Only with the skill.** The Amplifier does nothing for a hero without Necromancy (building description, engine).
- **What is raised.** Skeletons. If the army has no free slot and no Skeletons but has Skeleton Warriors, Skeleton Warriors are raised at two thirds of the count. Otherwise nothing is raised (wiki, engine).
- **How many.** Each killed enemy creature counts for its health over the Skeleton's (6), at most 1: a creature of 6 or more health counts fully, a 1-health one a sixth. Raised = killed × min(health / 6, 1) × percentage, summed over the killed creatures (engine). So the raised never outnumber the killed, nor have more health than they had (wiki). Rounded down, but at least 1 when anything was killed (engine; the wiki says "rounded towards 1").
- **Which dead.** Every enemy creature killed in the battle, undead and war machines included (wiki: "all killed enemy creatures ... even war machines"). The killed are the net losses, so creatures resurrected during the battle don't count.
- **When.** After a won battle, for the winning hero, whether attacker or defender, and also when the enemy hero retreated or surrendered (engine: the winner hero at the battle's result). The level counted is the one the hero had when the battle began: a level-up from the battle's experience doesn't count (wiki).
- **Message** (shown after the results window): `core.genrltxt.145` "Practicing the dark arts of necromancy, your hero is able to raise %d of the enemy's dead to return under their service as %s." with the plural name, or `core.genrltxt.146` "Practicing the dark arts of necromancy, your hero is able to raise one of the enemy's dead to return under their service as a %s." with the singular name, for one. The window shows the creature's picture with the count (engine).

Not checked / unclear:

- Rounding: the wiki says the caps apply to each killed stack on its own; the engine sums every killed creature type's share and rounds once. They agree on the wiki's examples. Decided: sum, then round once, at least 1.
- In the original game a computer hero always raises exactly 1 (wiki, a bug). Not copied: computer heroes raise by the rule.

### Decided

- The raised creatures go into the army in the same `fact.hero.army.changed` the battle already emits for the winner (`app/heroes/modules/battle.module.js:595`, `:631`; `app/heroes/battle-defenders.js:257` for a defending hero), so no new saved fact; the rule has no roll, so a reload gives the same army.
- They join an existing Skeleton slot (the first), else the first free slot.
- Clones (from Clone) don't count as killed; every other stack of the beaten side does.
- Built: the rule in `game/heroes/necromancy.js`, the hero's share and the message in `app/heroes/necromancy-raising.js`, tests in `tests/behavior/behavior.necromancy.test.js`.
- The message is shown only to the viewing player's hero; a computer hero raises silently.
- The artifacts (Amulet of the Undertaker, Vampire's Cowl, Dead Man's Boots, Cloak of the Undead King) aren't in `artifacts.json` yet; they come with the artifacts that add to Necromancy (7.8 later).

### Left for later

- The Necromancy artifacts and the Cloak of the Undead King (raising Walking Dead, Wights, Liches): 7.8 later.
- Necromancy as a specialty (Isra, Vidomina): 4.4.
- The Soul Prison (Necropolis Grail building): 7.11.
- The computer weighing Necromancy (raising as a reason to fight): 8.4, not planned.

### For the build

- Rule: new `game/heroes/necromancy.js`: the percentage from the skill level (`skillLevelOf`, used in `game/heroes/eagle-eye.js`) and the owner's Amplifier count, capped at 100; the raised creature and count from the beaten side's losses (`stack.initialCount - stack.count` per stack, as `getCasualties`, `game/heroes/battle-results.js:39`, with the creature's health as `ownHealthOf` in `getExperienceForKills`, `game/heroes/battle.js:2172`) and the army after battle; the army with them added; the message.
- The Amplifier count: the hero owner's towns (`townIdsOf`, `builtIn` in `game/heroes/state/towns.js`) with `NECROMANCY_AMPLIFIER` (`game/data/towns.json:1483`) built.
- Wiring: in `battle.module.js` `winBattle` (`:588`) and `defenderLeft` (`:621`) add the raised to `army` before the emit; in `battle-defenders.js` `enemyHero.lose` (`:250`) to `after.heroArmy` (the hero's own army, not the garrison). The hero and level are read before the experience command is emitted, so a level-up doesn't count. Then `APP_UI_NOTICE_OPENED` (as `app/heroes/modules/eagle-eye.module.js:34`) for the viewing player, with one picture: the creature, caption its count.
- Tests: new `tests/behavior/behavior.necromancy.test.js`, built like `tests/behavior/behavior.eagle-eye.test.js`: `startBattle`, `closeBattleResults`, `retreat` (`tests/behavior/battle.utils.js`), `readMessage`, `readMessagePictures` (`tests/behavior/adventure-panels.utils.js`), `readArmySlots` (`adventure-panels.utils.js:38`); a town with the Amplifier from the builders. The computer-hero-defends case like `tests/behavior/behavior.computer-attacks.test.js`.

## 6.5.17 Dungeon's town

The second of Dungeon's three parts, in two:

- **6.5.17a Dungeon's town, its buildings and the Portal of Summoning**: the town type in `towns.json` (its buildings, Hall, picture places, Mage Guild to level 5 with Dungeon's spell odds, the boiling oil moat, arrow towers), so a Dungeon town can be built up and its creatures recruited; the Mushroom Rings, Mana Vortex and Academy of Battle Scholars as data; and the one building no town has yet: the Portal of Summoning. Drawn with the plain backdrop and blocks.
- **6.5.17b Dungeon's town picture**: its backdrop, its buildings' art, its Mage Guild window.

It needs only Dungeon's creatures from 6.5.16a, merged; the Scorpicores' venom (6.5.16d, in progress) changes the battle, not the town.

Checked against the Heroes 3 wiki's raw page source (Dungeon, the `DungeonBuildingsDwellings` template, Mana Vortex, Portal of Summoning, Battle Scholar Academy, Mushroom Rings, Artifact Merchants, Moat, the Spell probability table, `BldgSpec.txt`, `TCommand.txt`, `Walls.txt`, `GENRLTXT.TXT`) and the reference engine's Dungeon town data, moat data, town screen, new-week code and its Portal of Summoning code.

### The buildings (6.5.17a)

The dwelling template gives the HotA cost first and the original's second (`swh`) where they differ; we take the original's, as before.

| Building | Cost | Requires | Gives |
|---|---|---|---|
| Warren | 10 wood, 400 gold | Fort | Troglodytes |
| Upg. Warren | 5 wood, 1000 gold | Warren | Infernal Troglodytes |
| Harpy Loft | 1000 gold | Warren | Harpies |
| Upg. Harpy Loft | 2 sulfur, 2 crystal, 1000 gold | Harpy Loft | Harpy Hags |
| Pillar of Eyes | 1 of each resource, 1000 gold | Warren | Beholders |
| Upg. Pillar of Eyes | 1 of each resource, 1000 gold | Pillar of Eyes | Evil Eyes |
| Chapel of Stilled Voices | 5 wood, 10 ore, 2000 gold | Harpy Loft, Pillar of Eyes | Medusas |
| Upg. Chapel of Stilled Voices | 5 wood, 1500 gold | Chapel of Stilled Voices | Medusa Queens |
| Labyrinth | 10 ore, 10 gems, 4000 gold | Chapel of Stilled Voices | Minotaurs |
| Upg. Labyrinth | 5 ore, 5 gems, 3000 gold | Labyrinth | Minotaur Kings |
| Manticore Lair | 5 wood, 5 ore, 5 mercury, 5 sulfur, 5000 gold | Chapel of Stilled Voices | Manticores |
| Upg. Manticore Lair | 5 wood, 5 ore, 5 mercury, 5 sulfur, 3000 gold | Manticore Lair | Scorpicores |
| Dragon Cave | 15 wood, 15 ore, 20 sulfur, 15000 gold | Mage Guild 2, Labyrinth, Manticore Lair | Red Dragons |
| Upg. Dragon Cave | 15 wood, 15 ore, 20 sulfur, 15000 gold | Dragon Cave, Mage Guild 3 | Black Dragons |
| Mushroom Rings | 1000 gold | Warren | +7 Troglodytes a week (horde) |
| Mana Vortex | 1000 gold | Mage Guild 1 | spell points to twice the maximum, once a week (below) |
| Portal of Summoning | 5 ore, 2500 gold | none | recruits from a flagged dwelling (below) |
| Academy of Battle Scholars | 5 wood, 5 ore, 1000 gold | none | +1000 experience once per visiting hero |
| Artifact Merchants | 10000 gold | Marketplace | left out, as Tower's (below) |

- Costs: the wiki (dwelling template and building pages). Requirements: the engine's town data; the wiki's building pages agree for the special buildings, and its Dungeon page that the Pillar of Eyes is needed for every higher dwelling (the dwelling template has none).
- Hall, five rows (the engine): halls, forts, Tavern, Blacksmith; Marketplace and Resource Silo, Mage Guild 1–5, Mana Vortex, Portal of Summoning; Artifact Merchants (left out until it exists), Academy of Battle Scholars, Mushroom Rings; dwellings 1–4; dwellings 5–7. No Shipyard (the engine has none for Dungeon).
- The Blacksmith sells the Ballista; the Resource Silo makes 1 sulfur a day (engine data).
- Descriptions (`BldgSpec.txt`): "The Mushroom Rings increase Troglodyte production by 7 per week.", "The Mana Vortex temporarily doubles spell points for any garrison or visiting hero.", "With the Portal of Summoning, you can recruit creatures from an externally flagged dwelling.", "The Academy of Battle Scholars teaches new skills to any hero (+1000 experience) once." Dwellings: "The <dwelling> allows you to recruit <creatures>." as the other towns'. The Mushroom Rings' text over an upgraded Warren says Infernal Troglodytes (`BldgSpec.txt` has both); ours keeps one description, as the other hordes do.
- Messages (`GENRLTXT.TXT`): Mana Vortex `core.genrltxt.579` "As you near the Mana Vortex your body is filled with new energy. You have doubled your normal spell points."; Academy `core.genrltxt.583` "A visit to the Academy of Battle Scholars teaches you many new skills (+1000 Experience)."
- Structures for the arrow towers: the Mana Vortex, Portal of Summoning and Academy are; the Mushroom Rings say `structure: false` as the other hordes do.

### The Mana Vortex and the Academy

Both are data in fields the town code already reads (6.5.3), and need no code:

- The Academy: `visit: { visits: 'oncePerHero', rewards: [{ type: 'experience', amount: 1000 }] }` with its message, as the Order of Fire.
- The Mana Vortex: `visits: 'oncePerWeek'` (keyed by the town's building, so one hero a week in that town; the engine resets its visitors each week; wiki "Only one hero per week can use this effect"), a `spellPointsBelow` 200% requirement and a `spellPoints` reward to 200% of the maximum, as the Magic Spring (`game/data/bonus-objects.json:205`). A hero already at twice their maximum gets nothing, with no message, and leaves it for another (the engine's limiter and its town code, which shows no text for it); a hero coming after the week's visitor likewise gets nothing and no message, as the other town buildings once used.
- With two heroes in the town the wiki gives it to the garrisoned one; our town visit bonuses go to the hero visiting, as the Stables' do (6.5.3, left for later there).

### Mage Guild

- Up to level 5. Weights per slot: the wiki's Spell Slot Probabilities table, Dungeon's column (each level adds to 100, checked). Never: Death Ripple, Animate Dead, Prayer and Summon Air Elemental (the table's zeros; the wiki's Dungeon page lists the same four).
- `mageGuildChances.DUNGEON` on every other spell in `game/data/spells.json`.

### Walls

- Moat (boiling oil): 90 damage, Defense -3, the Castle's hexes and rules (wiki Moat; engine moat data). Named "Moat", the keep "Main Building" (`Walls.txt`, Dungeon's rows), as Inferno's.
- Arrow towers as the other towns'.

### The Portal of Summoning

Checked in the engine's new-week, building, capture and town screen code; the wiki gives the rule and a fan's account of the week.

- **What it offers.** One creature, picked at random among the creatures of the map dwellings flying the town owner's flag (each creature once, however many of its dwellings are flagged: the engine draws from the set of creatures), with that creature's own growth, no Fort, Citadel or Castle bonus and no +1 per flagged dwelling (wiki, fan account; the engine).
- **When it rolls.** At the start of each week, replacing what was left: unbought creatures are lost (engine; wiki fan account). When it is built, and when the owner flags a dwelling while the Portal is empty (no dwelling was flagged before), it rolls at once. When a player captures the town, it rolls again. A neutral town's Portal never rolls (the engine skips a town with no owner).
- **The Plague** halves it: a Portal rolled in a Plague week gets half its creature's growth, at least 1 (engine). The wiki says the Portal "is not affected by the month of plague"; the engine halves it. We follow the engine (decided with the user).
- **A creature's week or month** doesn't add to it (it isn't one of the town's dwellings; engine).
- **Recruiting.** Clicking the Portal on the town picture (or its Hall slot once built) opens the recruit window with its creature and count, as a dwelling's does; recruits go where the town's recruits go (garrison or visiting hero, the town recruit rules). Buying from it doesn't take from the map dwelling (wiki).
- **Empty.** With nothing to offer (no flagged dwelling), the click shows "An external creature dwelling must be flagged to summon creatures through the portal." (`TCommand.txt`; the engine's `core.tcommand.30`).
- Saved as a new fact, the roll: `fact.town.portal.summoned { entityId, creature, count }`, emitted by a domain module as the Mystic Pond's roll is (`app/heroes/modules/town-weekly-resources.module.js`), so a reload replays it rather than rolling again.

### What we decided

- The Portal comes with the town (6.5.17a), as the Castle Gate and Skeleton Transformer came with theirs: the rest of the town is data and needs no tests.
- The Artifact Merchants are left out of the Hall and the picture, as Tower's are (6.5.9), until artifact trading (7.16's Black Market).
- The demo map: one neutral Dungeon town near the first hero with a Fort and a Portal of Summoning, so a player who takes it and flags a dwelling can buy from it; placed with `node scripts/demo-map.mjs`.

### How it is built (6.5.17a)

- Dungeon is an entry `DUNGEON` in `game/data/towns.json` beside `NECROPOLIS` (its shape: `blacksmith`, `moat`, `arrowTowers`, `buildings`, `hall`, `picture`). Picture places from the engine's town data (Warren 0,326; Harpy Loft 0,26; Pillar of Eyes 118,308 and upgraded 118,256; Chapel 300,29; Labyrinth 551,186 and upgraded 519,172; Manticore Lair 270,253; Dragon Cave 550,0; Mana Vortex 131,26; Portal 687,177; Academy 313,298; Mushroom Rings 0,326 over the Warren; Mage Guild 164,119 to 164,15; Fort 363,87; halls 0,234 / 0,223 / 0,223 / 0,203; Tavern 211,297; Marketplace 590,318; Silo 624,335; Blacksmith 544,248). Moat `damage: 90`; horde `{ tier: 1, amount: 7 }`.
- The Portal building has `summoningPortal: true`. `openedBy` (`game/heroes/town-picture.js:50`) returns `{ opens: 'summoning-portal' }` for it, marked `data-town-action` by the town screen (`app/heroes/modules/town-screen-view.module.js:208`).
- The roll: a pure rule in `game/heroes/summoning-portal.js` (the creatures on offer from the owner's flagged dwellings, via `flaggedDwellingCountsByCreature`, `game/heroes/map-dwellings.js:15`; the count with the Plague's half). A domain module `app/heroes/modules/summoning-portal.module.js` rolls it with `config.random` on a new week (`APP_FACT_TURN_ENDED`, day 1, after the week's name is known), on `fact.town.building.built` of the Portal, on `fact.dwelling.flagged` for an empty Portal of the flagging player and on `fact.town.captured`, skipping while restoring (`APP_UI_RESTORE_STARTED`/`COMPLETED`), and emits `fact.town.portal.summoned`. The towns slice (`game/heroes/state/towns.js`) keeps `portal: { creature, count }` on the town; recruiting from it lowers `count`.
- Recruiting: the town recruit window (`app/heroes/modules/town-recruit-view.module.js`) opened for the Portal; `command.town.recruit.requested` with `source: 'portal'` in place of a tier, checked by the town module as a tier's recruit is, and `fact.town.creatures.recruited` with the same `source`.
- Tests: `tests/behavior/behavior.town-summoning-portal.test.js`, with a test town built with `aTownDefinition()` and a `summoningPortal` building, as `behavior.town-skeleton-transformer.test.js` builds its town, and map dwellings with `aDwelling()`; helpers beside `clickBuildingOnPicture` (`tests/behavior/town-screen.utils.js:321`) and the recruit window's readers in `town-screen.utils.js`; the week passes by ending turns (`app.utils.js`); the random roll set through the app's seeded `random` config, as the Mystic Pond's tests do (`behavior.town-mystic-pond.test.js`).

### Left for later (6.5.17)

- Dungeon's town picture: 6.5.17b.
- The Artifact Merchants: with artifact trading (7.16).
- The Mana Vortex going to a garrisoned hero over a visiting one (the town's garrison hero, 6.4 later).
- The Portal of Summoning in the Fort window's list (the engine adds it as an eighth row): later, with the Fort window's rows for special buildings.
- The Grail's Guardian of Earth (7.11); the computer never builds or uses the Portal (wiki: "AI can not build or buy creatures from Portal of Summoning").
- Dungeon's heroes, classes and map dwellings: 6.5.18.

## 6.5.17b Dungeon's town picture

The last of Dungeon's town parts. Stand-ins drawn in SVG, as the other five towns' are: its backdrop, each of its buildings' art at the places 6.5.17a gave them (`towns.json`, `DUNGEON.picture`) and the view from its Mage Guild's window. Art only: no rule changes.

Checked against the reference engine's Dungeon town data (structures and their places, no village houses, the Grail at 562,24) and the Heroes 3 wiki's raw page source (Dungeon and its gallery's town background). The look follows an in-game screenshot from the user: a brown-grey cave of rough rock under a dark vault, lit by torches and lava-orange glows; a pale-gold castle in the middle, the Mage Guild's gold spires at the top left with the Mana Vortex's ring of light above them, the Chapel as a glowing orange shell of mushrooms in an arch at the top, the Dragon Cave a red dragon's head among gold hoards in the top right, the Portal a small red arch with pink lightning at the right, mud-dome huts (the Warren) across the floor, a green twisted tower and big mushrooms at the bottom left, and bones and skeletons by a dark cave mouth in the lower middle.

### What the game shows

- **The backdrop**: an underground cavern. A dark rock vault overhead with stalactites, purple-blue gloom, glowing violet and green crystals in the cave walls, a pale light falling through an opening at the top, rocky ledges and a dark cave floor with pools of lava-red light at the bottom. No sea: Dungeon has no Shipyard.
- **No village houses**: the engine's Dungeon data has no hall extras (only Rampart's and Necropolis's do), so every hall shows none, as Castle's, Tower's and Inferno's.
- **The buildings** (places from `DUNGEON.picture`; looks after the wiki's renders, to match against the screenshot):
  - Warren (0,326): burrows dug into the rock at the bottom left; upgraded, more of them. The Mushroom Rings (0,326): a ring of big pale mushrooms over it.
  - Harpy Loft (0,26): nests on a rock spire at the top left.
  - Pillar of Eyes (118,308; upgraded 118,256): a stone pillar with glowing eyes, taller upgraded.
  - Chapel of Stilled Voices (300,29): a dark chapel with a pointed roof high on a ledge.
  - Labyrinth (551,186; upgraded 519,172): a squat stone maze-house with a dark doorway.
  - Manticore Lair (270,253): a cave mouth with bones.
  - Dragon Cave (550,0): a big cave mouth at the top right with red glow.
  - Mana Vortex (131,26): a swirling blue-violet funnel of light.
  - Portal of Summoning (687,177): a stone arch around a glowing green portal at the right.
  - Academy of Battle Scholars (313,298): a pale stone hall with columns.
  - Mage Guild (164,119 to 164,15): a crooked dark tower, each level a storey higher.
  - Fort, Citadel, Castle (363,87): a dark fortress of spiky towers in the cavern's middle.
  - Halls (0,234 to 0,203): a domed hall of purple stone at the left, bigger with each hall.
  - Tavern (211,297), Marketplace (590,318), Resource Silo (624,335, a pile of yellow sulfur), Blacksmith (544,248, a forge with red glow).
  - Upgrades draw the same building bigger, as the other towns' do.
  - Not drawn: the Artifact Merchants (left out of the town, 6.5.17a) and the Grail's Guardian of Earth (7.11).

### What we decided (to agree)

- The backdrop is named "Dungeon's underground cavern" for the player who can't see it, and the Mage Guild window "View of Dungeon's cavern" (our wording, as the other towns').
- The Mage Guild window's view is a small copy of the backdrop (rock vault, crystals), as agreed for the other towns.
- Fixed the places in `DUNGEON.picture` that differ from the engine's town data: Mage Guild 2 to 4 at 164,97 / 164,77 / 164,61 (were 93, 67, 41), and the upgraded Warren at 0,300 (was 0,326). The guild's spires all stand on one ground line (y 195), so each level reaches higher. The Mushroom Rings over the upgraded Warren (engine 0,300) waits for buildings that upgrade themselves (6.1), as the other hordes.

### How it is built

- `app/heroes/presentation/dungeon-town-art.js` next to `necropolis-town-art.js` (its shape: `app/heroes/presentation/necropolis-town-art.js:412`): `DUNGEON_TOWN_ART` with `backdropName`, `backdrop`, `buildings` keyed by the ids `DUNGEON.picture` places, and `guildWindow`; no `houses`. Shared shapes from `town-art-shapes.js`.
- Add `DUNGEON: DUNGEON_TOWN_ART` to `TOWN_ART` in `app/heroes/presentation/town-art.js:7`. No module changes.
- Tests: `tests/behavior/behavior.town-picture.test.js` (a "Dungeon town" describe after "a Necropolis town", `:544`, with `aShadowdeep` and `startInShadowdeep` built as `aGravemoor`/`startInGravemoor`, `:172`, `:180`; the no-houses `test.each` as Inferno's, `:516`) and `tests/behavior/behavior.mage-guild.test.js` (after the Necropolis window test, `:269`, with `dungeon` read as `necropolis`, `:87`). Helpers already there: `readTownBackdrop`, `readTownHouses`, `readMageGuildWindowView` (`tests/behavior/town-screen.utils.js`).
- The demo map's Shadowdeep (`town-6`, `scenarios/scenario.json:149`, Fort and Portal) is neutral; for the screenshots a hero walks in to take it, or the run gives it more buildings.

### Left for later (6.5.17b)

- The Mushroom Rings over the upgraded Warren (6.1); the Artifact Merchants (7.16); the Guardian of Earth (7.11).
- Animation (10.3) and real sprites (10.1).

## 6.5.18 Dungeon's heroes and map dwellings

Dungeon's two hero classes, its sixteen heroes and its seven creature dwellings on the adventure map, and Dungeon's column in every class's tavern odds. All data, as Necropolis's (6.5.15a) were.

Checked against the game's hero class and hero tables (`HCTRAITS.TXT` and `HOTRAITS.TXT`, an English copy of the original files on GitHub), the reference engine's hero class and Dungeon hero config, the Heroes 3 wiki's raw page source (Overlord, Warlock, and the heroes' pages, `{{swh|…|…}}` giving Shadow of Death's second), and the game's object table (homm3tools' copy) for the dwellings' footprints.

### The hero classes

| | Overlord | Warlock |
|---|---|---|
| Kind | Might | Magic |
| Attack / Defense / Power / Knowledge at the start | 2 / 2 / 1 / 1 | 0 / 0 / 3 / 2 |
| A level up to 9 (Attack / Defense / Power / Knowledge, %) | 35 / 35 / 15 / 15 | 10 / 10 / 50 / 30 |
| From level 10 | 30 / 30 / 20 / 20 | 20 / 20 / 30 / 30 |

- Secondary skill weights (Overlord / Warlock): Pathfinding 5 / 2, Archery 6 / 2, Logistics 8 / 2, Scouting 5 / 2, Diplomacy 3 / 4, Navigation 4 / 4, Leadership 8 / 3, Wisdom 3 / 10, Mysticism 3 / 8, Luck 1 / 2, Ballistics 7 / 6, Eagle Eye 2 / 8, Necromancy 0 / 0, Estates 4 / 5, Fire Magic 2 / 5, Air Magic 1 / 2, Water Magic 0 / 2, Earth Magic 3 / 5, Scholar 1 / 8, Tactics 10 / 1, Artillery 8 / 1, Learning 4 / 4, Offense 8 / 1, Armorer 6 / 1, Intelligence 1 / 8, Sorcery 2 / 10, Resistance 6 / 0, First Aid 1 / 6 (the game's class table).
- Overlords start with no spell book (might class); every Warlock has one with their spell.
- The class's army (both classes): Troglodytes 30–40, Harpies 4–6, Beholders 3–4.

### The tavern's odds

The game's class table, Dungeon's column (and the Necropolis column the new classes need):

| Class | Castle | Rampart | Tower | Inferno | Necropolis | Dungeon |
|---|---|---|---|---|---|---|
| Knight, Cleric, Ranger, Druid, Alchemist, Wizard | 6 | 6 | 6 | 5 | 5 | 5 |
| Demoniac, Heretic, Death Knight, Necromancer | 5 | 5 | 5 | 6 | 6 | 6 |
| Overlord, Warlock | 5 | 5 | 5 | 6 | 6 | 6 |

The rule is 6.5.12's; only the data grows.

### The heroes

| Hero | Class | Skills | Spell | Starting army |
|---|---|---|---|---|
| Lorelei | Overlord | Basic Scouting, Basic Leadership | – | Harpies 4–6 three times |
| Arlach | Overlord | Basic Artillery, Basic Offense | – | Troglodytes 30–40, Ballista, Beholders 3–4 |
| Dace | Overlord | Basic Tactics, Basic Offense | – | the class's |
| Ajit | Overlord | Basic Leadership, Basic Resistance | – | Troglodytes 30–40, Beholders 3–4, Beholders 3–4 |
| Damacon | Overlord | Advanced Offense | – | the class's |
| Gunnar | Overlord | Basic Logistics, Basic Tactics | – | the class's |
| Synca | Overlord | Basic Leadership, Basic Scholar | – | the class's |
| Shakti | Overlord | Basic Tactics, Basic Offense | – | Troglodytes 30–40 three times |
| Alamar | Warlock | Basic Wisdom, Basic Scholar | Resurrection | the class's |
| Jaegar | Warlock | Basic Wisdom, Basic Mysticism | Shield | the class's |
| Malekith | Warlock | Basic Wisdom, Basic Sorcery | Bloodlust | the class's |
| Jeddite | Warlock | Advanced Wisdom | Resurrection | the class's |
| Geon | Warlock | Basic Wisdom, Basic Eagle Eye | Slow | the class's |
| Deemer | Warlock | Basic Wisdom, Advanced Scouting | Meteor Shower | the class's |
| Sephinroth | Warlock | Basic Wisdom, Basic Intelligence | Protection from Air | the class's |
| Darkstorn | Warlock | Basic Wisdom, Basic Learning | Stone Skin | the class's |

- Skills and spells: the engine's config and the wiki agree on every hero. The skill order is the engine's; the wiki lists some the other way round (Arlach's Offense first, Deemer's Scouting first, Shakti's Offense first). Armies: the game's hero table and the wiki agree.
- Deemer's Advanced Scouting is Shadow of Death's (Horn of the Abyss lowers it to Basic). Ajit's Resistance is Shadow of Death's (Horn of the Abyss gives Interference).
- Arlach's Ballista is a war machine in the starting army, as Christian's and Torosar's (`{ "warMachine": "BALLISTA" }`), already working (5.11.1).
- Specialties (Lorelei's Harpies, Arlach's Ballista, Shakti's Troglodytes, ...) wait for 4.4.

### The map dwellings

| Dwelling | Creature | Guards | Footprint (bottom row last) |
|---|---|---|---|
| Warren | Troglodyte | – | `#E` |
| Harpy Loft | Harpy | – | `#E` |
| Pillar of Eyes | Beholder | – | `E#` |
| Chapel of Stilled Voices | Medusa | – | `#E` |
| Labyrinth | Minotaur | 9 | `E#` |
| Manticore Lair | Manticore | 6 | `#E` |
| Dragon Cave | Red Dragon | 3 | `E#` |

- Footprints from the game's object table (homm3tools' copy: `Warren0` 181, `Pillar of Eyes0` 182, `Harpy Loft0` 183, `Chapel of Stilled Voices0` 184, `Manticore Lair0` 185, `Labyrinth0` 186, `Dragon Cave0` 187), decoded as before (the decoder gives Marletto Tower `#E` and the Water Wheel `###` over `##E`).
- Guards: three weeks of the creature for levels 5–7 (Minotaurs 3, Manticores 2, Red Dragons 1 a week, `game/data/monsters.json`), the rule of 7.4.

### What we decided

- The demo map gets the Warren, the Harpy Loft, the Pillar of Eyes and the Chapel of Stilled Voices on row 27, south-west of Shadowdeep (entrances about 11,27, 13,27, 14,27 and 17,27; row 27 from x 9 to 21 is free and row 26 above it mostly free; to be checked with `node scripts/demo-map.mjs 14,27` while building, keeping clear of the Necropolis dwellings on row 28). No Dungeon hero on the map, as the tavern offers them.

### How it is built

- `game/data/hero-classes.json`: `OVERLORD` and `WARLOCK` after `NECROMANCER` (`:299`), `town: "DUNGEON"`, their start, chances, weights and `startingArmy` (`TROGLODYTE` 30–40, `HARPY` 4–6, `BEHOLDER` 3–4), `tavernChances` with the six columns above; every other class gets `"DUNGEON"` in its `tavernChances` (5 for the Castle, Rampart and Tower classes, 6 for the Inferno and Necropolis ones).
- `game/data/heroes.json`: the sixteen heroes after Nagash (`:636`); the Warlocks with `spellBook: true` and `spells` (`RESURRECTION`, `SHIELD`, `BLOODLUST`, `SLOW`, `METEOR_SHOWER`, `PROTECTION_FROM_AIR`, `STONE_SKIN`, all in `spells.json`); `startingArmy` only for Lorelei, Arlach, Ajit and Shakti.
- `game/data/dwellings.json` (after `DRAGON_VAULT`): the seven dwellings, `footprint` `[{ "x": 1, "y": 0 }]` for the Pillar of Eyes, Labyrinth and Dragon Cave, `guards` for the top three.
- `scenarios/scenario.json`: four `DWELLING` entities (`dwelling-19` to `dwelling-22`) on row 27.
- No code: the tavern's odds (`classOdds` in `game/heroes/tavern.js`) already read `tavernChances[startingTownType]`.
- Tests: none ("Adding a town", step 8: a part that is all data needs no new tests). Hiring a hero with a spell book, a hero's own starting army and war machine (`tests/behavior/behavior.town-tavern.test.js`), and dwellings with footprints and guards (`tests/behavior/behavior.map-dwellings.test.js`) are already tested. The full suite proves the data loads; the screenshots show a Dungeon hero in a tavern and a Dungeon dwelling visited.

### Left for later (6.5.18)

- Specialties and portraits (4.4).
- The Labyrinth, Manticore Lair and Dragon Cave aren't on the demo map.
- Stronghold's and the later classes' odds: with their heroes.

## 6.5.20 Stronghold's town

The second of Stronghold's three parts, in four:

- **6.5.20a Stronghold's town, its buildings and the Ballista Yard**: the town type in `towns.json` (its buildings, Hall, picture places, Mage Guild to level 3 with Stronghold's spell odds, the wooden spikes moat, arrow towers), so a Stronghold town can be built up and its creatures recruited; the Mess Hall and Hall of Valhalla as data; the Blacksmith selling the Ammo Cart; and the Ballista Yard, a second war machine shop in one town. Drawn with the plain backdrop and blocks.
- **6.5.20b The Escape Tunnel**: a hero defending a town with it may retreat (not surrender). It changes who may leave a siege battle (`app/heroes/modules/battle.module.js:304`), so it waits for the Thunderbirds' lightning (6.5.19b, in progress in the same module).
- **6.5.20c The Freelancer's Guild**: a visiting hero sells creatures for resources, in the Marketplace's trading window.
- **6.5.20d Stronghold's town picture**: its backdrop, its buildings' art, its Mage Guild window.

It needs only Stronghold's creatures from 6.5.19a, merged.

Checked against the Heroes 3 wiki's raw page source (Stronghold, the `StrongholdBuildingsDwellings` template, Mess Hall, Hall of Valhalla, Ballista Yard, Escape Tunnel, Freelancer's Guild, Blacksmith, Moat, Mage Guild and the Spell probability table, `BldgSpec.txt`, `GENRLTXT.TXT`), the reference engine's Stronghold town data and moat data, and a web search (fan wikis quoting the manual's building tree).

### The buildings (6.5.20a)

The dwelling template gives the HotA cost first and the original's second (`swh`) where they differ; we take the original's, as before.

| Building | Cost | Requires | Gives |
|---|---|---|---|
| Goblin Barracks | 5 wood, 5 ore, 200 gold | Fort | Goblins |
| Upg. Goblin Barracks | 5 wood, 5 ore, 1000 gold | Goblin Barracks | Hobgoblins |
| Wolf Pen | 10 wood, 5 ore, 1000 gold | Goblin Barracks | Wolf Riders |
| Upg. Wolf Pen | 5 wood, 5 ore, 1000 gold | Wolf Pen, Upg. Goblin Barracks | Wolf Raiders |
| Orc Tower | 5 wood, 5 ore, 1000 gold | Goblin Barracks | Orcs |
| Upg. Orc Tower | 2 wood, 2 ore, 1000 gold | Orc Tower, Blacksmith | Orc Chieftains |
| Ogre Fort | 20 wood, 2000 gold | Orc Tower | Ogres |
| Upg. Ogre Fort | 5 wood, 5 ore, 5 gems, 2000 gold | Ogre Fort, Mage Guild 1 | Ogre Magi |
| Cliff Nest | 10 ore, 2500 gold | Wolf Pen | Rocs |
| Upg. Cliff Nest | 5 wood, 5 ore, 2000 gold | Cliff Nest | Thunderbirds |
| Cyclops Cave | 20 ore, 20 crystal, 3500 gold | Ogre Fort | Cyclopes |
| Upg. Cyclops Cave | 5 wood, 5 ore, 3000 gold | Cyclops Cave | Cyclops Kings |
| Behemoth Lair | 10 wood, 10 ore, 10 crystal, 10000 gold | Cliff Nest | Behemoths |
| Upg. Behemoth Lair | 10 wood, 10 ore, 20 crystal, 15000 gold | Behemoth Lair | Ancient Behemoths |
| Mess Hall | 1000 gold | Goblin Barracks | +8 Goblins a week (horde) |
| Hall of Valhalla | 1000 gold | Fort | +1 Attack once per visiting hero |
| Ballista Yard | 5 wood, 1000 gold | Blacksmith | sells the Ballista |
| Escape Tunnel | 5 wood, 5 ore, 2000 gold | Fort | 6.5.20b |
| Freelancer's Guild | 1000 gold | Marketplace | 6.5.20c |

- Costs: the wiki (dwelling template, building pages). Requirements: the engine's town data; the fan wikis found by the web search agree for Cliff Nest (Wolf Pen), Cyclops Cave (Ogre Fort) and Behemoth Lair (Cliff Nest), the wiki's building pages for the special buildings.
- The Cyclops Cave: the original costs 20 crystal and its upgrade none; HotA moved the crystal to the upgrade. We take the original's.
- Hall, five rows (the engine): halls, forts, Tavern, Blacksmith; Marketplace and Resource Silo, Mage Guild 1–3, Hall of Valhalla, Escape Tunnel; Freelancer's Guild, Ballista Yard, Mess Hall; dwellings 1–4; dwellings 5–7. No Shipyard. The Escape Tunnel and Freelancer's Guild join the Hall with their parts.
- The Blacksmith sells the Ammo Cart (wiki Blacksmith; engine). The Resource Silo makes 1 wood and 1 ore a day (`BldgSpec.txt`: "The Resource Silo provides you with an additional +1 wood and +1 ore each day."; engine).
- Mess Hall: horde `{ tier: 1, amount: 8 }`, `structure: false` as the other hordes.
- Descriptions (`BldgSpec.txt`): "The Mess Hall increases Goblin production by 8 per week.", "The Hall of Valhalla increases the Attack skill of any visiting hero by +1.", "This Blacksmith upgrade provides your armies with ballistas." (Ballista Yard), "The Escape Tunnel allows a garrison hero to flee from defending against a siege.", "The Freelancer's Guild allows you to trade creatures for resources." Dwellings: "The <dwelling> allows you to recruit <creatures>." as the other towns'.
- Hall of Valhalla's message (`core.genrltxt.584`): "Some time spent at the Hall of Valhalla allows you to learn more effective combat skills (+1 Attack Skill)." Data only, as the Wall of Knowledge (`game/data/towns.json:703`): `visit: { visits: 'oncePerHero', rewards: [{ type: 'primarySkills', attack: 1 }] }`.

### Mage Guild

- Up to level 3 (wiki Mage Guild; engine `mageGuild: 3`): `MAGE_GUILD_1` to `3` only.
- Weights per slot: the wiki's Spell Slot Probabilities table, Stronghold's column (levels 1–3 each add to 100, checked). Never: Curse, Death Ripple, Animate Dead (the table's zeros; the wiki's Stronghold page bans the same three). `mageGuildChances.STRONGHOLD` on every spell of levels 1–3 in `game/data/spells.json`.

### Walls

- Moat (wooden spikes): 70 damage, Defense -3, the Castle's hexes and rules (wiki Moat: "Stronghold has wooden spikes as a moat that cause 70 points of damage"; engine moat data 70, the same hexes). The wiki notes Stronghold had no moat before Shadow of Death; we follow the complete game, as the engine does. Named "Moat", the keep "Main Building", as the other towns.
- Arrow towers as the other towns'.

### The Ballista Yard

- A second war machine shop in the town: clicking it with a hero in the town opens the recruit window for the Ballista, as the Blacksmith's does (one at most, none if the hero has one, its price), and with no hero says "Only visiting heroes may use the Blacksmith." (the Blacksmith's text; the engine opens the same war machine window for both).
- Built as data: the building has `warMachine: "BALLISTA"`. `openedBy` (`game/heroes/town-picture.js:51`) opens `blacksmith` for any building with a `warMachine`, passing the building; the blacksmith module (`app/heroes/modules/blacksmith.module.js:37`) reads the war machine from the clicked building (the Blacksmith's from `towns.<type>.blacksmith` as now), and the open and buy commands carry `buildingId`. A refactor first: the Blacksmith gets `warMachine` in its data too, so one path serves both (the town type's `blacksmith` field goes).

### What we decided

- The Escape Tunnel and the Freelancer's Guild get their own parts (6.5.20b, c): each is a rule no town has, and the Escape Tunnel touches the battle module 6.5.19b is changing.
- The demo map: one neutral Stronghold town near the first hero with a Fort, Blacksmith and Ballista Yard; placed with `node scripts/demo-map.mjs`.
- The rest of the town is data and needs no tests (AGENTS.md); only the Ballista Yard gets tests.

### How it is built (6.5.20a)

- `STRONGHOLD` in `game/data/towns.json` after `DUNGEON` (same shape). Picture places from the engine's town data: Goblin Barracks 373,239 (upgraded 373,220); Wolf Pen 266,246 (266,225); Orc Tower 566,232 (566,158); Ogre Fort 197,204 (197,137); Cliff Nest 137,30 (129,15); Cyclops Cave 622,160 (616,93); Behemoth Lair 604,0 (604,0); Mess Hall over the Barracks 373,239; Hall of Valhalla 313,13; Ballista Yard 617,286; Escape Tunnel 550,229; Freelancer's Guild 473,282; Mage Guild 473,67 / 473,37 / 473,1; Fort 402,148, Citadel and Castle 402,114; halls 0,259 / 0,225 / 0,201 / 0,148; Tavern 170,280; Marketplace 397,308; Silo 458,248; Blacksmith 660,286. Moat `damage: 70`.
- Tests: `tests/behavior/behavior.town-blacksmith.test.js` (its test town type `aTownTypeSelling`, `:51`, gets a second building with a `warMachine`; helpers `startAtTheBlacksmith` / `buyAtTheBlacksmith`, `:126`, `:132`, take the building to click; `clickBuildingOnPicture` in `tests/behavior/town-screen.utils.js`).

### Built (6.5.20a)

- The Blacksmith's war machine moved from the town type's `blacksmith` field into its building's `warMachine`; every building with one opens the war machine window, and the open and buy commands carry its `buildingId`.
- Stronghold's Mage Guild odds: the wiki's Spell Slot Probabilities, Stronghold column (Protection from Water and Earth aren't in our spells yet, so levels 1 and 3 add to 97 and 96, as for the other towns).
- Demo map: Rockfang, a neutral Stronghold town at 5,22 with a Fort, Blacksmith and Ballista Yard.

### Left for later (6.5.20)

- The Escape Tunnel (6.5.20b), the Freelancer's Guild (6.5.20c), the town picture (6.5.20d).
- The Grail's Warlords' Monument (+20 Attack while in the town; 7.11).
- The Mess Hall over the upgraded Barracks (6.1), as the other hordes.
- Stronghold's heroes, classes and map dwellings: 6.5.21.

### The Escape Tunnel (6.5.20b)

Checked against the Heroes 3 wiki's raw page source (Escape Tunnel, Combat: Retreat, Surrender and AI Retreat; `BldgSpec.txt` for the description, above) and the reference engine (Stronghold's town data, its retreat permission and its battle results).

- A hero defending a town with the Escape Tunnel may retreat, but not surrender (wiki Escape Tunnel: "Allows a garrison hero to retreat (but not surrender) while defending against a siege"; wiki Combat; the engine: the building lifts the town's ban on fleeing and leaves the ban on surrender). It needs the Fort, so the battle is always a siege.
- What a retreat from the town means (the engine's battle results; the wiki's Retreat rules): the hero leaves with its artifacts and loses its army, the garrison that fought beside it included; the attacker wins and takes the town; the attacker gets the experience for the creatures it killed and 500 for the town with a Fort or better, but not the 500 for a beaten hero ("unless he escaped"). The hero waits in its owner's taverns as after any retreat (8.1.10b).
- The computer's hero (wiki AI Retreat): it may retreat from its own town with the tunnel by the same rule as on the open map (`shouldRetreat`), but never when the besieged town is its owner's last town with a Tavern, nor when it is the hero the scenario's goal names.
- Unchecked, our own reading: a hero in the town is the town's defender whether it came in as a visitor or was garrisoned, as everywhere else in the repo (`defender.townId`).

#### What we decided

- Data, so another town's building could do it too: the building gets `"defenderMayRetreat": true`. `ESCAPE_TUNNEL` goes into `STRONGHOLD.buildings` right after `HALL_OF_VALHALLA` (5 wood, 5 ore, 2000 gold, requires `FORT`, the description above), into the Hall row after `["HALL_OF_VALHALLA"]`, and its picture place (550,229) after Hall of Valhalla's. Not at the end of each list: 6.5.20c (PR #332) appends the Freelancer's Guild there, so the two PRs don't touch the same lines.
- Tests build their own town type with a building carrying the field (AGENTS.md), not Stronghold's entry.

#### How it is built (6.5.20b)

- `app/heroes/modules/battle.module.js:311` `canLeave`: a defender in a town may leave when the town has a building with `defenderMayRetreat` built. `surrenderOffer` (`:314`) keeps its own town check, so Surrender stays disabled. A helper beside `townDefenderBonusesOf` in `app/heroes/battle-defenders.js:327` (`townLetsDefenderRetreat({ started, state, definitions })`) reads it.
- `mayRetreat` (`:807`): the same check for the computer's town defender, and the tavern count leaves out the besieged town (`tavernCountOf`, `game/heroes/state/towns.js:249`).
- `defenderLeft` (`:632`): after the defender left a town, empty its garrison and take the town (`captureDefendedTown`, `app/heroes/battle-defenders.js:218`, exported or moved into a defender hook such as `defender.left?.(fought)`), and add the town's capture experience (`townCaptureExperience`) to the kills' experience.
- The player defending (the computer attacks): the retreat path is `finishAs` with `side: 'defender'` (`:798`), which reaches `loseBattle`/`defender.lose` for the player's side; check that a retreating town defender ends in the town captured for the attacker, as `win` does for `enemyHero` (`app/heroes/battle-defenders.js:246`).
- Tests: a new `tests/behavior/behavior.battle-escape-tunnel.test.js`, built from the scenarios of `behavior.computer-town-attacks.test.js` ("a red hero defends the town", `:506`; helpers `startBlueTurn`, `closeResultsAndWait`, `:187`–`:203`, local to that file, to move into `adventure-panels.utils.js` or `battle.utils.js` if shared) and of `behavior.town-hero-defence.test.js` / `behavior.computer-attacks.test.js:767` (a blue hero crushed below a tenth retreats).

#### Built (6.5.20b)

- `townLetsDefenderRetreat` and `defendedTownExperience` in `app/heroes/battle-defenders.js`; `canRetreat`, `mayRetreat` and `defenderLeft` in `app/heroes/modules/battle.module.js` use them. The besieged town's own Tavern doesn't count towards the computer hero's taverns to flee to.
- Tests: `tests/behavior/behavior.battle-escape-tunnel.test.js`. The experience test has the player's hero defend rather than kill, so it checks the 500 for the Fort alone.

#### Left for later

- The Diplomat's Cloak letting a defender retreat (an SoD artifact, with the artifacts that change who may leave; Shackles of War neither).
- Showing the defender's retreat in the town picture: 6.5.20d.

## 6.5.20d Stronghold's town picture

The last of Stronghold's town parts. Stand-ins drawn in SVG, as the other six towns' are: its backdrop, each of its buildings' art at the places 6.5.20a gave them (`towns.json`, `STRONGHOLD.picture`) and the view from its Mage Guild's window. Art only: no rule changes.

Checked against the Heroes 3 wiki's raw page source (Stronghold: rough terrain, its gallery's town background) and the reference engine's Stronghold town data (structures and their places, no hall extras, the Grail's Warlords' Monument). The look is to be matched against an in-game screenshot from the user, as Dungeon's was.

### What the game shows

- **The backdrop**: a red-brown rocky canyon on rough ground under a hazy orange-yellow sky; mesas and cliffs at the back, the Cliff Nest's crag at the top left and the Behemoth Lair's rock at the top right, dusty ochre ground with boulders at the front. No sea: Stronghold has no Shipyard.
- **No village houses**: the engine's Stronghold data has no hall extras (only Rampart's and Necropolis's do), so every hall shows none.
- **The buildings** (places from `STRONGHOLD.picture`):
  - Goblin Barracks (373,239; upgraded 373,220): crude wooden huts with hide roofs, more of them upgraded. The Mess Hall (373,239) over them: a long hut with a smoking cook-fire.
  - Wolf Pen (266,246; 266,225): a stake palisade around a pen with wolves.
  - Orc Tower (566,232; 566,158): a squat wooden watchtower, taller upgraded.
  - Ogre Fort (197,204; 197,137): a rough stone-and-log fort.
  - Cliff Nest (137,30; 129,15): a huge nest of branches on a crag at the top left.
  - Cyclops Cave (622,160; 616,93): a cave mouth in the cliff at the right.
  - Behemoth Lair (604,0): a big cave with bones at the top right.
  - Hall of Valhalla (313,13): a hall with a horned roof high on a rock at the top.
  - Mage Guild (473,67 / 473,37 / 473,1): a rough stone tower, each level a storey higher on one ground line.
  - Fort (402,148), Citadel and Castle (402,114): a wooden-and-stone fortress behind spiked palisades in the middle.
  - Halls (0,259 to 0,148): a big hide tent / long hall at the left, bigger with each hall.
  - Tavern (170,280), Marketplace (397,308), Resource Silo (458,248, a pile of logs and ore), Blacksmith (660,286, a forge with red glow), Ballista Yard (617,286, a ballista on a platform), Freelancer's Guild (473,282, a tent with banners).
  - Escape Tunnel (550,229): a dark tunnel mouth with timber props; drawn once 6.5.20b gives it its place.
  - Upgrades draw the same building bigger, as the other towns' do.
  - Not drawn: the Grail's Warlords' Monument (7.11).

### What we decided (to agree)

- The backdrop is named "Stronghold's rocky canyon" for the player who can't see it, and the Mage Guild window "View of Stronghold's canyon" (our wording, as the other towns').
- The Mage Guild window's view is a small copy of the backdrop, as agreed for the other towns.
- The places in `STRONGHOLD.picture` are rechecked against the engine's town data while drawing, and fixed where they differ, as Dungeon's were.

### How it is built

- `app/heroes/presentation/stronghold-town-art.js` next to `dungeon-town-art.js` (its shape: `app/heroes/presentation/dungeon-town-art.js:350`): `STRONGHOLD_TOWN_ART` with `backdropName`, `backdrop`, `buildings` keyed by the ids `STRONGHOLD.picture` places (plus `ESCAPE_TUNNEL`), and `guildWindow`; no `houses`. Shared shapes from `town-art-shapes.js`.
- Add `STRONGHOLD: STRONGHOLD_TOWN_ART` to `TOWN_ART` in `app/heroes/presentation/town-art.js:8`. No module changes.
- Tests: `tests/behavior/behavior.town-picture.test.js` (a "Stronghold town" describe after "a Dungeon town", `:601`, with `aRockfang` and `startInRockfang` built as `aShadowdeep`/`startInShadowdeep`, `:181`, `:189`) and `tests/behavior/behavior.mage-guild.test.js` (after the Dungeon window test, `:278`, with `stronghold` read as `dungeon`, `:88`). Helpers already there: `readTownBackdrop`, `readTownHouses`, `readMageGuildWindowView` (`tests/behavior/town-screen.utils.js`).
- The demo map's Rockfang (`town-8`, `scenarios/scenario.json:151`, Fort, Blacksmith, Ballista Yard, Marketplace, Freelancer's Guild) is neutral; for the screenshots a hero walks in to take it, or the run gives it more buildings.
- 6.5.20b (in progress) adds the Escape Tunnel to `STRONGHOLD` in `towns.json`; this part touches only its `picture` places if a fix is needed, so the two merge apart.

### Left for later (6.5.20d)

- The Mess Hall over the upgraded Barracks (6.1); the Warlords' Monument (7.11).
- Animation (10.3) and real sprites (10.1).

## 6.5.20c The Freelancer's Guild

Checked against the Heroes 3 wiki's raw page source (Freelancer's Guild, `Translation_Data/GENRLTXT.TXT`) and the reference engine's market rules, its Freelancer's Guild window and its town screen's building clicks. The Marketplace's window and rules are in `docs/notes/2026-11-26-trading.md`.

### Rules

- **The building**: Freelancer's Guild, 1000 gold, requires the Marketplace (wiki; engine building data). Description (`BldgSpec.txt`, in the 6.5.20a table): "The Freelancer's Guild allows you to trade creatures for resources." In the Hall's third row before the Ballista Yard (engine, 6.5.20a above). Picture place 473,282.
- **Who sells**: the hero visiting the town (standing on its tile). With no hero there, clicking it says "Only visiting heroes may use the Freelancer's Guild." (`core.genrltxt.273`, "Only visiting heroes may use the %s."; engine: every market building but the Marketplace asks for a hero). The town's garrison isn't for sale (engine: the window lists the hero's army).
- **The price is a share of the creature's gold cost**, by the Marketplaces the player owns (wiki; engine, the same table): 1 → 30%, 2 → 45%, 3 → 50%, 4 → 65%, 5 → 70%, 6 → 85%, 7 → 90%, 8 or more → 100%. Only the gold part of the cost counts (wiki: a Titan sells for at most 5000 gold, not its gems).
- **Other resources** at the Marketplace's worths, 250 for Wood and Ore and 500 for the rare ones (wiki: "a Titan sells for maximally 5000 gold or 10 magic resources or 20 wood/ore"). The engine's lots, as for resources: the creature's share is `price × share`; when it is worth more than one of the resource, one creature gives `ceil(share / worth)`; otherwise `round(worth / share)` creatures give one. A 100-gold creature at one Marketplace: 30 gold each; 8 for one Wood or Ore (833 / 100 = 8.3); 17 for one rare resource (1667 / 100 = 16.7). Worked out in whole numbers (`price × percent` against `worth × 100`) so no rounding slips in.
- **A hero keeps at least one creature**: the slider of the hero's only stack stops one short (engine window and its check on the trade).
- **A sale** is a whole number of lots, as a Marketplace trade: the creatures leave the hero's slot (an emptied slot is cleared) and the resources join the kingdom at once.

### The window

The engine's window for it, in the Marketplace's frame and layout:

- Title **"Freelancer's Guild"**.
- Left, **"<hero>'s Creatures"** (`core.genrltxt.272`, "%s's Creatures"): the hero's seven slots, each with its creature and count; empty slots are empty. Right, **"Available for Trade"** (`core.genrltxt.168`) with the seven resources, as in the Marketplace. Picking a stack shows each resource's rate in the Marketplace's way (`30` for Gold, `1/8` for Wood).
- Merchant's line: "Please inspect our fine wares. …" (`core.genrltxt.163`) at first; with both picked, "I can offer you %d %s of %s for %d %s." (`core.genrltxt.269`): "I can offer you 30 units of Gold for 1 Pikeman.", "I can offer you 1 unit of Wood for 8 Pikemen." (the creature's name or plural); after a sale, "You have received quite a bargain. …" (`core.genrltxt.162`) and both picks cleared.
- The strip under the panels, the slider (lots), Max, Trade and Done as in the Marketplace; the strip shows the creatures given and the resource received.
- **Switching**: in a town with both buildings and a visiting hero, the Marketplace window has a Freelancer's Guild button and the Guild window a Marketplace button (engine's mode buttons, bottom right). With no hero the Marketplace shows no Guild button.

### What we decided

- One domain module serves both windows: the Marketplace's (`app/heroes/modules/marketplace.module.js`) gets a creature mode, with its own open and sell commands carrying `entityId` (the town); `game/heroes/marketplace.js` gets `creatureSaleRate(percentByMarketplaces, price, worth, count)`; the shares and worths go into `game/data/marketplace.json` (`creatureShares: [30, 45, 50, 65, 70, 85, 90, 100]`, `worths: { basic: 250, rare: 500, gold: 1 }`).
- A sale is one saved fact, `fact.hero.creaturesSold` `{ player, heroId, slot, count, received: { [resource]: amount } }`, applied by the hero slice (`game/heroes/state/hero-details.js:237` beside `fact.hero.army.changed`) and the kingdom slice (`game/heroes/state/kingdoms.js:101` beside `fact.resources.traded`), so a reload keeps it.
- The view: `app/heroes/modules/marketplace-view.module.js` draws the left half from the hero's stacks when the update says `mode: 'creatures'`; the rest of the window is shared.
- Built as data: the building has `market: 'creatures'`; `openedBy` (`game/heroes/town-picture.js:49`) opens `freelancers-guild` for it.
- Demo map: Rockfang (5,22) gets the Marketplace and the Freelancer's Guild.
- The computer doesn't sell creatures (8.4).

### How it is built (6.5.20c)

- Events (`app/events.js`): beside `APP_COMMAND_MARKETPLACE_OPEN_REQUESTED` and `_TRADE_REQUESTED` (`:92`, `:93`) add the guild's open and sell commands; the new fact beside `APP_FACT_RESOURCES_TRADED` (`:187`) and in the saved facts list (`:336`); the existing `APP_UI_MARKETPLACE_UPDATED` (`:275`) carries the mode, hero name and stacks. The resource bar (`app/heroes/modules/hud.module.js`) refreshes on the new fact as on `fact.resources.traded`.
- Visiting hero: `heroIdAt(state, town.tile)` as the Blacksmith does (`app/heroes/modules/blacksmith.module.js:46`); the message through `APP_UI_TOWN_MESSAGE_OPENED`.
- Tests: `tests/behavior/behavior.town-freelancers-guild.test.js`, new, set up like `tests/behavior/behavior.town-marketplace.test.js` (`aMarketTown`, `openMarketplaceIn`, `pickTrade`, `:57`–`:91`), with a test town type holding the Marketplace and a building with `market: 'creatures'`, and test creatures built with round gold costs. Town helpers in `tests/behavior/town-screen.utils.js` (`clickBuildingOnPicture`, `readTownMessage`, `readVisitingHeroArmy`).

### Left for later (6.5.20c)

- The Freelancer's Guild as an adventure map object (Armageddon's Blade and Shadow of Death; always 70%): with 7.16's services.
- Selling from the town's garrison hero once heroes can defend a town from the garrison (8.1, heroes defending towns): only the visiting hero now.
- The Artifact Merchants' modes (Tower, Conflux; 7.16).

### Not checked

- The window's title: the engine shows the object's name, "Freelancer's Guild"; no screenshot of the game's window was found.
- The rounding of a share: the engine uses floating point and the formula above; the wiki gives only the percentages.

## 6.5.21 Stronghold's heroes and map dwellings

Stronghold's two hero classes, its sixteen heroes and its seven creature dwellings on the adventure map, and Stronghold's column in every class's tavern odds. All data, as Dungeon's (6.5.18) were. It needs only Stronghold's creatures (6.5.19a, merged); the town (6.5.20a) is merged too, so a Stronghold start can be tried.

Checked against the game's hero class and hero tables (`HCTRAITS.TXT` and `HOTRAITS.TXT`, an English copy of the original files on GitHub: `szemcse/Heroes_3`, `Data/H3ab_bmp_lod/TXT/`), the reference engine's Stronghold hero config, the Heroes 3 wiki's raw page source (Barbarian, Battle Mage, Hero class, and the sixteen heroes' pages, `{{swh|…|…}}` giving Shadow of Death's second), and the game's object table (homm3tools' copy) for the dwellings' footprints.

### The hero classes

| | Barbarian | Battle Mage |
|---|---|---|
| Kind | Might | Magic |
| Attack / Defense / Power / Knowledge at the start | 4 / 0 / 1 / 1 | 2 / 1 / 1 / 1 |
| A level up to 9 (Attack / Defense / Power / Knowledge, %) | 55 / 35 / 5 / 5 | 30 / 20 / 25 / 25 |
| From level 10 | 30 / 30 / 20 / 20 | 25 / 25 / 25 / 25 |

- Secondary skill weights (Barbarian / Battle Mage): Pathfinding 8 / 4, Archery 7 / 4, Logistics 7 / 9, Scouting 8 / 4, Diplomacy 1 / 3, Navigation 2 / 0, Leadership 5 / 4, Wisdom 2 / 6, Mysticism 3 / 4, Luck 3 / 2, Ballistics 8 / 6, Eagle Eye 2 / 5, Necromancy 0 / 0, Estates 2 / 1, Fire Magic 2 / 3, Air Magic 3 / 3, Water Magic 0 / 3, Earth Magic 3 / 3, Scholar 1 / 4, Tactics 8 / 5, Artillery 8 / 4, Learning 4 / 4, Offense 10 / 8, Armorer 6 / 4, Intelligence 1 / 5, Sorcery 1 / 6, Resistance 6 / 4, First Aid 1 / 4 (the game's class table; the wiki's class pages agree on every value, its Interference being Horn of the Abyss's).
- Barbarians start with no spell book (might class); every Battle Mage has one with their spell.
- The class's army (both classes): Goblins 15–25, Wolf Riders 5–7, Orcs 4–6 (the game's hero table; the wiki's `nmb_` give Shadow of Death's the same, Horn of the Abyss's 20–30 and 5–6 first).

### The tavern's odds

The game's class table, Stronghold's column (and the Stronghold classes' row):

| Class | Castle | Rampart | Tower | Inferno | Necropolis | Dungeon | Stronghold |
|---|---|---|---|---|---|---|---|
| Knight, Cleric, Ranger, Alchemist | 6 | 6 | 6 | 5 | 5 | 5 | 6 |
| Druid, Wizard | 6 | 6 | 6 | 5 | 5 | 5 | 5 |
| Demoniac, Death Knight, Overlord | 5 | 5 | 5 | 6 | 6 | 6 | 6 |
| Heretic, Necromancer, Warlock | 5 | 5 | 5 | 6 | 6 | 6 | 5 |
| Barbarian, Battle Mage | 6 | 6 | 6 | 6 | 6 | 6 | 6 |

- Only the game's class table has these; the reference engine reads them from it and the wiki has no table of them (as for 6.5.18's odds).
- The rule is 6.5.12's (`classOdds`, `game/heroes/tavern.js:67`); only the data grows. Until every class has a `STRONGHOLD` column a Stronghold start falls back to even odds (`:71`).

### The heroes

| Hero | Class | Skills | Spell | Starting army |
|---|---|---|---|---|
| Yog | Barbarian | Basic Offense, Basic Ballistics | – | the class's |
| Gurnisson | Barbarian | Basic Offense, Basic Artillery | – | Goblins 15–25, Ballista, Orcs 4–6 |
| Jabarkas | Barbarian | Basic Offense, Basic Archery | – | Goblins 15–25, Orcs 4–6, Orcs 4–6 |
| Shiva | Barbarian | Basic Offense, Basic Scouting | – | the class's |
| Gretchin | Barbarian | Basic Offense, Basic Pathfinding | – | Goblins 15–25 three times |
| Krellion | Barbarian | Basic Offense, Basic Resistance | – | the class's |
| Crag Hack | Barbarian | Advanced Offense | – | the class's |
| Tyraxor | Barbarian | Basic Offense, Basic Tactics | – | Wolf Riders 5–7 three times |
| Gird | Battle Mage | Basic Wisdom, Basic Sorcery | Bloodlust | the class's |
| Vey | Battle Mage | Basic Wisdom, Basic Leadership | Magic Arrow | the class's |
| Dessa | Battle Mage | Basic Wisdom, Basic Logistics | Stone Skin | the class's |
| Terek | Battle Mage | Basic Wisdom, Basic Tactics | Haste | the class's |
| Zubin | Battle Mage | Basic Wisdom, Basic Artillery | Precision | the class's |
| Gundula | Battle Mage | Basic Wisdom, Basic Offense | Slow | the class's |
| Oris | Battle Mage | Basic Wisdom, Basic Eagle Eye | Protection from Air | the class's |
| Saurug | Battle Mage | Basic Wisdom, Basic Resistance | Bloodlust | the class's |

- Skills and spells: the engine's config and the wiki agree on every hero. The skill order is the engine's; the wiki lists Yog's Ballistics first. Krellion's and Saurug's Resistance is Shadow of Death's (Horn of the Abyss gives Interference). Armies: the game's hero table and the wiki agree.
- Gurnisson's Ballista is a war machine in the starting army, as Arlach's (`{ "warMachine": "BALLISTA" }`).
- All seven spells are already in `game/data/spells.json`.
- Specialties (Yog's Cyclopes, Gurnisson's Ballista, Crag Hack's Offense, ...) wait for 4.4.

### The map dwellings

| Dwelling | Creature | Guards | Footprint (bottom row last) |
|---|---|---|---|
| Goblin Barracks | Goblin | – | `#E` |
| Wolf Pen | Wolf Rider | – | `#.` over `#E` |
| Orc Tower | Orc | – | `#E` |
| Ogre Fort | Ogre | – | `##` over `#E` |
| Cliff Nest | Roc | 9 | `#E` |
| Cyclops Cave | Cyclops | 6 | `#E` |
| Behemoth Crag | Behemoth | 3 | `#E` |

- Footprints from the game's object table (homm3tools' copy: `Wolf Pen0` 188, `Goblin Barracks0` 189, `Orc Tower0` 190, `Ogre Fort0` 191, `Cliff Nest0` 192, `Cyclops Cave0` 193, `Behemoth Crag0` 194), decoded as before (the decoder gives Marletto Tower `#E` and the Water Wheel `###` over `##E`). Names: the object table and the engine's dwelling config agree (the map's is the Behemoth Crag, the town's the Behemoth Lair).
- Guards: three weeks of the creature for levels 5–7 (Rocs 3, Cyclopes 2, Behemoths 1 a week, `game/data/monsters.json`), the rule of 7.4.

### What we decided

- The demo map gets the Goblin Barracks, Wolf Pen, Orc Tower and Ogre Fort on row 31 (entrances about 10,31, 13,31, 15,31 and 20,31; row 31 from x 9 to 20 is free, and row 30 above the Wolf Pen's and Ogre Fort's top tiles; the resource at 18,30 keeps the Ogre Fort off x 17–18). To be checked with `node scripts/demo-map.mjs 14,31` while building. No Stronghold hero on the map, as the tavern offers them.

### How it is built

- `game/data/hero-classes.json`: `BARBARIAN` and `BATTLE_MAGE` after `WARLOCK` (`:301`), `town: "STRONGHOLD"`, their start, chances, weights and `startingArmy` (`GOBLIN` 15–25, `WOLF_RIDER` 5–7, `ORC` 4–6), `tavernChances` with the seven columns above; every other class gets `"STRONGHOLD"` in its `tavernChances` as the table says.
- `game/data/heroes.json`: the sixteen heroes after Darkstorn (`:652`); the Battle Mages with `spellBook: true` and `spells` (`BLOODLUST`, `MAGIC_ARROW`, `STONE_SKIN`, `HASTE`, `PRECISION`, `SLOW`, `PROTECTION_FROM_AIR`); `startingArmy` only for Gurnisson, Jabarkas, Gretchin and Tyraxor.
- `game/data/dwellings.json` (after `DRAGON_CAVE`, `:58`): the seven dwellings; `footprint` `[{ "x": -1, "y": -1 }, { "x": -1, "y": 0 }]` for the Wolf Pen (as the Guardhouse), `[{ "x": -1, "y": -1 }, { "x": 0, "y": -1 }, { "x": -1, "y": 0 }]` for the Ogre Fort, `guards` for the top three.
- `scenarios/scenario.json`: four `DWELLING` entities (`dwelling-23` to `dwelling-26`) on row 31.
- No code. Tests: none ("Adding a town", step 8: a part that is all data needs no new tests). Hiring a hero with a spell book, a hero's own starting army and war machine (`tests/behavior/behavior.town-tavern.test.js`), and dwellings with footprints and guards (`tests/behavior/behavior.map-dwellings.test.js`) are already tested. The full suite proves the data loads; the screenshots show a Stronghold hero in a tavern and a Stronghold dwelling visited.

### Left for later (6.5.21)

- Specialties and portraits (4.4).
- The Cliff Nest, Cyclops Cave and Behemoth Crag aren't on the demo map.
- Fortress's and Conflux's columns in the tavern odds: with their heroes.

## 6.5.23 Fortress's town

The second of Fortress's three parts, in two:

- **6.5.23a Fortress's town and its buildings**: the town type in `towns.json` (buildings, Hall, picture places, Mage Guild to level 3 with Fortress's spell odds, the two-hex tar moat, arrow towers), so a Fortress town can be built up and its creatures (6.5.22a, merged) recruited; the Captain's Quarters, Cage of Warlords, Glyphs of Fear and Blood Obelisk as data; the Blacksmith selling the First Aid Tent. Drawn with the plain backdrop and blocks.
- **6.5.23b Fortress's town picture**: its backdrop, its buildings' art, its Mage Guild window. Art only.

Every rule it needs is already built (hordes, once-per-hero visits, `defenderBonuses` skills, a moat wider than one column, the war machine shop), so 6.5.23a is data. It touches `towns.json`, `spells.json` (`mageGuildChances.FORTRESS`) and `scenarios/scenario.json`; 6.5.22b (in progress) touches `monsters.json` and the battle, 4.4.1 (PR #339) heroes, so they merge apart.

Checked against the wiki's raw page source (Fortress, `Template:FortressBuildingsDwellings`, Captain's Quarters, Cage of Warlords, Glyphs of Fear, Blood Obelisk, Blacksmith, Moat, Mage Guild, `Template:Spell_probability_table`, `Translation_Data/BldgSpec.txt`), the reference engine's `config/factions/fortress.json` and `config/spells/moats.json`, and a web search (heroes.shoutwiki.com, strategywiki.org Fortress pages).

### The buildings (6.5.23a)

Costs from the wiki's dwelling template (the original's) and building pages; requirements from the engine's town data.

| Building | Cost | Requires | Gives |
|---|---|---|---|
| Gnoll Hut | 10 wood, 400 gold | Fort | Gnolls |
| Upg. Gnoll Hut | 10 wood, 1000 gold | Gnoll Hut, Tavern | Gnoll Marauders |
| Lizard Den | 5 wood, 1000 gold | Gnoll Hut | Lizardmen |
| Upg. Lizard Den | 5 wood, 1000 gold | Lizard Den | Lizard Warriors |
| Serpent Fly Hive | 5 wood, 2 mercury, 2 sulfur, 1000 gold | Gnoll Hut | Serpent Flies |
| Upg. Serpent Fly Hive | 2 mercury, 2 sulfur, 1000 gold | Serpent Fly Hive | Dragon Flies |
| Basilisk Pit | 5 wood, 10 ore, 2000 gold | Serpent Fly Hive | Basilisks |
| Upg. Basilisk Pit | 5 wood, 5 ore, 2000 gold | Basilisk Pit | Greater Basilisks |
| Gorgon Lair | 10 wood, 10 ore, 5 mercury, 5 sulfur, 2500 gold | Lizard Den, Serpent Fly Hive | Gorgons |
| Upg. Gorgon Lair | 5 wood, 5 ore, 2000 gold | Gorgon Lair, Resource Silo | Mighty Gorgons |
| Wyvern Nest | 15 wood, 3500 gold | Lizard Den | Wyverns |
| Upg. Wyvern Nest | 10 wood, 10 mercury, 3000 gold | Wyvern Nest | Wyvern Monarchs |
| Hydra Pond | 10 wood, 10 ore, 10 sulfur, 10000 gold | Basilisk Pit, Wyvern Nest | Hydras |
| Upg. Hydra Pond | 10 wood, 10 ore, 20 sulfur, 15000 gold | Hydra Pond | Chaos Hydras |
| Captain's Quarters | 1000 gold | Gnoll Hut | +6 Gnolls a week (horde) |
| Glyphs of Fear | 1000 gold | Fort | +2 to the defending hero (see below) |
| Blood Obelisk | 1000 gold | Glyphs of Fear | +2 to the defending hero (see below) |
| Cage of Warlords | 1000 gold | Town Hall, Glyphs of Fear | +1 Defense once per visiting hero |

- Hall, five rows (engine `hallSlots`): halls, forts, Tavern, Blacksmith; Marketplace and Resource Silo, Mage Guild 1–3, Shipyard; Cage of Warlords, Glyphs of Fear then Blood Obelisk (one chain), Captain's Quarters; dwellings 1–4; dwellings 5–7. The Shipyard waits for water (7.10) and is left out, as in the other towns.
- The Blacksmith sells the First Aid Tent (wiki Blacksmith: "First Aid Tent: Fortress, Rampart …"; engine `warMachine: firstAidTent`). Description as Rampart's: "The Blacksmith provides your armies with First Aid Tents."
- Resource Silo: +1 wood and +1 ore a day (engine `produce`; as Stronghold's).
- Captain's Quarters: `horde { tier: 1, amount: 6 }`, `structure: false` (wiki: "Increases weekly production of Gnolls and Gnoll Marauders by 6"; `BldgSpec.txt`: "The Captain's Quarters increase Gnoll production by 6 per week.").
- Cage of Warlords: `visit` once per hero, `primarySkills defense: 1`; message `core.genrltxt.585` (6.5.3 lists it), description "The Cage of Warlords increases the Defense strength of any visiting hero by +1." (`BldgSpec.txt`; wiki and engine agree).
- Descriptions (`BldgSpec.txt`): Glyphs of Fear "The Glyphs of Fear add +2 to a garrison hero's defense skill when defending against a siege.", Blood Obelisk "The presence of a Blood Obelisk adds +2 to a garrison hero's attack skill when defending against a siege." Dwellings "The <dwelling> allows you to recruit <creatures>." as the other towns'.
- Picture places (engine): Gnoll Hut 641,168 (upg. 641,107), z 1; Lizard Den 141,178 (125,163); Serpent Fly Hive 192,85 (159,19); Basilisk Pit 0,292 (0,257), z 1; Gorgon Lair 15,127 (15,69), z -2; Wyvern Nest 0,4 (0,4); Hydra Pond 612,291 (587,263), z 5; Captain's Quarters 641,121 (over the upgraded hut 641,68), z 1; Cage of Warlords 703,36; Glyphs of Fear 341,174, z 0; Blood Obelisk 349,79, z -3; Mage Guild 0,200 / 0,177 / 0,135, z -1; Tavern 634,219, z 3; Fort 368,118, Citadel 368,98, Castle 368,55, z -2; halls 166,128 / 166,97 / 166,51 / 166,2, z 3; Marketplace 382,219, z 4; Silo 448,210, z 2; Blacksmith 360,160, z 1.

### The Glyphs of Fear and the Blood Obelisk

The sources disagree on which gives which:

- The game's descriptions (`BldgSpec.txt`) and the manual-based wikis found by the web search (heroes.shoutwiki.com's Fortress page from the RoE manual): Glyphs of Fear +2 **Defense**, Blood Obelisk +2 **Attack**.
- The wiki's building pages and the engine's town data: Glyphs of Fear +2 **Attack**, Blood Obelisk +2 **Defense**. 6.5.3 above already noted the swap.

Decided with the user: follow what the game does (the wiki pages and the engine, both describing play): Glyphs of Fear +2 Attack, Blood Obelisk +2 Defense; the game's descriptions stay as they are. Either way both are data (`defenderBonuses: { attack: 2 }` / `{ defense: 2 }`).

### Mage Guild

- Up to level 3 (wiki Mage Guild; engine `mageGuild: 3`).
- Weights: the wiki's Spell Slot Probabilities, Fortress column (eighth town column; checked against the repo's Stronghold weights, which the seventh column matches). Level 1: Magic Arrow 30, Cure, Dispel, Haste 10, Bless, Bloodlust, Shield, Slow, Stone Skin 5, Summon Boat, Protection from Fire, View Air, View Earth 3 (Protection from Water 3 is not in our spells). Level 2: Ice Bolt 50, Blind, Disrupting Ray, Quicksand 6, Fire Wall, Fortune, Lightning Bolt, Precision, Remove Obstacle, Scuttle Boat, Weakness 4, Protection from Air, Visions 2. Level 3: Earthquake 50, Anti-Magic, Teleport 10, Force Field, Forgetfulness, Frost Ring, Hypnotize, Air Shield 4, Destroy Undead, Fireball, Land Mine, Mirth, Misfortune 2. Each level adds to 100 on the wiki.
- Never: Curse, Disguise, Death Ripple, Animate Dead, Protection from Earth (the table's zeros; the wiki's Fortress page bans the same five). `mageGuildChances.FORTRESS` of 0 or left out on these.

### Walls

- Moat (boiling tar): 90 damage, Defense -3, two hexes wide (wiki Moat: "Fortress has boiling tar as a moat that is 2 hexes wide and causes 90 points of damage"; engine `fortressMoat`: `moatDamage 90`, the same -3). From the Citadel, hits on entering and as turns start, both sides, as the other moats. Named "Moat".
- Hexes (engine `moatHexes`, converted as the Castle's: engine hex n is row n div 17, column n mod 17 − 1): the Castle's ten plus the column in front of them: row 0 col 9, 10; row 1 col 9, 10; row 2 col 8, 9; row 3 col 8, 9; row 4 col 7, 8; row 5 col 8 (in front of the drawbridge); row 6 col 7, 8; row 7 col 8, 9; row 8 col 8, 9; row 9 col 9, 10; row 10 col 9, 10. Twenty-one hexes.
- A wider moat is already built and tested (`tests/behavior/behavior.battle-siege-moat.test.js:450`; `game/heroes/battle.js:841`: stepping from one moat hex to the next is entering again). New is a moat hex in front of the drawbridge (`IN_FRONT_OF_THE_DRAWBRIDGE`, `game/heroes/siege-walls.js:22`): a stack standing there keeps the drawbridge open (`:150`), and the defender's walker going out through the gate lands in it.
- Arrow towers as the other towns'.

### What we decided

- All data; tests only for the one new case, the moat in front of the drawbridge (a test town type with its own moat hexes, as `behavior.battle-siege-moat.test.js:440` builds).
- Demo map: a neutral Fortress town near the Fortress monsters (east of the Tower town, `node scripts/demo-map.mjs 46,36`) with a Fort, Gnoll Hut, Captain's Quarters and Glyphs of Fear, placed on free tiles found with `scripts/demo-map.mjs`.

### How it is built (6.5.23a)

- `FORTRESS` in `game/data/towns.json` after `STRONGHOLD` (same shape: `name`, `moat`, `arrowTowers`, `buildings`, `hall`, `picture`). Blood Obelisk `upgrades` nothing: it is its own building in the Glyphs' Hall chain, as the engine's.
- `mageGuildChances.FORTRESS` on the level 1–3 spells in `game/data/spells.json`.
- Tests: `tests/behavior/behavior.battle-siege-moat.test.js`, beside "the moat is drawn on the hexes its town lists" (`:440`) and the wider-moat test (`:450`), with its `moveAndWait` / `defendAndWait` helpers (`:194`, `:199`).

### Left for later (6.5.23)

6.5.23a is built: `FORTRESS` in `towns.json`, `mageGuildChances.FORTRESS`, the neutral town Mirefen on the demo map (entrance 54,35), and three moat tests for the hex in front of the drawbridge, which the existing rules already handled.


- The town picture (6.5.23b).
- The Captain's Quarters over the upgraded hut (6.1), as the other hordes.
- The Shipyard (7.10); the Grail's Carnivorous Plant (+10 Attack and Defense to defenders; 7.11).
- Fortress's heroes, classes and map dwellings: 6.5.24.

## 6.5.23b Fortress's town picture

The last of Fortress's town parts. Stand-ins drawn in SVG, as the other seven towns' are: its backdrop, each of its buildings' art at the places 6.5.23a gave them (`towns.json`, `FORTRESS.picture`) and the view from its Mage Guild's window. Art only: no rule changes.

Checked against the wiki's raw page source (Fortress: built at the edge of swamps, native terrain Swamp, its gallery's town background) and the reference engine's `config/factions/fortress.json` (structures and their places, background `TBFRBACK`, guild window `TPMAGEFR`, no hall extras, native terrain swamp, the Grail at 468,260). Every place in `FORTRESS.picture` matches the engine's. The look is to be matched against an in-game screenshot from the user, as Dungeon's was.

### What the game shows

- **The backdrop**: a murky swamp under a hazy green-grey sky; dark twisted trees and reeds, still green-brown water and mud banks, a rise of mossy rock behind the fortress. No sea drawn: the Shipyard (197,294) waits for water (7.10).
- **No village houses**: the engine's Fortress data has no hall extras, so every hall shows none.
- **The buildings** (places from `FORTRESS.picture`):
  - Gnoll Hut (641,168; upgraded 641,107): reed-and-mud huts on stilts, more of them upgraded. Captain's Quarters (641,121): a bigger hut with a banner.
  - Lizard Den (141,178; 125,163): a mound den in the mud with a dark mouth.
  - Serpent Fly Hive (192,85; 159,19): a tall papery hive hung in a dead tree, bigger upgraded.
  - Basilisk Pit (0,292; 0,257): a rocky pit at the front left.
  - Gorgon Lair (15,127; 15,69): a stone pen of the swamp at the left, taller upgraded.
  - Wyvern Nest (0,4): a nest on a high crag at the top left; the same place upgraded, drawn bigger.
  - Hydra Pond (612,291; 587,263): a dark pool with ruined stone at the front right.
  - Cage of Warlords (703,36): an iron cage on a pole at the top right.
  - Glyphs of Fear (341,174): carved standing stones in front of the fortress. Blood Obelisk (349,79): a red-stained obelisk rising behind it.
  - Mage Guild (0,200 / 0,177 / 0,135): a mud-and-reed tower at the left, a storey higher each level.
  - Fort (368,118), Citadel (368,98), Castle (368,55): a squat stone fortress with wooden palisades, more towers with each.
  - Halls (166,128 to 166,2): a long stilt hall, bigger and taller with each.
  - Tavern (634,219), Marketplace (382,219), Resource Silo (448,210, timber and ore), Blacksmith (360,160, a forge with red glow).
  - Upgrades draw the same building bigger, as the other towns' do.
  - Not drawn: the Shipyard (7.10), the Grail's Carnivorous Plant (7.11), the Captain's Quarters over the upgraded hut (6.1: the engine's 641,68).

### What we decided

- The backdrop is named "Fortress's swamp" for the player who can't see it, and the Mage Guild window "View of Fortress's swamp" (our wording, as the other towns').
- The Mage Guild window's view is a small copy of the backdrop, as agreed for the other towns.

### How it is built

- `app/heroes/presentation/fortress-town-art.js` next to `stronghold-town-art.js` (its shape: `app/heroes/presentation/stronghold-town-art.js:348`): `FORTRESS_TOWN_ART` with `backdropName`, `backdrop`, `buildings` keyed by the ids `FORTRESS.picture` places, and `guildWindow`; no `houses`. Shared shapes from `town-art-shapes.js`.
- Add `FORTRESS: FORTRESS_TOWN_ART` to `TOWN_ART` in `app/heroes/presentation/town-art.js:9`. No module changes.
- Tests: `tests/behavior/behavior.town-picture.test.js` (a "Fortress town" describe after "a Stronghold town", `:657`–`:690`, with `aMirefen` and `startInMirefen` built as `aRockfang`/`startInRockfang`, `:189`, `:197`) and `tests/behavior/behavior.mage-guild.test.js` (after the Stronghold window test, `:287`, with `fortress` read as `stronghold`, `:89`). Helpers already there: `readTownBackdrop`, `readTownHouses`, `readMageGuildWindowView` (`tests/behavior/town-screen.utils.js`).
- The demo map's Mirefen (`town-9`, `scenarios/scenario.json:152`, Fort, Gnoll Hut, Captain's Quarters, Glyphs of Fear) is neutral; for the screenshots a hero walks in to take it, or the run gives it more buildings.
- 6.5.22d (in progress) touches the Wyvern Monarchs and the battle; this part touches only the town art, so the two merge apart.

### Left for later (6.5.23b)

- The Captain's Quarters over the upgraded hut (6.1); the Shipyard (7.10); the Carnivorous Plant (7.11).
- Animation (10.3) and real sprites (10.1).

## 6.5.24 Fortress's heroes and map dwellings

Fortress's two hero classes, its sixteen heroes with their specialties, its seven creature dwellings on the adventure map, and Fortress's column in every class's tavern odds. All data, as Stronghold's (6.5.21) were. It needs only Fortress's creatures (6.5.22a, merged) and town (6.5.23a, merged). It touches `hero-classes.json`, `heroes.json`, `dwellings.json` and `scenarios/scenario.json`; 6.5.22d (in progress) touches `monsters.json` and the battle, 6.5.23b (in progress) the town picture, so they merge apart.

Checked against the game's hero class and hero tables (`HcTraits.txt` and `HoTraits.txt`, an English copy on GitHub: `szemcse/Heroes_3`, `Data/H3ab_bmp_lod/TXT/`), the wiki's copy of `HeroSpec.txt` (one row per hero, in the game's hero order), the reference engine's Fortress hero config and map dwelling config, the Heroes 3 wiki's raw page source (Beastmaster, Witch, and the sixteen heroes' pages, `{{swh|…|…}}` giving Shadow of Death's second), and the game's object table (homm3tools' copy) for the dwellings' footprints.

### The hero classes

| | Beastmaster | Witch |
|---|---|---|
| Kind | Might | Magic |
| Attack / Defense / Power / Knowledge at the start | 0 / 4 / 1 / 1 | 0 / 1 / 2 / 2 |
| A level up to 9 (Attack / Defense / Power / Knowledge, %) | 30 / 50 / 10 / 10 | 5 / 15 / 40 / 40 |
| From level 10 | 30 / 30 / 20 / 20 | 20 / 20 / 30 / 30 |

- Secondary skill weights (Beastmaster / Witch): Pathfinding 8 / 2, Archery 7 / 3, Logistics 8 / 3, Scouting 7 / 2, Diplomacy 1 / 2, Navigation 8 / 6, Leadership 5 / 1, Wisdom 2 / 8, Mysticism 2 / 8, Luck 2 / 4, Ballistics 7 / 8, Eagle Eye 1 / 10, Necromancy 0 / 0, Estates 1 / 1, Fire Magic 0 / 3, Air Magic 1 / 3, Water Magic 2 / 3, Earth Magic 3 / 3, Scholar 1 / 7, Tactics 6 / 1, Artillery 8 / 1, Learning 4 / 4, Offense 5 / 2, Armorer 10 / 4, Intelligence 1 / 7, Sorcery 1 / 8, Resistance 5 / 0, First Aid 6 / 8 (the game's class table; the wiki's class pages agree on every skill they list, their Interference being Horn of the Abyss's).
- Beastmasters start with no spell book (might class); every Witch has one with her spell.
- The class's army (both classes): Gnolls 10–20, Lizardmen 4–7, Serpent Flies 2–4 (the game's hero table and the wiki's `nmb_`, Shadow of Death's numbers; Horn of the Abyss's 15–25 and 3–4 left out).

### The tavern's odds

The game's class table, Fortress's column (and the Fortress classes' row):

| Class | Castle | Rampart | Tower | Inferno | Necropolis | Dungeon | Stronghold | Fortress |
|---|---|---|---|---|---|---|---|---|
| Knight, Cleric, Druid, Wizard, Heretic, Necromancer, Warlock, Battle Mage | | | | | | | | 6 |
| Ranger, Alchemist, Demoniac, Death Knight, Overlord, Barbarian | | | | | | | | 5 |
| Beastmaster | 6 | 6 | 6 | 6 | 6 | 6 | 6 | 6 |
| Witch | 6 | 6 | 6 | 6 | 6 | 6 | 5 | 6 |

- The other classes' existing columns don't change. Only the game's class table has these (as for 6.5.18's and 6.5.21's odds). The rule is 6.5.12's (`classOdds`, `game/heroes/tavern.js:67`); only the data grows.

### The heroes

| Hero | Class | Skills | Spell | Starting army | Specialty (short name / its data) |
|---|---|---|---|---|---|
| Bron | Beastmaster | Basic Armorer, Basic Resistance | – | Gnolls 10–20, Basilisks 4–7, Serpent Flies 2–4 | Basilisks / `creature: BASILISK` |
| Drakon | Beastmaster | Basic Armorer, Basic Leadership | – | Gnolls 10–20 three times | Gnolls / `creature: GNOLL` |
| Wystan | Beastmaster | Basic Armorer, Basic Archery | – | Lizardmen 4–7 three times | Lizardmen / `creature: LIZARDMAN` |
| Tazar | Beastmaster | Advanced Armorer | – | the class's | Armorer / text only (4.4.3) |
| Alkin | Beastmaster | Basic Armorer, Basic Offense | – | the class's | Gorgons / `creature: GORGON` |
| Korbac | Beastmaster | Basic Armorer, Basic Pathfinding | – | Gnolls 10–20, Serpent Flies 2–4 twice (open question) | Serpent Flies / `creature: SERPENT_FLY` |
| Gerwulf | Beastmaster | Basic Armorer, Basic Artillery | – | Gnolls 10–20, Ballista, Serpent Flies 2–4 | Ballista / `creature: BALLISTA` |
| Broghild | Beastmaster | Basic Armorer, Basic Scouting | – | the class's | Wyverns / `creature: WYVERN` |
| Mirlanda | Witch | Advanced Wisdom | Weakness | the class's | Weakness / text only (4.4.4) |
| Rosic | Witch | Basic Wisdom, Basic Mysticism | Magic Arrow | the class's | Mysticism / text only (4.4.3) |
| Voy | Witch | Basic Wisdom, Basic Navigation | Slow | the class's | Navigation / text only (7.10) |
| Verdish | Witch | Basic Wisdom, Basic First Aid | Protection from Fire | Gnolls 10–20, First Aid Tent, Serpent Flies 2–4 | First Aid / text only (4.4.3) |
| Merist | Witch | Basic Wisdom, Basic Learning | Stone Skin | the class's | Stone Skin / text only (4.4.4) |
| Styg | Witch | Basic Wisdom, Basic Sorcery | Shield | the class's | Sorcery / text only (4.4.3) |
| Andra | Witch | Basic Wisdom, Basic Intelligence | Dispel | the class's | Intelligence / text only (4.4.3) |
| Tiva | Witch | Basic Wisdom, Basic Eagle Eye | Stone Skin | the class's | Eagle Eye / text only (4.4.3) |

- Skills and spells: the engine's config and the wiki agree on every hero. Bron's Resistance is Shadow of Death's (Horn of the Abyss gives Interference).
- Armies: the wiki and the game's hero table agree on the counts; the table's creature column is marked "reference only". They differ on two creatures:
  - Bron's second stack: Basilisks on the wiki and in the engine's config, Lizardmen in the table's reference column. Taken as Basilisks (two sources).
  - Korbac's third stack: Serpent Flies on the wiki, Dragon Flies in the table's reference column; the engine's config gives him the class's army. Open question; Serpent Flies twice proposed.
- Gerwulf's Ballista and Verdish's First Aid Tent are war machines in the starting army, as Gurnisson's and Rion's (`{ "warMachine": "BALLISTA" }`, `{ "warMachine": "FIRST_AID_TENT" }`).
- Specialties: the short name and right-click text word for word from `HeroSpec.txt` (rows 112–127, Bron first, as the engine's hero indices); the engine's config agrees on each kind. The creature ones (Bron, Drakon, Wystan, Alkin, Korbac, Broghild, and Gerwulf's Ballista) work at once through 4.4.2's rule (`specialtyCreatureBonus`, `game/heroes/hero-specialty.js:27`): the creature and its upgrade, 5% of Attack and Defense per creature-level steps of the hero's level, +1 Speed. The texts:
  - Bron: "Increases the Attack and Defense skills of any Basilisks or Greater Basilisks for each level attained after 4th level."
  - Drakon: "Increases the Attack and Defense skills of any Gnolls or Gnoll Marauders for each level attained after 1st level."
  - Wystan: "Increases the Attack and Defense skills of any Lizardmen or Lizard Warriors for each level attained after 2nd level."
  - Tazar: "Tazar receives a 5% per level bonus to his Armorer skill percentage."
  - Alkin: "Increases the Attack and Defense skills of any Gorgons or Mighty Gorgons for each level attained after 5th level."
  - Korbac: "Increases the Attack and Defense skills of any Serpent or Dragon Flies for each level attained after 3rd level."
  - Gerwulf: "Increases the Attack and Defense skill of any Ballista for each level attained after 4th level."
  - Broghild: "Increases the Attack and Defense skills of any Wyverns or Wyvern Monarchs for each level attained after 6th level."
  - Mirlanda: "Casts Weakness with increased effect, based on hero level compared to the level of the target unit (the bonus is greater when used on weaker units)."
  - Rosic: "Receives a 5% per level bonus to Mysticism skill."
  - Voy: "Receives a 5% per level bonus to Navigation skill percentage."
  - Verdish: "Receives a 5% per level bonus to First Aid skill."
  - Merist: "Casts Stone Skin with increased effect, based on her level compared to the level of the target unit (the bonus is greater when used on weaker units)."
  - Styg: "Receives a 5% per level bonus to Sorcery skill percentage."
  - Andra: "Receives a 5% per level bonus to Intelligence skill percentage."
  - Tiva: "Receives a 5% per level bonus to Eagle Eye skill percentage."
- All seven spells and both war machines are already in the data.

### The map dwellings

| Dwelling | Creature | Guards | Footprint (bottom row last) |
|---|---|---|---|
| Gnoll Hut | Gnoll | – | `#E` |
| Lizard Den | Lizardman | – | `#E` |
| Serpent Fly Hive | Serpent Fly | – | `#E` |
| Basilisk Pit | Basilisk | – | `#E` |
| Gorgon Lair | Gorgon | 9 | `#E` |
| Wyvern Nest | Wyvern | 6 | `E#` |
| Hydra Pond | Hydra | 3 | `E#` |

- Footprints from the game's object table (homm3tools' copy: `Lizard Den0` 195, `Basilisk Pit0` 196, `Gorgon Lair0` 197, `Wyvern Nest0` 198, `Hydra Pond0` 199, `Gnoll Hut0` 205, `Serpent Fly Hive0` 206), decoded as before (the decoder gives Marletto Tower `#E`, the Wolf Pen `#.` over `#E` and the Ogre Fort `##` over `#E`, as in the repo). The Wyvern Nest and Hydra Pond block the tile right of the entrance, as the Labyrinth (`{ "x": 1, "y": 0 }`). Names: the object table and the engine's dwelling config agree.
- Guards: three weeks of the creature for levels 5–7 (Gorgons 3, Wyverns 2, Hydras 1 a week, `game/data/monsters.json`), the rule of 7.4.

### What we decided

- The demo map gets the Gnoll Hut, Lizard Den, Serpent Fly Hive and Basilisk Pit on row 38 below Mirefen, entrances about 54,38, 56,38, 58,38 and 60,38 (row 38 from x 48 to 60 is free). To be checked with `node scripts/demo-map.mjs 56,38` while building. No Fortress hero on the map, as the tavern offers them.
- The skill and spell specialties get their text only, as Crag Hack's and Gird's did; their effects come with 4.4.3 and 4.4.4.

### How it is built

- `game/data/hero-classes.json`: `BEASTMASTER` and `WITCH` after `BATTLE_MAGE` (`:303`), `town: "FORTRESS"`, their start, chances, weights and `startingArmy` (`GNOLL` 10–20, `LIZARDMAN` 4–7, `SERPENT_FLY` 2–4), `tavernChances` with the eight columns above; every other class gets `"FORTRESS"` in its `tavernChances` as the table says.
- `game/data/heroes.json`: the sixteen heroes after Saurug (`:813`) in the table's order; the Witches with `spellBook: true` and `spells` (`WEAKNESS`, `MAGIC_ARROW`, `SLOW`, `PROTECTION_FROM_FIRE`, `STONE_SKIN`, `SHIELD`, `DISPEL`); `startingArmy` only for Bron, Drakon, Wystan, Korbac, Gerwulf and Verdish; `specialty` `{ name, description }` with `creature` for the creature ones.
- `game/data/dwellings.json` (after `BEHEMOTH_CRAG`, `:65`): the seven dwellings; `footprint` `[{ "x": 1, "y": 0 }]` for the Wyvern Nest and Hydra Pond, `guards` for the top three.
- `scenarios/scenario.json`: four `DWELLING` entities (`dwelling-27` to `dwelling-30`) on row 38 (after `dwelling-26`, `:326`).
- No code. Tests: none ("Adding a town", step 8: a part that is all data needs no new tests). Hiring a hero with a spell book, a hero's own starting army and war machine (`tests/behavior/behavior.town-tavern.test.js`), dwellings with footprints and guards (`tests/behavior/behavior.map-dwellings.test.js`), and the specialty box and creature specialties (`tests/behavior/behavior.hero-specialties.test.js`, `behavior.creature-specialties.test.js`) are already tested. The full suite proves the data loads; the screenshots show a Fortress hero in a tavern with the specialty in the hero screen, and a Fortress dwelling visited.

### Left for later (6.5.24)

- The skill and spell specialties' effects (4.4.3, 4.4.4); Voy's Navigation with boats (7.10); portraits (4.4).
- The Gorgon Lair, Wyvern Nest and Hydra Pond aren't on the demo map.
- Conflux's column in the tavern odds: with its heroes.

## 6.5.26 Conflux's town

The second of Conflux's three parts, in three:

- **6.5.26a Conflux's town and its buildings**: the town type in `towns.json` (buildings, Hall, picture places, Mage Guild to level 5 with Conflux's spell odds, the Castle's water moat, arrow towers), so a Conflux town can be built up and its creatures (6.5.25a, merged) recruited; the Garden of Life as data; the Blacksmith selling the Ballista; the Resource Silo's mercury. Drawn with the plain backdrop and blocks.
- **6.5.26b The Magic University**: the one building no town has yet. A hero in the town buys Basic Air, Fire, Earth or Water Magic for 2000 gold each, not a school their class bans, in the same window as the map's University (7.16). Planned in `docs/notes/2026-12-20-magic-university.md`, which builds the University's window too.
- **6.5.26c Conflux's town picture**: its backdrop, its buildings' art, its Mage Guild window. Art only.

Every rule 6.5.26a needs is already built (hordes, a Mage Guild to level 5, a dwelling needing two buildings, the Castle's moat and towers, the war machine shop), so it is data. It touches `towns.json`, `spells.json` (`mageGuildChances.CONFLUX`) and `scenarios/scenario.json`; 6.5.25c (in progress) touches the battle and `monsters.json`, 7.13.2 (in progress) the creature banks, so they merge apart.

Checked against the wiki's raw page source (Conflux, `Template:ConfluxBuildingsDwellings`, Garden of Life, Magic University, Blacksmith, Resource Silo, Moat, `Template:Spell_probability_table`, `Translation_Data/BldgSpec.txt`) and the reference engine's `config/factions/conflux.json`. Where the wiki gives two numbers (`{{swh|…|…}}`), the first is the fan expansion's and the second the game's (the Magic University's 2000 gold "and 5 resources" vs 2000 gold shows which is which); we take the second.

### The buildings (6.5.26a)

Costs from the wiki's dwelling template and building pages; requirements from the engine's town data only (the wiki's dwelling pages give none, strategywiki is not reachable from the session).

| Building | Cost | Requires | Gives |
|---|---|---|---|
| Magic Lantern | 5 wood, 5 ore, 300 gold | Fort | Pixies |
| Upg. Magic Lantern | 1000 gold | Magic Lantern | Sprites |
| Altar of Air | 5 ore, 1500 gold | Magic Lantern, Mage Guild 1 | Air Elementals |
| Upg. Altar of Air | 2 wood, 2 mercury, 2 gems, 1500 gold | Altar of Air | Storm Elementals |
| Altar of Water | 5 ore, 1500 gold | Magic Lantern, Mage Guild 1 | Water Elementals |
| Upg. Altar of Water | 5 ore, 5 mercury, 2000 gold | Altar of Water | Ice Elementals |
| Altar of Fire | 5 wood, 5 ore, 2000 gold | Altar of Air | Fire Elementals |
| Upg. Altar of Fire | 5 ore, 5 mercury, 2000 gold | Altar of Fire, Upg. Altar of Air | Energy Elementals |
| Altar of Earth | 10 ore, 2000 gold | Altar of Water | Earth Elementals |
| Upg. Altar of Earth | 5 sulfur, 1000 gold | Altar of Earth | Magma Elementals |
| Altar of Thought | 5 wood, 5 ore, 2 each of mercury, sulfur, crystal, gems, 3000 gold | Altar of Fire, Altar of Earth | Psychic Elementals |
| Upg. Altar of Thought | 3 each of mercury, sulfur, crystal, gems, 3000 gold | Altar of Thought, Mage Guild 2 | Magic Elementals |
| Pyre | 10 wood, 10 ore, 10 mercury, 10000 gold | Altar of Thought | Firebirds |
| Upg. Pyre | 10 wood, 10 ore, 20 mercury, 15000 gold | Pyre | Phoenixes |
| Garden of Life | 1000 gold | Magic Lantern | +10 Pixies a week (horde) |
| Magic University | 10 wood, 10 ore, 5000 gold | Mage Guild 1 | 6.5.26b |

- Hall, five rows (engine `hallSlots`): halls, forts, Tavern, Blacksmith; Marketplace and Resource Silo, Mage Guild 1–5, Shipyard; Magic University, Artifact Merchants, Garden of Life; dwellings 1–4; dwellings 5–7. The Shipyard waits for water (7.10) and the Artifact Merchants for artifact trading (7.16), left out as in the other towns. The Magic University is left out of 6.5.26a's Hall too and comes with 6.5.26b.
- Blacksmith sells the Ballista (wiki Blacksmith: "Ballista: Castle, Dungeon and Conflux"; engine `warMachine: ballista`). Description as Castle's.
- Resource Silo: +1 mercury a day (wiki Resource Silo; engine `produce mercury 1`). Description "The Resource Silo provides you with an additional +1 mercury each day." (our wording, as the other towns').
- Garden of Life: `horde { tier: 1, amount: 10 }`, `structure: false` (wiki Garden of Life: "Increases weekly Pixie/Sprite production by 10"; `BldgSpec.txt`: "This structure increases weekly production of Pixies by 10 per week."). The engine's separate upgraded Garden is one building here, as the other hordes.
- Dwelling descriptions "The <dwelling> allows you to recruit <creatures>." as the other towns'.
- Picture places (engine): Magic Lantern 689,250 (upg. same), z 9; Altar of Air 630,50, z 0; Altar of Water 709,210, z 5; Altar of Fire 108,131, z 1; Altar of Earth 264,168, z 0; Altar of Thought 394,283, z 9; Pyre 34,16 (upg. 34,0), z 0; Garden of Life 689,250, z 9 (over the lantern); Magic University 104,170, z 6; Mage Guild 1–5 206,58, z 7; Tavern 553,203, z 7; Fort/Citadel/Castle 349,101, z 1; Village Hall -1,164, Town Hall 0,165, City Hall 0,165, Capitol 0,164, z 8; Marketplace 347,216, z 8; Silo 372,171, z 7; Blacksmith 449,151, z 5.

### Mage Guild

- Up to level 5 (engine `mageGuild: 5`; wiki Mage Guild).
- Weights: the wiki's Spell Slot Probabilities, Conflux column (ninth; the eighth is Fortress, matching the repo's `mageGuildChances.FORTRESS`). Each level adds to 100.
  - Level 1: Magic Arrow 30, Dispel, Haste, Slow 10, Bless, Bloodlust, Cure, Shield, Stone Skin 5, Protection from Fire, Protection from Water, Summon Boat, View Air, View Earth 3.
  - Level 2: Ice Bolt, Lightning Bolt 25, Blind, Disrupting Ray, Fire Wall 8, Quicksand, Remove Obstacle, Scuttle Boat, Weakness 4, Disguise, Fortune, Precision, Protection from Air, Visions 2.
  - Level 3: Anti-Magic, Fireball, Frost Ring, Hypnotize 12, Teleport, Force Field, Forgetfulness 8, Air Shield, Destroy Undead, Earthquake, Land Mine, Mirth, Misfortune, Protection from Earth 4.
  - Level 4: Chain Lightning, Clone, Inferno, Meteor Shower, Town Portal, Water Walk 10, Berserk, Counterstrike, Fire Shield, Frenzy, Prayer, Resurrection, Slayer, Sorrow 5.
  - Level 5: Dimension Door, Fly, Implosion, Magic Mirror 13, Summon Air, Earth, Fire, Water Elemental 12.
- Never: Curse, Death Ripple, Animate Dead, Armageddon, Sacrifice (the table's zeros; the wiki's Conflux page bans the same five). Paralyze, Age and Titan's Lightning Bolt are not guild spells (no weight anywhere).
- Not checked against a second source: the engine's spell weights were not found in its spell configs.

### Walls

- Moat: water, 70 damage, Defense -3, the Castle's ten hexes (wiki Moat: "Castle, Conflux … have water as a moat that causes 70 points of damage"; engine `moatAbility: castleMoat`). Copy of `CASTLE.moat`.
- Arrow towers as the Castle's.

### What we decided (to agree)

- 6.5.26a is all data; no new tests ("Adding a town", step 8). The full suite proves the data loads; screenshots show the town built up and its Hall.
- Demo map: a neutral Conflux town near the Conflux monsters (x 53–60, y 30–41) on free tiles found with `node scripts/demo-map.mjs 62,33`, with a Fort, Magic Lantern, Garden of Life and Mage Guild 1.

### How it is built (6.5.26a)

- `CONFLUX` in `game/data/towns.json` after `FORTRESS` (same shape: `name`, `moat`, `arrowTowers`, `buildings`, `hall`, `picture`; `MAGE_GUILD_1`…`_5` places as Tower's at `towns.json:537`/`:569`).
- `mageGuildChances.CONFLUX` on the spells above in `game/data/spells.json`.
- The town in `scenarios/scenario.json` after `town-9` (`:152`).

### Left for later (6.5.26)

- The Magic University (6.5.26b), the town picture (6.5.26c).
- The Artifact Merchants (7.16); the Shipyard (7.10); the Aurora Borealis (+50% growth, +5000 gold a day, every spell in the Mage Guild; 7.11).
- Conflux's heroes, classes, map dwellings and tavern odds: 6.5.27.

## 6.5.26c Conflux's town picture

The last of Conflux's town parts. Stand-ins drawn in SVG, as the other eight towns' are: its backdrop, its village houses, each of its buildings' art at the places 6.5.26a gave them (`towns.json`, `CONFLUX.picture`) and the view from its Mage Guild's window. Art only: no rule changes. Independent of the one part in progress (7.16.4, the map's University: a map object and its window), which touches no town art.

Checked against the wiki's raw page source (Conflux: a town of the elemental planes, native terrain Grass) and the reference engine's `config/factions/conflux.json` (structures and their places, background `TBELBACK`, guild window `TPMAGEEL`, native terrain grass, hall extras). Every place in `CONFLUX.picture` matches the engine's. The look is to be matched against an in-game screenshot from the user, as Dungeon's and Fortress's were.

### What the game shows

- **The backdrop**: a grassy plain under a magical twilight sky, purple to blue with a glow at the horizon; floating rocks in the sky and crystal outcrops on the ground, the four elements hinted around the town (a waterfall, a flame, wind clouds, earth). The engine's two backdrop animations (23,218 and 682,183) are drawn still. No sea drawn: the Shipyard (239,215) waits for water (7.10).
- **Village houses**: Conflux has hall extras, as Rampart and Necropolis do: a group with the Town Hall (232,205), another with the City Hall (516,223) and a third with the Capitol (0,252). Small crystal-roofed houses.
- **The buildings** (places from `CONFLUX.picture`):
  - Magic Lantern (689,250; upgraded the same place, drawn bigger): a glowing lantern on a post at the front right. Garden of Life (689,250, over the lantern): flowering bushes around it.
  - Altar of Air (630,50): a cloud-wreathed altar high at the top right. Altar of Water (709,210): a basin altar with a fountain at the right. Altar of Fire (108,131): a burning altar at the left. Altar of Earth (264,168): a stone altar with crystals in the middle. Upgrades drawn bigger, with more of their element.
  - Altar of Thought (394,283): a violet crystal altar at the front middle; upgraded bigger.
  - Pyre (34,16; upgraded 34,0): a fiery nest on a tall rock at the top left, taller upgraded.
  - Magic University (104,170): a domed hall with four coloured towers, one per element.
  - Mage Guild (206,58, every level at the same place): a crystal spire, a storey higher each level.
  - Fort, Citadel, Castle (349,101): a palace of white stone and crystal spires, more spires with each.
  - Halls (-1,164 to 0,164): a domed hall at the left, bigger with each.
  - Tavern (553,203), Marketplace (347,216), Resource Silo (372,171, mercury flasks), Blacksmith (449,151, a forge).
  - Not drawn: the Shipyard (7.10), the Artifact Merchants (284,246; 7.16), the Grail's Aurora Borealis (307,2; 7.11).

### What we decided (to agree)

- The backdrop is named "Conflux's elemental plain" for the player who can't see it, and the Mage Guild window "View of Conflux's elemental plain" (our wording, as the other towns').
- The Mage Guild window's view is a small copy of the backdrop, as agreed for the other towns.
- The houses follow the engine's three hall extras, so 0, 1, 2 or 3 groups by hall, as Necropolis's.

### How it is built

- `app/heroes/presentation/conflux-town-art.js` shaped as `fortress-town-art.js` (`:349`, `FORTRESS_TOWN_ART`), with `houses` as `necropolis-town-art.js:339` (`HOUSES`: `hallsShowingThem`, `x`, `y`, `art`); buildings keyed by the ids `CONFLUX.picture` places. Shared shapes from `town-art-shapes.js`.
- Add `CONFLUX: CONFLUX_TOWN_ART` to `TOWN_ART` in `app/heroes/presentation/town-art.js:10`. No module changes.
- Tests: `tests/behavior/behavior.town-picture.test.js` (a "Conflux town" describe after "a Fortress town", `:713`–`:746`, with `aStarcrest` and `startInStarcrest` built as `aMirefen`/`startInMirefen`, `:196`, `:204`; the houses as the Necropolis test's `test.each`, `:614`–`:623`) and `tests/behavior/behavior.mage-guild.test.js` (after the Fortress window test, `:296`, with `conflux` read as `fortress`, `:90`). Helpers already there: `readTownBackdrop`, `readTownHouses`, `readMageGuildWindowView` (`tests/behavior/town-screen.utils.js`).
- The demo map's Starcrest (`town-10`, `scenarios/scenario.json:153`: Fort, Mage Guild 1, Magic Lantern, Garden of Life, Magic University) is neutral; for the screenshots a hero walks in to take it, or the run gives it more buildings.

### Left for later (6.5.26c)

- The Shipyard (7.10); the Artifact Merchants (7.16); the Aurora Borealis (7.11).
- Animation (10.3), the backdrop's two animations among it, and real sprites (10.1).

## 6.5.27 Conflux's heroes and map dwellings

The last faction part: Conflux's two hero classes, its sixteen heroes with their specialties, its seven creature dwellings on the adventure map, and Conflux's column in every class's tavern odds. Mostly data, as Fortress's (6.5.24) were. Code only for three kinds of specialty no hero has had yet: a creature's fixed bonus (the Planeswalkers), Magic Arrow's fixed percent (Ciele), and Disrupting Ray's fixed points (Aenain, data only).

It needs only Conflux's creatures (6.5.25a) and town (6.5.26a), both merged. In progress when planned (2026-12-21): 7.14.1 (Keymaster's Tent and Border Guard, PR #364). The two share only `scenarios/scenario.json` and the roadmap, on different lines. The Castle art PRs (#326, #337) are open too; #337 changes `createStacks` in `battle.js`, next to the `createStack` lines this part changes.

Checked against the game's hero class and hero tables (`HcTraits.txt` and `HoTraits.txt`, an English copy on GitHub: `szemcse/Heroes_3`), the wiki's copy of `HeroSpec.txt`, the reference engine's Conflux hero config and map dwelling config, the Heroes 3 wiki's raw page source (Planeswalker, Elementalist, the sixteen heroes' pages, `Hero specialty`, `Creature dwelling`; `{{swh|…|…}}` gives Shadow of Death's second), and the game's object table (homm3tools' copy) for the footprints.

### The hero classes

| | Planeswalker | Elementalist |
|---|---|---|
| Kind | Might | Magic |
| Attack / Defense / Power / Knowledge at the start | 3 / 1 / 1 / 1 | 0 / 0 / 3 / 3 |
| A level up to 9 (Attack / Defense / Power / Knowledge, %) | 45 / 25 / 15 / 15 | 15 / 15 / 35 / 35 |
| From level 10 | 30 / 30 / 20 / 20 | 25 / 25 / 25 / 25 |

- Secondary skill weights (Planeswalker / Elementalist): Pathfinding 6 / 2, Archery 8 / 2, Logistics 8 / 2, Scouting 6 / 2, Diplomacy 2 / 4, Navigation 5 / 4, Leadership 3 / 3, Wisdom 2 / 8, Mysticism 3 / 8, Luck 2 / 2, Ballistics 8 / 4, Eagle Eye 2 / 8, Necromancy 0 / 0, Estates 3 / 3, Fire Magic 3 / 6, Air Magic 2 / 6, Water Magic 2 / 6, Earth Magic 3 / 6, Scholar 1 / 8, Tactics 8 / 1, Artillery 8 / 1, Learning 8 / 4, Offense 9 / 1, Armorer 5 / 1, Intelligence 1 / 8, Sorcery 1 / 8, Resistance 2 / 0, First Aid 1 / 4 (the game's class table; the wiki's class pages agree).
- Planeswalkers start with no spell book; every Elementalist has one with their spell.
- The class's army (both classes): Pixies 15–25, Air Elementals 3–5, Water Elementals 2–3 (the game's hero table and the wiki's Shadow of Death numbers).

### The tavern's odds

The game's class table (its only source, as for the other factions' odds):

- Conflux's column: 6 for Knight, Druid, Wizard, Necromancer, Warlock, Barbarian, Beastmaster, Witch, Planeswalker and Elementalist; 5 for Cleric, Ranger, Alchemist, Demoniac, Heretic, Death Knight, Overlord and Battle Mage.
- Planeswalker and Elementalist: 5 for each of the eight other town types, 6 for Conflux.

### The heroes

| Hero | Class | Skills | Spell | Starting army | Specialty (short name / its data) |
|---|---|---|---|---|---|
| Pasis | Planeswalker | Basic Offense, Basic Artillery | – | Pixies 15–25, Air Elementals 3–5, Air Elementals 2–3 | Psychic Ele. / `PSYCHIC_ELEMENTAL` +3 Attack, +3 Defense |
| Thunar | Planeswalker | Basic Tactics, Basic Estates | – | the class's | Earth Ele. / `EARTH_ELEMENTAL` +2 Attack, +1 Defense, +5 damage |
| Ignissa | Planeswalker | Basic Artillery, Basic Offense | – | the class's | Fire Elementals / `FIRE_ELEMENTAL` +1 Attack, +2 Defense, +2 damage |
| Lacus | Planeswalker | Advanced Tactics | – | Pixies 15–25, Water Elementals 3–5, Water Elementals 1–2 | Water Ele. / `WATER_ELEMENTAL` +2 Attack |
| Monere | Planeswalker | Basic Offense, Basic Logistics | – | as Pasis | Psychic Ele. / as Pasis |
| Erdamon | Planeswalker | Basic Tactics, Basic Estates | – | the class's | Earth Ele. / as Thunar |
| Fiur | Planeswalker | Advanced Offense | – | the class's | Fire Ele. / as Ignissa |
| Kalt | Planeswalker | Basic Tactics, Basic Learning | – | as Lacus | Water Ele. / as Lacus |
| Luna | Elementalist | Basic Wisdom, Basic Fire Magic | Fire Wall | the class's | Fire Wall / `spell: FIRE_WALL`, no effect yet |
| Brissa | Elementalist | Basic Wisdom, Basic Air Magic | Haste | the class's | Haste / `spell: HASTE` (4.4.4b) |
| Ciele | Elementalist | Basic Wisdom, Basic Water Magic | Magic Arrow | the class's | Magic Arrow / `spell: MAGIC_ARROW`, +50% damage |
| Labetha | Elementalist | Basic Wisdom, Basic Earth Magic | Stone Skin | the class's | Stone Skin / `spell: STONE_SKIN` (4.4.4b) |
| Inteus | Elementalist | Basic Wisdom, Basic Fire Magic | Bloodlust | the class's | Bloodlust / `spell: BLOODLUST` (4.4.4b) |
| Aenain | Elementalist | Basic Wisdom, Basic Air Magic | Disrupting Ray | the class's | Disrupting Ray / `spell: DISRUPTING_RAY`, 2 more Defense taken |
| Gelare | Elementalist | Basic Wisdom, Basic Water Magic | Dispel | the class's | +350 Gold / `dailyIncome` |
| Grindan | Elementalist | Basic Wisdom, Basic Earth Magic | Slow | the class's | +350 Gold / `dailyIncome` |

- The engine's config and the wiki agree on every skill and spell; where only the order of two skills differs the wiki's is used, as in the data so far. The armies agree between the wiki and the game's hero table.
- The specialties' short names and texts, word for word from `HeroSpec.txt`:
  - Pasis, Monere: "Psychic/Magic elementals receive +3 Att and +3 Def."
  - Thunar, Erdamon: "Earth/Magma elementals receive +2 Att, +1 Def, and +5 Dmg."
  - Ignissa, Fiur: "Fire/Energy elementals receive +1 Att, +2 Def, and +2 Dmg."
  - Lacus, Kalt: "Water/Ice elementals receive +2 Att."
  - Luna: "Damage from Fire Walls is doubled."
  - Brissa: "Casts Haste with increased effect, based on hero level compared to the level of the target unit (the bonus is greater when used on weaker units)."
  - Ciele: "When cast, Magic Arrow damage is increased 50%."
  - Labetha: "When cast, Stone Skin is increased +3." (see what we decided)
  - Inteus: "Casts Bloodlust with increased effect, based on hero level compared to the level of the target unit (the bonus is greater when used on weaker units)."
  - Aenain: "When cast, Disrupting Ray is increased +2."
  - Gelare, Grindan: "Increases kingdom's income by 350 gold per day."

### The new kinds of specialty

- **A creature's fixed bonus**: the same at any hero level, for the creature and its upgrade, with no extra Speed (`HeroSpec.txt`, the wiki's "Fixed stat creature specialties" and the engine agree on every number). The damage goes on both the least and the most each creature does.
- **Ciele's Magic Arrow**: 50% more damage whatever the hero's or the target's level (all three sources agree). As it needs no target, the spell book's popup shows the raised damage, unlike the scaling specialties (4.4.4); only the reference engine says so. It comes after Sorcery and before the orbs, each rounded down (the engine's order).
- **Aenain's Disrupting Ray**: each cast takes 2 more Defense, whatever the levels (all three agree): 5 with no skill or Basic, 6 at Advanced, 7 at Expert.

### The map dwellings

| Dwelling | Creature | Guards | Footprint |
|---|---|---|---|
| Magic Lantern | Pixie | – | `#E` |
| Altar of Air | Air Elemental | – | `#E` |
| Altar of Water | Water Elemental | – | `#E` |
| Altar of Fire | Fire Elemental | – | `#E` |
| Altar of Earth | Earth Elemental | 12 | `#E` |
| Altar of Thought | Psychic Elemental | 6 | `#E` |
| Pyre | Firebird | 6 | `#E` |

- Footprints from the game's object table (homm3tools' copy: `Magic Lantern0` 209, `Altar of Thought0` 210, `Pyre1` 211, `Altar of Air0` 214, `Altar of Earth0` 215, `Altar of Fire0` 216, `Altar of Water0` 217). `Pyre0` (1061) is the hero Pyre, not the dwelling. The decoder gives Marletto Tower `#E`, the Wolf Pen `#.` over `#E` and the Hydra Pond `E#`, as in the repo.
- Guards: three weeks of the creature for levels 5–7, as the other dwellings; the wiki's `Creature dwelling` page has the same numbers.

### What we decided

- The demo map gets the Magic Lantern and the Altars of Air, Water and Fire south of Starcrest, entrances at 59,50, 62,50, 59,53 and 62,53 (a column further east, the Altars' pictures hang past the map's edge; a row further north, they cover the gold at 61,51). No Conflux hero on the map, as the tavern offers them.
- Precision's `lasting` data held two stray Mage Guild weights that nothing read; they are removed.
- Four Mage Guild weights missing from `spells.json` are put right, from the wiki's Spell Slot Probabilities: Bloodlust 5 for Conflux and 5 for Fortress, Protection from Water 3 and Protection from Earth 4 for Stronghold. Today those guilds never offer them, and the levels add up to 95, 95, 97 and 96 instead of 100. 6.5.23a's and 6.5.26a's notes already list Bloodlust 5. A guild already rolled in a saved game keeps its spells (the roll is a saved fact).
- Labetha's text says Stone Skin is always +3, but the wiki's page and the engine give +3 / +2 / +1 by the target's level, as the other Stone Skin heroes (4.4.4b). We use that rule and keep the game's own text.

### How it is built

- `game/data/hero-classes.json`: `PLANESWALKER` and `ELEMENTALIST` after `WITCH` (`:305`), `town: "CONFLUX"`; every other class gets `"CONFLUX"` in its `tavernChances`.
- `game/data/heroes.json`: the sixteen heroes after Tiva, in the table's order; `startingArmy` only for Pasis, Lacus, Monere and Kalt. The Planeswalkers' `specialty` has `creature` and `creatureBonus` (`{ "attack": 2, "defense": 1, "damage": 5 }`).
- `game/data/dwellings.json`: the seven after `HYDRA_POND`, with no `footprint` (the default blocks the tile left of the entrance).
- `game/data/spells.json`: `MAGIC_ARROW` `"specialty": { "damagePercent": 50 }`; `DISRUPTING_RAY` `"specialty": { "points": [2, 2, 2, 2, 2, 2, 2], "effects": ["defense"] }`, which `specialtyEffects` already reads; the four weights.
- `scenarios/scenario.json`: `dwelling-31` to `dwelling-34` after `dwelling-30` (`:339`).
- `game/heroes/hero-specialty.js`: `specialtyCreatureBonus` (`:27`) returns `creatureBonus` when the specialty has one, and a `damage` in every result; a new percent for Magic Arrow, 0 unless the hero specialises in that spell.
- `game/heroes/battle.js`: `createStack` (`:198`) adds `specialty.damage` to `definition.damage`'s min and max. `game/heroes/creature-window.js` `statsOf` (`:43`) does the same; the Damage row shows only the raised numbers, as the battle's window does.
- `game/heroes/spell-book.js` `spellDamage` (`:109`): the percent between Sorcery and the orbs, the spell's id from `spellIdOf` (`:171`). Its callers are the cast (`hero-casts.js:144`), the popup (`:223`) and the Tower moat's figure (`app/heroes/battle-defenders.js:323`, not a spell of the book, so no bonus).
- The hero screen's box needs no change: it shows a `creature` specialty's picture already (`hero-screen-view.module.js:544`).
- Tests: `tests/behavior/behavior.creature-specialties.test.js` (a made-up hero with `creatureBonus`; `openBattleWindowOf`, `statOf`, `canReachInRow`) and `tests/behavior/behavior.spell-specialties.test.js` (`aCaster`, `aFight`, `aBuffedFight`, `statsAt`, `readSpellPopup`). The heroes, classes, odds and dwellings are data with no tests of their own ("Adding a town", step 8); the screenshots show a Conflux hero hired, their specialty, the raised creature window and a dwelling visited.
- Refactor first, as its own commit: one exported `NO_SPECIALTY_BONUS` in `hero-specialty.js` instead of its three copies (`hero-specialty.js:20`, `battle.js:177`, `creature-window.js:47`), so `damage` is added once.

### Planned scenarios

`tests/behavior/behavior.creature-specialties.test.js`, in battle:

- given a fixed-bonus specialist at level 1 then their creature's window shows the raised Attack, Defense and Damage
- given a fixed-bonus specialist then the upgrade of their creature gets the same bonus
- given a fixed-bonus specialist at a high level then the bonus is the same as at level 1
- given a fixed-bonus specialist then their creatures reach no further than their own speed
- given a fixed-bonus specialist then their other creatures' Damage is unchanged
- given a fixed-bonus specialist when the player points at an enemy then the damage shown uses the raised damage

The same file, on the adventure map:

- given a fixed-bonus specialist then the hero screen's creature window shows the raised Damage

`tests/behavior/behavior.spell-specialties.test.js`:

- given a Magic Arrow specialist when they cast it then it does 50% more damage (at hero level 1 and 10, on a level 1 and a level 5 stack)
- given another spell's specialist when they cast Magic Arrow then it does its normal damage
- given a Magic Arrow specialist when the player holds the right button on it in the spell book then the popup shows the damage with the bonus
- given a Disrupting Ray specialist when they cast it on an enemy then its Defense drops by 5 (a level 1 and a level 7 stack)
- given a Disrupting Ray specialist when they cast it on the same stack in two rounds then its Defense drops by 10
- given another spell's specialist when they cast Disrupting Ray then the Defense drops by 3

### Left for later (6.5.27)

- Luna's doubled Fire Wall, with the spell itself (5.8).
- The Elemental Conflux, which sells all four elementals, with the Golem Factory: both wait for a dwelling with several creatures (6.5.10). The four single Elemental Confluxes (Air, Water, Fire, Earth), older versions of the Altars.
- The Altar of Earth, Altar of Thought and Pyre aren't on the demo map.
- Portraits (4.4).
