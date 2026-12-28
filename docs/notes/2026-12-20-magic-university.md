# The Magic University (6.5.26b) and the University window

Conflux's Magic University teaches a hero in the town Basic Air, Fire, Earth or Water Magic for 2000 gold each. Its window is the one the map's University (7.16) will open later with four rolled skills, so this part builds that window and the rule, and 7.16's University then only adds the map object and its roll.

## The rules, as checked

Checked against the wiki's raw page source (Magic University, University, `Translation_Data/GENRLTXT.TXT`, `Translation_Data/BldgSpec.txt`) and the reference engine's university window, hero skill rules and town building clicks.

- Building: 10 wood, 10 ore, 5000 gold, needs Mage Guild 1 (already in 6.5.26a's table). Description (BldgSpec): "At the Magic University, you can pay to learn any, or all, of the four schools of magic."
- Price: 2000 gold per skill (the wiki's "2000 gold and 5 resources" is the fan expansion's; the game's is 2000 gold). The skill is learned at Basic.
- Skills offered: Air Magic, Fire Magic, Earth Magic, Water Magic, always in that order (wiki's list order; the engine shows the market's list, which for the town building is these four).
- Which hero: the hero in the town (the engine takes the visiting hero, else the garrison hero; we have one hero per town tile, `heroIdAt`). With no hero, clicking the building does nothing, as in the engine.
- A skill can be learned when the hero doesn't have it, has fewer than 8 skills (`MAX_SECONDARY_SKILLS`) and their class's weight for it is not 0 (`hero-classes.json`: Ranger and Beastmaster can't learn Fire Magic, Overlord and Barbarian can't learn Water Magic).
- Each skill is drawn in one of three bands: gold (the hero has it), green (can learn), red (can't). Its name above, "Basic" below.
- Window title "University" (GENRLTXT 602) in the map version; the town version shows the building's picture with the same text. Clerk's speech (603): "Your hero's footsteps echo through the quiet halls of this ancient university.  A clerk informs you that while here, your hero may receive instruction on the following subjects." OK closes it.
- Clicking a green skill opens the confirm window: the skill's picture, name, "Basic", a gold icon with 2000, speech (608) "With a subtle smile and a raised eyebrow, the clerk informs you, "Tuition for learning Basic Fire Magic is 2000 gold."", Purchase ("Purchase Basic Fire Magic", 609, as its status text) and Cancel. Purchase is disabled when the kingdom has under 2000 gold. Buying spends the gold, teaches the skill, closes the confirm window, and the University window redraws with that skill gold.
- Texts 604 "Your hero already knows this skill.", 605 "Your hero cannot learn this skill.", 606 "Your hero cannot learn any more skills." exist for the University; the engine shows nothing on clicking a gold or red skill. Where the game shows them is unconfirmed; we show them as the window's status text when hovering a known or not-learnable skill, and "Purchase Basic X" over a learnable one.
- Learning a magic school here gives no spells and no experience; it is the same `fact.hero.secondarySkill.learned` as a level-up, so the hero screen, info box and everything reading skills follow.

## Decisions

- One window module pair, `university.module.js` (domain) and `university-view.module.js` (view), opened by `command.university.open.requested { entityId: townId }` and buying with `command.university.learn.requested { entityId, heroId, skill }`. The map University later sends the same commands with its object id and its own four skills.
- The rule in a new `game/heroes/university.js`: `universitySkillStates({ hero, heroClass, skills })` → gold/green/red per skill, and the cost constant. Kept out of `game/heroes/secondary-skills.js`, which 4.4.3 (open PR #354) is changing.
- Buying emits `fact.resources.spent` and `fact.hero.secondarySkill.learned` (`{ heroId, skill, level: 'BASIC' }`), as Hill Fort and the bonus objects do; no new saved fact.
- The building in `towns.json`: `MAGIC_UNIVERSITY` with `"university": ["AIR_MAGIC","FIRE_MAGIC","EARTH_MAGIC","WATER_MAGIC"]`, its picture place (104,170, z 6), and a Hall slot (the third row, before the Garden of Life). `game/heroes/town-picture.js` `openedBy` gets `building.university` → `{ opens: 'university' }`.
- The window's title is the building's name in the town ("Magic University"); the map's University will use "University".
- Right-click on a skill in the window shows the skill's Basic description (as the hero screen's skill popups do).

## Left for later

- The map's University object and its four rolled skills (7.16 University).
- The computer buying schools (8.4).
- The building's art (6.5.26c).

## For the build

- Town picture click: `game/heroes/town-picture.js:52` (`openedBy`), `app/heroes/modules/town-screen-view.module.js:239` (`renderBuilding`, `data-town-action`). A view module catches its own `data-town-action` click, like `skeleton-transformer-view.module.js:113`.
- Hero in the town and gold: `mage-guild.module.js:147` (`heroInTown`), `:157` (`goldOf`); spending and facts: `hill-fort.module.js:117`.
- Window markup: a `<template>` in `index.html` like `hill-fort-template` (`index.html:698`); skill pictures from `app/heroes/presentation/secondary-skill-icon.js`.
- Register both modules in `app/heroes/content.js` (next to Hill Fort, `:25`, `:99`, `:135`); events in `app/events.js` (next to `:94`, `:290`).
- Tests: new `tests/behavior/behavior.town-magic-university.test.js`, built with `aTownDefinition()` (`tests/behavior/builders.js:113`) holding a building with `university` and an `aHero()` of a chosen class, as `behavior.town-skeleton-transformer.test.js` does; helpers (`getUniversity`, `readUniversitySkills`, ...) in `tests/behavior/town-screen.utils.js`.
