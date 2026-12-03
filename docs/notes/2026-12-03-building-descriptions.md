# Building descriptions and right-click info (2026-12-03)

Roadmap 6.1.1. Until now the building window showed a building's name, stand-in picture, what it still needs and its cost, but no description, and right-clicking a building did nothing.

## The rules, as checked

- **Descriptions.** Every building has one, shown in its building window under the picture. The texts are the game's `BldgNeut.txt` (shared buildings), `BldgSpec.txt` (each faction's special buildings) and `Dwelling.txt` (dwellings), checked against the wiki's copies of those files (`Translation_Data/...`) and, for the ones already in the repo, against `docs/notes/2026-11-24-town-factions.md`.
  - A few shared buildings differ by faction: the Blacksmith ("The Blacksmith provides your armies with Ballistas." for Castle, First Aid Tents for Rampart, Ammo Carts for Tower and Inferno; checked against the faction data of the reference engine, whose Blacksmith war machines match), the Resource Silo (by its resource) and the Shipyard.
  - A dwelling and its upgrade each have their own: "The Guardhouse allows you to recruit Pikemen." / "... Halberdiers."; plural verb "allow" for plural names ("The Barracks allow ...").
- **Right-click on a Hall slot** (held): the building window without its Build and Cancel buttons, closing when the button is released (checked against the reference engine's Hall).
- **Right-click on a building of the town picture** (held): a popup with the building's name and description (reference engine's town screen).
- **Right-click on a dwelling of the town picture** (held): the dwelling's box instead: the creature's plural name and picture, "Available: N" (`core.genrltxt.217`), "Cost Per Troop" (`core.genrltxt.346`) and the creature's cost by resource. It shows the highest creature the dwelling can recruit (the upgraded one once upgraded).

## What we decide

- `description` on each building in `game/data/buildings.json` and in each town type's `buildings` in `towns.json` (Castle, Rampart, Tower; Inferno has no town yet). A town type overrides a shared building's description where the faction's text differs (Blacksmith, Resource Silo).
- A town type's entry for a shared building now merges over the shared one, so `"BLACKSMITH": { "description": ... }` in a town changes only the text. The shared Resource Silo has no description of its own: each town gives its silo's.
- Horde buildings (Griffin Bastion, Miners' Guild, Dendroid Saplings, Sculptor's Wings) take their base creature's text; the upgraded creature's text comes with horde buildings that upgrade with their dwelling (6.1).
- The Hall's popup is the building window without buttons, inside the Hall; the town picture's popups open under the building, as the army slots' creature window does.
- Pictures stay the stand-ins; real pictures come with sprites (10.1).
- The popups follow the creature window's right-click: open on press, close on release.

## Left for later

- Building pictures (10.1).
- Inferno's and the other factions' texts, with their towns (6.5).
