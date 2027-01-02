# Heroes 3 JS - Feature Roadmap

Prioritized feature roadmap for the game engine and portfolio use case.
The portfolio is a **separate project** consuming this as a core engine/library.

---

## High-Level Overview

| # | Milestone | Priority | Portfolio? |
|---|-----------|----------|------------|
| 1 | Visual Foundation & Cursor System | P0 | Yes |
| 2 | Rich Entity Interactions | P1 | Yes |
| 3 | Game Economy & Time | P1 | Yes |
| 4 | Hero System | P1 | Partial |
| 5 | Creatures & Combat | P1 | No |
| 6 | Town Development | P2 | Yes |
| 7 | Map Objects & World | P2 | Partial |
| 8 | AI & Opponents | P2 | No |
| 9 | Engine as Library / Scenarios | P2 | Yes |
| 10 | Sprites, Animations & Audio Polish | P3 | Yes |

---

## Milestone 1: Visual Foundation & Cursor System

Make the game visually functional. CSS-based - no sprites yet.

### 1.1 Terrain Types
- [x] Terrain type enum: grass, dirt, snow, swamp, lava, sand, rough, subterranean, water, rock (no desert: Heroes 3 uses sand)
- [x] Terrain data in scenario JSON (tile value encodes terrain type, not just 0/1)
- [x] CSS class per terrain type with distinct color/pattern
- [x] Water tiles are impassable
- [x] Terrain type affects movement cost (see 4.6)

### 1.2 Cursor System
Heroes 3 cursors instead of boots and a red X; see `docs/notes/2026-10-19-cursors.md`.
- [x] Custom cursor images replacing default browser cursor (the H3 arrow everywhere, buttons included)
- [x] Cursor states as in H3: arrow, hero, move, attack, visit, numbered 2-4 for the day the hero gets there
- [x] Hover over empty passable tile: horse, numbered when it takes 2+ days; arrow when unreachable
- [x] Hover over monster: crossed swords cursor
- [x] Hover over town entrance: rearing horse (visit) cursor; the town body shows the arrow
- [x] Hover over resource or treasure chest: rearing horse (visit) cursor
- [x] Hover over mine entrance: rearing horse (visit) cursor; the mine body shows the arrow
- [x] Hover over the hero: hero helmet cursor
- [x] Hover over own town: castle cursor; its entrance keeps the rearing horse while the hero is selected (2.3b)
- [x] With a town selected in the town list, the map shows the arrow: the hero does not move
- [x] Hover over another of the player's heroes: exchange cursor, numbered with the day; see `docs/notes/2026-10-25-heroes-meeting.md`
- [x] Scroll arrows at the map edges, while edge scrolling
- [x] Cursor updates in real-time as mouse moves across tiles, and when the hero moves under a still mouse
- [x] Cursor reflects whether tile is within current turn's movement range

### 1.3 HUD Redesign
- [x] Resource bar along the bottom (as in H3) showing all 7 resource types with icons and counts, in H3 order
- [x] Day/week/month display at the end of the resource bar ("Month: 1, Week: 1, Day: 1")
- [x] Right sidebar panel as in H3: minimap, then hero list / 2x5 adventure buttons / town list side by side, then the info box with the army
- [x] Status bar between the map and the resource bar, naming whatever the mouse is over (see 2.5)
- [x] "End Turn" button styled and positioned like H3 (hourglass icon in right panel)
- [x] "Next Hero" button (arrow icon): centres on the hero, disabled once it has no movement left (cycling needs several heroes)
- [x] System options button (gear icon): popup with Music, Reset and Return to game
- [x] H3-style border/frame around the map viewport area
- [x] Interface frame tinted in the current player's colour (`data-player-color` on `.game-shell`; only red used for now)
- [x] Hero list shows the movement left as a green bar beside the portrait, with no number (as in H3)
- [x] Buttons for features that don't exist yet are shown disabled: Kingdom overview, Underground, Quest log, Sleep hero, Cast spell (Adventure options opens its window since 8.5.6)
- [ ] (Not in H3, optional extra) Resource bar tooltips showing daily income per resource. H3 shows income in Kingdom overview

### 1.4 Minimap Improvements
- [x] Minimap shows terrain colors matching terrain types
- [x] Object colours as in H3: hero in player colour; towns and mines neutral grey until owned. Monsters and resources are not shown (H3 does not show them either)
- [x] Owned mines in the owner's player colour
- [x] Owned towns in the owner's player colour
- [x] Click on minimap to move camera to that location
- [x] Drag on minimap to pan camera
- [x] Current viewport rectangle shown on minimap
- [x] Fog of war reflected on minimap

### 1.5 Camera Improvements
- [x] Keyboard arrow keys scroll the map
- [x] Camera bounds - cannot scroll beyond map edges
- [ ] (Not in H3, optional extra) Smooth camera transitions when clicking minimap. H3 jumps straight there
- [x] Clicking the hero's portrait in the hero list selects the hero and centres the camera on them; a click on the hero already selected opens the hero screen instead, as in H3 (4.3b)

---

## Milestone 2: Rich Entity Interactions

Entities become meaningful content containers. Critical for portfolio.

### 2.1 Right-Click Info Panels
As in H3, the popup is shown only while the right mouse button is held down and disappears when it is released.
- [x] Right-click (and hold) any map object shows an info popup centred on the cursor
- [x] Releasing the right mouse button dismisses it (no Escape / click outside: there is nothing to dismiss once released)
- [x] Monster: the creature's picture (its map look until sprites), then count category and plural name, as on hover ("Pack of Skeletons"); never the exact number
- [x] Resource: resource name only; the amount stays hidden until it is picked up
- [x] Mine: mine name, and the owner's colour on the next line ("(Red)") once owned
- [x] Town: town info box (picture, name, Hall and Fort icons, daily gold, garrison) for own towns; name only for others; see `docs/notes/2026-10-22-town-income.md`
  - [x] For now: the player's own town gets the town box (name and the empty garrison); other towns their name. Fort and Hall need buildings (6.2)
- [x] Hero: hero info box (portrait, name, primary stats A/D/P/K, morale/luck, spell points, army); heroes without artwork show their initial (4.4)
  - [x] For now: the same box as the info box (portrait or initial, name, primary skills, the army with exact counts); morale/luck and spell points need later work
- [x] Right-click on empty terrain shows the terrain name
- [x] Popups look like H3 message boxes: brown leather background, player colour only in the gold-trimmed frame
- [x] (Not in H3, touch screens) Long press (500 ms) opens the same popup above the finger; lifting the finger closes it, a short tap still moves as before

### 2.2 Entity Data Model Expansion
See `docs/notes/2026-12-02-entity-metadata.md`.
- [x] Entities support `metadata` field in scenario JSON: `{ title, description, image, links[], tags[] }`
- [x] Metadata displayed in right-click panels (title, description, picture, `https` links in a new tab)
- [x] Metadata in interaction modals: with signs (7.20)
- [x] Entity `displayName` field (overrides type-based default name)
- [x] Entity `flavor` field (short text shown on hover in bottom info bar)
- [ ] Validation: scenario loader validates entity metadata schema (waits for scenarios from elsewhere, as AGENTS.md says of data checks)

