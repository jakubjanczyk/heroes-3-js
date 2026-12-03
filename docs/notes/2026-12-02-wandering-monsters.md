# Wandering monsters: growth, fleeing and joining (2026-12-02)

Roadmap 5.2, the rest after monster counts (`2026-10-18-monster-counts.md`). Built in four parts.

Checked against the Heroes 3 wiki's raw page source (Wandering creature, Diplomacy, and the advevent.txt page of Translation Data) and against an open-source engine's wandering monster code and game settings. Horn of the Abyss rules are left out.

## Rules

### Weekly growth (5.2.1)

- On day 1 of every week but the first, every monster on the map grows by 10%. The fraction is kept: the group holds a "power" of count × 1000, grows that by 10% (rounded down), and its count is power / 1000 rounded down. A group of 1 becomes 2 on week 9 (Month 3, Week 1).
- A group of 4000 or more doesn't grow; growth never takes it past 4000.
- The map maker can mark a group as not growing.
- No message: the player sees it only in the group's size word (status bar, right-click) and in battle.

### Disposition and mood (5.2.2, 5.2.3)

- Each group has a disposition set by the map maker; the default is Aggressive. Mood, rolled once at the start of the game: Compliant -4, Friendly 1–7, Aggressive 1–10, Hostile 4–10, Savage 10.
- Strength ratio k = hero army strength × √((1 + 0.05 × Attack) × (1 + 0.05 × Defense)) / monster army strength; army strength is the sum of count × AI value.
- Strength value: 11 for k ≥ 7, ⌊2 × (k − 1)⌋ for 1 ≤ k < 7, −1 for 0.5 ≤ k < 1, −2 for 0.333 ≤ k < 0.5, −3 below.
- Sympathy: 0; 1 if the hero has at least one creature of the same kind (its upgrade or downgrade counts); 2 if more than half the hero's creatures are.
- Diplomacy value D: 1 with no Diplomacy, up to 4 at Expert.
- Charisma C = strength value + D + sympathy. C < mood: they fight.
- Otherwise: join for free if sympathy + D ≥ mood; offer to join for gold (their full recruit cost) if close enough (see open question); else flee.
- Fleeing: "The %s, awed by the power of your forces, begin to scatter.  Do you wish to pursue and engage them?" (`core.advevent.90`). Yes fights, No removes the group. A group marked "never flees" fights instead.
- Joining for free: "{Followers}  A group of %s with a desire for greater glory wish to join you. Do you accept?" (`core.advevent.85`).
- For gold: "The %s is swayed by your diplomatic tongue, and offers to join your army for the sum of %d gold.  Do you accept?" (`core.advevent.86`). Not enough gold: "You don't have enough gold" (`core.genrltxt.29`), then as refused.
- Refusing an offer: they flee if charisma > mood, otherwise "Insulted by your refusal of their offer, the monsters attack!" (`core.advevent.87`) and the battle starts.

## Parts

1. **5.2.1 Weekly growth.** Done.
2. **5.2.2 Disposition, mood and fleeing**. Done.: the scenario's disposition and "never flees", mood rolled and saved, the strength check, the flee question.
3. **5.2.3 Joining**. Done: for free and for gold, refusing, the army having no room.
4. **5.2.4 Diplomacy**. Done: the skill's levels in D (4.7.3).

## Decisions (5.2.1)

- A scenario monster may say `"grows": false`; growth is on by default.
- After a battle the monsters won, the survivors' power starts again at count × 1000 (the fraction is dropped).

## Decisions (5.2.2)

- A scenario monster may give `"disposition"`: `COMPLIANT`, `FRIENDLY`, `AGGRESSIVE` (the default), `HOSTILE` or `SAVAGE`, and `"neverFlees": true`.
- The mood is rolled the first time a hero meets the group and saved as a fact (`fact.monster.mood.rolled`), as the Mage Guild draws its spells when first needed. The player can't tell it from a roll at the start, and a reload or a second hero meets the same mood.
- The check runs whenever a battle with the group would start: attacking it, or stepping onto a tile it guards.
- Until joining comes (5.2.3), every group that doesn't fight flees, including those that will offer to join then. Diplomacy counts 1 (no skill) until 5.2.4.
- `%s` in the flee question is the creature's plural name: "The Skeletons, awed by the power of your forces, begin to scatter.  Do you wish to pursue and engage them?"
- No lets them go: the group leaves the map at once (no fade, no experience), the hero stays where it stood and keeps its movement points.
- A computer hero always pursues: it only goes for groups it expects to beat.
- The behavior test builder `aMonster()` gives `neverFlees: true`, so the 55 test files that start battles with strong heroes keep starting them; the fleeing tests turn it off.

