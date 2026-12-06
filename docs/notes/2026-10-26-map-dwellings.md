# Creature dwellings on the map (2026-10-26)

Roadmap 7.4: standalone dwellings on the adventure map where a hero recruits creatures. Castle's seven only; the other factions' come with them (6.5).

## How Heroes 3 does it

Checked against the Heroes 3 wiki (heroes.thelazy.net: Creature dwelling), Shadow of Death rules.

- **The Castle dwellings.** Price and growth are the creature's, as in town (`monsters.json` already has them):

  | Dwelling | Creature | Level | Growth | Guards |
  |---|---|---|---|---|
  | Guardhouse | Pikeman | 1 | 14 | – |
  | Archers' Tower | Archer | 2 | 9 | – |
  | Griffin Tower | Griffin | 3 | 7 | – |
  | Barracks | Swordsman | 4 | 4 | – |
  | Monastery | Monk | 5 | 3 | 9 Monks |
  | Training Grounds | Cavalier | 6 | 2 | 6 Cavaliers |
  | Portal of Glory | Angel | 7 | 1 | 3 Angels |

- **Growth doesn't pile up.** "In adventure map dwellings the number of creatures cannot exceed the weekly growth." Each new week the count goes back to the growth. Only Horn of the Abyss makes it cumulative.
- **Recruiting** needs a hero to visit; recruits join that hero's army. Level 1 creatures are free from map dwellings; the others cost what they cost in a town.
- **The visit.** Checked in the game. For levels 2-7, entering opens the recruit window straight away, with no question, even with none available. Level 1 creatures are free and skip the recruit window; instead a dialog with the dwelling's name as its title asks "Would you like to recruit Pikemen?" (`core.advevent.35`), Yes and No. No leaves without recruiting; Yes adds every available creature to the army and a message says "14 Pikemen join your army." (`core.genrltxt.423`). With no room in the army, "The Pikemen would join your hero, but there aren't enough provisions to support them." (`core.genrltxt.425`) and none join. With none left this week, "There are no Pikemen here to recruit." (`core.genrltxt.422`).
- **A full army at a paid dwelling.** The recruit window still opens and lets the player pick a number; Recruit is then refused with a message on top of the window, the same "The Archers would join your hero, but there aren't enough provisions to support them." (`core.genrltxt.425`, not yet checked in the game).
- **Flag.** A visit flags the dwelling for the visiting player. While it flies the player's flag, that creature's dwelling in every town of the player gets +1 growth.
- **Guards.** Level 5, 6 and 7 dwellings are guarded by their non-upgraded creature, three weeks of growth. The guards come back at the start of each week. A hero who is beaten or retreats leaves only the surviving guards for the rest of that week. A dwelling pre-flagged for a player is guarded against the others in the first week, so the owner never fights them. Before the battle it asks (checked in the game) "Much to your dismay, the Monastery is guarded by several Monks. Do you wish to fight the guards?" (`core.genrltxt.421`, the count in words as for wandering monsters); Yes starts the battle, and winning flags the dwelling and then asks to recruit as above.

## Parts

1. **On the map, visited and flagged** (7.4.1). `game/data/dwellings.json` names each dwelling and its creature; a `DWELLING` entity blocks a row of two tiles, its entrance and the one left of it (`#E`); the Archers' Tower blocks the one right of it instead (`E#`), and the Guardhouse also the tile above the left one (`#.` / `#E`). These follow the game's object table (`Objects.txt`, checked against homm3tools' copy of it). The rest of the 3×2 picture can be walked on and keeps its terrain colour on the minimap. As with every entrance, the hero gets onto it and off it from below or the sides, never through the row above. It shows on the map, the minimap and under fog, with the visit cursor on the entrance, and the status bar and right-click popup name it. Entering it flags it in the player's colour (`fact.dwelling.flagged`, persisted). No recruiting yet, and the guarded three are flagged as freely as the rest.
2. **Recruiting** (7.4.2). A week of growth at the start, reset each new week. The visit asks to recruit, then opens the recruit window, moved out of the town screen so both can open it. Recruits join the hero's army; Pikemen are free and join after the question, with a message instead of the recruit window.
3. **Guards** (7.4.3). The battle module first learns to fight a defender army that isn't a monster on the map. Then the guarded dwellings start a battle on the first visit, keep their survivors for the week and renew each week.
4. **Town growth** (7.4.4). +1 growth per flagged dwelling in the player's Castle towns. The bonus goes by creature: a flagged dwelling counts in every town of its owner whose dwelling of that tier makes its creature (the plain one, so an upgraded dwelling counts too), which keeps another faction's dwellings out of a Castle town once there are other factions. It is a flat +1 added after the Citadel or Castle bonus, which is a share of the dwelling's own growth only. The town's figures (creature panel, Fort window, an unbuilt dwelling's card included) change as soon as the flag goes up; the creatures arrive with the next week, from the flags flying when it starts. A town nobody owns gets nothing.

## Untitled messages (7.4.2, last box)

The game's adventure map message boxes carry no title, and the dwelling's are no exception: the Guardhouse's "Would you like to recruit Pikemen?", "14 Pikemen join your army.", "There are no Pikemen here to recruit." and the no-room message ("… aren't enough provisions to support them.", also shown over the recruit window of levels 2-7) all show the text alone, as the guards' question (7.4.3) already does.

For the build:
- The question's title comes from `title: outcome.dwellingName` in `app/heroes/interaction-outcomes.js:329`; drop it.
- The messages get theirs from `showMessage` in `app/heroes/modules/dwellings.module.js:60-62` (`title: dwellingName(dwelling)`); drop the title, and `dwellingName` (`:34`) if nothing else uses it.
- An untitled dialog takes its accessible name from its message, so `queryQuestion('Guardhouse')` / `answerQuestion(user, 'Guardhouse', …)` in `tests/behavior/behavior.map-dwellings.test.js` (lines 254, 492, 504, 538, 540, 547, 864) change to the question's text, as the guards' tests do (`MONASTERY_GUARDED`, line 618).