### 2.3 Town View Screen
See `docs/notes/2026-10-20-town-screen.md`.
- [x] Entering a town opens a full-screen town view (replaces adventure map); a town open at reload is shown again
- [x] Town background image area (faction-specific later, placeholder for now): the Castle's land and sky drawn in SVG
- [x] The buildings standing drawn on the town picture, as SVG stand-ins laid out after the H3 Castle (6.3.5)
- [x] Town name in the panel as in H3: the scenario's `name` for the town, else its type's name
- [x] Garrison bar: up to 7 creature stacks displayed (empty until towns have garrisons, 6.4)
- [x] Visiting hero army bar below garrison (when hero is in town), the hero's portrait placeholder first
- [x] "Exit" button (✓, Enter or Escape) returns to adventure map
- [x] Town view has its own events (`command.town.leave.requested`, `fact.town.visited`, `fact.town.left`)
- [x] Creatures available for recruitment panel, with their weekly growth (6.3.2, 6.3.3)
- [x] Hall icon in the panel opens the Hall (6.1)
- [x] The town's daily gold in the panel
- [x] Fort icon in the panel once the town has a Fort, its towers showing the level as the town box's do; it opens the Fort window (6.3.4)
- [x] Hall icon showing the town's hall level in the panel, as the town box does; see `docs/notes/2026-10-20-town-screen.md`
- [x] Town list on the panel's right side: the owned towns, the open one framed; clicking one switches to it
- [x] Gold/resource display within town view: the resource bar and date stay under the town screen
- [x] Hovering a town on the map shows its own name (the scenario's `name`) in the status bar and popup
- [x] Hovering the panel names what is under the mouse in the town's status bar: a creature's "9 Pikemen available, +14 growth", the Hall and Fort icons' buildings, "Leave town", a town in the list, the visiting hero's name (H3's "Select <hero> (visiting)" once heroes can garrison)

### 2.3b Town Ownership & Town List
Heroes 3 lets the player open their own towns from the sidebar or the map, with no hero inside. See `docs/notes/2026-10-21-town-ownership.md`.
- [x] A scenario can give a town to the player (`"owner": "red"`); the demo scenario starts with Whitemoon
- [x] Entering a neutral town captures it: a flag in the player's colour on the town, as mines have (3.3). No siege yet: towns have no defenders (5.10)
- [x] Owned towns in the player's colour on the minimap (1.4)
- [x] Owned towns fill the sidebar town list (1.3), in the order they were taken
- [x] Clicking a town in the list selects it, centres the map on it and shows its town info box in place of the hero's (2.1); clicking the hero in the hero list, or Next hero, selects the hero again
- [x] Clicking the selected town again, or double-clicking it, opens its town screen
- [x] Clicking an owned town on the map opens its town screen; the town cursor shows over it (1.2)
- [x] A town opened without a hero shows an empty visiting hero row; leaving returns to the map
- [x] The town list on the town screen's panel switches between owned towns (2.3)
- [x] A town that has built a building today shows it in the town list (the game draws the town's list picture another way); the mark goes at the new day. See `docs/notes/2026-12-03-town-list-built-today.md`
- [x] Ownership persisted in the event log; an open town screen is shown again after reload

### 2.4 Adventure Map Messages
What a visit tells the player. Small pickups go to the info box (2.4b); a dialog opens only for the rest.
- [x] Town visit: opens the town screen
- [x] Treasure chest: dialog to pick the gold or the experience
- [x] Resource pickup: no dialog; the info box shows the resource and the amount (2.4b). A dialog only when the scenario gives the pile its own message
- [x] Mine capture: no dialog; the info box shows the mine's name and the resource's picture with its daily amount for 3 seconds (2.4b); see `docs/notes/2026-10-25-info-box-mine-capture.md`
- [ ] Monster defeat: no message of its own; the battle results window says it (5.9). A monster guarding a treasure says what the hero found after the battle (`core.advevent.183`, with monster loot, 5.9)
- [x] Artifact pickup: no message, the artifact just goes to the hero (7.8.1)
- [x] A message when the backpack is full: "You cannot pick up this artifact, you already have a full load!" (7.8.5)
- [ ] Dwelling visit: asks whether to recruit, then opens the recruit window (6.3.3) (with map dwellings, 7.4)
- [ ] (Not in H3, optional extra) Floating number over the map on a pickup

### 2.4b Info Box
The box at the bottom of the adventure panel shows more than the selected hero or town. How it works:
- It shows the selected hero or town by default.
- A message (a pickup) replaces it for 3 seconds: the pictures with their amounts, a short text over them when it fits (`core.advevent.113` for a resource). Several messages queue and show one after another; a click skips to the next; then the selection comes back. Each pickup plays a sound.
- Clicking it goes through three views: the selected hero or town, then the kingdom overview, then the date, then back. The overview and the date go back to the selection by themselves after 3 seconds. A click on a unit in the hero's army or the town's garrison does not change the view: units there can be selected and rearranged as on the hero and town screens (no split), and right-clicking one opens its creature info window.
- Kingdom overview: the number of the player's towns at each hall level (Village Hall, Town Hall, City Hall, Capitol icons with a count under each), then a row of the allies' flags and a row of the enemies'.
- Date: "Day N" (the day of the week) with the new-day animation; on the first day of a new week "Week N" with that week's animation instead. It also shows by itself for 3 seconds at the start of every turn except the first day, with the new day, week or month sound.
- During another player's turn: an hourglass with that player's crest (8.3).
- Hovering it shows its help text in the status bar, and right-click shows a popup explaining the box (`zelp[292]`, `allTexts[109]`).

Stages:
- [x] Selected hero or town (1.3, 2.1)
- [x] Resource pickup shown for 3 seconds, then back to the selection; a click, moving the hero or selecting a town brings the selection back sooner (2.4); see `docs/notes/2026-10-24-info-box-resource-pickup.md`
- [ ] Queued messages, a click skipping to the next (needs pickups that give several things, 7.5-7.8)
- [ ] Pickup sounds
- [x] Clicking it shows the kingdom overview (towns per hall level, empty Allies and Enemies rows), then the date, then back; each goes back after 3 seconds; see `docs/notes/2026-10-24-info-box-kingdom-overview.md`
- [x] The enemies' flags in the kingdom overview (8.1.1); allies come with teams
- [x] Selecting and rearranging units in the hero's army and the town's garrison in the info box, as on the hero and town screens but without splitting; see `docs/notes/2026-10-25-info-box-army.md`
- [x] Right-clicking a unit in the info box opens its creature info window (4.3.1)
- [ ] The date opened by a click plays the new day sound and music, as at the start of a turn (10.4, 10.5)
- [x] The date at the start of each turn after the first: "Day N", or "Week N" on a new week, with the sun rising over the hills (each week of the month under its own sky); see `docs/notes/2026-10-24-info-box-date.md`
- [ ] The new day, week and month sounds (with sound effects, 10.4)
- [x] Status bar text on hover, and right-click popup: a "status window" popup in the middle of the map explaining the box (2.5, 2.1); see `docs/notes/2026-10-25-info-box-help.md`
- [ ] Other pickups as they come: experience, primary skills, spells, artifacts, creatures (7.5-7.8)
- [ ] A picked-up artifact shows in the info box, its picture and name, as a picked-up resource does (7.8.1 picks it up with no message)
- [ ] The hourglass during another player's turn (8.3)

### 2.5 Status Bar
As in H3: a one-line status bar between the map and the resource bar. Text only, no icons, no amounts or income.
- [x] Hovering over a tile with nothing on it shows the terrain name ("Grass", "Water")
- [x] Hovering over a monster shows its plural name ("Skeletons")
- [x] With monster counts (5.2): count category and plural name ("Pack of Skeletons")
- [x] Hovering over a resource shows its name ("Gold"); never the amount
- [x] Hovering over a mine shows its name ("Gold Mine"), on any tile of its footprint
- [x] Hovering over a town shows its name, on any tile of its footprint
- [x] Hovering over the hero shows the hero's name
- [x] The bar empties when the mouse leaves the map
- [x] Hovering over the adventure map's buttons names them ("End Turn"), nothing on a greyed-out one; a right click shows the button's help popup. See `docs/notes/2026-12-03-adventure-button-help.md`.
- [x] Hovering a hero or town in the lists, a resource in the resource bar or the date names it; a right click shows the hero's or town's box, or the resource's or date's help popup. See `docs/notes/2026-12-03-adventure-panel-help.md`. The resource bar's income popup waits for 3.2's income items

### 2.6 Kingdom Overview Screen
The full screen behind the Kingdom overview button (shown disabled since 1.3); the info box's small overview is 2.4b. In seven parts. See `docs/notes/2026-12-25-kingdom-overview.md`.
- [x] 2.6.1 The heroes: the button or K opens the screen, a row for each hero with portrait, primary skills, morale, luck, experience, spell points, specialty, secondary skills and army; clicking a hero opens the hero screen
- [x] 2.6.2 What a hero's row explains: status bar texts, a message on a click and a popup on a right click or a held finger for skills, specialty, experience, spell points, morale and luck, and the creatures' popups
- [x] 2.6.3 The heroes' artifacts: a line in each row with the equipped ones, the miscellaneous ones (war machines and spell book too) or the backpack, by three buttons; their descriptions, the backpack's arrows, and the spell book opening on a click
- [x] 2.6.4 The towns, in place of the heroes, in three parts:
  - [x] 2.6.4a The list: two buttons switch between heroes and towns; a row for each town with picture, name, hall, fort, gold a day, its garrison and visiting hero; clicking the picture opens the town
  - [x] 2.6.4b The creatures: each dwelling's growth and the creatures it has for hire, the Portal of Summoning's too; clicking either recruits them into the garrison
  - [x] 2.6.4c What a town's row explains: status bar texts and right-click popups for the hall, the fort, each creature's growth and what it is made of, the creatures for hire, the armies and the visiting hero; the visiting hero's screen on a click
- [ ] 2.6.5 The player's mines by kind and the gold a day
- [ ] 2.6.6 Controlled locations: the player's dwellings, garrisons, map Shipyards (7.10.4b) and Lighthouses (7.10.5), by kind
- [ ] 2.6.7 Moving creatures and artifacts from the overview, also between heroes; combining artifacts and taking them apart there; the hero screen while the right button is held on a portrait

---

## Milestone 3: Game Economy & Time

Core game loop - resources flow, time passes.

### 3.1 Day/Week/Month Cycle
- [x] End turn advances day counter by 1
- [x] Day counter persisted in event log (derived from the persisted turn number)
- [ ] Week = 7 days. New week triggers `fact.week_started` event (for creature growth, 6.3.3)
- [ ] Month = 4 weeks (28 days). New month triggers `fact.month_started` event (same)
- [x] "New Week" notification popup at start of each week (a new month shows the same popup; no separate month popup)
- [x] Current date displayed in HUD: "Month: 1, Week: 2, Day: 3"
- [x] Day 1 of week 1 is the starting day

### 3.2 Resource Income System
- [x] At the start of each new day (after end turn), income is calculated and applied
- [x] Income source: owned mines (daily amounts as in H3, in `game/data/mines.json`)
- [x] Income source: owned towns, from their highest hall (6.2); see `docs/notes/2026-10-22-town-income.md`
- [x] Income paid on each new day by the game state, from the towns and mines each player owns (replaying captures and turn ends pays it again)
- [ ] Income breakdown per source (add when something shows it, e.g. the HUD tooltip)
- [ ] (Not in H3, optional extra) Income summary tooltip on each resource in HUD (e.g. "Gold: 5000 (+2000/day)")
- [ ] Visual feedback when income is added (brief flash/highlight on resource counts)
- [x] Starting resources defined in scenario JSON (see 3.5)

### 3.3 Mine Ownership
- [x] Mines are neutral until captured (one player for now, so ownership is just captured or not)
- [x] Hero arriving at neutral mine: captures it, with no message
- [x] Hero arriving at own mine: no action
- [ ] Hero arriving at enemy mine: captures it (combat later, auto-capture for now)
- [x] Mine visual indicator: small flag in the owner's colour
- [x] Neutral mines have no flag
- [x] Each mine blocks the tiles either side of its entrance; the Gem Pond and Ore Pit also the three above, the Sawmill a second tile on the left and, above, the entrance's tile and the one right of it. The rest of the picture can be walked on
- [x] Mine ownership persisted in event log
- [x] Mine income only from owned mines

### 3.4 Resource Spending Framework
See `docs/notes/2026-10-22-spending-resources.md`.
- [x] `canAfford(totals, cost)` utility: checks if player has enough resources (`game/heroes/treasury.js`)
- [x] Spending emits `fact.resources.spent` with the resources and a reason (persisted)
- [x] Insufficient resources: the building window marks the resources the player is short of in red; the Hall shows the building's bar red ("Not enough resources")
- [x] Resource costs defined as objects by resource type, as `startingResources` (`{ GOLD_PILE: 500, WOOD_PILE: 5 }`)
- [ ] Used by:
  - [x] Town building construction
  - [x] Creature recruitment (6.3.3)
  - [ ] Hero recruitment (4.5)

### 3.5 Starting Resources & Configuration
- [ ] Scenario JSON defines starting resources per player
  - [x] For now: one `startingResources` object for the only player (missing types start at 0)
- [x] Default starting resources if not specified: Heroes 3 Normal difficulty (20000 gold, 20 wood, 20 ore, 10 each of mercury, sulfur, crystal and gems)
- [x] Resources initialized on world ready, before first turn

---

## Milestone 4: Hero System

Heroes become characters with identity and progression.

### 4.1 Hero Primary Attributes
- [x] Four primary stats: Attack, Defense, Power, Knowledge
- [x] Starting values come from the hero's class, as in H3 (Knight: A2/D2/P1/K1); only the Knight for now
- [x] A scenario may set any of them per hero, like the H3 editor's "Customize primary skills"; values below the H3 minimums (A0/D0/P1/K1) are rejected
- [x] Stats displayed in the info box (H3 layout: portrait, name, four icons with values) and the hero's right-click popup
- [x] Stats shown in the hero screen (4.3b)
- [x] Attack: increases creature damage dealt in combat (`docs/notes/2026-10-20-battle-attacks.md`)
- [x] Defense: reduces creature damage taken in combat
- [x] Power: increases spell damage/duration
- [x] Knowledge: determines max mana (Knowledge * 10)

### 4.2 Hero Experience & Leveling
- [x] Heroes earn XP from: defeating monsters, visiting XP objects (Learning Stone, etc.)
  - [x] For now: Treasure Chests (see 7.7)
  - [x] Winning a battle: the health of every enemy creature killed (see 5.9)
- [x] XP thresholds per level as in H3: 1000, 2000, 3200, 4600, 6200, 8000, 10000, 12200, 14700, 17500, 20600, then each step 20% more than the one before
- [x] A scenario may set a hero's starting experience (default 0)
- [x] Level-up facts: `fact.hero.experience.gained` and `fact.hero.leveledUp` (with the rolled primary skill, so a reload replays it)
- [x] Level-up popup as in H3: "Hero is now a level 2 Knight." and the primary skill gained ("+1 Defense"), one popup per level
- [x] The primary skill is not chosen: H3 rolls it by the hero class's chances (Knight: A35/D45/P10/K10 up to level 9, A30/D30/P20/K20 from level 10)
- [ ] Choose one of two secondary skills on level-up (4.7.2)
- [x] Hero level shown on the hero screen ("Level 3 Knight"), the only place H3 shows it (4.3b)
- [x] Current experience shown on the hero screen (4.3b)
- [x] Right-clicking Experience on the hero screen shows the level, the experience for the next level and the current experience, as in H3 (with 4.3b's primary skill popups; `docs/notes/2026-10-23-hero-screen.md`)

### 4.3 Hero Army
- [x] Hero carries up to 7 creature stacks, each in its own slot; a scenario gives every hero an army
- [x] Each stack: creature type + count
  - [x] For now: Skeletons only (from `game/data/monsters.json`), with no creature stats
- [x] Army displayed in the info box and the hero's right-click popup (7 slots, creature picture + exact count per slot; the map look until creature portraits)
- [x] Click on stack to see creature details (stats, abilities), in three parts. See `docs/notes/2026-12-01-creature-info-window.md`.
  - [x] 4.3.1 The creature info window on a right-click on a stack: hero screen, info box, town garrison and visiting hero
  - [x] 4.3.2 Dismiss and Upgrade, in two parts:
    - [x] 4.3.2a The window's buttons and Dismiss: a click on the framed stack opens the window with Dismiss and OK
    - [x] 4.3.2b Upgrade: the Upgrade button in a town with the upgraded dwelling, paid for the whole stack
  - [x] 4.3.3 The window in battle: Health Left, shots left and the spells on the stack
- [ ] Drag-and-drop to reorder stacks within hero army
- [x] Split stack: divide one stack into two (in town: 6.3.6, on the hero screen, and between two heroes: 4.5.3)
- [x] Rearranging the army on the hero screen as in the town (6.3.6): click a stack to frame it, click another slot to move, swap or merge, Shift+click or the screen's Split button to split
- [ ] Merge stacks: drag same creature type together to combine
- [ ] Army strength estimate (sum of AI values) shown in hero info

### 4.3b Hero Screen
The H3 hero screen, laid out as the game's; see `docs/notes/2026-10-23-hero-screen.md`.
- [x] Opens on a click on the selected hero in the hero list or on the map, and on a second click on the visiting hero's portrait in a town (the first frames it); ✓, Enter or Escape close it
- [x] Shows the portrait (or the initial), name, "Level N Knight", the four primary skills, experience and the seven army slots
- [x] Status bar along the bottom: "View Attack Info" over a primary skill, "View Experience Info" over Experience
- [x] Not saved: a reload shows the map
- [x] Empty frames where H3 shows what the game has no data for yet: specialty, morale, luck, spell points, eight secondary skills, the artifact slots on the paper doll, the backpack, Quest Log and Dismiss Hero, the formation, tactics and split buttons
- [x] Secondary skills fill their eight frames (4.7.1)
- [ ] Fill the other frames as their features come: specialty (4.4), morale and luck, spell points and the spell book (4.8), artifacts and backpack (M7), Quest Log, Dismiss Hero (4.5), formations and tactics (5.3)
- [x] Rearranging the army there (4.3)
- [x] Right-click info on each part, as H3's popups: the primary skills and Experience (the portrait and specialty come with 4.4)
- [ ] The rest that multiple heroes (4.5) made possible, in two parts; see `docs/notes/2026-10-23-hero-screen.md`.
  - [x] 4.3b.1 The hero list down the right side switches the screen between the player's heroes; status bar texts over the portrait ("Lord Haart the Knight"), the ✓ ("Exit Hero Screen") and the Split button ("Split Pikemen")
  - [x] 4.3b.2 Dismiss Hero: asks first, greyed out for the player's last hero with no town; the hero leaves for the tavern pool with their artifacts
- [x] Status bar text over the army slots, as in town without "(visiting)": "Select Pikeman", "Move Pikeman", "Exchange Pikeman with Archer", "Combine Pikeman armies", "Empty"
- [ ] Status bar text over the Quest Log, formation and Tactics buttons and the specialty, as they come (7.14, 5.3, 5.11, 4.4)

### 4.4 Hero Identity & Portrait
- [ ] Hero has a portrait image (displayed in HUD sidebar, hero panel, map)
  - [x] Show portraits for the first 16 heroes with artwork in the sidebar, hero box and hero screen. Other heroes keep their initial.
- [ ] Hero class: Knight, Cleric, Ranger, Druid, etc. (affects starting stats/skills)
- [ ] Hero specialty: unique bonus (e.g. "+1 Attack per level", "Archery specialist")
  - [ ] Every hero's specialty in the data, by kind: a creature (bonus growing with level), a secondary skill, a spell, a resource a day, a primary skill per level, a war machine (5.11), speed; each kind built once, so a hero is only data
  - [ ] Shown in the hero screen's specialty frame and its right-click popup
  - In parts; see `docs/notes/2026-12-13-hero-specialties.md`:
    - [x] 4.4.1 The specialty shown in the hero screen (name, "View Special Ability Info", its description on right-click and in a message on click), and the heroes with +350 gold or +1 of a rare resource a day
    - [x] 4.4.2 Creature specialties: Attack and Defense growing with the hero's level, +1 Speed; the Ballista ones
    - [x] 4.4.3 Secondary skill specialties: +5% of the skill per level for Offense, Archery, Armorer, Resistance, Logistics, Intelligence, Sorcery, Eagle Eye, Necromancy, Estates and Mysticism, with the Mysticism heroes' extra spell point; First Aid with the First Aid Tent's skill (5.11), Navigation with boats (7.10.2); see `docs/notes/2026-12-13-hero-specialties.md`, 4.4.3
    - [x] 4.4.4 Spell specialties; Adela's Bless, Melodia's and Daremyth's Fortune
      - [x] 4.4.4a Spells that do more by level: damage spells, Cure and Hypnotize, by the hero's level over the target's
      - [x] 4.4.4b Spells with extra points: Haste, Prayer, Weakness, Precision, Stone Skin, Bloodlust, Slayer by the target's level; Adela's Bless; the Fortune heroes' +3 luck
    - [x] 4.4.5 First Aid specialty (Rion, Gem, Verdish): the First Aid Tent heals up to 5% more per hero level when the hero has First Aid; see `docs/notes/2026-12-13-hero-specialties.md`, 4.4.5
- [ ] Hero biography text (flavor)
- [ ] Multiple hero types defined in hero data files

### 4.5 Multiple Heroes
Built in five parts. Parts 1 and 2 first (they shipped together); 3 to 5 in any order after them.

#### 4.5.1 Several heroes from the scenario
- [x] A scenario can start a player with several heroes; the default scenario has two
- [x] All of them on the map, the minimap and in the hero list (portrait and movement bar each)
- [x] Clicking a hero in the list selects them and centres the camera; clicking one on the map selects them
- [x] Selected hero framed in the list (no frame while a town is selected)
- [x] Routes, movement points, the hero box, the hero screen and town visits follow the selected hero; each hero spends their own movement points, and ending the day resets them all
- [x] Each hero keeps their own planned route while another is selected
- [x] Routes go around the player's other heroes; meeting them is 4.5.3
- [x] The selected hero is saved: after a reload the same hero is selected. A new day selects the first hero

#### 4.5.2 Next Hero button
- [x] Cycles through the heroes with movement points left, wrapping round, and centres on the one it selects
- [x] Disabled when none have any left

#### 4.5.3 Heroes meeting
See `docs/notes/2026-10-25-heroes-meeting.md`.
- [x] Hovering over another of the player's heroes shows the exchange cursor (1.2); clicking them plans the route there, and selects them only when there is none
- [x] Walking onto them opens the exchange screen: banners, portraits, primary skills side by side and both armies and secondary skills, with empty frames for what heroes don't have yet (artifacts, spell points, ...)
- [x] Click a stack then where it goes, as in the garrison exchange (6.3.6); splitting stacks there too (4.3)
- [x] The arrow under each slot sends that stack to the other hero; move all left, move all right and swap armies buttons
- [ ] Status bar texts and right-click popups over the rest of the screen
- [ ] Dragging stacks between heroes, later
- [ ] The View Quest Log button beside each hero (7.14.7 builds the log)

#### 4.5.4 Tavern: hiring heroes
See `docs/notes/2026-10-25-tavern.md`.
- [x] Clicking the Tavern on the town picture opens the tavern window: two heroes from a pool, 2500 gold each
- [x] A hired hero appears at the town's entrance with a small starting army
- [x] At most 8 heroes per player; no hiring while a hero stands in the town
- [x] The barkeep's rumour, a new one each week; the heroes for hire change each week too
- [x] Holding the right button on a hero for hire shows their hero box
- [x] Only the two heroes offered at the start of a week bring a starting army; a hero who takes a hired one's place brings a single first-level creature
- [ ] Heroes of the other classes and factions; at the start of each week the left-most hero is of the faction the player started as, whichever tavern it is
- [x] The Thieves' Guild button opens the Thieves' Guild (8.1.17)
- [x] Rumours about the other players (6.2) and about the Grail (7.11.5)

#### 4.5.5 A defeated hero
See `docs/notes/2026-10-26-defeated-hero.md`.
- [x] A hero who loses a battle leaves the map and the hero list, and the player's next hero is selected
- [x] They go back to the tavern pool, the heroes the scenario started with too; hired again, they are a level 1 hero of their class with a new starting army
- [ ] A beaten hero's artifacts go to the winning hero (with artifacts, 7.8, and enemy heroes, 8.1)
- [ ] A hero who retreats is in the player's tavern straight away, with their level, skills, spells and artifacts, but only one creature of their default stack; no experience from the battle. Retreating on day 7 after the turn has passed puts them in one of the tavern's places instead of a new hero
- [ ] A hero who surrenders is in the player's tavern straight away with everything, the army left to them included (5.7)
- [ ] The tavern's "… with N artifacts" counts them (`core.genrltxt.215`), once a hero can come back with artifacts
- [ ] A hero hired again on the day they were beaten, retreated or surrendered keeps the movement points they had left
- [ ] Losing the last hero: the defeat case of victory conditions (8.5)

#### 4.5.6 Sleeping heroes
See `docs/notes/2026-12-03-sleeping-heroes.md`.
- [x] The Sleep hero button puts the selected hero to sleep and, on a sleeping hero, becomes Wake hero and wakes them
- [x] Next Hero passes over sleeping heroes
- [x] Moving a sleeping hero wakes them, and so does anything else the sources say does
- [x] The hero list shows which heroes are asleep; a hero stays asleep after a reload and over new days until woken

#### 4.5.7 The end-turn reminder
See `docs/notes/2026-12-03-sleeping-heroes.md`.
- [x] End turn asks "One or more heroes may still move, are you sure you want to end your turn?" while an awake hero has movement points left; No keeps the turn going

### 4.6 Movement Points & Terrain
- [x] 1300 to 2000 MP per day from the army's slowest creature (4.6.4)
- [x] A step costs the terrain of the tile the hero leaves:
  - Grass, dirt, lava, subterranean: 100
  - Rough: 125
  - Sand, snow: 150
  - Swamp: 175
  - Rock, water: impassable on foot
- [x] Diagonal step costs the straight cost × √2, rounded down (141 / 176 / 212 / 247)
- [x] Diagonal step that no longer fits is allowed when a straight one would, and takes all MP left
- [x] When what is left after a step can't pay a straight step from the new tile, MP drops to 0
- [x] Route search picks the cheapest route by MP; diagonal steps may pass between two blocked tiles
- [x] Path preview marks the part of the route past today's MP (H3 shows no per-step costs)
- [x] Roads (needs a road layer): used only when both tiles have a road, cost of the road left: dirt 75, gravel 65, cobblestone 50
- [x] The rest in five parts, one rule at a time; see `docs/notes/2026-12-02-movement-skills-and-native-terrain.md`.
  - [x] 4.6.1 Pathfinding takes 25 / 50 / 75 off a step's terrain cost, never below 100; roads unchanged
  - [x] 4.6.2 Logistics adds 10 / 20 / 30% of the base points (1500 for now), not of artifacts or the Stables
  - [x] 4.6.3 Native terrain: an army of creatures all native to the terrain left pays 100 for the step; neutral creatures have none (`game/data/factions.json`)
  - [x] 4.6.4 Movement points from the army's slowest creature: 1300 to 2000 at the start of each day, in place of the flat 1500
  - [x] 4.6.5 A click while the hero walks stops them at the next tile
  - [x] 4.6.6 Speed artifacts (Necklace of Swiftness, Ring of the Wayfarer, Cape of Velocity): +1 / +1 / +2 creature speed in battle; not counted in the day's movement points

### 4.7 Hero Secondary Skills
Built in three parts; see `docs/notes/2026-10-26-secondary-skills.md`.

#### 4.7.1 Skills and starting skills
- [x] The 28 skills (`game/data/secondary-skills.json`), each with Basic, Advanced and Expert: Pathfinding, Archery, Logistics, Scouting, Diplomacy, Navigation, Leadership, Wisdom, Mysticism, Luck, Ballistics, Eagle Eye, Necromancy, Estates, Fire Magic, Air Magic, Water Magic, Earth Magic, Scholar, Tactics, Artillery, Learning, Offense, Armorer, Intelligence, Sorcery, Resistance, First Aid
- [x] Up to 8 per hero; each hero starts with their own (`game/data/heroes.json`): every Knight has Basic Leadership, plus Archery (Orrin, Valeska), Armorer (Edric), Navigation (Sylvia), Estates (Lord Haart), Offense (Sorsha) or Artillery (Christian)
- [x] The scenario's first hero is Lord Haart; a scenario hero may list their own skills
- [x] Hired heroes get their starting skills, and keep them after a reload; a beaten hero hired again has their starting skills
- [x] The hero screen fills its eight secondary skill slots ("Basic" over "Leadership", initials for the icon); right click shows what the skill does, the status bar "View Basic Leadership Info"
- [x] The exchange screen shows both heroes' skills

#### 4.7.2 Choosing a skill on level-up
- [x] On level-up, choose 1 of 2: one skill the hero has at Basic or Advanced, one weighted by the class's table (the Knight's in `hero-classes.json`; the note has the Cleric's); with no skill to upgrade both are new, with 8 skills both are upgrades
- [x] Nothing picked at first and OK disabled until a pick; a single offer comes picked; with nothing to offer, OK is enabled
- [x] Several levels at once show one popup each, the next offering skills after the last pick
- [x] The choice saved as a fact, so a reload replays it; a popup open when the page closed shows again with the same offers
- [x] Guaranteed offers: Wisdom at least every 6 levels and a magic school at least every 4, unless the hero has them or can't learn them (4.8.2.3)
- [x] The popup laid out as the game's: each line in a dark bar, the hero between two medals, the gained primary skill pictured over "Knowledge +1", the checkmark in the bottom right
- [ ] The hero's portrait (4.4) and skill pictures in place of the initials

#### 4.7.3 What the skills do
Each comes with the feature it changes; the note has every skill's numbers.
- [x] Logistics, Pathfinding (4.6.1, 4.6.2)
- [x] Navigation (7.10.2)
- [x] Scouting (7.1): sight radius +1 / 2 / 3, see `docs/notes/2026-10-26-secondary-skills.md`
- [x] Estates (3.2)
- [x] Learning (4.2)
- [x] Archery, Offense, Armorer (5.6): `docs/notes/2026-12-03-archery-offense-armorer.md`
- [x] Leadership and Luck (4.9)
- [x] Tactics (5.11.7), Ballistics (5.10), Artillery and First Aid (with war machines)
- [x] Diplomacy (5.2, 5.7)
- [ ] Wisdom, Mysticism, Intelligence, Eagle Eye, Scholar and the four schools of magic (4.8); Sorcery and Resistance (5.8)
- [x] Necromancy (with the Necropolis)

### 4.8 Hero Magic
70 spells: 15 combat damage spells, 45 other combat spells and 10 adventure map spells, each with a level (1-5), a school (Air, Earth, Fire, Water; Magic Arrow and Visions are in all four) and a cost, lower with any level of the school's skill (Magic Arrow 5, or 4). The combat spells are 5.8. Built in eight parts; each part's note checks its rules.

#### 4.8.1 Spell book and spell points
See `docs/notes/2026-10-31-spell-book-and-spell-points.md`.
- [x] The 70 spells' data (`game/data/spells.json`): name, level, schools, cost and description at each level of the school's skill
- [x] Spell points: 10 × Knowledge, more with Intelligence; 1 back each day, more with Mysticism; all back when the hero starts the day in a town with a Mage Guild
- [x] Spell points shown on the hero screen, in its spell points frame, and in the hero list, the info box, the hero popup and the exchange screen
- [x] A scenario hero may start with a spell book and spells; the demo map's first hero has a spell book
- [x] The spell book window: the school tabs, pages, right-click description of each spell; opened by the adventure map's Cast spell button. Nothing can be cast yet
- [x] Kept after a reload

#### 4.8.2 Mage Guild
In four parts. See `docs/notes/2026-10-31-mage-guild.md`.

##### 4.8.2.1 The guild's spells and its screen
- [x] Each guild level rolls its spells: five of level 1, four of level 2, three of level 3, two of level 4 (Castle stops at 4), with Castle's odds and the spells it never gets
- [x] Clicking the Mage Guild opens its screen: the spells on scrolls by level, closed scrolls for the levels not built yet
- [x] Hovering a spell names it in the status bar; clicking or right-clicking it shows its description
- [x] Kept after a reload

##### 4.8.2.2 Learning spells
- [x] A visiting hero with a spell book learns the guild's spells; up to level 2 without Wisdom, Wisdom opening levels 3, 4 and 5; also when a guild level is built while the hero is in the town, and a hero hired in the tavern
- [x] The Mage Guild sells a spell book for 500 gold: clicking it with a hero without one in the town asks (`core.genrltxt.214`), or says the hero is short of cash (`core.genrltxt.213`); the guild opens either way
- [ ] Learning on gaining Wisdom while in a town, and the town's garrison hero (6.4)

##### 4.8.2.3 Wisdom and magic schools on level-up
- [x] Level-up offers Wisdom at least every 6 levels and a magic school at least every 4 (a magic class every 3), in either offer, Wisdom first (4.7.2)
- [x] The upgrade offer drawn by the class's weights, as the new skill is (it was an even pick)

##### 4.8.2.4 Scholar
- [x] Two heroes meeting teach each other spells up to level 2 / 3 / 4 (4.5.3)
- [x] The message over the exchange screen naming the spells learned and taught, with the Scholar's picture and the spells', 8 pictures at a time, OK for the next ones
- [x] Kept after a reload
- [ ] A visiting hero and the town's garrison hero (6.4)

##### 4.8.2 later, with the other factions (6.5)
- [ ] Each faction's highest guild level (Stronghold and Fortress 3, Castle 4, the others 5); the screen has no closed scrolls above it
- [ ] Each faction's odds and the spells it never gets
- [ ] Tower's Library: one more spell of each level
- [ ] Each faction's own Mage Guild screen

#### 4.8.3 to 4.8.7
The combat spells, in 5.8.

#### 4.8.8 Adventure map spells
In five parts. See `docs/notes/2026-11-06-adventure-map-spells.md`.
- [x] 4.8.8.1 Casting on the map, with Town Portal: an adventure spell is cast from the spell book on the map or the hero screen (the hero screen closes); Basic goes to the nearest of the player's towns, Advanced and Expert pick any without a hero in it; 300 movement points (200 at Expert); the hero visits the town on arrival
- [x] 4.8.8.2 Dimension Door: aiming at a tile on the map, its range and casts a day
- [x] 4.8.8.3 Fly: lasts the day, over water and obstacles, with a 40% / 20% / no penalty
- [x] 4.8.8.4 Visions: the exact count of monsters within range, for the day
- [ ] Visions: whether the monsters would join, pay, flee or fight with 5.2; Rogues acting as Expert Visions with the other factions (5.1)
- [ ] 4.8.8.5 View World, with View Air and View Earth: moved to the end of the work order (66); the note says what the game's screen looks like
- [x] Summon Boat, Scuttle Boat and Water Walk with boats (7.10.10)
- [ ] Disguise with enemy heroes (8.1)

#### 4.8 later
- [x] 4.8.9 Shrines of Magic Incantation, Gesture and Thought: a hero with a spell book learns the shrine's spell; see `docs/notes/2026-12-03-shrines-of-magic.md`
- [x] 4.8.10 Magic Well: refills a hero's spell points once a day; see `docs/notes/2026-12-04-magic-well-and-spring.md`
- [x] 4.8.11 Magic Spring: doubles a hero's spell points once a week (same note)
- [ ] Map objects: Pyramid, spells from Pandora's Box (7.7)
- [x] Titan's Thunder's spell book and Titan's Lightning Bolt (see `docs/notes/2026-11-12-titans-thunder.md`)
- [x] 4.8.12 Mana artifacts: the Charm, Talisman and Mystic Orb of Mana give +1 / +2 / +3 spell points back each day; see `docs/notes/2026-12-04-mana-artifacts.md`
- [x] 4.8.13 Tomes of Air, Earth, Fire and Water Magic: every spell of the school while worn; see `docs/notes/2026-12-04-tomes-of-magic.md`
- [x] 4.8.14 Orbs of the Firmament, Silt, Tempestuous Fire and Driving Rain: +50% damage of the school's spells (same note)
- [x] 4.8.15 Spell scrolls: a scroll worn in a misc slot adds its spell to the spell book; see `docs/notes/2026-12-05-spell-scrolls.md`
- [ ] Wizard's Well, with the other combinations (7.8.7)
- [x] 4.8.16 Eagle Eye: the winning hero may learn the spells the beaten hero cast in battle, shown in a window like Scholar's; see `docs/notes/2026-12-04-eagle-eye.md`

### 4.9 Morale and Luck
See `docs/notes/2026-10-28-morale-and-luck.md` and, for battle, `docs/notes/2026-10-28-morale-and-luck-in-battle.md`.
- [x] Morale -3 to +3 and luck 0 to +3, the modifiers added up and held to the range
- [x] Sources the game has: Leadership and Luck skills; creatures of one town +1, of three -1, four -2; undead in the army -1; Angels or Archangels +1
- [x] Shown on the hero screen, the exchange screen and the hero box (info box, right-click popup, tavern), with stand-in pictures
- [x] Right click: the state as title, what it means, and the current modifiers or "None"; the status bar names the state
- [x] Follows the army as it changes, and the same after a reload
- [x] In battle: good morale gives an extra turn, bad morale freezes a stack, luck doubles the base damage (5.6)
- [x] A picture over the stack when its morale or luck takes effect: good morale, bad morale, good luck (stand-ins)
- [ ] The game's morale and luck animations and sounds in their place (10.3, 10.4)
- [ ] The wait phase of its own for a stack that waits on its extra turn (it waits with the others for now)
- [ ] Bonuses until the next battle (7.6), artifacts (7.8) and spells (5.8)

---

## Milestone 5: Creatures & Combat

The central gameplay mechanic.

### 5.1 Creature Database
See `docs/notes/2026-10-19-creature-database.md`.
- [ ] Creature data for every faction (one file, `game/data/monsters.json`, with a faction on each creature)
  - [x] Castle, plus Skeleton and Skeleton Warrior (the creatures the game already uses)
- [x] Creature stats: attack, defense, min damage, max damage, health, speed, growth, cost
- [x] Creature tier: 1-7 (determines power level and town dwelling level)
- [x] Creature abilities/flags: ranged (with shots), flying, double-wide (2-hex), undead, etc. (names only; they do nothing until combat)
- [x] Upgraded creature variants (e.g. Skeleton -> Skeleton Warrior)
- [x] Creature value (AI value) for army strength estimation
- [ ] The neutral creatures, which belong to no town. Only the Peasant is built; the other fourteen in four parts:
  - [ ] 5.1.1 Those whose abilities exist or are small: Boar, Halfling (shoots, always lucky), Troll (regenerates), Gold and Diamond Golem (less damage from spells), Sharpshooter (no range or wall penalty), Nomad (no sand penalty for the hero), Rogue (casts Visions, 4.8.8)
  - [ ] 5.1.2 The Mummy's curse, the Rust Dragon's acid breath, the Azure Dragon's fear and its immunity to spells of level 1-3
  - [ ] 5.1.3 The ones who cast: the Enchanter's spells on whole sides, the Faerie Dragon's spells and its own Magic Mirror (5.8.9)
  - [ ] 5.1.4 The Crystal Dragon, whose owner gets crystal each week, and its magic resistance
- [ ] Creature portraits (58x64 and 32x32) for the army slots, hero screen and town
- [x] At minimum implement Castle faction creatures:
  - T1: Pikeman / Halberdier
  - T2: Archer / Marksman
  - T3: Griffin / Royal Griffin
  - T4: Swordsman / Crusader
  - T5: Monk / Zealot
  - T6: Cavalier / Champion
  - T7: Angel / Archangel

### 5.2 Monster Encounters on Map
- [x] Monsters on map have a creature type and count (not just "skeleton"); the scenario must give every monster a count
- [x] Monster count categories as in H3: Few (1-4), Several (5-9), Pack (10-19), Lots (20-49), Horde (50-99), Throng (100-249), Swarm (250-499), Zounds (500-999), Legion (1000+)
- [x] Monster count shown on hover and in the right-click popup (category, not exact number)
- [x] The rest in four parts; see `docs/notes/2026-12-02-wandering-monsters.md`.
  - [x] 5.2.1 Weekly growth: +10% on the first day of each week after the first, fractions kept, never past 4000; a scenario monster may not grow
  - [x] 5.2.2 Disposition, mood and fleeing: "awed by the power of your forces", pursue or let them go
  - [x] 5.2.3 Joining, for free or for gold, and refusing
  - [x] 5.2.4 Diplomacy's part in it (4.7.3)
- [x] Approaching a monster initiates combat (not instant defeat): the battle screen opens; Auto combat wins it for now (`docs/notes/2026-10-20-battle-screen.md`)

### 5.3 Combat Grid & Layout
See `docs/notes/2026-10-20-battle-screen.md` and `docs/notes/2026-10-20-monster-stacks-double-wide-and-battle-cursors.md`.
- [x] Combat takes place on a separate screen (hexagonal grid)
- [x] Grid size: 15 columns x 11 rows of hexagonal cells
- [x] Attacker units placed on left side, defender on right, in the Heroes 3 start formation
- [x] Terrain background based on adventure map terrain where combat started (the ground takes the terrain's colour)
- [x] Attacking hero shown in the top-left corner (a placeholder figure)
- [x] Combat bar as in H3: System options, Surrender, Retreat, Auto combat, message log, Cast spell, Wait, Defend, and the status bar (only Auto combat works yet)
- [x] A battle open at reload is shown again
- [x] A neutral monster splits into several stacks, as in H3: more the weaker the hero's army, one more or fewer by the monster's tile; a scenario may set the number
- [x] 5.3.1 A split monster's middle stack is sometimes the upgraded creature, as in H3 (`docs/notes/2026-10-20-monster-stacks-double-wide-and-battle-cursors.md`)
- [x] Clicking your own stack shows its creature's details and clicking the hero the hero's (the ? and helmet cursors already show over them) See `docs/notes/2026-12-02-battle-stack-and-hero-clicks.md`.
- [ ] Creature pictures on the battlefield (placeholders for now)
- [x] Obstacles on combat grid (random placement or scenario-defined), in two parts; see `docs/notes/2026-12-03-battlefield-obstacles.md`.
  - [x] 5.3.1 Obstacles that block: each terrain's obstacles, placed from the battle's tile, walked around
  - [x] 5.3.2 The large fixed obstacles (cliffs, ravines): one of the terrain's, 40% of battles, at its fixed hexes
- [ ] Special battlefields (Magic Plains, Cursed Ground, Clover Field, ...) and their own obstacles, with the magical terrains that make them (7.24)
- [x] The beach, the ship's deck and ship to ship (7.10.3b)
- [ ] Grid cells: passable, obstacle, wall (siege)
- [ ] Hex coordinate system with neighbor calculation
- [x] Mouse hover highlights the hex under it, as H3's cursor shadow: a hex the stack can move to, or every hex of an enemy it can attack or shoot (`docs/notes/2026-10-20-battle-hover-highlight.md`)
- [ ] Hover shows a stack's movement/attack range
- [ ] (Not in H3, optional extra) Side panels beside the battlefield on wide screens, as the HD mod and the reference engine have: each hero's panel (portrait, Att/Def/Pwr/Know, morale, luck, spell points) kept on screen all battle, and a panel for the stack under the mouse or the active stack (portrait with count, Att/Def with battle values, Dmg, Health, morale, luck, active spells). See `docs/notes/2026-12-02-battle-stack-and-hero-clicks.md`.

### 5.4 Combat Turn Order
See `docs/notes/2026-10-20-battle-turns-and-movement.md`.
- [x] Initiative based on creature speed stat
- [x] Faster creatures act first
- [x] Each stack acts once per round
- [x] Round ends when all stacks have acted, then new round starts
- [x] Current active stack highlighted
- [ ] (Not in H3, optional extra) Turn order bar/queue display showing upcoming stacks
- [x] Ties in speed: attacker goes first, then the earlier army slot
- [x] The monster's stacks take their turns with the combat AI (5.7b)

### 5.5 Combat Movement
- [x] Active stack can move up to its speed in hexes
- [x] Pathfinding on hex grid (around other stacks; obstacles when there are some)
- [x] Movement range highlighted (reachable hexes)
- [x] Flying creatures ignore ground obstacles, can move to any hex in range
- [x] Double-wide creatures (e.g. Cavalier) occupy 2 hexes, the back half behind them; both halves stay inside the playable grid
- [x] Click to move stack to hex
- [x] Movement animation (stack slides across hexes)
- [x] Status bar over a reachable hex: "Move Skeletons here" / "Fly Angels here"
- [x] Battle cursors as in H3: walk, fly, blocked, the sword from the side attacked from, ? over your own stacks, the helmet over the hero, the arrow while a stack moves

### 5.6 Combat Attacks
See `docs/notes/2026-10-20-battle-attacks.md` and `docs/notes/2026-10-20-ranged-attacks.md`.
- [x] Melee attack: click an enemy stack; the reachable side nearest the mouse picks the hex to attack from (on a touch screen a stack next to it attacks from where it stands), and the stack walks or flies there first
- [x] Damage formula as in H3: attack above defense +5% a point (up to +300%), defense above attack -2.5% a point (up to -70%), rounded down, at least 1
- [x] Attack stat = creature attack + hero Attack attribute
- [x] Defense stat = creature defense + hero Defense attribute
- [x] Damage roll as in H3: one roll per creature up to 10 creatures; a bigger stack rolls 10 times, times count / 10
- [x] Casualties: the damage goes to the wounded top creature first, then whole creatures; the leftover wounds the next
- [x] Retaliation: defending stack strikes back once per round (Griffins twice, Royal Griffins every time); a dead stack does not
- [x] Crusaders strike twice: attack, retaliation, attack again
- [x] Combat log as in H3: "The Angels do 175 damage. 17 Pikemen perish." (wording not checked against the game's text files)
- [x] Status bar over an enemy: "Attack Pikemen (damage 18-36)" (wording not checked against the game's text files)
- [x] Ranged attack: a shooter with shots and no enemy next to it shoots any enemy stack, wherever it is, and the target does not strike back
- [x] Ranged: limited ammo (12 shots a battle, 24 once upgraded); Marksmen shoot twice and use a shot each time
- [x] Ranged: a shooter attacking in melee (an enemy next to it, or no shots left) does half damage, its retaliation too; Zealots do not (melee penalty)
- [x] Ranged: half damage at a target more than 10 hexes away (distance penalty)
- [x] Status bar over a target: "Shoot Pikemen (12 shots left, damage 21-31)"; the cursor is an arrow, broken when the distance penalty applies
- [ ] Ranged: blocked by castle walls in line of fire (in H3 only walls block a shot: siege, 5.10)
- [x] Shots left shown in the creature's info window (4.3.3); the Ammo Cart is 5.11.5
- [ ] Attack animation: brief visual for attack, damage number shown
- [x] A stack at 0 units stays on its hex as a corpse: it gets no turn, and other stacks can stand on it
- [ ] Death animation
- [x] Luck: a lucky strike adds +100% to the damage (4.9)
- [x] Jousting (Cavaliers): +5% damage a hex walked before the attack, not against Pikemen and Halberdiers. See `docs/notes/2026-12-03-jousting.md`.
- [x] Hatred (Angels and Devils), and the Archery, Offense and Armorer skills (4.7.3)

### 5.7 Combat Actions (Wait, Defend, Retreat, Surrender)
See `docs/notes/2026-10-20-wait-defend-auto-combat.md` and `docs/notes/2026-10-20-retreat-surrender-results.md`.
- [x] **Wait**: skip current turn, act again once every other stack has acted, the stacks that waited slowest first; once per round
- [x] **Defend**: end the turn with +20% Defense (at least 1 point) until the stack's next turn
- [x] **Retreat** (R): asked first; the hero flees and loses the army. For now the hero leaves the map as when beaten; keeping their level and artifacts is 4.5.5
- [x] **Surrender**: pay the enemy gold to leave with the army: half the recruitment cost of the creatures left, gold only; the hero waits in the player's tavern with the army (4.5.5)
  - [x] Disabled against neutral monsters, as in H3: only an enemy hero takes a surrender
  - [x] The surrender itself (8.1.10)
- [x] **Auto-combat**: the combat AI plays your stacks until the battle ends or you press it again
- [x] Wait and Defend work only on your stack's turn: disabled while the monster acts, a stack moves or Auto combat plays
- [x] A defending stack shown as such: its Defense with the Defend bonus in the creature's info window (4.3.3)

### 5.7b Combat AI
See `docs/notes/2026-10-20-combat-ai.md`.
- [x] Enemy stacks act on their own, simply: go for the nearest stack (fewest hexes to a side of it; the earlier army slot on a tie) and attack it, or get as close as the turn allows. A shooter that can shoot shoots the nearest enemy stack instead
- [x] Auto combat uses the same AI for the player's stacks
- [ ] Smarter combat AI, in seven parts. See `docs/notes/2026-11-27-smarter-combat-ai.md`.
  - [x] 5.7b.1 Targets by worth: a stack shoots or attacks the stack in reach whose losses are worth the most, less what it loses to the retaliation; with none in reach it walks toward the nearest
  - [x] 5.7b.2 Wait and Defend: wait, or stay back, rather than walk into an enemy's first strike; defend with nothing better to do
  - [x] 5.7b.3 Positioning: walkers go for the enemy's shooters and block them; with nothing in reach a stack walks toward the enemy worth the most, not the nearest
  - [x] 5.7b.4 A computer hero casts damage spells, and the player's hero under Auto combat
  - [ ] 5.7b.5 A computer hero casts its other spells, helpful and harmful, in three parts:
    - [x] 5.7b.5a Lasting spells: helpful ones on its own stacks, harmful ones on the enemy's
    - [x] 5.7b.5b Control spells: Blind, Berserk, Hypnotize, Forgetfulness, Dispel
    - [x] 5.7b.5c Healing and raising: Cure, Clone and Sacrifice (Resurrection, Animate Dead and the elementals come with those spells, 5.8 later)
  - [x] 5.7b.6 A computer hero retreats when its battle is lost (it never surrenders, and accepts the player's surrender); see `docs/notes/2026-11-27-smarter-combat-ai.md`, 5.7b.6
  - [x] 5.7b.7 Computer heroes and magic on the adventure map, in two parts; see `docs/notes/2026-11-27-smarter-combat-ai.md`, 5.7b.7a:
    - [x] 5.7b.7a A computer hero learns its town's Mage Guild spells, and buys a spell book there
    - [x] 5.7b.7b Weighing the Mage Guild, the School of Magic, spell points and the hero's magic in its strength

### 5.8 Combat Spells
Parts 3 to 7 of hero magic (4.8).

#### 4.8.3 Casting in battle, single-target damage
In seven parts. See `docs/notes/2026-11-01-casting-in-battle.md`.

##### 4.8.3.1 The spell book in battle
- [x] The Cast spell button (C) opens the hero's spell book on the combat spells, on the player's turn; off for a hero without a spell book and on the enemy's turns
- [x] The book shows only combat spells in battle, with the hero's spell points; it reopens where it was left, apart from the map's place
- [x] Clicking a spell shows its description (nothing is cast yet), or says the hero can't afford it

##### 4.8.3.2 Casting Magic Arrow
- [x] Picking Magic Arrow and clicking an enemy stack does 10 + 10 × Power (no skill casts as Basic) and takes the spell points; a click anywhere else cancels the spell
- [x] The cast and the damage in the combat log; a spell that kills the last enemy stack wins the battle
- [x] Kept after a reload, and the spell points stay spent after the battle
- [x] Any combat spell with damage in its data is cast the same way
- [x] A burst of light over the stack a spell hit, until the spells' own animations (10.3)

##### 4.8.3.3 Once a round
- [x] The hero casts once a round: Cast spell is off until the next round; the same stack still takes its turn
- [x] Cast spell is off with Auto combat on

##### 4.8.3.4 Aiming
- [x] Hovering an enemy stack: "Cast Magic Arrow on Pikemen", the spell cursor and its hexes lit; elsewhere "Select Spell Target" and the blocked cursor (a click there cancels the spell, 4.8.3.2)
- [x] Right-click, Escape or a click off a target cancels: "Spell cancelled" in the status bar

##### 4.8.3.5 School skill levels
- [x] Advanced and Expert raise the damage; Magic Arrow uses the hero's best school; the cost follows the skill (with 4.8.3.2)

##### 4.8.3.6 The other bolts and Sorcery
- [x] Lightning Bolt, Ice Bolt and Implosion (data only, with 4.8.3.2)
- [x] Sorcery's extra damage
- [x] Right-clicking a damage spell adds " Does N points of damage." (the spell book only, not the Mage Guild)

##### 4.8.3.7 Destroy Undead
Moved to 5.8 later.

#### 4.8.4 Spells that last
In four parts. See `docs/notes/2026-11-01-lasting-spells.md`.
- [x] 4.8.4.1 How a lasting spell works (it lasts as many rounds as the hero's Power, shown on the stack), with the spells that change a stat: Haste, Slow, Shield, Stone Skin, Bloodlust, Weakness
- [ ] Counters (Haste and Slow, Bloodlust and Weakness) and the count box's colour for a stack under both helpful and harmful spells, with enemy heroes casting (8.1)
- [x] 4.8.4.2a Bless, Curse, Precision, Air Shield, Disrupting Ray, Prayer; Attack and Defense never below 0
- [x] 4.8.4.2b Fortune, Misfortune, Mirth, Sorrow; morale and luck stay between −3 and +3, and an artifact that cancels them cancels the spells too
- [x] 4.8.4.3 At Expert all but Disrupting Ray hit all friendly or all enemy stacks (Precision: all the hero's shooters), cast straight from the book; "That spell will affect no one!" with no stack to go on
- [x] 4.8.4.4 Dispel (removes every spell but Disrupting Ray: own stacks at Basic, either side's at Advanced, every stack at Expert) and Cure (heals the top creature 10 / 20 / 30 + 5 × Power, every own stack at Expert)
- [ ] Cure removing harmful spells, with enemy heroes casting (8.1)
- [ ] The Angelic Alliance's Prayer (7.8.7)

#### 4.8.5 Area damage
In four parts. Your own stacks are hit too. See `docs/notes/2026-11-04-area-damage.md`.
- [x] 4.8.5.1 Fireball, Inferno, Meteor Shower and Frost Ring: targeting a hex shows the area hit; the four Protections (from Air, Earth, Fire and Water), which first count when an own stack is hit (see part 4 of `docs/notes/2026-11-01-lasting-spells.md`); a spell that kills the hero's last stack loses the battle, the last stacks of both sides too
- [x] 4.8.5.2 Armageddon: cast straight from the book, it hits every stack of both sides
- [x] 4.8.5.3 Death Ripple: every stack but the undead, cast straight from the book; "That spell will affect no one!" with only undead on the battlefield
- [x] 4.8.5.4 Chain Lightning: an enemy stack, then the nearest stacks, half the damage at each jump

#### 4.8.6 Immunities and Resistance
In three parts; the second, Resistance, waits for an enemy that casts (5.8 later).
- [x] 4.8.6.1 Undead immune to Bless, Curse, Mirth and Sorrow: not a target, and left out at Expert. See `docs/notes/2026-11-04-spell-immunities.md`
- [ ] Creatures resisting some spell levels or schools, and Golems' spell damage reduction, with the creatures (6.5)
- [x] 4.8.6.3 Badge of Courage's immunity to mind spells (7.8.3) and the Power of the Dragon Father's immunity to spells of level 1-4 (7.8.7), the hero's own spells too. See `docs/notes/2026-11-05-artifact-spell-immunities.md`

#### 4.8.7 Control and special spells
In three parts.
- [x] 4.8.7.1 Blind, Berserk, Hypnotize, Forgetfulness, Frenzy, in three parts (see `docs/notes/2026-11-04-control-spells.md`):
  - [x] 4.8.7.1a Blind: an enemy stack loses its turns for Power rounds, until attacked or hit by a spell; it strikes back at 50% / 25% / not at all
  - [x] 4.8.7.1b Forgetfulness and Frenzy
  - [x] 4.8.7.1c Berserk and Hypnotize: Berserk on every stack in its area attacks the nearest stack, either side's, until its own attack; Hypnotize puts an enemy stack below its health limit under the hero's control for Power rounds
- [x] 4.8.7.2 Slayer, Counterstrike, Fire Shield, Anti-Magic, one part each (see `docs/notes/2026-11-05-protective-spells.md`):
  - [x] 4.8.7.2a Slayer: an own stack's Attack is 8 higher against kings, the Angels from Advanced
  - [x] 4.8.7.2b Counterstrike: an own stack strikes back 1 / 2 more times each round, every own stack at Expert
  - [x] 4.8.7.2c Fire Shield: a stack hitting the shielded stack in melee takes 20% / 25% / 30% of the damage back
  - [x] 4.8.7.2d Anti-Magic: an own stack no spell of level 1-3 / 1-4 / any reaches but Dispel; casting it removes the harmful spells on it
- [x] 4.8.7.3 Teleport, Clone and Sacrifice, one part each (see `docs/notes/2026-11-05-teleport-clone-sacrifice.md`):
  - [x] 4.8.7.3a Teleport: an own stack, then a free hex it moves to at once
  - [x] 4.8.7.3b Clone: a copy of an own stack for Power rounds, gone when hit or when its original dies
  - [x] 4.8.7.3c Sacrifice: a dead or hurt own stack is brought back by destroying another own stack, with (Power + its health + 3 / 6 / 10) × its count in health

#### 5.8 later
Thirteen battle spells have their name, cost and description but do nothing yet: 5.8.1 to 5.8.7 and 5.8.9.
- [x] The Resistance skill's chance a hostile spell fails on a stack: the player's spells on an enemy hero's army, and on the player's own stacks in the player's own area spells (8.1.7b). Against enemies that cast, it comes with them (8.3, 6.5)
- [ ] 5.8.1 Destroy Undead (planned in `docs/notes/2026-11-01-casting-in-battle.md`): not aimed, it hits every undead stack on both sides; "That spell will affect no one!" with no undead; its own combat log line
- [ ] Spells that put something on the battlefield or take it away, on the obstacles of 5.3, in four parts:
  - [ ] 5.8.2 Fire Wall: burns a stack that crosses it or starts its turn in it; Luna's specialty doubles its damage (6.5.27)
  - [ ] 5.8.3 Force Field: blocks its hexes for a few rounds
  - [ ] 5.8.4 Quicksand and Land Mine: hidden from the other side until a stack steps on one; the mines work as the Tower's do in a siege (6.5.9b)
  - [ ] 5.8.5 Remove Obstacle, and Expert Dispel clearing what the spells above made
- [ ] Spells that bring creatures to the battlefield, in three parts:
  - [ ] 5.8.6 The four Summon Elemental spells: a stack that fights for the hero and is gone after the battle; a hero who has summoned one kind can't summon another in the same battle
  - [ ] 5.8.7 Resurrection and Animate Dead, with the dead counted: which come back for good and which only until the battle ends
  - [ ] 5.8.8 A computer hero weighs all of them as 5.7b.5c weighs Cure, Clone and Sacrifice (`docs/notes/2026-11-27-smarter-combat-ai.md`)
  - First split the Pit Lords' `summonDemons` (`game/heroes/battle.js`, 6.5.8e): a general `addSummonedStack(battle, { side, creature, count, hex, permanent })` that puts a new stack on the battlefield with its side's traits, which the elementals use with `permanent: false`, and the corpse part (which corpses, the Demons taking the corpse's slot) calling it
- [ ] Enemy heroes casting, and the combat AI and Auto combat casting (8.1, 5.7b)
- [ ] 5.8.9 Magic Mirror, with enemy heroes casting (8.1): it only turns back an enemy's spells
- [ ] The Armor of the Damned's curses (7.8.7)

### 5.9 Combat Resolution
- [ ] **Victory**: all enemy stacks destroyed or fled
  - [x] The battle ends when the monster has no creatures left
  - [x] XP awarded: the health of every enemy creature killed, as in H3 (Auto combat counts the whole monster)
  - [x] The hero's army keeps its losses after the battle: each stack keeps the creatures it has left, a stack with none leaves its slot empty
  - Loot: gold and/or resources dropped by neutral monsters
  - [x] Creature losses tallied and shown in the results window, for both sides
  - [x] Results window over the darkened battle: each side Victorious or Defeated, "A glorious victory!" and the experience gained; OK (Enter) closes it, and a level-up popup follows
- [ ] **Defeat**: all your stacks destroyed
  - [x] Hero lost (removed from map)
  - [x] The monster stays on the map with the creatures it has left
  - If defending town: town captured by attacker
  - [x] The results window: "Your forces suffer a bitter defeat, and ... abandons your cause"
- [x] **Flee/Retreat**: hero escapes, army lost, hero removed (no taverns yet); the monster keeps what it has left
- [ ] **Surrender**: hero keeps army, pays gold
- [x] Post-combat: return to adventure map, dead monsters removed, hero continues

### 5.10 Siege Combat
In eighteen parts. See `docs/notes/2026-11-21-siege-combat.md`. Entering a town with defenders already starts a battle that captures it only on a win (8.1.6, 8.1.11); until 5.10.1 it is fought on an open field.
- [x] 5.10.1 Walls and the drawbridge: a town with a Fort, Citadel or Castle is fought against its walls; walkers can't cross them, flyers fly over; the defender goes out and back through the drawbridge, which opens for them and shuts behind them
- [x] 5.10.2 Holding the drawbridge: a dead stack on it keeps it open for good, a living attacker in front of it keeps it shut
- [x] 5.10.3 Shooting at the walls: a shot from outside at a stack behind the walls does half damage, shown by the cursor and the damage range
- [x] 5.10.4 Teleport and the walls: below Expert it can't take a stack across them
- [x] 5.10.5 The catapult shoots: once a round, before every stack, at the weakest wall segment and then the drawbridge; destroyed segments can be walked through and shot through, a destroyed drawbridge stays open; their hit points by Fort or Castle
- [x] 5.10.6 The catapult as a war machine: the defenders can attack it, it never strikes back, destroyed it stops shooting; not counted for winning, back for the next siege
- [x] 5.10.7 Earthquake: one point of damage to two, three or four random parts of the walls
- [x] 5.10.8 The moat (Citadel and Castle): stops a stack for the round, damages it and takes 3 Defense; Advanced Teleport crosses it
- [x] 5.10.8b The moat from the town's data: its fort, hexes, damage, Defense loss, name, whether it stops walkers, when it hits and which sides, all in `towns.json`, so a moat made of those parts needs no code
- [x] 5.10.9 Arrow towers shoot: the Keep (Citadel) and two more (Castle), once a round before the catapult, at a target they pick, for their base damage (the Keep 10–20, the others 6–12)
- [x] 5.10.9b The towers' damage from the town's buildings: 2 more per structure for the Keep, 2 per two structures for the others
- [x] 5.10.9c The catapult and Earthquake at the towers: 2 hit points each, the catapult turning to them once the walls and the drawbridge are down, Earthquake's points on them, a destroyed tower stops shooting
- [x] 5.10.10 Ballistics' shots: better chances to hit the wall and more damage by level, two shots from Advanced, the second at the nearest standing part if the first destroyed its target
- [x] 5.10.10b Aiming the catapult: with Ballistics the player's hero aims it on a turn of its own, after the towers and before every stack, by clicking a wall segment, the drawbridge, the Keep or a tower, each with its own chance; on that turn the hero can cast a spell first, Defend passes it, Auto combat lets it aim itself, Retreat and Surrender work; with nothing left standing it has no turn
- [x] 5.10.10c The catapult's Wait: its turn comes back first among the stacks that waited
- [x] 5.10.11 The catapult aiming itself with Ballistics: for a computer attacker and in Auto combat, the drawbridge first, then the walls while all four stand, then the Keep and the towers
- [x] 5.10.11b The computer and the walls: the walls in its weighing of a town and of its own threatened towns, a threatened town building its Citadel or Castle first
- [x] 5.10.12 Controlling the towers: the player's hero defending with Artillery aims each arrow tower on a turn of its own as the round starts, clicking any stack of the attacker's side; on that turn the hero can cast first, Wait brings it back first in the wait phase, Defend passes it, Auto combat lets it aim itself

### 5.11 War Machines & Tactics
The Ballista, the Ammo Cart, the First Aid Tent and the Catapult, and placing the army before a battle. In parts. See `docs/notes/2026-11-26-war-machines.md`.
- [x] 5.11.1 War machines on the hero: every hero's Catapult, a hired hero's war machine from their starting army, a scenario hero's from their artifacts; shown in their four slots on the hero screen and the exchange window; the Catapult can't be moved and none goes to the backpack; the others traded between heroes
- [x] 5.11.2 On the battlefield: the Ballista, Ammo Cart and First Aid Tent in their places as targets; destroyed ones are lost after the battle; a hero defending a town has no Ballista
- [x] 5.11.3 **Ballista**: shoots on its turn, after every stack that didn't wait, for 2–3 times the hero's Attack plus one, and aims itself; Artillery lets the player aim it, with a chance of double damage and two shots from Advanced (4.7)
- [x] 5.11.4 **First Aid Tent**: heals a stack's top creature on its turn after the Ballista's, by 1–25; First Aid aims it and heals up to 50, 75 or 100 (4.7)
- [x] 5.11.5 **Ammo Cart**: the hero's shooters never run out of shots while it stands
- [x] 5.11.6 Bought at the town's Blacksmith (6.2), in its recruit window: one of the town's war machine, none when the hero has it; a standing war machine adds half its price to the surrender price
- [x] The War Machine Factory on the map (7.16.5); the war machine specialties are built (4.4.2 the Ballista, 4.4.5 the First Aid Tent)
- [x] 5.11.7 **Tactics**: a hero with Tactics places their stacks before the first round, in their side's first 3, 5 or 7 columns, each level of the enemy hero's Tactics cancelling one of theirs; Next and End Tactics Phase in the bar; Retreat and Surrender allowed, no spells; in sieges too (4.7)

---

## Milestone 6: Town Development

Towns as economic and military hubs.

### 6.1 Town Buildings System
See `docs/notes/2026-10-21-town-buildings.md`.
- [x] Each town has a set of building slots: the Hall, opened from the town screen's Hall icon, in H3's rows (Castle so far)
- [x] Build one building per day per town
- [x] Buildings have resource costs (gold + materials), shown in the building window
- [x] Building checks the player can afford it and spends the cost (3.4)
- [x] Buildings have prerequisites; the window lists the missing ones
- [x] Build button: select building, construction completes instantly; the Hall closes back to the town screen
- [x] A scenario can start a town with buildings (`"buildings": [...]`); every town has its Village Hall
- [x] Shipyard only in a town with water where its boats go (7.10.4a); one Capitol per player
- [x] Built buildings visually appear on town view background (6.3.5); see `docs/notes/2026-10-23-town-picture.md`
- [x] 6.1.1 Building descriptions and right-click info: every building's description in the building window; right-click on a Hall slot shows the building window without buttons, on a building of the town picture its name and description, on a dwelling its creature, how many are available and their cost. See `docs/notes/2026-12-03-building-descriptions.md`.
- [x] Building name on hover in the town screen's status bar (6.3.5)
- [ ] Building pictures in the Hall, the building window and the popups (with sprites, 10.1)
- [ ] Other factions' buildings and Hall layouts (shared buildings are in `game/data/buildings.json`)
- [ ] A faction can drop a shared building it doesn't have (`"SHIPYARD": null` for Inferno and Dungeon), so a scenario can't give it one
- [ ] Buildings that upgrade themselves: a horde building (Griffin Bastion) upgrades when its dwelling is upgraded (matters once buildings have effects, 6.3)
- [ ] Unit test checking the data files: every `requires` and Hall entry names a building that exists
- Requirements are all-of lists; the eight original factions need nothing else (no "A or B" requirements)

### 6.2 Common Buildings (all factions)
- [x] **Village Hall** (built-in) -> Town Hall -> City Hall -> Capitol
  - Income: 500 / 1000 / 2000 / 4000 gold per day
  - Only one Capitol across all towns
- [ ] **Fort** -> Citadel -> Castle
  - Fort: basic walls in siege, no creature growth bonus; opens the Fort window (6.3.4)
  - Citadel: moat + tower, +50% creature growth
  - Castle: 2 towers, +100% creature growth (replaces the Citadel's +50%, doesn't add to it)
- [ ] **Tavern**: recruit heroes, +1 morale to visiting hero
  - [x] Rumours, in one part: the rumour of the week is one from the game's list, one of the scenario's own, or a hint about the player with the strongest army, the highest income or the most artifacts; see `docs/notes/2026-10-25-tavern.md`, "Rumours". The hints about the most obelisks and the Grail are 7.11.5
- [x] **Marketplace**: trade resources (exchange ratios depend on marketplace count), 7.16.1
  - [ ] Giving resources to another player, with hot-seat (8.2)
- [x] **Resource Silo**: provides +1 of a specific resource per day (faction-dependent)
- [x] **Blacksmith**: sells the town's war machine to the visiting hero (Castle the Ballista, Rampart the First Aid Tent; 5.11.6)
- [ ] **Mage Guild** (levels 1-5): teaches spells to visiting heroes (4.8.2)
  - Each level unlocks random spells of that tier
  - Higher tiers require lower tiers built first

### 6.3 Creature Dwellings in Town
How Heroes 3 does it:
- Each dwelling makes one creature tier (7 per faction). Its upgrade makes the upgraded creature recruitable too, from the same pool.
- Growth arrives at the start of each week (with the "New week" popup). Unbought creatures pile up from week to week, in neutral towns too, so a captured town keeps what built up.
- A dwelling that stands at the start of the game, or has just been built, has one week of creatures to buy straight away.
- Bonuses: Citadel +50%, Castle +100% (the Fort gives none); horde buildings add a flat number (Griffin Bastion: +3 Griffins).
- Recruits go to the town's garrison only, never to the visiting hero; with no room there, Recruit says "There is no room in the garrison for this army." and the window stays open. No hero is needed, and there is no daily limit.
- The panel (bottom left of the town screen) shows each built tier's creature with its weekly growth ("+14"), in a row of 4 and a row of 3; an unbuilt tier's slot is empty. Clicking a creature opens its recruit window.
- The Fort window, opened from the Fort icon or the fort on the town picture, exists only once a Fort is built; its title is the fort's name (Fort, Citadel, Castle). Tiers 1-6 in two columns and tier 7 centred below: each card has the plural creature name over the dwelling's picture, the dwelling's name and "Available: N", the creature's picture, and Attack, Defense, Damage, Health, Speed and Growth. Clicking a card opens the recruit window over it; the ✓ closes it.
- The recruit window: "Recruit <plural>" as its title; both creatures for an upgraded dwelling, the selected one framed in red and the upgraded one selected first; boxes for Cost Per Troop (a column per resource), Available, Recruit and Total Cost; a slider with arrow buttons, going no higher than the player can afford; Max, Recruit (greyed out at 0) and Cancel. The slider starts at 1 when one can be bought and afforded, otherwise at 0.
- A dwelling built during the game has one week of its creature's own growth straight away; the Citadel's and Castle's bonus counts from the next week.

Stages, one PR each, done in this order:

#### 6.3.1 Town garrison holds creatures (6.4)
- [x] A scenario can start a town with a garrison (`"garrison": [...]`, as a hero's army); see `docs/notes/2026-10-22-town-garrison.md`
- [x] The garrison is shown in the town screen's top row, the town box (2.1) and the right-click popup
- [x] Only the player's own towns may start with a garrison for now: in H3 a garrisoned town is taken only by winning a siege (5.10), which doesn't exist yet. Neutral garrisons come with sieges (6.4)

#### 6.3.2 Weekly growth
- [x] Dwellings in the data say which creature they make; horde buildings say what they add (Griffin Bastion +3)
- [x] Citadel +50%, Castle +100%, horde buildings' flat bonus; see `docs/notes/2026-10-22-creature-growth.md`
- [x] The town screen's panel shows each built tier's creature and its weekly growth (2.3)

#### 6.3.3 Recruit window, opened from the panel
- [x] Each dwelling keeps the creatures available to buy; the recruit window is the first place the player sees that number, so it comes with this stage
- [x] Dwellings standing at the start of the game have one week of creatures
- [x] Growth at the start of each week, piling up, in neutral towns too (worked out from the turn ends, as income is; no `fact.week_started` yet, 3.1)
- [x] Recruit window: title, Cost Per Troop, Available, Recruit, Total Cost, slider with arrows, Max, Recruit, Cancel
- [x] Slider starts at 1 when one can be bought and afforded, else 0; Recruit greyed out at 0
- [x] Upgraded dwelling: both creatures shown, upgraded one selected first, sharing the pool
- [x] Recruiting spends the resources (`fact.resources.spent`, 3.4) and lowers what is available; persisted
- [x] A dwelling built today has one week of creatures straight away
- [x] Recruits go to the garrison only; with no room there, recruiting is refused with "There is no room in the garrison for this army."
- [x] The slider goes no higher than the player can afford; Max picks as many as are available and affordable; Enter recruits, Escape cancels
- [x] The town box and right-click popup show the recruits in the garrison; see `docs/notes/2026-10-22-creature-recruitment.md`

#### 6.3.4 Fort window
- [x] The Fort icon opens the Fort window once a Fort is built; see `docs/notes/2026-10-23-fort-window.md`
- [x] Seven cards with the creature, dwelling, available count and stats, as above; a tier without a dwelling shows its plain dwelling and creature with none available
- [x] Clicking a card opens the recruit window over it; recruiting goes back to the Fort window with the new numbers

#### 6.3.5 Buildings on the town picture (6.1, 2.3)
- [x] Castle landscape prototype with clickable built sites and Griffin artwork. See `docs/notes/2026-10-23-town-picture.md`.
- [x] Built buildings drawn on the town picture as stand-ins; a chain shows only its highest building (Castle replaces Citadel and Fort); see `docs/notes/2026-10-23-town-picture.md`
- [x] Hovering a building highlights it and shows its name in the status bar
- [x] Clicking a dwelling opens its recruit window, the fort the Fort window, the hall the Hall
- [x] Clicking the Tavern opens the tavern window (4.5.4)
- [x] Clicking the Mage Guild opens its screen (4.8.2.1)
- [x] Clicking the Blacksmith opens its war machine's recruit window (5.11.6)
- [x] Clicking the Shipyard opens its window (7.10.4a)
- [x] Clicking the Brotherhood of the Sword opens the tavern window; a building with no screen of its own (Resource Silo, Lighthouse, Stables, the Grail buildings) shows its description. See `docs/notes/2026-12-03-town-picture-building-clicks.md`
- [x] Right-click info on a building (6.1.1)
- [ ] A building just built fades in, as in H3

#### 6.3.6 Moving creatures between garrison and visiting hero (6.4)
- [x] Click a stack, then a slot: it moves onto an empty slot, merges into the same creature, swaps with another; between the rows or within one; see `docs/notes/2026-10-23-garrison-exchange.md`
- [x] The hero's army is never left empty: its last stack moved to the garrison leaves one creature behind, and merged into the same creature there opens the split window
- [x] Hovering a slot says what a click does in the status bar, in H3's words ("Select Pikeman (in garrison)", "Exchange Pikeman with Archer", "Move Pikeman")
- [x] Split a stack (Shift+click, or the Split button, onto an empty slot or a stack of the same creature, then pick the counts); see `docs/notes/2026-10-23-stack-splitting.md`

#### 6.3 later
- [x] Upgrading creatures already in an army (Upg. dwelling + Hill Fort)
- [ ] "Week of the X" (+5 growth) and plague weeks, in two parts; see `docs/notes/2026-12-03-special-weeks-and-months.md`
  - [x] 6.3.5 Special weeks: every week named in a window, a creature's week giving its town dwellings +5
  - [x] 6.3.6 Special months: a creature's month doubling its town dwellings, the Plague halving them all
- [x] Growth from the Grail (+1 per flagged map dwelling is 7.4.4)

### 6.4 Town Garrison
- [x] Town has its own garrison (7 creature stacks, independent of visiting hero) (6.3.1)
- [ ] Garrison defends town if attacked while no hero is present (5.10)
- [ ] A scenario can give a neutral town a garrison that defends it; capturing the town means winning that battle (5.10). Until sieges exist, only the player's own towns may start with a garrison (6.3.1)
- [x] Visiting hero can exchange creatures with garrison (click a stack, then where it goes) (6.3.6)
- [x] Garrison shown in town view as a row of 7 slots (6.3.1)

#### 6.4.1 to 6.4.4 Garrison heroes
A town can hold two heroes: one visiting and one in the garrison, who leads the garrison's creatures. In four parts:
- [ ] 6.4.1 A hero moves into the garrison and out again on the town screen, or swaps places with the visiting hero; the hero's army takes the garrison's row, joined with the creatures standing there
- [ ] 6.4.2 A garrison hero is off the map, doesn't count towards the eight heroes a player may have on it, and still shows in the town screen, the town box and the Kingdom Overview's "Garrison Hero" (2.6.4)
- [ ] 6.4.3 An attacked town: the visiting hero fights first, outside the walls, then the garrison hero with the garrison behind them
- [ ] 6.4.4 What else reads the hero in a town: the Mage Guild and Scholar (4.8.2), the buildings' bonuses, meeting between the two; computer players leaving a hero to hold a threatened town

### 6.5 Town Factions
In parts. See `docs/notes/2026-11-24-town-factions.md`.
- [x] 6.5.1 Castle's own buildings: the town's Stables give a visiting hero the map Stables' movement points; the Tavern and the Brotherhood of the Sword raise the morale of the town's defenders
- [x] 6.5.2 A second town type from the data alone: the town's picture art, Hall and recruit windows read from the town type, each hero class belongs to a town type, and the tavern's first hero of the week is of the player's starting town type
- [x] 6.5.3 Special buildings as data: a building's visit bonus uses the map objects' reward types and visit limits (`visit` in its data: once per hero, while the bonus lasts, once a week), and the defenders' bonuses become one `defenderBonuses` (morale, luck, Attack, Defense, Spell Power) in place of `defenderMorale`, so the Wall of Knowledge or the Glyphs of Fear are only data
- [x] 6.5.4 Rampart's creatures, in six parts:
  - [x] 6.5.4a The thirteen creatures, the Dragons' immunity to spells of level 1-3 / 1-4, and the Dragons as kings for Slayer
  - [x] 6.5.4b Magic resistance: the Dwarves' own, and the Unicorns' aura for the stacks next to them
  - [x] 6.5.4c The Pegasi's magic damper: the enemy hero's spells cost 2 more
  - [x] 6.5.4d The Dendroids' binding: a stack they hit can't move until they move away or are killed, or it is Dispelled or Teleported
  - [x] 6.5.4e The Unicorns' blinding attack
  - [x] 6.5.4f The Dragons' breath: a melee hit also hits the stack on the hex beyond the target, friend or foe
- [x] 6.5.5 Rampart's town, in two parts:
  - [x] 6.5.5a Rampart's town and its buildings: its dwellings, Hall, Mage Guild to level 5 with its spell odds, moat and arrow towers, the Miners' Guild and Dendroid Saplings, the Fountain of Fortune's luck for defenders; the Mystic Pond's rare resources and the Treasury's 10% interest each week
  - [x] 6.5.5b Rampart's town picture: its backdrop, its buildings' art, the village houses that come with the hall and the view from its Mage Guild's window
- [x] 6.5.6 Rampart's heroes and hero classes (Rangers and Druids, each hero's own starting army and the Druids' spells), and its seven creature dwellings on the map (footprints moved to the dwellings' data)
- [x] 6.5.7 Tower's creatures, in four parts:
  - [x] 6.5.7a The fourteen creatures, the Giants' and Titans' immunity to mind spells, Giants and Titans as kings for Slayer, the Nagas' attacks that get no retaliation, and the Magi's shots that the walls don't halve
  - [x] 6.5.7b Golems and Gargoyles: the Golems' spell damage reduction; non-living (the Golems' neutral morale and immunity to mind spells, neither raised nor sacrificed by Sacrifice)
  - [x] 6.5.7c The Magi's magic channeler: their hero's spells cost 2 less
  - [x] 6.5.7d The Master Genies' spells: a random helpful spell on a stack of their side, three times a battle
- [x] 6.5.8 Inferno's creatures, in five parts:
  - [x] 6.5.8a The fourteen creatures; Hate (Genies and Efreet, Angels and Devils); the Efreet's immunity to Fire spells; the Devils lowering the enemy's luck by 1; Devils as kings of the second group for Slayer
  - [x] 6.5.8b The Efreet Sultans' own Fire Shield
  - [x] 6.5.8c The Cerberi's three-headed attack
  - [x] 6.5.8d The Magogs' fireball attack
  - [x] 6.5.8e The Pit Lords' demon summoning
- [x] 6.5.9 Tower's town, in three parts:
  - [x] 6.5.9a Tower's town and its buildings: its dwellings, Hall, Mage Guild to level 5 with its spell odds, arrow towers, the Sculptor's Wings, the Wall of Knowledge, the Library's extra spell on each guild level and the Lookout Tower's sight of 20
  - [x] 6.5.9b The Tower's land mines in a siege, and the Golems taking less from them; see `docs/notes/2026-11-24-town-factions.md`, 6.5.9b
  - [x] 6.5.9c Tower's town picture: its snowy backdrop, its buildings' art and its Mage Guild window; see `docs/notes/2026-11-24-town-factions.md`, 6.5.9c
- [x] 6.5.10 Tower's heroes and hero classes (Alchemists, who start with a spell book, and Wizards), and six of its seven map dwellings; the Golem Factory, which sells four kinds of golem, waits for a dwelling with several creatures; see `docs/notes/2026-11-24-town-factions.md`, 6.5.10
- [x] 6.5.11 Inferno's town, in two parts; see `docs/notes/2026-11-24-town-factions.md`, 6.5.11:
  - [x] 6.5.11a Inferno's town and its buildings: its dwellings, Hall, Mage Guild to level 5 with its spell odds, the lava moat and arrow towers, the Birthing Pools, Cages, Brimstone Stormclouds and Order of Fire, and the Castle Gate taking a visiting hero to another Inferno town with one
  - [x] 6.5.11b Inferno's town picture: its backdrop, its buildings' art and its Mage Guild window; see `docs/notes/2026-11-24-town-factions.md`, 6.5.11b
- [x] 6.5.12 Inferno's heroes and hero classes (Demoniacs and Heretics), and its map dwellings, and the tavern's class odds by the player's starting town type; see `docs/notes/2026-11-24-town-factions.md`, 6.5.12
- [x] 6.5.13 Necropolis's creatures, in seven parts; see `docs/notes/2026-11-24-town-factions.md`, 6.5.13:
  - [x] 6.5.13a The twelve creatures beside the Skeletons, the Black and Dread Knights' curse, the Bone and Ghost Dragons lowering the enemy's morale by 1, and the Dragons as kings for Slayer
  - [x] 6.5.13b The Wights' and Wraiths' regeneration, and the Wraiths' mana drain; see `docs/notes/2026-11-24-town-factions.md`, 6.5.13b
  - [x] 6.5.13c The Vampire Lords' life drain
  - [x] 6.5.13d The Liches' death cloud: their shot also hits the living stacks around the target, friend or foe; see `docs/notes/2026-11-24-town-factions.md`, 6.5.13d
  - [x] 6.5.13e The Dread Knights' death blow; see `docs/notes/2026-11-24-town-factions.md`, 6.5.13e
  - [x] 6.5.13f The Zombies' disease; see `docs/notes/2026-11-24-town-factions.md`, 6.5.13f
  - [x] 6.5.13g The Ghost Dragons' aging: a 20% chance to halve the struck stack's health for 3 rounds; see `docs/notes/2026-11-24-town-factions.md`, 6.5.13g
- [x] 6.5.14 Necropolis's town, in two parts; see `docs/notes/2026-11-24-town-factions.md`, 6.5.14:
  - [x] 6.5.14a Necropolis's town and its buildings: its dwellings, Hall, Mage Guild to level 5 with its spell odds, the moat and arrow towers, the Unearthed Graves, the Necromancy Amplifier and Cover of Darkness (built, their effects later), and the Skeleton Transformer turning the hero's or garrison's stacks into Skeletons (living dragons into Bone Dragons)
  - [x] 6.5.14b Necropolis's town picture: its backdrop, its buildings' art, the village houses that come with the hall and its Mage Guild window; see `docs/notes/2026-11-24-town-factions.md`, 6.5.14b
- [x] 6.5.15 Necropolis's heroes, map dwellings and Necromancy, in two parts; see `docs/notes/2026-11-24-town-factions.md`:
  - [x] 6.5.15a Necropolis's hero classes (Death Knights and Necromancers), its sixteen heroes and its map dwellings
  - [x] 6.5.15b Necromancy and the Necromancy Amplifier
- [x] 6.5.16 Dungeon's creatures, in four parts; see `docs/notes/2026-12-06-dungeon-creatures.md`:
  - [x] 6.5.16a The fourteen creatures with the abilities the battle already reads, the Titans' and Black Dragons' Hate, the Troglodytes' immunity to Blind and the Minotaurs' morale of at least +1
  - [x] 6.5.16b The Harpies' strike and return
  - [x] 6.5.16c The Medusas' Stone Gaze, and the Troglodytes' immunity to it
  - [x] 6.5.16d The Scorpicores' Paralyzing Venom
- [x] 6.5.17 Dungeon's town, in two parts; see `docs/notes/2026-11-24-town-factions.md`, 6.5.17:
  - [x] 6.5.17a Dungeon's town and its buildings: its dwellings, Hall, Mage Guild to level 5 with its spell odds, the boiling oil moat and arrow towers, the Mushroom Rings, Mana Vortex and Academy of Battle Scholars, and the Portal of Summoning offering a creature from one of the owner's flagged dwellings each week
  - [x] 6.5.17b Dungeon's town picture: its backdrop, its buildings' art and its Mage Guild window; see `docs/notes/2026-11-24-town-factions.md`, 6.5.17b
- [x] 6.5.18 Dungeon's heroes and hero classes (Overlords and Warlocks), its seven map dwellings and the tavern's Dungeon odds; see `docs/notes/2026-11-24-town-factions.md`, 6.5.18
- [x] 6.5.19 Stronghold's creatures, in three parts; see `docs/notes/2026-12-08-stronghold-creatures.md`:
  - [x] 6.5.19a The fourteen creatures with the abilities the battle already reads, the Ogre Magi's Bloodlust, and the Behemoths ignoring 40% / 80% of their target's Defense
  - [x] 6.5.19b The Thunderbirds' lightning strike: a 20% chance after their attack of 10 damage per Thunderbird; see `docs/notes/2026-12-08-stronghold-creatures.md`, 6.5.19b
  - [x] 6.5.19c The Cyclopes battering the walls in a siege
- [x] 6.5.20 Stronghold's town, in four parts; see `docs/notes/2026-11-24-town-factions.md`, 6.5.20:
  - [x] 6.5.20a Stronghold's town and its buildings: its dwellings, Hall, Mage Guild to level 3 with its spell odds, the wooden spikes moat and arrow towers, the Mess Hall, Hall of Valhalla, the Blacksmith's Ammo Cart and the Ballista Yard selling the Ballista
  - [x] 6.5.20b The Escape Tunnel: a hero defending the town may retreat (not surrender); the attacker then takes the town; the computer's hero may flee its town too; see `docs/notes/2026-11-24-town-factions.md`, 6.5.20b
  - [x] 6.5.20c The Freelancer's Guild: a visiting hero sells creatures for resources, at a share of their gold cost set by the Marketplaces owned; see `docs/notes/2026-11-24-town-factions.md`, 6.5.20c
  - [x] 6.5.20d Stronghold's town picture: its backdrop, its buildings' art and its Mage Guild window
- [x] 6.5.21 Stronghold's heroes and hero classes (Barbarians and Battle Mages), its seven map dwellings and the tavern's Stronghold odds; see `docs/notes/2026-11-24-town-factions.md`, 6.5.21
- [x] 6.5.22 Fortress's creatures, in four parts; see `docs/notes/2026-12-13-fortress-creatures.md`:
  - [x] 6.5.22a The fourteen creatures with the abilities the battle already reads (the Basilisks' Stone Gaze among them), and the Hydras attacking all adjacent enemies
  - [x] 6.5.22b The Serpent Flies dispelling their target's beneficial spells, and the Dragon Flies' Weakness; see `docs/notes/2026-12-13-fortress-creatures.md`, 6.5.22b
  - [x] 6.5.22c The Mighty Gorgons' Death Stare: after their hit or strike back, each Gorgon a 10% chance to kill one creature, at most a tenth of the stack rounded up; see `docs/notes/2026-12-13-fortress-creatures.md`, 6.5.22c
  - [x] 6.5.22d The Wyvern Monarchs' poison: a 30% chance after their hit or strike back to lower the target's health by 10% a round for three rounds, removed only by Cure; see `docs/notes/2026-12-13-fortress-creatures.md`, 6.5.22d
- [x] 6.5.23 Fortress's town, in two parts; see `docs/notes/2026-11-24-town-factions.md`, 6.5.23:
  - [x] 6.5.23a Fortress's town and its buildings: its dwellings, Hall, Mage Guild to level 3 with its spell odds, the two-hex tar moat (90 damage) and arrow towers, the Captain's Quarters, Cage of Warlords, Glyphs of Fear and Blood Obelisk, and the Blacksmith's First Aid Tent
  - [x] 6.5.23b Fortress's town picture: its backdrop, its buildings' art and its Mage Guild window
- [x] 6.5.24 Fortress's heroes and hero classes (Beastmasters and Witches) with their specialties, its seven map dwellings and the tavern's Fortress odds; see `docs/notes/2026-11-24-town-factions.md`, 6.5.24
- [x] 6.5.25 Conflux's creatures, in three parts; see `docs/notes/2026-12-17-conflux-creatures.md`:
  - [x] 6.5.25a The fourteen creatures with the abilities the battle already reads (flying, shooting, attacking all adjacent, breath, fire and spell immunities, the elementals' Protection spells)
  - [x] 6.5.25b The elementals' damage rules: double damage from the spells they are vulnerable to and against their opposite elementals, the Psychic and Magic Elementals' half damage against immune creatures
  - [x] 6.5.25c The Phoenixes' Rebirth: a killed stack comes back once a battle with a fifth of the count it started with, and each one left over a 20% chance; see `docs/notes/2026-12-17-conflux-creatures.md`, 6.5.25c
- [x] 6.5.26 Conflux's town, in three parts; see `docs/notes/2026-11-24-town-factions.md`, 6.5.26:
  - [x] 6.5.26a Conflux's town and its buildings: its dwellings, Hall, Mage Guild to level 5 with its spell odds, the Castle's moat (70 damage) and arrow towers, the Garden of Life, and the Blacksmith's Ballista
  - [x] 6.5.26b The Magic University: a hero in the town buys Air, Fire, Earth or Water Magic for 2000 gold, with the University window (7.16); see `docs/notes/2026-12-20-magic-university.md`
  - [x] 6.5.26c Conflux's town picture: its backdrop, its buildings' art and its Mage Guild window; see `docs/notes/2026-11-24-town-factions.md`, 6.5.26c
- [x] 6.5.27 Conflux's heroes and hero classes (Planeswalkers and Elementalists), with the fixed creature, Magic Arrow and Disrupting Ray specialties, its seven map dwellings and the tavern's Conflux odds; see `docs/notes/2026-11-24-town-factions.md`, 6.5.27
- [ ] Then each faction in three parts (its creatures; its town, special buildings, Mage Guild and walls; its heroes and map dwellings), in the order Rampart, Tower, Inferno, Necropolis, Dungeon, Stronghold, Fortress, Conflux
- [ ] Each faction has unique buildings, creatures, and town view
- [ ] Minimum viable: **Castle** faction fully implemented
- [ ] Faction list (implement progressively):
  - Castle (human knights, angels)
  - Rampart (elves, unicorns, dragons)
  - Tower (mages, genies, titans)
  - Inferno (demons, devils)
  - Necropolis (undead, liches, bone dragons)
  - Dungeon (dark elves, black dragons)
  - Stronghold (orcs, behemoths, thunderbirds)
  - Fortress (gnolls, wyverns, hydras)
  - Conflux (elementals, phoenixes)
- [ ] Faction-specific town background art
- [ ] Faction-specific creature lineup and stats
- [ ] Faction-specific special buildings
- [ ] Mage Guild per faction: highest level, spell odds, Tower's Library (4.8.2 later)
- [ ] Every faction's special buildings, each checked with the `game-sources` skill as its faction comes (for example Necropolis's Skeleton Transformer and Cover of Darkness, Dungeon's Mana Vortex and Portal of Summoning, Stronghold's Freelancer's Guild, Rampart's Treasury)

---

## Milestone 7: Map Objects & World

Rich adventure map with meaningful locations.

### 7.1 Fog of War
- [x] Two tile states: unexplored (black) and explored. An explored tile stays revealed for good, and what happens on it stays visible (an enemy hero walking there included); nothing is dimmed or shown as last seen
- [x] A tile is in sight when its distance, rounded to a whole number, is at most the sight radius
- [x] Hero vision radius: 5 tiles by default, after every step of a walk
- [x] Town vision radius: 5 tiles around an owned town's entrance, at the start and when it is captured
- [x] Any other object owned at the start (a mine) sees 3 tiles; capturing one reveals nothing more
- [x] Fog drawn as a black layer over terrain and objects, tile by tile
- [x] Unexplored tiles: a click does nothing, routes go around them, the cursor is the arrow, the status bar is empty, and right-clicking shows "Uncharted Territory"
- [x] Minimap draws unexplored tiles black and hides the towns and mines on them
- [x] A scenario can turn fog of war off (`fogOfWar: false`); it is on by default
- [ ] Soft fog edges where unexplored tiles meet explored ones (with terrain sprites, 10.2)
- [x] Scouting skill: Basic +1, Advanced +2, Expert +3 vision radius (4.7.3)
- [ ] The Speculum and Spyglass: +1 vision radius each (7.8)
- [x] Town buildings that see further, such as the Lookout Tower (6.5)

### 7.2 Roads
- [x] Road layer in scenario data: dirt, gravel or cobblestone per tile, on top of the terrain
- [x] Road movement costs as in 4.6: used only when both tiles have a road, cost of the road left (dirt 75, gravel 65, cobblestone 50)
- [x] Road visuals: road rendered on tiles
- [x] Route search prefers roads (lower cost, so the cheapest route takes them)
- [x] Roads connect towns and key locations in scenarios

### 7.3 Obstacles & Multi-Tile Objects
See `docs/notes/2026-10-30-obstacles.md`.
- [x] Mountains, Oak Trees, Pine Trees, Trees, Lakes, Rocks and Craters: the game's 41 base shapes, each blocking only some tiles of its picture
- [x] Placed by the bottom-right corner of the picture, as the game's maps do; drawn tile by tile in the kind's colour
- [x] The status bar and right-click popup name it over a tile it blocks; the terrain over the others
- [x] The minimap shows the tiles it blocks in a darker shade of their terrain
- [x] Obstacle data in `game/data/obstacles.json`; a new shape is data only
- [x] The demo map's rock walls are mountains, the gaps filled with small rocks; trees on its open ground
- [ ] The other terrain sets' pictures and the decorations that block nothing, once there are pictures (10.1)
- [ ] The darker minimap shade for what other objects block besides their entrance

### 7.4 Creature Dwellings on Map
Castle's seven dwellings only; other factions' come with them (6.5). Built in four parts; see `docs/notes/2026-10-26-map-dwellings.md`.

#### 7.4.1 Dwellings on the map, visited and flagged
- [x] Guardhouse (Pikemen), Archers' Tower, Griffin Tower, Barracks, Monastery, Training Grounds and Portal of Glory (`game/data/dwellings.json`); each blocks its entrance and the tile left of it (the Archers' Tower the tile right of it instead, the Guardhouse the tile above the left one too), the rest of its picture can be walked on
- [x] Shown on the map and minimap, hidden under fog; visit cursor on the entrance, the arrow on the rest; the status bar and the right-click popup name it
- [x] A hero entering it flags it in the player's colour, on the map, the minimap and in the popup; kept after a reload

#### 7.4.2 Recruiting
- [x] Each dwelling has a week of its creature's growth (Pikemen 14, Archers 9, Griffins 7, Swordsmen 4, Monks 3, Cavaliers 2, Angels 1); at each new week the count goes back to the growth, unbought creatures don't pile up
- [x] Levels 2-7: entering it opens the recruit window straight away, with no question first (shared with the town's, 6.3.3); recruits join the visiting hero's army and cost what they cost in a town
- [x] Level 1 (Pikemen) are free and get no recruit window: entering asks, under the dwelling's name as a title, "Would you like to recruit Pikemen?" with Yes and No (`core.advevent.35`); No leaves without recruiting; Yes adds them all to the army, then a message says "14 Pikemen join your army." (`core.genrltxt.423`); with no room, "The Pikemen would join your hero, but there aren't enough provisions to support them." (`core.genrltxt.425`) and none join; with none left this week, "There are no Pikemen here to recruit." (`core.genrltxt.422`)
- [x] Levels 2-7 with a full army: the recruit window opens as usual, and Recruit is refused with "The Archers would join your hero, but there aren't enough provisions to support them." over it (the same text as level 1; not yet checked in the game)
- [x] What was bought kept after a reload
- [x] The message boxes' titles: the game shows these messages without the dwelling's name over them; see "Untitled messages" in the note

#### 7.4.3 Guards
- [x] The Monastery, Training Grounds and Portal of Glory are guarded by three weeks of their non-upgraded creature: 9 Monks, 6 Cavaliers, 3 Angels, fighting as one stack
- [x] Entering one asks, with no title, "Much to your dismay, the <dwelling> is guarded by <a few> <Monks>. Do you wish to fight the guards?" (`core.genrltxt.421`, the count in words as for monsters); No leaves without a battle; Yes starts the battle, and winning flags the dwelling and opens the recruit window
- [x] A hero beaten or retreating leaves the map; the guards left stay until the week ends, kept after a reload
- [x] The guards come back at the start of every week, but never fight the player who owns the dwelling
- [x] The battle takes a defender army that isn't a monster on the map

#### 7.4.4 Town growth
- [x] Each flagged dwelling adds +1 to its creature's weekly growth in every town the player owns that makes the creature, upgraded dwellings included (creature panel, Fort window, the town's pool); see `docs/notes/2026-10-26-map-dwellings.md`
- [x] The Citadel and Castle bonus is a share of the dwelling's own growth only, so a Castle and a flagged Guardhouse give Pikemen +29
- [x] The growth shown changes as soon as the dwelling is flagged; the creatures come with the next week. A dwelling the player owns at the start counts in the town's first week too
- [x] Neutral towns get nothing from the player's flags

#### 7.4.5 Dwellings that sell several creatures
- [ ] The recruit window with a row for each creature, each with its own number for hire; guards as in 7.4.3
- [ ] **Golem Factory**: Stone, Iron, Gold and Diamond Golems (needs 5.1.1); flagged, it adds to the Stone and Iron Golems' growth in towns
- [ ] **Elemental Conflux**: Air, Water, Fire and Earth Elementals

#### 7.4.6 The neutral creatures' dwellings
- [ ] With their creatures (5.1): Hovel (Peasants), Thatched Hut (Halflings), Boar Glen, Rogue Cavern, Nomad Tent, Tomb of Curses (Mummies), Treetop Tower (Sharpshooters), Troll Bridge, Enchanter's Hollow, Magic Forest (Faerie Dragons), Sulfurous Lair (Rust Dragons), Crystal Cavern (Crystal Dragons) and Frozen Cliffs (Azure Dragons); the last six guarded

### 7.5 Resource-Generating Objects (Weekly)
The game's only three; see `docs/notes/2026-10-27-resource-generators.md`.
- [x] **Windmill**: 3-6 of one of Ore, Mercury, Sulfur, Crystal or Gems a week (never Wood or Gold)
- [x] **Water Wheel**: 1000 gold a week, 500 in the first week of the game
- [x] **Mystical Garden**: 500 gold or 5 gems a week, even chances
- [x] Each object gives once a week to whichever hero enters it first; any other visit that week gets the "come back next week" message and nothing
- [x] Reset at start of each new week; what was taken is kept after a reload
- [x] The Windmill blocks only its entrance, the Mystical Garden the tiles either side of it, the Water Wheel two rows of three ending at it; shown on the map with its name, status bar and right-click popup name it
- [ ] Pictures on the map (10.1) and their visit sounds (10.4)

### 7.6 Stat-Boosting Objects
Bonuses that don't last. Built in four parts; see `docs/notes/2026-10-28-stat-boosting-objects.md`.
- [x] A bonus from an object can't be taken again while the hero still has one from an object of the same kind; bonuses of different kinds add up

#### 7.6.1 Until the next battle
- [x] **Faerie Ring**: luck +1
- [x] **Swan Pond**: luck +2, and the hero loses the rest of the day's movement points
- [x] **Idol of Fortune**: luck +1 on days 1, 3, 5, morale +1 on days 2, 4, 6, both on day 7
- [x] **Temple**: morale +1, +2 on day 7
- [x] The bonuses count in battle and show in the morale and luck popups; they are gone once a battle ends, so the hero can take them again

#### 7.6.2 Movement points
- [x] **Fountain of Youth**: morale +1 until the next battle, +400 movement points until the end of the day
- [x] **Rally Flag**: morale +1, luck +1, +400 movement points
- [ ] **Oasis** (morale +1, +800) and **Watering Hole** (morale +1, +400), if wanted: they have more than one entrance tile
- [x] Movement points above the maximum until the end of the day

#### 7.6.3 Fountain of Fortune
- [x] Luck -1, +1, +2 or +3 until the next battle, rolled per fountain each week

#### 7.6.4 Stables
- [x] +400 movement points now and at the start of each day until the end of the week; another Stables does nothing that week
- [x] Cavaliers upgraded to Champions for free, on any visit
- [x] The Castle town's Stables building gives the same movement points (6.5.1)

- [x] The Buoy and the Mermaids on water (7.10.7a)

### 7.7 Permanent Bonus Objects (One-Time)
Once per hero, a bonus that stays. Built in five parts; see `docs/notes/2026-10-27-permanent-bonus-objects.md`.
- [x] **Treasure Chest**: choose its gold or experience (1000 gold or 500 XP, 1500 or 1000, 2000 or 1500); the chest disappears
  - [x] Random tier when the scenario sets none (32% / 32% / 31%), and the 5% artifact chest (7.8.5)

#### 7.7.1 Once per hero, free
- [x] **Learning Stone**: +1000 experience
- [x] **Mercenary Camp** +1 Attack, **Marletto Tower** +1 Defense, **Star Axis** +1 Power, **Garden of Revelation** +1 Knowledge
- [x] Each hero keeps the objects they have visited; another hero can still use them; visiting again gets the object's second message
- [x] Status bar and right-click popup add "(Visited)" or "(Not visited)" for the selected hero
- [x] A beaten hero hired again loses the bonuses and the visited list, as with their level

#### 7.7.2 Choices
- [x] **Arena**: +2 Attack or +2 Defense, the hero has to pick one
- [x] **School of War**: +1 Attack or +1 Defense for 1000 gold; may leave without paying; too little gold gets a message and the school stays unvisited
- [x] **School of Magic**: +1 Power or +1 Knowledge for 1000 gold, as the School of War

#### 7.7.3 Tree of Knowledge
- [x] Gives the experience missing for the next level; a free tree gives it without asking
- [x] Price rolled per tree at the start: free, 2000 gold or 10 gems (34 / 33 / 33), or set by the scenario, and kept after a reload; a paid tree asks first, and too little leaves it unvisited
- [x] Right-click popup: "+1 level", or "+1 level for 2000 gold" / "for 10 gems" (our own wording), and "(Visited)" for the selected hero

#### 7.7.4 Witch Hut
- [x] Each hut teaches one skill at Basic, rolled at the start from all but Leadership and Necromancy, or set by the scenario; class restrictions don't apply
- [x] Already has the skill, or has 8 skills: a message and nothing
- [x] The status bar and popup name the skill once a hero of the player has visited ("Witch Hut (Archery)", our own wording)

#### 7.7.5 Library of Enlightenment
- [x] +2 to all four primary skills, once per hero
- [x] Hero level 10 needed, 8 / 6 / 4 with Basic / Advanced / Expert Diplomacy; a hero turned away can come back

### 7.8 Artifacts on Map
Built in seven parts. 134 artifacts without HotA's, each with a slot (Helmet, Cape, Necklace, Weapon, Shield, Torso, two Rings, Feet, five Misc), a class (Treasure, Minor, Major, Relic) and a cost; the HotA values in the wiki's tables are left out (Boots of Speed +600, Equestrian's Gloves +300). Two of the same artifact don't add up, except Quiet Eye of the Dragon and the resource artifacts.

#### 7.8.1 On the map and worn
See `docs/notes/2026-10-29-artifacts-on-the-map.md`.
- [x] An artifact on the map blocks its tile and is picked up from the next one; shown with its name, visit cursor, status bar and right-click popup
- [x] Picking it up asks and shows nothing: it goes to the first free slot of its kind, else to the backpack, and leaves the map
- [x] The hero screen's slots show what the hero wears, and the backpack's first five
- [x] The 38 artifacts that only change primary skills (Centaur's Axe to Sword of Judgement), counted wherever primary skills are, battle included, never below Attack and Defense 0 or Power and Knowledge 1
- [x] Two of the same count once, except those that add up (Quiet Eye of the Dragon)
- [x] A scenario hero may start with artifacts; a beaten hero hired again has none
- [x] Kept after a reload

#### 7.8.2 Moving them on the hero screen
See `docs/notes/2026-10-29-moving-artifacts.md`.
- [x] Click an artifact to take it onto the pointer, then put it in another slot of its kind, swapping with what is there; a slot of another kind does nothing
- [x] While one is held, the empty slots it can go in are highlighted (not the backpack)
- [x] A backpack frame takes it in at that place, the rest moving along; closing the screen puts a held artifact back as a picked-up one goes
- [x] The backpack's arrows move it round by one, with more than five in it; the order is kept
- [x] Right-click an artifact for its description; the status bar names it ("View Centaur's Axe Info") or says "Empty"
- [ ] Check in the game how moving works: taken from one source only

#### 7.8.3 Morale, luck and movement
See `docs/notes/2026-10-30-morale-luck-and-movement-artifacts.md`.
- [x] The morale and luck artifacts (Clover of Fortune, Cards of Prophecy, Ladybird of Luck, Badge of Courage, Crest of Valor, Glyph of Gallantry, Still Eye of the Dragon, Pendant of Courage), listed by name in the morale and luck popups
- [x] The Hourglass of the Evil Hour and Spirit of Oppression: in battle, positive luck or morale is 0 on both sides; penalties stay; the hero screen still shows the usual values
- [x] Boots of Speed (+600) and Equestrian's Gloves (+300): land movement points over the maximum when worn at the start of a day, day 1 included
- [x] Two of the same count once; a new artifact with morale, luck, movement or a battle cancel is data only
- [x] Badge of Courage's immunity to mind spells (4.8.6.3)

#### 7.8.4 Guarded artifacts
See `docs/notes/2026-10-30-guarded-artifacts.md`.
- [x] Guards set by the scenario, up to seven stacks; entering always asks whether to fight them (`core.genrltxt.420`, the guards left unnamed)
- [x] Winning picks the artifact up; guards already beaten stay beaten after a retreat or defeat, and after a reload
- [ ] A map maker's own guard text, and guards that attack without asking when there is none (9.1)

#### 7.8.5 Artifacts from chests and a full backpack
See `docs/notes/2026-10-30-chest-artifacts-and-a-full-backpack.md`.
- [x] The Treasure Chest's 5% artifact: a random Treasure-class artifact, no choice, put on as a picked-up one is; a full backpack gets one of the three gold-or-experience chests instead (7.7)
- [x] The backpack holds 64; with it full nothing more can be picked up, even with its slot free (`core.advevent.2`); guards beaten with a full backpack leave the artifact on the map
- [ ] (Not in H3, optional extra) A window showing the whole backpack, opened from the hero screen, as some remakes have; the game itself shows only five at a time
- The tavern's "… with N artifacts" moved to 4.5.5: no hero in the tavern has artifacts yet

#### 7.8.6 Between heroes
See `docs/notes/2026-10-30-artifacts-between-heroes.md`.
- [x] The exchange screen's paper dolls and backpacks (4.5.3): moving artifacts from one hero to the other, highlighted slots on both, descriptions and status bar
- [x] Move all artifacts to either hero and swap artifacts; what has no room stays; a full backpack takes nothing
- [x] A held artifact goes back to the hero who picked it up when the screen closes; kept after a reload
- [ ] The modifier keys that move only worn artifacts or only the backpack

#### 7.8.7 Combination artifacts
See `docs/notes/2026-10-30-combination-artifacts.md`.
- [x] Angelic Alliance, Armor of the Damned, Power of the Dragon Father and Titan's Thunder, whose parts are all in the game
- [x] With all the parts worn, putting the last one on or right-clicking one asks to combine them (`core.genrltxt.732`); right-clicking the combination, worn or in the backpack, asks to take it apart (`core.genrltxt.733`), the parts going back where they were worn
- [x] A combination holds all its parts' slots, the others shown locked; it takes one backpack slot and gives its parts' bonuses plus its own
- [x] The Dragon Father's +6 to all primary skills; the Angelic Alliance's good and neutral towns counting as one for the wearer's morale
- [x] The Dragon Father's immunity to spells of level 1-4 (4.8.6.3)
- [x] Titan's Thunder's spell book and bolt
- [ ] Their other spell effects (5.8): the Alliance's Prayer, the Armor of the Damned's curses
- [ ] The other eight combinations, each with the artifacts it is made of: 7.8.8 to 7.8.15

#### 7.8 later
64 of the 134 artifacts are not built. In nine parts, grouped by what they change, so each part adds one kind of effect and then only data; the eight combinations left are in bold.
- [ ] 7.8.8 Resources each day (3.2): the Endless Sack, Bag and Purse of Gold, the Inexhaustible Carts of Ore and Lumber, the Everpouring Vial of Mercury, Eversmoking Ring of Sulfur, Everflowing Crystal Cloak and Ring of Infinite Gems; **Cornucopia**
- [ ] 7.8.9 Creature growth (6.3): the Legs, Loins, Torso, Arms and Head of Legion; **Statue of Legion**
- [ ] 7.8.10 Creatures in battle: Ring of Vitality, Ring of Life and Vial of Lifeblood (health), **Elixir of Life**; Vial of Dragon Blood (Dragons' Attack and Defense)
- [ ] 7.8.11 Shooting (5.6): Bow of Elven Cherrywood, Bowstring of the Unicorn's Mane and Angel Feather Arrows, **Bow of the Sharpshooter**; Golden Bow
- [ ] 7.8.12 Skills: Amulet of the Undertaker, Vampire's Cowl and Dead Man's Boots (Necromancy), **Cloak of the Undead King**; Bird of Perception, Stoic Watchman and Emblem of Cognizance (Eagle Eye)
- [ ] 7.8.13 Protection from magic: Garniture of Interference, Surcoat of Counterpoise and Boots of Polarity (magic resistance); the Pendants of Dispassion, Free Will, Holiness, Life, Death, Total Recall, Second Sight and Negativity, and the Sphere of Permanence (immunity to given spells)
- [ ] 7.8.14 Spells: Collar, Ring and Cape of Conjuring (longer spells), **Ring of the Magi**; **Wizard's Well**, whose parts are built; Spellbinder's Hat (every level 5 spell); Armageddon's Blade; Recanter's Cloak, Orb of Inhibition and Orb of Vulnerability, which change what both sides can cast or resist
- [ ] 7.8.15 On the map: Speculum and Spyglass (7.1), Angel Wings (Fly), Boots of Levitation (Water Walk, 7.10.10), **Admiral's Hat** (7.10)
- [ ] 7.8.16 Leaving a battle (5.7): Ambassador's Sash, Diplomat's Ring and Statesman's Medal (a cheaper surrender), Shackles of War (nobody retreats or surrenders)
- [ ] War machines, the spell book and the Grail
- [ ] A beaten hero's artifacts going to the winner (4.5.5, needs enemy heroes)

### 7.9 Map Portals & Teleporters
See `docs/notes/2026-12-25-monoliths.md`.
- [x] 7.9.1 **Monoliths**: a One Way Entrance takes a hero to an Exit of its set, a Two Way one to another of its set, at random when there are several; the trip costs no movement points; an enemy hero on the exit is fought
- [x] 7.9.2 Computer heroes travel through monoliths: for what lies beyond, weighed with their other targets, or to explore where one leads; the player's map view shows where they came out
- [x] 7.9.3 Space uses again what the hero stands on (a monolith, or any other object that can be used repeatedly), without stepping off and for no movement points. See `docs/notes/2026-12-26-visit-again-key.md`
- [x] 7.9.4 The computer counts monoliths when a hero flees or goes back to defend a town, and in what an enemy hero can reach
- [ ] **Subterranean Gate**: travel between surface and underground layers, with the underground level (7.21)
- [x] **Whirlpool**: random teleport on water, with boats (7.10.9)

### 7.10 Water & Boats
In eleven parts. See `docs/notes/2026-12-26-boats.md`.
- [x] Water tiles are impassable on foot
- [x] 7.10.1 **Boats**, in three parts:
  - [x] 7.10.1a Boarding, sailing and landing: a hero boards a boat from the shore, sails and lands; boarding and landing each take the rest of the day
  - [x] 7.10.1b Sailing rules and cursors: 1500 movement points at sea, no cutting corners of land, the battle on landing next to a monster, the ship and anchor cursors
  - [x] 7.10.1c Dimension Door, Fly and Town Portal at sea
- [x] 7.10.2 Faster at sea: Navigation and its specialists, the Necklace of Ocean Guidance, the Sea Captain's Hat (its movement; its boat spells came with 7.10.10b, its whirlpool protection with 7.10.9)
- [x] 7.10.3 Heroes at sea, in two parts:
  - [x] 7.10.3a Meeting and fighting a hero in a boat, from the shore and from another boat; a hero beaten in a boat loses it; heroes who start the game in a boat
  - [x] 7.10.3b The beach, ship's deck and ship to ship battlefields (5.3)
- [x] 7.10.4 Shipyards: a boat for 1000 gold and 10 wood, in two parts:
  - [x] 7.10.4a The town's Shipyard (6.2): its window, the boat on the water below the town, and the Shipyard of Fortress and Conflux
  - [x] 7.10.4b The Shipyard on the map (7.16): flagged by a visiting hero, then used by its owner without a visit
- [x] 7.10.5 Lighthouses: Castle's and the map's, which a visiting hero flags; each gives all the owner's heroes 500 more movement points a day at sea. One standing on water came with 7.10.7a
- [x] 7.10.6 Pickups at sea, in three parts:
  - [x] 7.10.6a Flotsam and Sea Chest (7.12), which a hero in a boat takes from the tile next to them; Shipyards pass over a water tile with something on it
  - [x] 7.10.6b Monsters on the water, fought from a boat
  - [x] 7.10.6c Shipwreck Survivor (7.12) and the Ocean Bottle (7.20)
- [x] 7.10.7 Visits at sea, in two parts:
  - [x] 7.10.7a Buoy and Mermaids (7.6), a Lighthouse on water (7.10.5), and the sea **Cartographer**: sells a map of all the water for 1000 gold (as the land one, 7.18.3)
  - [x] 7.10.7b Sirens: 30% of each stack drowns, and the hero gains their health as experience; once until the next battle
- [x] 7.10.8 Shipwreck and Derelict Ship (7.13), in two parts (see `docs/notes/2026-12-30-wrecks.md`):
  - [x] 7.10.8a Both creature banks, fought from a boat on the ship's deck; searching a beaten one lowers morale. Computer heroes no longer walk to banks
  - [x] 7.10.8b The Shipwreck searched from the shore by a hero without a boat
- [x] 7.10.9 The **Whirlpool** (7.9): takes a hero in a boat to another whirlpool at random, and half of the weakest stack falls overboard; the Sea Captain's Hat prevents the loss (see `docs/notes/2026-12-30-whirlpools.md`)
- [x] 7.10.10 Summon Boat, Scuttle Boat and Water Walk (4.8.8); no landing on a hole and no digging at sea (7.11.2)
  - In four parts, see `docs/notes/2026-12-30-boat-spells.md`:
  - [x] 7.10.10a Summon Boat: an empty boat comes to the water beside the hero, or a new one at Advanced Water Magic
  - [x] 7.10.10b Scuttle Boat, aimed at an empty boat to sink it, and both boat spells at Expert from the Sea Captain's Hat
  - [x] 7.10.10c Water Walk: a hero walks over water until their next day, as long as they land the same day
  - [x] 7.10.10d No landing on a hole from a boat; a hero digging at sea is told to look on land
- [x] 7.10.11 Computer players sail (8.4), in six parts, see `docs/notes/2026-12-30-computer-players-sail.md`:
  - [x] 7.10.11a Sailing to what they know of: a computer hero boards an empty boat, sails and lands for a target it can't walk to
  - [x] 7.10.11b Exploring by sea: with nothing left to go to, a computer hero sails where it sees the most, boards a boat to do so when that shows more than its own side, and lands to explore the other shore
  - [x] 7.10.11c Flagging the map's Shipyards and Lighthouses, and buying boats
  - [x] 7.10.11d Danger at sea: where an enemy in a boat or on the shore can attack, and fleeing by boat
  - [x] 7.10.11e Summon Boat: a computer hero summons a boat to sail when there is none to board, whose a bought boat is before it sails, and what Navigation is worth to a computer hero
  - [x] 7.10.11f Water Walk: a computer hero with nothing left to go to on its own side casts it to cross water on foot the same day

---

### 7.11 The Grail
See `docs/notes/2026-12-26-grail.md`.
- [x] 7.11.1 **Obelisks and the puzzle map**: each obelisk visited uncovers more of the puzzle map, which shows where the Grail is buried; View Puzzle in Adventure Options; the Thieves' Guild's Obelisks Found row
- [x] 7.11.2a **Digging**: Dig in Adventure Options takes a whole day's movement points (none spent that day) and leaves a hole; needs clear ground and a free backpack slot; the terrain's name says "(digging ok)" where a hero can dig. Nothing is found yet
- [x] 7.11.2b **Finding the Grail**: digging on the buried spot gives it. It is carried in the backpack like an artifact, and lost if its hero retreats, surrenders or is beaten
- [x] 7.11.3 **The Grail building**, in two parts; its pictures (7.11.3c) moved to 10.1, as they wait for the towns' visuals:
  - [x] 7.11.3a Building it: with the Grail's hero in a town, the Hall asks whether the town should be its home; the building pays +5000 gold a day, adds 50% to creature growth and gives 25 points in the score (8.5.5). It counts as a structure for the arrow towers (5.10.9b)
  - [x] 7.11.3b The Colossus and the Spirit Guardian: Castle's gives +2 morale to all the owner's heroes, Rampart's +2 luck
- [x] 7.11.4 **The other factions' Grail bonuses**, all but Castle's and Rampart's, in four parts:
  - [x] 7.11.4a The defenders' buildings and the Soul Prison: Dungeon's gives +12 Power, Stronghold's +20 Attack and Fortress's +10 Attack and Defense in a battle for the town; Necropolis's adds 20% to the Necromancy of all the owner's heroes
  - [x] 7.11.4b The Skyship (Tower): the owner sees the whole map, and a hero defending the town has 150 more spell points
  - [x] 7.11.4c The Deity of Fire (Inferno): every week is a Week of the Imp, with 15 more Imps or Familiars in every Imp Crucible
  - [x] 7.11.4d The Aurora Borealis (Conflux): every spell in the town's Mage Guild, as far as the hero's Wisdom goes; with it, the spell odds of Conflux's Mage Guild levels 4 and 5 (6.5.26a), which taught nothing before
- [x] 7.11.5 The barkeep's rumours about who has found the most obelisks and where the Grail is; see `docs/notes/2026-10-25-tavern.md`, "Rumours"
- [x] 7.11.6 **Computer players look for the Grail** (8.4): their heroes visit obelisks, dig where their own puzzle map shows the cross, and take the Grail to one of their towns

Sections 7.12 to 7.23 are objects and world rules the game has that were not yet planned. Each one's rules, numbers and texts are checked with the `game-sources` skill, and its size with the `new-map-object` skill, when it is planned. Where an object only needs reward types and visit limits that exist, it is data only (`game/data/bonus-objects.json`).

### 7.12 Pickups
Objects taken once by the first hero, then gone, like the resources and the Treasure Chest.
In parts. See `docs/notes/2026-12-06-pickups.md`.
- [x] 7.12.1 **Campfire** and **Lean-To**: resources for the first hero; the Campfire is then gone, the Lean-To stays empty
- [x] **Campfire**: gold and one other resource
- [x] **Lean-To**: a few of one resource
- [x] 7.12.2 **Wagon** and **Corpse** (its messages say "Skeleton"; one object): an artifact or resources, or nothing; the object stays, emptied
- [x] 7.12.3 **Warrior's Tomb**: asks first, on every visit; an artifact for the first hero to search it, and -3 morale until the next battle for every hero who does
- [x] **Pandora's Box**: whatever the scenario puts in it (experience, resources, creatures, spells, artifacts, primary or secondary skills), sometimes guarded; asks first
  - [x] 7.12.4a The box, asked first, and what it holds of the kinds the bonus objects already give: experience, spell points, morale and luck until the next battle, resources gained or lost, primary and secondary skills, artifacts; then gone. See `docs/notes/2026-12-06-pickups.md`, 7.12.4
  - [x] 7.12.4b Spells (with the Wisdom and spell book messages) and creatures joining the army
  - [x] 7.12.4c Guarded boxes: the battle first, the contents after winning it; see `docs/notes/2026-12-06-pickups.md`, 7.12.4c
- [x] On water (with boats, 7.10): **Sea Chest**, **Flotsam**, **Shipwreck Survivor**

### 7.13 Creature Banks
A guarded object: beating its guards gives its treasure once, rolled from a few levels per bank.
In three parts; see `docs/notes/2026-12-18-creature-banks.md`:
- [x] 7.13.1 The bank's battle and its resources: the visit asks first, naming the bank; the battle against its guards set out around the hero's army (no obstacles, war machines or Tactics); the resources after a win, and the bank deserted afterwards; Cyclops Stockpile, Dwarven Treasury, Imp Cache, Medusa Stores, Naga Bank
- [x] 7.13.2 Creatures as the treasure: Griffin Conservatory, Dragon Fly Hive
- [x] 7.13.3 Artifacts as the treasure: Crypt, Dragon Utopia; the right-click popup says whether the bank has been visited
- [ ] Shipwreck and Derelict Ship (on water, 7.10.8), which take morale from the hero who searches them once they are beaten
- [ ] The computer weighing a bank against its guards (8.4)

### 7.14 Quests
- [x] **Keymaster's Tent** (eight colours) and **Border Guard** / **Border Gate** of the same colour: a hero who has visited the tent can pass
  - [x] 7.14.1 Keymaster's Tent and Border Guard: the tent gives the player the key of its colour; the guard asks the player's heroes to pass and is gone for everyone once one has; see `docs/notes/2026-12-20-quests.md`
  - [x] 7.14.2 Border Gate: the same key, the gate stays and the player's heroes walk through it; see `docs/notes/2026-12-20-quests.md`, 7.14.2
- [x] **Seer's Hut** and **Quest Guard**, in four parts, then the Quest Log; see `docs/notes/2026-12-22-seers-hut.md`
  - [x] 7.14.3 Seer's Hut: asks for a hero level, primary skills or resources and gives its reward once a hero comes back with the quest done; the scenario sets both
  - [x] 7.14.4 Artifact and creature quests: the hero hands them over, also a part of an assembled combination artifact; see `docs/notes/2026-12-22-seers-hut.md`, 7.14.4
  - [x] 7.14.5 The other quests, in three parts; see `docs/notes/2026-12-22-seers-hut.md`, 7.14.5
    - [x] 7.14.5a Being a given hero, or flying a given colour's flag
    - [x] 7.14.5b The time limit on any quest: the seer says how many days are left, and the hut is abandoned once the last one has passed
    - [x] 7.14.5c Beating a given hero or a given group of monsters; it counts for the player who beat them, whichever of their heroes comes back
  - [x] 7.14.6 Quest Guard: the same quests, but it blocks the way and goes away once passed; see `docs/notes/2026-12-22-seers-hut.md`, 7.14.6
- [x] 7.14.7 Quest Log, in two parts; see `docs/notes/2026-12-25-quest-log.md`
  - [x] 7.14.7a The table: the button (shown disabled since 1.3) opens the player's quests, each with who asked and what it wants
  - [x] 7.14.7b A click in the table shows the hut, the guard or what is to be beaten on the map; the log opens from the hero screen too; see `docs/notes/2026-12-25-quest-log.md`, 7.14.7b
- [ ] The computer taking quests it can finish (8.4)

### 7.15 Prison
In one part. See `docs/notes/2026-12-22-prison.md`.
- [x] A hero from the scenario sits in the Prison; the first of the player's heroes to visit frees them, if the player has fewer than the heroes allowed (4.5)
- [x] The freed hero joins with the level, skills, spells, artifacts and army the scenario gives them, or their usual starting army when it gives none
- [x] A hero in a Prison is never for hire in a tavern
- [ ] The computer freeing prisoners (8.4)

### 7.16 Trading and Services
The Marketplace and the Trading Post first, then the services one part each. See `docs/notes/2026-11-26-trading.md`.
- [x] 7.16.1 **Marketplace** (6.2): clicking it on the town picture opens the trading window; one resource traded for another in whole lots, at a rate set by how many Marketplaces the player owns
- [x] 7.16.2 **Trading Post**: a hero visiting it opens the same window, at the rate of five Marketplaces
- [x] 7.16.3 **Hill Fort**: a visiting hero upgrades their army's creatures in its window, free at level 1, 25%, 50% and 75% of the town's price at levels 2-4, the full price above; see `docs/notes/2026-11-26-trading.md`, 7.16.3
- [x] 7.16.6 **Black Market**: sells seven artifacts (three treasure, three minor, one major) for 2.5 times their cost, rolled on the first visit and never restocked; see `docs/notes/2026-12-20-black-market.md`
- [x] 7.16.4 **University**: teaches four secondary skills, rolled on the first visit (never Necromancy), for 2000 gold each, in the window 6.5.26b built; its popup names them once visited; see `docs/notes/2026-11-26-trading.md`, 7.16.4
- [x] 7.16.7 **Refugee Camp**: any visiting hero can hire one kind of creature, picked at random each week, as many as its weekly growth, at a town's price; see `docs/notes/2026-12-21-refugee-camp.md`
- [x] 7.16.9 **Den of Thieves**: tells the hero of its secret entrance, then opens the Thieves' Guild screen (8.1) with every row filled in, as with five Taverns; see `docs/notes/2026-12-21-den-of-thieves.md`
- [x] 7.16.8 **Sanctuary**: a hero standing in it can't be attacked by enemy heroes; see `docs/notes/2026-12-21-sanctuary.md`
- [x] 7.16.10 **Altar of Sacrifice**: trades artifacts or creatures for experience, by the hero's alignment, in two parts; see `docs/notes/2026-12-21-altar-of-sacrifice.md`
  - [x] 7.16.10a Artifacts: the altar on the map, and its window where good and neutral heroes give up artifacts for 1000 to 6000 experience each
  - [x] 7.16.10b Creatures: evil and neutral heroes give up creatures for experience by their AI value; neutral heroes switch between the two windows
- [x] 7.16.5 **War Machine Factory**: a visiting hero is asked whether to buy war machines, then the recruit window offers the Ballista, the First Aid Tent and the Ammo Cart, one of each the hero lacks, at the Blacksmith's prices; see `docs/notes/2026-11-26-trading.md`, 7.16.5
- [ ] 7.16.11 **Freelancer's Guild** on the map: a visiting hero sells creatures for resources, in the window of Stronghold's (6.5.20c), at the rate of five Marketplaces
- [ ] 7.16.12 **Tavern** on the map: hires heroes as a town's Tavern does, and opens the Thieves' Guild (8.1.17)
- [x] **Shipyard** on the map: 7.10.4b; see `docs/notes/2026-12-26-boats.md`

### 7.17 Map Garrisons
In thirteen small parts. See `docs/notes/2026-12-24-map-garrisons.md`, and `docs/notes/2026-12-25-garrison-window.md` for 7.17.6 to 7.17.8.
- [x] 7.17.1 Fighting a neutral garrison: a battle against its creatures, no hero needed; the winner flags it, and the way is open once it is empty
- [x] 7.17.2 Garrisons with an owner: that player's heroes walk through, the others' have to fight
- [x] 7.17.3 Taking an empty garrison by walking onto it, also on the way through; a flying hero only by landing on it
- [x] 7.17.4 The popup shows its creatures: exact numbers to its owner, to others what their Taverns show, as for a town
- [x] 7.17.5 Its tiles on the minimap in its owner's colour, grey when neutral
- [x] 7.17.6 Leaving creatures in it: the window between the garrison and the visiting hero
- [x] 7.17.7 Splitting stacks and dismissing creatures in that window
- [x] 7.17.8 Creatures the scenario says can't be taken out
- [x] 7.17.9 The **Anti-Magic Garrison**: heroes can't cast in its battles, nor can creatures on their turn; what a creature's hit does (Blind, Disease) still works
- [x] 7.17.10 No adventure spells from the Anti-Magic Garrison's tile, and no magic in a battle against a hero attacked on it; see `docs/notes/2026-12-24-map-garrisons.md`, 7.17.10
- [x] 7.17.11 Computer heroes attack neutral garrisons and other computers' that they are stronger than, for the experience, which opens the way; see `docs/notes/2026-12-25-computer-garrisons.md`
- [x] 7.17.12 Computer heroes attack the player's garrison, and the player plays its side of the battle; see `docs/notes/2026-12-25-computer-garrisons.md`, 7.17.12
- [x] ~~7.17.13 Computer heroes leave creatures in their garrisons~~ Dropped: no source has them do it, see the end of `docs/notes/2026-12-24-map-garrisons.md`

### 7.18 Scouting Objects
In four parts. See `docs/notes/2026-12-23-scouting-objects.md`.
- [x] 7.18.1 **Redwood Observatory** and **Pillar of Fire**: a visit reveals the map within 20 tiles of them
- [x] 7.18.2 **Hut of the Magi**: reveals 10 tiles around every **Eye of the Magi** on the map and shows each one in turn
- [x] 7.18.3 **Cartographer** on land: sells a map that reveals all the land for 1000 gold, once per player; the sea's comes with boats (7.10) and the underground's with the underground level (7.21)
- [x] 7.18.4 **Cover of Darkness** on the map, and Necropolis's building (6.5.14a): hide the land around them from the other players (fog of war, 7.1)
- [ ] The computer going to a scouting object to explore (8.4)

### 7.19 Abandoned Mine
See `docs/notes/2026-12-22-abandoned-mine.md`.
- [x] 7.19.1 A mine infested with 100 to 249 Troglodytes: the hero fights them, then the mine is flagged like the others (3.3) and gives one resource drawn when the game starts, never wood
- [x] 7.19.2 Leaving creatures in any mine, with the garrison window of 7.17.6: an enemy hero has to beat them to take it, a computer hero included; see `docs/notes/2026-12-22-abandoned-mine.md`, 7.19.2

### 7.20 Signs and Ocean Bottles
See `docs/notes/2026-12-06-signs.md`.
- [x] A sign shows the scenario's message on every visit, or one of the game's 25 random texts drawn once when the game starts; it gives nothing and stays
- [x] An Ocean Bottle (on water, 7.10) shows it and is gone

### 7.21 Underground Level
In six parts:
- [ ] 7.21.1 A scenario with two levels, surface and underground, each with its own terrain, roads and objects; everything that has a place on the map (heroes, objects, routes, saved facts) names its level, and older saved games read as the surface
- [ ] 7.21.2 The Underground button (shown disabled since 1.3) and `U` (10.6) switch the map and the minimap between the levels; selecting a hero or town on the other one switches too
- [ ] 7.21.3 Fog of war for each level (7.1)
- [ ] 7.21.4 The Subterranean Gate (7.9) takes a hero to its pair on the other level; routes go through it, and Two-Way Monoliths may join the levels
- [ ] 7.21.5 Computer players see, explore and attack across both levels
- [ ] 7.21.6 The underground **Cartographer**: sells a map of all the subterranean ground for 1000 gold (as the land one, 7.18.3); View Air, View Earth and View World (4.8.8.5) on the level shown; the obelisks' puzzle and digging (7.11) on the Grail's level

### 7.22 Map Events
In six parts. See `docs/notes/2026-12-25-map-events.md`.
- [x] 7.22.1a One-time events: on a day the scenario sets, the player gets a message and gains or loses resources
- [x] 7.22.1b Repeating events and events for some players: again every so many days; only for the players it names, or for everyone, computer players included, when it names none
- [x] 7.22.2 Event tiles, in three parts; see `docs/notes/2026-12-25-map-events.md`, 7.22.2
  - [x] 7.22.2a An invisible spot that stops a hero walking onto it, shows the scenario's message and gives what a Pandora's Box can, to the first hero (or each, as the scenario says) of the players it names
  - [x] 7.22.2b Guarded event tiles: its message, a battle against its guards, then what the tile gives; for the player's heroes
  - [x] 7.22.2c Computer heroes set off guarded event tiles too: they fight the guards unseen and get what the tile gives; see `docs/notes/2026-12-25-computer-event-tiles.md`
- [x] 7.22.3 Town events: on a day the scenario sets, a town's owner gets a message, resources, buildings in the town and creatures for hire there; see `docs/notes/2026-12-25-map-events.md`, 7.22.3

### 7.23 Weekly Events
- [x] The weeks and months named, with their growth in towns: 6.3.5 and 6.3.6
- [x] A creature's month brings new wandering groups of it onto the map (each free land tile 0.5%), and the eight creatures of the later factions that can have a month get theirs; see `docs/notes/2026-12-03-special-weeks-and-months.md`, 7.23

### 7.24 Magical Terrains
Ground laid over the map's ordinary terrain that changes the battles fought on it, and most of them the spells cast there. Where two overlap, the top one counts. In five parts:
- [ ] 7.24.1 A layer for them in the scenario, drawn on the map and named in the status bar and popup; the battle on such a tile has its battlefield and obstacles (5.3)
- [ ] 7.24.2 **Magic Plains** (every spell at Expert level), and **Fiery Fields**, **Lucid Pools**, **Magic Clouds** and **Rocklands** (the Fire, Water, Air or Earth spells), in battle and on the map
- [ ] 7.24.3 **Cursed Ground**: no spells above level 1, none cast by creatures, no good morale or luck and no native terrain bonus
- [ ] 7.24.4 **Holy Ground** and **Evil Fog** (morale by alignment, +1 and -1), **Clover Field** (+2 luck for the neutral towns' creatures)
- [ ] 7.24.5 **Favorable Winds** on water: a boat's step costs a third less (7.10)

### 7.25 Scholar and Pyramid
- [ ] 7.25.1 **Scholar**: teaches the first hero to visit a primary skill point, a level of a secondary skill or a spell, set by the scenario or rolled, then is gone; a primary skill when the hero can't learn the other
- [ ] 7.25.2 **Pyramid**: guarded by Gold and Diamond Golems (5.1.1); beating them teaches a level 5 spell to a hero with the Wisdom and a spell book; an empty one takes 2 luck until the next battle

### 7.26 Random Objects
Objects a map maker places without saying which, rolled once as the game starts and saved, so one map plays differently each time. Random maps (9.11) need them too.
- [ ] 7.26.1 Random resource, and random artifact: any, or a treasure, minor, major or relic; none that the scenario bans or has already placed
- [ ] 7.26.2 Random monster: any, or of a given level 1-7
- [ ] 7.26.3 Random town, with its garrison and dwellings to match, and random hero of its player's town type
- [ ] 7.26.4 Random dwelling: any, or limited to a level or a town type, or of the same type as a given town

---

## Milestone 8: AI & Opponents

Making the game a competitive experience.

### 8.1 Player System
In nineteen parts. See `docs/notes/2026-11-10-player-system.md`. The players are the colours that own something in the scenario; red is the human player until hot-seat (8.2).
- [x] 8.1.1 Other players' colours: heroes, towns, mines and dwellings carry their owner's flag (every hero has one), show in that colour on the minimap and name their owner in the popup; the kingdom overview shows the other players' flags under Enemies
- [x] 8.1.2 Enemy heroes stand in the way: they can't be selected or met, and block their tile; the swords show over one the hero can reach, and the hero walks up to it
- [x] 8.1.3 An enemy hero's popup: its name and army with each stack's size as a word, no primary skills, morale, luck or spell points
- [x] 8.1.4 Capturing enemy mines and dwellings
- [x] 8.1.5 Capturing enemy towns without defenders
- [x] 8.1.6 Attacking a town's garrison (enemy, or neutral with a scenario garrison, 6.4), on an open field until sieges (5.10)
- [x] 8.1.7 Attacking an enemy hero: the battle, the experience, the beaten hero leaves the map
- [x] 8.1.7b An enemy hero's Resistance protects its army from the player's spells (4.8.6)
- [x] 8.1.8 The beaten hero's artifacts go to the winner
- [x] 8.1.9 Losing to an enemy hero: the player's hero leaves for the tavern (4.5.5) and the enemy hero gets the experience
- [x] 8.1.10 Surrender to an enemy hero
- [x] 8.1.10b A retreated or surrendered hero waits in the tavern, with their artifacts, level and skills, and the army they had left after a surrender (one creature after a retreat)
- [x] 8.1.10c A hero who left the map and is offered again later comes back as they left: level, skills and spells, and the artifacts they kept (none when an enemy hero beat them)
- [x] 8.1.11 An enemy hero defends its town, with its garrison beside it; the winner stays outside the town, as after beating a garrison
- [x] 8.1.12 Taking turns: each player in colour order, then the new day for every player at once: every hero's movement points back, and computer players' starting resources (empty turns until the AI, 8.3)
- [x] 8.1.15 The town box for towns that aren't yours: another player's or a neutral town's popup shows its name, fort and garrison with sizes as words, without the hall or income
- [x] 8.1.16 Visions on enemy heroes (Advanced) and towns (Expert)
- [x] 8.1.17 The Thieves' Guild: the Tavern's button ranks every player row by row, with as much shown as the player's Taverns allow
- [x] 8.1.18 Taverns and other players' town boxes: with no Tavern another player's town shows no garrison, with one its creatures without their sizes, with two or more the size words

### 8.2 Hot-Seat Multiplayer
Several people taking turns at one computer. First "Messages Decided at the Screen" (Future Refactorings), so a message opens only for the player it is for. In six parts:
- [ ] 8.2.1 More than one human player in a scenario, where red is the only one today: the viewing player changes with the turn, and the resources, lists, fog of war, minimap, Quest Log and frame colour (1.3) with it
- [ ] 8.2.2 Between turns the map is hidden and a window names the next player, who starts their turn when ready
- [ ] 8.2.3 A battle between two people: each plays their own side, spells, Retreat and Surrender included
- [ ] 8.2.4 Losing and winning (8.5) for each person: one who is out drops out and the others play on
- [ ] 8.2.5 A time limit for each turn, set before the game (9.2.5), which doesn't run in battle
- [ ] 8.2.6 Giving resources to another player at the Marketplace (6.2), and seeing what the others did through Replay Opponent Turn (10.8.4), as the moves can't be watched while someone else sits at the screen

### 8.3 AI System - Basics
In three parts. See `docs/notes/2026-11-13-ai-basics.md`. The roadmap's "AI is thinking..." indicator is dropped: the hourglass is the game's own sign.
- [x] 8.3.1 Computer heroes pick up resource piles: each computer player in colour order, each of its heroes walking to the nearest pile it can reach without a fight until its movement points run out (moved from 8.4); every move at once; a hero in its own town stays there
- [x] 8.3.2 Watching computer heroes walk: moves the player can see walked at the player's speed with the map following, hidden ones at once; the player's clicks and keys ignored during a computer player's turn (built with 8.1.12, tested here); a reload carries on the turn; the map back on the player's hero when their turn starts
- [x] 8.3.3 The hourglass with the player's crest in the info box (moved from 8.1) and the shield over the minimap during a computer player's turn

### 8.4 AI Decision Making
In twenty parts, the last six not built yet. See `docs/notes/2026-11-15-ai-decision-making.md`. What the computer does with an object not built yet comes with that object.
- [x] 8.4.1 Capturing mines and dwellings: a computer hero's targets are resource piles and the mines and dwellings its owner hasn't flagged that it can reach without a fight, the nearest first; flagging a dwelling recruits nothing
- [x] 8.4.2 Exploration: with nothing to go to, a computer hero walks towards the nearest tile its owner hasn't explored
- [x] 8.4.3 Town building: each day a computer player builds one building in each town that can, income first, then dwellings, then the rest
- [x] 8.4.4 Recruiting: a computer hero in its own town or at its own dwelling recruits what its owner can pay for, strongest first; a hero leaves its town once it has somewhere to go
- [x] 8.4.5 Fighting monsters: a computer hero attacks monsters and dwelling guards its army is stronger than; the battle is fought unseen and its result shown on the map
- [x] 8.4.6 Attacking the player's heroes: a computer hero attacks a player's hero it is stronger than, and the player fights the battle on the right during the computer's turn
- [x] 8.4.6b The defending hero's spells, retreat and surrender: the player's hero attacked on the open map casts, retreats and surrenders as an attacker does; a hero who leaves on the week's last day in another player's turn stays in the new week's tavern
- [x] 8.4.6c Attacking the player's towns: a town without defenders is taken; its garrison, or a hero in it with the garrison, defends it and the player fights the battle
- [x] 8.4.7 Threat response: weak computer heroes keep away from stronger enemy heroes; a hero goes back to defend a town an enemy hero stronger than its garrison can reach
- [x] 8.4.7b Artifacts and map objects: a computer hero goes for artifacts (unguarded, or guarded by what it can beat), treasure chests, resource generators, and the bonus and stat-boosting objects it gains from, nearest first
- [x] 8.4.8 Weighing targets: a computer hero's targets compared by what they are worth against the days they cost, instead of the nearest first
- [x] 8.4.8b Exploring by what it reveals: an exploration tile chosen by the unexplored tiles it reveals against the days it costs
- [x] 8.4.8c Saving up: a town's building chosen by what it is worth, and its owner saving for it instead of recruiting or paying for an object
- [x] 8.4.8d Weighing danger and skills: a target in a stronger enemy's reach weighed down rather than left out, a Witch Hut's skill weighed, a hero going back to a town to recruit

- [x] 8.4.9 Hiring heroes, in two parts, see `docs/notes/2027-01-01-computer-players-hire.md`:
  - [x] 8.4.9a Hiring in its towns' Taverns: a hero when it has none, and up to three while there is enough to gather; a hero one player's Tavern offers isn't offered by another's
  - [x] 8.4.9b Hiring a hero to defend a town an enemy hero could take, and choosing the town to hire in
- [ ] 8.4.10 Its heroes together, in two parts, see `docs/notes/2027-01-02-computer-heroes-together.md`:
  - [x] 8.4.10a Wearing the better artifact: a computer hero swaps what it wears for something worth more to it from its backpack
  - [ ] 8.4.10b Uniting armies: a computer hero walks to its owner's strongest hero and hands over creatures and artifacts
- [ ] 8.4.11 Spending on more than buildings and creatures: saving for a boat (7.10.11c), trading at the Marketplace for what a building lacks (7.16.1), a spell book and war machines for its main hero (5.11.6), upgrading creatures
- [ ] 8.4.12 Going after the scenario's own goal (8.5.3), and guarding what would lose it the game
- [ ] 8.4.13 Difficulty (9.2.4): how carefully it moves near enemies, how often it builds, how many heroes it hires and how many on the whole map stop it, and what it starts with; and its behaviour, Builder, Warrior or Explorer, rolled or set by the scenario. Only the wiki describes these, so check them again when planned
- [ ] 8.4.14 More spells on the map: a computer hero casts Fly, Dimension Door and Town Portal, and these or Water Walk (7.10.11f) to get back to a threatened town or to flee

### 8.5 Victory Conditions
In eight parts, the last two not built yet. See `docs/notes/2026-11-18-victory-conditions.md`.
- [x] 8.5.1 Defeat all enemies: a player with no town and no hero is out; a computer player's mines and dwellings go neutral and it takes no more turns; the last one out is the player's victory, the player out is their defeat; the game ends with a window to start again
- [x] 8.5.2 Seven days without a town: the days left told at the start of each turn, then the player is banished
- [x] 8.5.3 The scenario's victory condition in its JSON: capture a town, defeat a hero, gather resources, find an artifact
- [x] 8.5.4 The scenario's loss condition: lose a town, lose a hero, time runs out
- [x] 8.5.5 The end of the game in numbers: on a victory the days taken, the score and the rank
- [x] 8.5.6 Scenario Info: the Adventure Options button opens the Adventure Options window, and View Scenario Info the Scenario Information screen: the players, the scenario's name, map size and description, its victory and loss conditions, allies and enemies, and the difficulty
- [ ] 8.5.7 The scenario's other goals: gather creatures of a kind, upgrade a town to a given hall and fort, build a Grail building (7.11), defeat a given monster
- [ ] 8.5.8 The rest of them: flag every mine (Lighthouses count, 7.10.5), flag every dwelling, bring an artifact to a given town

### 8.6 Teams
Players on the same side. The scenario sets the teams; the info box's and Scenario Information's Allies rows are there but empty. In four parts, each rule checked when planned:
- [ ] 8.6.1 Teams in the scenario, shown under Allies; allied heroes and towns can't be attacked, and an ally's town, mines and dwellings aren't captured by walking in
- [ ] 8.6.2 Shared sight: what one ally explores the others see, and an ally's town box shows all it shows its owner
- [ ] 8.6.3 The last team in the game wins together (8.5.1), and the scenario's goal counts for the whole team
- [ ] 8.6.4 Computer players on a team: they don't attack allies or weigh them as a danger

---

## Milestone 9: Engine as Library / Scenarios

Making the engine reusable. Enables portfolio and custom scenarios.

### 9.1 Scenario Format v2
- [ ] Scenario JSON schema documented and validated
- [ ] Rich entity metadata support (title, description, image, links, tags)
- [ ] Multiple terrain types in tile data (enum values instead of 0/1)
- [x] Road layer in terrain data
- [ ] Named regions/zones on map (for triggers, labels)
- [ ] Starting conditions: resources, heroes, towns per player
- [ ] Victory/loss conditions
- [ ] Scenario difficulty rating
- [ ] Scenario metadata: name, description, author, version

### 9.2 Starting a Game
The way from the page opening to the first turn, in place of going straight into the demo map. In eight parts:
- [ ] 9.2.1 Main menu: New Game, Load Game, High Scores, Credits and the tutorial; Main Menu in System Options leads back to it, with a question first
- [ ] 9.2.2 Several scenarios: files in `/scenarios/` listed in a manifest, the chosen one loaded, and saved games loading their own
- [ ] 9.2.3 Scenario selector: the list with name, size, players and victory and loss conditions, filtered by size (S 36, M 72, L 108, XL 144 tiles a side), and the scenario's card beside it (8.5.6)
- [ ] 9.2.4 Difficulty: Easy, Normal, Hard, Expert and Impossible, which set the starting resources (3.5), how the computer plays (8.4.13) and the score (8.5.5, today always Normal); on Easy wandering monsters join more readily
- [ ] 9.2.5 Advanced options: which colours people play, and each player's town, starting hero, starting bonus (a random artifact, 500-1000 gold, or 5-10 wood and ore) and handicap (15% or 30% less at the start and in income), and the turn's time limit (8.2.5); only what the scenario leaves open
- [ ] 9.2.6 High Scores: the best scores, a won game's score entered with the player's name; campaigns in a list of their own (9.10)
- [ ] 9.2.7 Maps to play: at least one small and one medium scenario made for playing, beside the demo map, which stays the place where every object can be tried
- [ ] 9.2.8 Tutorial: a small first scenario that points out the hero, the town and the end turn button the first time each matters
- [ ] Different scenarios for different purposes (game, portfolio)

### 9.3 Engine Public API
- [ ] Clean import surface: `import { createGame } from 'heroes-3-js'`
- [ ] Configuration object: map container element, scenario data, options
- [ ] Options: disable specific HUD elements, custom event hooks, initial camera position
- [ ] Event hooks: subscribe to game events from outside (onEntityInteracted, onHeroMoved, etc.)
- [ ] Programmatic control: moveHero, selectHero, openTown, endTurn
- [ ] Theming: CSS custom properties for colors, borders, fonts
- [ ] Lifecycle: start, pause, resume, destroy

### 9.4 Quieter Event Bus
See `docs/notes/2026-12-29-quieter-event-bus.md`.
- [x] The cursor plans the route to the hovered tile itself, with the helper the movement module uses (`game/systems/hero-routes.js`)
- [x] A hover sends only `ui.tile.hovered`, once per tile
- [x] A click plans its route in the selection module too: `command.route.requested` and `fact.route.planned` go, and a click on a tile with no route sends `ui.unreachableTile.clicked`, which opens the player's own Shipyard
- [x] A hero hired when the player has no other hero can walk

### 9.5 One Fact per Decision
A decision is saved today as several facts emitted together: recruiting is `fact.resources.spent`, `fact.town.creatures.recruited` and `fact.town.garrison.changed`. The log then follows how the game state is split up instead of what the player did. Instead, each decision is saved as one fact naming everything that happened, and each slice of the game state works out its own part, as `fact.turn.ended` already pays income and grows creatures. Facts never cause other facts: a fact a listener emits on hearing another would be paid twice on replay, or have to be re-emitted on every reload. See `docs/notes/2026-10-25-game-state-store.md`.
In ten parts, see `docs/notes/2026-12-30-one-fact-per-decision.md`:
- [x] 9.5.1 Building and recruiting in a town: one fact each, with who paid and the cost. The towns slice moves the creatures into the garrison, the kingdoms slice takes the cost, and the views redraw on these facts. The cost is in the fact, so a saved game keeps what was paid if prices change later
- [x] 9.5.2 Ending the day is one fact, with the week's name and the groups a creature's month brings, as both are rolled; the heroes slice restores every hero's movement points
- [x] 9.5.3a What a hero buys: creatures at a map dwelling or Refugee Camp, the spell book, a University skill, a boat
- [x] 9.5.3b Hiring a hero, with the tavern's newly rolled offer
- [ ] 9.5.3c War machines, and upgrades in a town and at the Hill Fort
- [x] 9.5.3d Monsters who join a hero, and a surrender
- [x] 9.5.3e What a visited object sells: a skill at the Schools of War and Magic, a level at the Tree of Knowledge, a Cartographer's map; the objects a hero uses once for free (Arena, Learning Stone, ...) the same way
- [x] 9.5.3f A finished quest at a Seer's Hut or Quest Guard: the resources, artifacts or creatures handed over and the reward
- [x] 9.5.3g What a visit gives at once (Stables, Temple, Witch Hut, Windmill, an unguarded event tile), all but artifacts
- [ ] 9.5.3h What is found: artifacts on a visit, Pandora's Box, a beaten creature bank, the Warrior's Tomb, guarded event tiles; `emitAll` stays only for a decision that really is several facts, or goes

### 9.6 Map Editor (stretch)
After the scenario format is settled (9.1). In six parts:
- [ ] 9.6.1 A new map of a chosen size, with one or two levels; terrain, roads and rivers painted with brushes; saved to and opened from a scenario file
- [ ] 9.6.2 Placing, moving and deleting objects, holes (7.11.2) included, showing the tiles each blocks and its entrance; random obstacles filling a brushed area
- [ ] 9.6.3 Each object's settings: a town's name, buildings and garrison, a hero's skills, artifacts and army, a monster's number and mood, guards and messages
- [ ] 9.6.4 The players: who may be human or computer, their towns, teams (8.6) and how the computer behaves; the victory and loss conditions (8.5)
- [ ] 9.6.5 Quests, events, rumours and Pandora's Boxes; heroes, artifacts, spells and skills the scenario bans
- [ ] 9.6.6 Checking the map (a player with no town or hero, an object that can't be reached), and playing it straight from the editor

### 9.7 Faster Map Drawing
The map was about 10,000 elements: a terrain tile per tile (4096 on the demo map), a fog tile per unexplored tile and the roads, each placed with its own CSS `transform`. Whenever something on the map changed (a hero's step, a pile taken), Chrome rebuilt its compositing layers over every one of them, for about 34 ms a step at 4x CPU slowdown.
- [x] Fewer elements: since #337 neighbouring tiles of one terrain, and rows of fog, share an element on maps from 64 by 64 up, so the demo map has about 2000. Measured on 2026-12-30 over a five-tile walk at 4x slowdown: about 7 ms each time the layers are rebuilt, from about 40 ms before it. Placing tiles with `left` / `top` instead of `transform`, planned here first, gained nothing more on the demo map (about 7 ms), so it was dropped; on a made-up 144 by 144 map of one level it was 17 ms against 20 ms, in one run
- [ ] Measure on a real phone; if steps still stutter, draw terrain and fog on a canvas instead of one element per tile
- [ ] Measure with the game's largest map, 144 by 144 on two levels: 41,472 tiles, ten times the demo map. Only what is in view should cost anything to draw; routes, fog and the computer's turn measured as well

### 9.8 Battle Spells as Data
See `docs/notes/2026-12-30-battle-spells-as-data.md`.

Each battle spell with its own way of working is a special case in the code: `canCastInBattle` and `spellTargetSide` list the effects one by one, the battle module branches on them to pick targets, plan the cast and build its fact (`castEarthquake` beside `castSpell`, Teleport's destination, Sacrifice's raised stack), and the cast fact is replayed through another branch per effect (`castSpellOn`, the Earthquake's `wallHits`).
In two parts:
- [x] 9.8.1 Casting, saving and replaying: each spell effect (damage, lasting, removing, healing, Teleport, Clone, Sacrifice, Earthquake) has one entry for who it can go on and one for what its cast does: how it is planned, what its fact holds and how the fact changes the battle. The battle module asks them instead of branching on the spell, and old saves replay as before
- [x] 9.8.2 Aiming and the computer: each effect says what it needs aimed (nothing, a stack, a hex, a stack and a hex) and how the computer weighs it; the battle screen, the spell book and the battle AI ask it. A new spell of an existing effect then needs only its entry in `game/data/spells.json`, a new effect only its entries

### 9.9 Faster Battle Drawing
After every step of a battle the battle screen redraws more than changed. A test that let Auto combat play a whole battle (93 computer turns, 132 combat log lines) took about 3 s, of which the computer's decisions were about 0.4 s; the rest was mostly drawing. It went over the 5 s test limit on CI until the Auto combat tests were slowed to stop at the first actions (6.5.8d). In the app it may show on a slow phone during Auto combat or late in a long battle.
- [ ] Profile one Auto combat battle in the browser first, and fix what takes the most
- [ ] Likely candidates, from reading the code: the combat log rebuilds every line on each step instead of adding the new ones; all 187 hexes are touched to mark which can be reached, even when the active stack hasn't changed; every stack is redrawn, each looked up in the previous state by a search through the list
- [ ] The test suite's battle tests and a full Auto combat battle measured before and after

### 9.10 Campaigns
Scenarios played in order, telling a story. Needs 9.2 and the objects the scenarios use. In five parts:
- [ ] 9.10.1 The campaign's file: its scenarios, which must be won before which, and the texts before and after each; its progress kept in saved games
- [ ] 9.10.2 The campaign screen: the regions with the next scenarios lit, the chosen one's card, and a lost scenario played again
- [ ] 9.10.3 The starting bonus picked before each scenario: a spell, creatures, a building, an artifact, primary skills, a secondary skill or resources
- [ ] 9.10.4 Heroes carried over: which come along, what they keep (experience, skills, spells, artifacts, creatures) and the highest level they may reach
- [ ] 9.10.5 The campaign's score, and the first campaign

### 9.11 Random Maps
A map made by the computer, new each time. After random objects (7.26), and teams (8.6) and the underground (7.21) for the options that need them. In six parts:
- [ ] 9.11.1 The settings: size, one or two levels, human and computer players, teams, water (none, some, islands) and monster strength (weak, medium, strong); the seed is saved, so the same settings and seed give the same map
- [ ] 9.11.2 Templates: the zones, how big each is, what it holds and which are joined, and the choice of a template that suits the settings
- [ ] 9.11.3 The ground: zones laid out and given terrain, mostly the native one of their towns, with obstacles between them and roads between towns and ways through
- [ ] 9.11.4 What stands on it: towns, a Sawmill and an Ore Pit near each starting town, the other mines, dwellings, treasures by value and Seer's Huts with their artifact on the map
- [ ] 9.11.5 Guards on the treasures and the ways between zones, by monster strength; water with Shipyards, and the underground with its gates
- [ ] 9.11.6 Every map checked: every player can reach the others and nothing blocks a starting town; property tests over many seeds

---

## Milestone 10: Sprites, Animations & Audio Polish

Visual and audio excellence. Last mile.

### 10.1 Entity Sprites
- [x] [Castle creature art](notes/creature-art.md) — all seven tiers and upgrades, plus the Gold Mine and Windmill on the map
- [x] [Castle lighting and materials](notes/2026-12-13-castle-renderer.md) — render terrain and buildings with WebAssembly and reuse the generated CSS gradients
- [ ] Sprite images for each entity type (hero, all creature types, towns, mines, resources, objects)
- [ ] Sprite sheets for animated entities
- [ ] Direction-aware hero sprite (facing direction of movement)
- [ ] Town sprites per faction
- [ ] 7.11.3c Each town's Grail building drawn on its picture, in place of a plain block. **Waiting for the towns' visuals**, which are worked on separately: don't start it before they are in; see `docs/notes/2026-12-28-grail-building-pictures.md`
- [ ] (Not in H3, optional extra) Draw the map with WebGL if the DOM gets too slow
- [ ] Mine sprites per type
- [ ] Resource pile sprites per type
- [ ] The hero list's spell points bar as the game draws it: it grows up to some point, then up to three "+" appear on top. Check the rule in the game; until then it is a share of the hero's maximum, as the movement bar is (`docs/notes/2026-10-31-spell-book-and-spell-points.md`)

### 10.2 Terrain Sprites
- [ ] Tile textures per terrain type (grass, dirt, snow, etc.)
- [ ] Tile edge blending (transitions between terrain types)
- [ ] Animated water tiles
- [ ] Road sprites overlaid on terrain

### 10.3 Animations
First what a battle needs to read well: a stack walking, attacking, shooting, being hit and dying, then the spells. The original's battle animation speeds and switches are 10.8.3.
- [ ] Hero walking: multi-frame stepping animation
- [ ] Combat: attack, hit reaction, death per creature type
- [ ] Spell effects: visual particles/overlays per spell
- [ ] Battle pacing: an action the computer plays (its stacks, its hero's casts, Auto combat) waits until the one before has finished showing (a spell's animation before the stack moves) and then a short pause, so the battle reads like a player's turns (5.7b.4)
- [ ] Casting spells in battle: the hero's casting pose and each spell's own animation from the hero to its target, in place of the burst of light over the stack it hit (4.8.3)
- [ ] Town building construction: build animation
- [ ] Resource pickup: floating icon/number
- [ ] Level-up: sparkle/glow effect
- [ ] Screen transitions: fade between adventure map and combat/town view
- [ ] The spell book's pages turning when the player turns a page or a bookmark (4.8.1)

### 10.4 Sound Effects
In four parts: the player that plays them, with the Effects Volume in System Options, and the buttons and windows; the map (steps, pickups, visits, a new day, week and month); battle (each creature's attack, shot, hit and death, then the spells); towns and the sounds around objects.
- [ ] Movement: footstep sounds per terrain type
- [ ] Combat: sword clash, arrow fire, spell cast, creature death
- [ ] UI: button click, menu open/close, resource pickup ding
- [ ] Town: ambient town sounds, building construction
- [ ] Alerts: new week fanfare, new month fanfare, level up sound
- [ ] Monster encounter: roar/growl before combat

### 10.5 Music System
In three parts, see `docs/notes/2026-12-28-music.md`.
- [x] 10.5.1 Music that follows the game: a theme per terrain on the map, per faction in towns, combat themes in battle and AI themes in computer players' turns, with a fade between them. Stand-ins for the themes without a file (Conflux, dirt, snow, swamp, lava, subterranean, water)
- [x] 10.5.2 Music volume in the System Options: Off and 1 to 9, remembered in this browser together with whether music is on; On/Off only on iPhones and iPads
- [ ] 10.5.3 Fanfares: the end of a battle (won, lost, retreated, surrendered) and of the game, a new week; waits for the files
- [ ] Separate SFX volume control, with the sound effects (10.4)

### 10.6 Keyboard Shortcuts
A button lists its keys in `aria-keyshortcuts`; the screen on top takes the keys (`app/modules/keyboard-shortcuts.module.js`, see `docs/notes/2026-10-20-wait-defend-auto-combat.md`). A new shortcut is that attribute on its button.
- [x] Shortcut mechanism: a key presses the enabled button that lists it, on the top screen only
- [x] 10.6.1 The adventure map buttons' keys: `E` end turn, `H` next hero, `M` move hero, `C` cast spell, `A` Adventure options, `O` System options; a key that stops a walking hero does nothing else. See `docs/notes/2026-12-25-adventure-map-keys.md`
- [x] 10.6.2 Heroes and towns by key: `Z` sleep and `W` wake, `T` next town, `Enter` centres the map on the selected hero or town. See `docs/notes/2026-12-25-adventure-map-keys.md`, 10.6.2
- [x] 10.6.3 Adventure Options by key, straight from the map: `I` Scenario Information, `P` puzzle map, `D` dig; `I` in the Adventure Options window too, as `P` and `D` already are. See `docs/notes/2026-12-25-adventure-map-keys.md`, 10.6.3
- [ ] Keys that come with their features: `U` underground (7.21), `V` View World (4.8.8.5); `K` Kingdom Overview (2.6) and `S` save, `L` load, `R` restart (10.7) are built
- [ ] (Not in H3, optional extra) `G` Thieves' Guild from the map, as the HD mod has
- [x] `Arrow keys`: scroll map (camera input, not a button)
- [ ] `+`/`-`: zoom in/out
- [ ] `Escape`: close current modal/panel/view
- [ ] `Enter`: confirm dialog
- [ ] `S`: spellbook (in combat and adventure map)
- [x] `W`: wait (in combat)
- [x] `D` or `Space`: defend (in combat)
- [x] `A`: Auto combat
- [ ] `R`: retreat, `S`: surrender (in combat, with those actions)
- [ ] Number keys `1-7`: select creature stack in combat
- [ ] Shortcuts shown in tooltip on hover over buttons

### 10.7 Save/Load System
The browser keeps the current game after every step. This adds games saved under a name, in four parts. See `docs/notes/2026-12-25-save-and-load.md`.
- [x] 10.7.1 Saving and loading: Save Game and Load Game in System Options, each with a list of the saved games; a name, a question before overwriting one and before losing the current game; each save with its scenario, in-game date and when it was saved
- [x] 10.7.2 Autosave on each End Turn (with an Autosave On/Off toggle in System Options), and Load Game in the window a lost game ends with
- [x] 10.7.3a Deleting a save: a Delete button and Ctrl+Delete on the save and load screens, with a question first
- [x] 10.7.3b Reset turned into Restart Scenario, with a question first
- [x] 10.7.3c The keys `S`, `L` and `R`, from the map and in System Options
- [x] 10.7.4 Saves as files: the save and load screens let the player choose this browser or a file, to move a game to another device

### 10.8 Options
System Options has only music, autosave, saving and loading. Kept in this browser, as the music volume is. In four parts:
- [ ] 10.8.1 On the map, in three parts; see `docs/notes/2027-01-01-map-options.md`:
  - [x] 10.8.1a Hero Speed (four, the last without animation) and Map Scroll Speed (three)
  - [ ] 10.8.1b Enemy Speed (three, and not shown)
  - [ ] 10.8.1c Showing a hero's path before walking it (off walks at once), and the end-turn reminder (4.5.7) on or off
- [ ] 10.8.2 Quick Combat: a battle played by the computer for both sides, showing only its results
- [ ] 10.8.3 Combat Options, in battle: animation speed; what Auto combat plays for the player (creatures, spells, Catapult, Ballista, First Aid Tent); the hex grid, the range of the stack's movement and the cursor's shadow shown or not; what hovering a creature tells; the spell book's page turning (10.3)
- [ ] 10.8.4 Replay Opponent Turn, in Adventure Options: shows again what the player could see of the others' moves since their own last turn

---

## Future

Bigger features with no priority yet, kept here so they aren't forgotten. None is in the work order; each gets planned into a milestone when its time comes.

- **Internationalization**: every text the player sees (messages, names, descriptions) from a translation file, a language picked in the options; the game's data files keep ids, not texts
- **Replays**: watching a finished game again from its saved facts, since the game is already rebuilt from them
- **Offline and installable**: the site as a Progressive Web App, playable without a network once loaded
- **Pickups in the side panel**: bonus objects that show what they give in the side panel's "Resources found" box instead of a message, chosen in the object's data (`game/data/bonus-objects.json`), so moving an object there needs no code (the Campfire, if the game does it that way)
- **Online multiplayer**: other players' turns from another browser, after hot-seat (8.2), by sending the facts each turn makes

### 2D engine improvements after gameplay is complete

Start this work only after all planned game features are complete. Keep the existing DOM, CSS and SVG renderer and use native browser APIs without external runtime libraries or custom shaders.

- [ ] **Rendering performance** — Profile panning and hero movement on large maps. Measure off-screen work and eliminate unnecessary DOM updates where they slow play.
- [ ] **Animation** — Share timing and playback controls across idle animations, hero movement and combat sequences.
- [ ] **Assets** — Centralize image and sprite loading, preload what the next screen needs and reuse cached assets.
- [ ] **Scenarios** — Load and validate maps with different sizes, starting positions and rules from scenario data.
- [ ] **Map editor** — Paint terrain, place objects and heroes, then export a scenario and play it in the game.
- [ ] **Engine independence** — Run a second scenario with different game rules without editing `engine/`. Add a test that keeps both scenarios working.

---

## Future Refactorings

Code changes that make later parts easier but don't change what the player sees. They wait here until a part needs them; they are not in the work order yet.

### Messages Decided at the Screen
Some domain modules open messages themselves, so each has to ask whether the hero is the viewing player's before a computer hero sets one off. The dwellings module opens "join your army" and "not enough provisions", and checks the viewing player for the first since 8.4.4 (`app/heroes/modules/dwellings.module.js`). The town module opens "There is no room in the garrison". The same check is also made in `hero-levels.module.js` (the level-up popup), `interaction.module.js` (which arrivals open a window and which question a computer hero answers), `info-box.module.js` and, since 8.4.5, `battle.module.js` (an unseen battle: no screen, no results window, no recruit window after beating a dwelling's guards). The check stays a comparison with the viewing player, not human against computer, so it also works for hot-seat (8.2).
- [ ] Domain modules emit only facts, carrying the outcome a message needs (whether the creatures were free, which hero took them); no `ui.*` notices
- [ ] One view module turns those facts into messages, shown only when the hero or town is the viewing player's
- [ ] The checks in `hero-levels.module.js`, `interaction.module.js`, `info-box.module.js` and `battle.module.js` move there, so domain modules have no checks on whose hero it is

### Unseen Battles Without Special Cases
Since 8.4.5 a computer hero's battle against a monster or a dwelling's guards is fought in `app/heroes/modules/battle.module.js` with an `isUnseen()` check in six places: drawing the battle, walking a stack, whose turn it is, a stalemate, closing the results and the defender's `afterWin`. Each new rule in the battle module has to remember the unseen case. Worth doing before 8.4.6, when the player fights a battle during the computer's turn and a third kind of battle (the player's hero as defender) adds its own cases.
- [ ] The battle module is told how to run the battle when it starts: who plays each side (the player or the battle AI), whether it is shown (drawn, with step times and a results window) and what happens once it ends, so the rules no longer ask whose hero it is
- [ ] An unseen battle uses the same actions and facts as a shown one, with a runner that plays every turn at once and closes the results itself; the checks in `showBattle`, `walkThenShow`, `isPlayers`, `isOver` and `winBattle` go
- [ ] A reload during a computer player's turn still carries on with an unseen battle from its saved facts

---

## Recommended Work Order

Balancing game functionality + portfolio readiness.
Sprites and map authoring are intentionally late.

### Phase 1 - "Functional Game" (core loop)
1. Terrain types with CSS (1.1)
2. Cursor system (1.2)
3. HUD redesign (1.3)
4. Status bar on hover (2.5)
5. Right-click info panels (2.1)
6. Roads (7.2): finishes terrain movement costs (4.6)
7. Day/week/month cycle (3.1)
8. Mine ownership (3.3)
9. Resource income system (3.2)
10. Starting resources (3.5). The resource spending framework (3.4) waits for its first user (town buildings or recruitment)

### Phase 2 - "Heroes Have Depth"
11. Hero primary attributes (4.1)
12. Hero experience & leveling (4.2)
13. Hero army (4.3)
14. Movement points & terrain costs (4.6)
15. Monster encounters (count + categories) (5.2)
16. Entity data model expansion (2.2)

### Phase 3 - "Combat Works"
17. Creature database (5.1)
18. Combat grid & layout (5.3)
19. Combat turn order (5.4)
20. Combat movement (5.5)
21. Combat attacks (melee + ranged) (5.6)
22. Combat actions: wait, defend, retreat (5.7)
23. Combat AI, kept simple (5.7b)
24. Combat resolution (5.9)

### Phase 4 - "Towns & Economy"
25. Town view screen (2.3)
26. Town ownership & town list (2.3b)
27. Town buildings system (6.1)
28. Common buildings (6.2)
29. Creature dwellings in town (6.3)
30. Town garrison (6.4)
31. Info box (2.4b) and adventure map messages (2.4)

### Phase 5 - "Living World"
First: the game state store, steps 1 to 4 of `docs/notes/2026-10-25-game-state-store.md`. Fog of war and multiple heroes are built on it.

32. Fog of war (7.1)
33. Multiple heroes (4.5), in five parts: several heroes from the scenario, Next Hero, meeting, tavern, defeated hero
34. Hero secondary skills (4.7): the skills and starting skills, then choosing one on level-up; their effects come with the features they change
35. Creature dwellings on map (7.4), Castle only, in four parts: on the map and flagged, recruiting, guards, town growth
36. Resource-generating objects (7.5)
37. Permanent bonus objects (7.7), in five parts: free once-per-hero objects, choices (Arena, schools), Tree of Knowledge, Witch Hut, Library of Enlightenment
38. Morale and luck (4.9): worked out and shown, then used in battle
39. Stat-boosting objects (7.6)
40. Artifacts on map (7.8), in seven parts: on the map and worn, moving them on the hero screen, morale, luck and movement, guards, chests and a full backpack, between heroes, combination artifacts
41. Obstacles & decorations (7.3)

### Phase 6 - "Real Competition"
42. Hero magic and combat spells (4.8, 5.8), in eight parts: spell book and spell points, Mage Guild (in four parts: the guild's spells and screen, learning spells, Wisdom and magic schools on level-up, Scholar), casting in battle with single-target damage, spells that last, area damage, immunities and Resistance, control and special spells, adventure map spells
43. Player system (8.1), in nineteen parts: colours, enemy heroes in the way, their popup, capturing mines and dwellings, towns, garrisons, attacking heroes, their Resistance, artifacts, losing, surrender, the retreated hero in the tavern, heroes keeping who they were, heroes defending towns, taking turns and the new day, the town box, Visions, the Thieves' Guild, taverns and town boxes
44. AI basics (8.3)
45. AI decision making (8.4), in fourteen parts: mines and dwellings, exploration, town building, recruiting, fighting monsters, attacking the player's heroes, the defending hero's spells, retreat and surrender, attacking the player's towns, threat response, artifacts and map objects, weighing targets, exploring by what it reveals, saving up, weighing danger and skills
46. Victory conditions (8.5), in six parts: defeat all enemies, seven days without a town, the scenario's victory condition, its loss condition, the end in numbers, Scenario Info
47. Siege combat (5.10)
48. Town factions (6.5)
49. Smarter combat AI (5.7b), in seven parts: targets by worth, Wait and Defend, positioning, the computer hero's damage spells, its other spells, retreat, Mage Guild spells

### Phase 7 - "Polish & Reusability"
50. Engine public API (9.3)
51. Scenario format v2 (9.1)
52. Multiple scenarios + selector (9.2)
53. Keyboard shortcuts (10.6): the adventure map buttons' keys, then heroes and towns by key, then Adventure Options by key; the rest come with their features
54. Save/Load system (10.7), in six parts: saving and loading, autosave, deleting, Restart Scenario, the keys, saves as files
55. Sound effects (10.4)
56. Music per context (10.5), in three parts: music that follows the game, the volume control, fanfares
57. Entity sprites (10.1); the Grail buildings' pictures (7.11.3c) wait for the towns' visuals
58. Terrain sprites (10.2)
59. Animations (10.3)
60. Map portals (7.9), in four parts: monoliths, computer heroes through them, Space to visit again, monoliths in the computer's danger and defence; the Subterranean Gate comes with the underground level (82) and the Whirlpool with boats (61)
61. Water & boats (7.10)
61b. The Grail (7.11), in eleven parts: obelisks and the puzzle map, digging, finding the Grail, the Grail building, the Colossus and the Spirit Guardian, the other factions' bonuses (four parts), rumours, the computer
62. Hot-seat multiplayer (8.2)
63. Map editor (9.6)
64. Quieter event bus (9.4): no route events on hover
65. One fact per decision (9.5), in ten parts: building and recruiting in a town, the end of the day, and the other purchases and visits in eight
66. View World, with View Air and View Earth (4.8.8.5): the game's screen takes the adventure map's place and part of the sidebar, so it waits until the rest is done
67. Faster map drawing (9.7): tiles placed without a transform each, so a step doesn't make the browser go over every tile
68. Sleeping heroes (4.5.6): Sleep hero and Wake hero, Next Hero passing over sleeping heroes, moving one wakes it
69. Battle spells as data (9.8): one handler per spell effect, so a new spell is only its definition
69b. Faster battle drawing (9.9): the battle screen redraws only what changed after each step
69c. Clicking the other buildings on the town picture (6.3.5): a building with no screen of its own shows its description; see `docs/notes/2026-12-03-town-picture-building-clicks.md`

### Phase 8 - "Full Maps"
What most real maps use. The data-only objects come first, as they need little code.

70. Pickups (7.12) and signs (7.20)
71. Creature banks (7.13): the guards' battle and the treasure, then each bank as data
72. Hero specialties (4.4)
73. War machines and Tactics (5.11), in seven parts: on the hero, on the battlefield, the Ballista, the First Aid Tent, the Ammo Cart, the Blacksmith (6.2), Tactics
74. Trading and services (7.16): the Marketplace (6.2), then the Trading Post, then Hill Fort, University, Refugee Camp, Black Market, Sanctuary, Altar of Sacrifice
75. Quests (7.14): Keymaster's Tent and Border Guard, then Seer's Hut and Quest Guard, then the Quest Log
76. Prison (7.15)
77. Map garrisons (7.17), in thirteen small parts: fighting a neutral one, owners, taking an empty one, the popup, the minimap, leaving creatures, splitting stacks, creatures that stay, the Anti-Magic Garrison (two parts), the computer (three parts); and the Abandoned Mine (7.19), whose guards (7.19.2) need 7.17.6
78. Scouting objects (7.18)
79. Weekly events (7.23) and tavern rumours (6.2)
80. Map events (7.22), in six parts: one-time events, repeating events and events for some players, event tiles, guarded event tiles, computer heroes on guarded event tiles, town events
81. Kingdom Overview screen (2.6), in seven parts: the heroes, what their rows explain, their artifacts, the towns, mines and income, controlled locations, rearranging
82. Underground level (7.21), in six parts, with the Subterranean Gate (7.9)

### Phase 9 - "The Whole Original"
What the original game has and no phase above plans. Computer players and starting a game come first, as every game played needs them; then the content, by how often maps use it; then what is built on top of all of it.

83. Computer players' hiring and spending (8.4.9 to 8.4.11), and more of their spells on the map (8.4.14)
84. Starting a game (9.2, first named in 52), in eight parts, with difficulty (8.4.13)
85. Options (10.8), in four parts
86. Garrison heroes (6.4.1 to 6.4.4)
87. Neutral creatures (5.1.1 to 5.1.4) and their dwellings (7.4.5, 7.4.6)
88. The missing artifacts (7.8.8 to 7.8.16), in nine parts
89. The missing battle spells (5.8.1 to 5.8.9)
90. Scholar and Pyramid (7.25), the map's Freelancer's Guild and Tavern (7.16.11, 7.16.12)
91. Magical terrains (7.24), in five parts
92. The other victory conditions (8.5.7, 8.5.8), and the computer going after the goal (8.4.12)
93. Random objects (7.26), in four parts
94. Teams (8.6), in four parts
95. Hot-seat (8.2, first named in 62), in six parts
96. Random maps (9.11), in six parts, after faster map drawing for the largest maps (67)
97. Campaigns (9.10), in five parts

---

## Portfolio Extraction Points

The engine becomes portfolio-usable **after Phase 1-2** completion:
- Rich entity content display via extended data model
- Visually polished enough with CSS-based terrain and HUD
- Custom scenarios with portfolio-specific entities

The portfolio project would:
- Import core engine modules (map, entities, movement, camera, bus)
- Provide its own scenario JSON (companies as towns, projects as monsters, skills as resources, certs as artifacts)
- Add a guided tour module (scripted camera movement + entity highlights)
- Add a "casual mode" with simplified/infinite movement for non-gamers
- Custom CSS theme for personal branding
