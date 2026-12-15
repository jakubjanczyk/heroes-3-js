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
- **Later**: Sylvia's sea movement with boats (7.10); Fortress's and Conflux's heroes bring theirs with their factions (6.5); the specialty box in the meeting window (it has no frame yet, `2026-10-25-heroes-meeting.md`); pictures for creature, skill and spell specialties (with 4.4.2–4.4.4, or 10.1); resource specialties already show their resource.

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