## Plan (5.2.3)

- After the strength check passes: join for free if sympathy + D ≥ mood, offer for gold if sympathy + D + 2 ≥ mood (D = 1, so both sources agree), else flee as in 5.2.2.
- Join or pay: the group leaves the map and becomes a stack of the hero's army, merged into a stack of the same creature if there is one, else in the first free slot. Paying takes the gold (count × the creature's gold cost; its other resources are not charged, as the message names gold only). No experience, the hero keeps its movement points.
- Not enough gold: "You don't have enough gold", then as refused.
- Refused: flee question if charisma > mood, else "Insulted by your refusal of their offer, the monsters attack!" and the battle.
- The army full and no stack of that creature: the offer still comes; accepting dismisses the group (it leaves the map, nothing joins). An exchange window to make room comes later.
- A computer hero accepts a free offer and pays when it has the gold and room; otherwise it fights.

## Plan (5.2.4)

Checked again against the wiki's Diplomacy and Wandering creature pages (raw source) and the open-source engine's wandering monster code and skill config.

- D comes from the hero's Diplomacy: 1 without it, 2 Basic, 3 Advanced, 4 Expert. It counts in charisma (whether they fight) and in persuasion (join, offer, flee), so Diplomacy can turn a fight into a flight, a flight into an offer and an offer into a free join.
- Nothing else changes: the windows, the price and refusing are as built in 5.2.3. Surrender's discount and the Library of Enlightenment's lower level are already built.
- The computer hero's choices are the same rule, so a computer hero with Diplomacy gets more groups too, with no code of its own.

## Decided (5.2.4)

- Follow the wiki (asked). For gold, the wiki says sympathy + D + 2 ≥ mood; the open-source engine says 2 × (D − 1) + sympathy + 1 ≥ mood. They agree only with Advanced Diplomacy (D = 3) and differ at the other levels (with no Diplomacy the engine never asks for gold). 5.2.3 built the wiki's.
- Follow the wiki (asked). In charisma the engine counts Diplomacy as 0–3, the wiki as D, 1–4: with the engine, every group is one point less willing not to fight. 5.2.2 built the wiki's.

## Left for later

- Diplomat's Cloak triples the army strength the groups see (wiki); with that artifact, not in the data yet.
- The Easy difficulty's extra Diplomacy level, with difficulty settings.

## Built (5.2.1)

- The `monsterCounts` slice holds every scenario monster's count, power and whether it grows, and grows them on the turn that starts a new week (`game/heroes/state/map-objects.js`).
- A battle against a monster now starts from its current count rather than the scenario's, which also fixes a monster attacked again after a hero retreated from it.
- Tests: `tests/behavior/behavior.monsters.test.js`, "weekly growth".

## Built (5.2.2)

- The rules are in `game/heroes/monster-mood.js`; the monster's arrival outcome rolls or reads the mood and says whether the group flees (`game/heroes/entity-behaviors/monster.js`).
- The `monsterMoods` slice keeps each group's mood from `fact.monster.mood.rolled`.
- The roll comes from the interaction module's `interactionRandom` config.
- Tests: `tests/behavior/behavior.monsters.test.js`, "fleeing", and `behavior.computer-battles.test.js`, the computer hero pursuing.

## Built (5.2.3)

- `meetingWith` in `game/heroes/monster-mood.js` says whether the group fights, joins, offers to join for gold or flees, and whether a refusal makes it flee; the monster's arrival outcome adds the price, whether the player can pay and the army after joining (`game/heroes/entity-behaviors/monster.js`).
- A window's choice can lead to another window (`nextByChoice` in the interaction module, `closed` for a window that only says something): a refused offer goes on to the flee question or the insult, "You don't have enough gold" goes on to the refusal.
- Joining is saved as the facts already there: the hero's army changed, the gold spent, the group removed.
- Tests: `tests/behavior/behavior.monsters.test.js`, "joining", and `behavior.computer-battles.test.js`, a computer hero taking a free group and fighting one it can't pay.

## Built (5.2.4)

- `meetingWith` in `game/heroes/monster-mood.js` takes D from the hero's Diplomacy level.
- Tests: `tests/behavior/behavior.monsters.test.js`, "joining" › "diplomacy".

## Left

- The exchange window for a full army (dismiss a stack to make room).
- Scenario settings "joins only for gold" and "only part joins" (wiki), with map authoring.
