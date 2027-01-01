# Computer players hire heroes (2027-01-01)

Roadmap 8.4.9, work order 83. Today a computer player that loses its heroes never gets another: its towns build, and nobody gathers, recruits or fights. Builds on the Tavern (`2026-10-25-tavern.md`), hiring as one fact (`2026-12-30-one-fact-per-decision.md`) and the computer's turn (`2026-11-15-ai-decision-making.md`).

## Parts

Each a PR of its own:

- **8.4.9a Hiring**: a hero when it has none, and up to three while there is enough to gather. Built.
- **8.4.9b Hiring to defend**: a hero for a town an enemy hero could take, when the hero and the garrison together would hold it, and which town to hire in.

## The rules, as checked

| Rule | Sources |
| --- | --- |
| A hero costs 2500 gold, in a town with a Tavern and nobody at its entrance | built (4.5.4); the wiki's Tavern page (raw) for the price; an open-source engine's server for all three |
| On Normal a computer player has at most 3 heroes; 4 on Hard, 5 on Expert, 6 on Impossible | the wiki's Difficulty level page (raw), and the engine's AI settings, whose comments give the same numbers as the original game's |
| On Easy: the engine's comment says 3, the wiki gives no limit for one player | they don't match; for difficulty (8.4.13) |
| On Normal a computer player hires nobody while 12 or more heroes are on the map, other players' included; 9 on Easy, 15 on Hard, 18 on Expert, 21 on Impossible | the wiki only |
| It doesn't hire in Taverns on the map | the wiki only; they aren't built yet (7.16.12) |
| With no hero it hires whenever it can | the engine's AI only |
| With heroes, it hires when the things to gather near its towns are more than five for each hero it has | the engine's AI only. Its other reasons: a hero whose army is worth more than 1250 gold, more than 10000 gold and a Capitol, more than 30000 gold |
| A town without a Tavern builds it before anything else | the engine's AI only, in its first days |
| A hero one player's Tavern offers isn't drawn for another player's | the engine only; the wiki's Tavern page doesn't say |

The engine's AI isn't the original game's, which nobody has documented beyond the wiki's list. The game is always on Normal until 9.2.4, so 3 is a constant until 8.4.13, which also brings the limit for the whole map.

## Decisions

Agreed on 2027-01-01. Rules a player would hardly notice are left for later.

- **With no hero**: once one of its towns has a Tavern, building leaves 2500 gold alone, so the player can hire as soon as it has them. Without a Tavern its towns build as today, which already puts one up on the way to the Town Hall.
- **With one or two heroes**: it hires another when there are more than five things to gather for each hero it has, with gold beyond what it keeps for a building. Three heroes is the limit.
- **Things to gather**: the resource piles, treasure chests and artifacts its owner has explored and nobody has taken. Whether a hero can get to them isn't asked: at worst it has three heroes early.
- **When**: once a turn, after its towns have built and before its heroes move, so recruits and boats don't spend the gold first. One hero a day. It plays the same day, as the player's can.
- **Which town**: the first in its town list with a Tavern and nobody at its entrance.
- **Which of the two heroes**: the one with the stronger army, as a hero who takes a hired one's place brings a single creature. Ties: the left one.
- **Each hero in one Tavern only**: a hero offered to one player isn't drawn for another. Without it, the player could hire a hero a computer player already has, as the offers are kept all week.
- **What the player sees**: no window or message, and the hourglass stays. The hero stands at the town, if the player has explored it, and walks off.

## Left for later

- With 8.4.9b: choosing the town by what is near it, and not hiring where an enemy hero can attack next turn.
- With 8.4.13: nobody new while 12 heroes are on the map (the wiki only), the limits by difficulty, and an Explorer hiring more. The first must not stop a player with no hero, or it could never come back.
- Meeting its other heroes and handing over creatures (8.4.10).
- A second try after the heroes have moved, when one has left the town's entrance: until then it hires the next day.
- Counting only what can be walked to, and the weekly resource generators; weighing a hero's experience; hiring because gold is plentiful; dismissing a weak hero to hire a better one.

## Refactor first

In its own commit at the start of the PR: `open()` in `app/heroes/modules/tavern.module.js:163` both rolls the week's heroes and shows the window, and a hire is only heard for the open window's town (line 290). Take the rolling out into a function of its own, and let `hire()` rely on its own checks (the owner's turn, a Tavern, the price, the room), which it already makes. `behavior.town-tavern.test.js` covers it.

## The build

- **`game/heroes/computer-hiring.js`** (new, pure): the limit, whether to hire, the town and the slot. Reuses `getArmyStrength` (`monster-stacks.js`) and `leftOver` / `canAfford` (`treasury.js`). No price in the data (`definitions.tavern`) means no hiring.
- **`app/heroes/modules/computer-players.module.js`**: `playIfComputersTurn` (396) hires after `buildInTowns` (360) and adds the new hero to `turn.heroIds`. `buildInTowns` starts with 2500 gold kept when the player has a Tavern and no hero.
- **Events**: a new `command.tavern.offer.requested { entityId }` rolls the week's heroes if they aren't yet and shows nothing (`app/heroes/events.js:77`); the tavern module answers it with today's `fact.tavern.heroesOffered`. Then `command.tavern.hire.requested { entityId, slot }`, as the player's. No new saved fact, so old saves load as before.
- **`app/heroes/modules/tavern.module.js`**: `offerHeroes` (84) also leaves out the names in the other players' offers (`state.tavern`).
- **`app/heroes/modules/hero-panel.module.js:300`**: selects the hired hero for whoever hired it; only the viewing player's hire should. 9.5.3e may touch this file further down (the spell points' list of facts), so rebase on it if it is merged first.
- Already right with a computer's hire: the map, flags and minimap draw any player's hero, the Mage Guild teaches without a window, and `fact.hero.hired` names the player for the cost, the offer and the selection.
- A reload carries on the turn from the saved facts: the hired hero is one of the player's heroes, and the gold is spent. The hiring is decided again, though, so with enough left to gather, gold for it and the first hero gone from the entrance, a reload can bring the next day's hero a day early; accepted, as it stays within the limits and is paid for.

## Tests

`tests/behavior/behavior.computer-hiring.test.js` (new) and `behavior.town-tavern.test.js`, with the scenarios below.

Helpers: `computer-towns.utils.js` has the definitions whose buildings cost more than a computer player has, and ends the player's turn. `readKnightsForHire` (`app.utils.js:34`) gives six heroes without armies of their own; `appConfig.random` fixes the rolls, as `behavior.town-tavern.test.js` does. A hero is read on the map with `expectHeroAt` and the popup with `holdRightButtonOn`.

Existing tests whose computer player has a town, no hero and the Tavern's price in the definitions hires. A test that isn't about hiring leaves `tavern` out of its definitions, as `behavior.computer-towns.test.js` and the scores in `behavior.victory.test.js` do.

### Scenarios

`tests/behavior/behavior.computer-hiring.test.js` (new)

- given blue has no hero when its turn comes then it hires one who takes the pile beside the town the same day
- given blue has no hero and too little gold when its turns pass then it puts off a building and hires once it has the price
- given two heroes for hire when blue hires then it takes the one with the stronger army
- given more than five things to gather for its one hero when blue's turn comes then it hires a second
- given `<limit>` when blue's turn comes then it hires nobody: five things to gather for its one hero; three heroes and plenty to gather
- given the page reloads during blue's turn after it hired then blue has only the one new hero

`tests/behavior/behavior.town-tavern.test.js`, "heroes for hire"

- given the heroes blue's Tavern offers this week when the player opens theirs then it offers others

That a hire is paid once after a reload is already tested there ("the hired hero is still there with their army, and the gold stays spent"): a computer's hire is the same fact.

Without a test of their own: gold kept for a building isn't spent on a hero, and no window opens.

**Recording**: on a small map made for it, a blue town in the player's sight where a hero appears and walks to a pile.

## 8.4.9b Hiring to defend, and where to hire

Agreed on 2027-01-01. Today a computer player whose town an enemy hero can take, with none of its own heroes near enough, leaves the town to them even with gold for a hero and creatures for hire. And it hires in the first free town of its list, even where the new hero has to flee at once.

### The rules, as checked

| Rule | Sources |
| --- | --- |
| At most 3 heroes on Normal, so nobody is hired to defend beyond that | the wiki's Difficulty level page (raw), read again for this part, and the engine's AI settings |
| A computer player hires a hero to defend a town an enemy hero can reach by the next turn, in that town's own Tavern, when the hero would hold it and its defenders don't, and the hero stays in the town | the engine's AI only |
| Being strong enough to hold: above the enemy's strength by a tenth | the engine's AI settings; the same margin as 8.4.7 |
| The hire comes before its other spending, from all its gold | the engine's AI only |
| A hero who would hold a threatened town is hired before a better one elsewhere | the engine's AI only |

The wiki says nothing of when the original's computer players hire to defend, only that a Builder "will act more in defense". The engine's AI isn't the original's.

Where we differ from the engine:

- It compares the hired hero's own army with the enemy. We count what really defends: the hero's army, the garrison beside it, the creatures the hero can recruit there that day, and the walls, as 8.4.7 does for a hero who goes back.
- It ignores an enemy hero worth less than 1250 (half a hero's price) who comes only next turn. We don't: such a hero still takes an empty town.
- At the limit it dismisses a weak hero to hire a stronger one. Left for later.

### Decisions

- **When to defend**: once the player's heroes have moved, before its turn ends. By then a hero who could go back has done so, or the enemy has been beaten. A town counts when an enemy hero on an explored tile can take it next turn (the danger of 8.4.7), nobody stands at its entrance, it has a Tavern and its garrison with the walls wouldn't hold.
- **Who**: of the two heroes for hire, the one with whom the town is strongest, if the town then holds by the margin. If neither would, nobody is hired.
- **The gold**: all the player has, also what it was saving for a building, for the price and then the recruits.
- **After the hire**: the hero plays its turn as any other: it recruits, finds the town threatened and stays (`defendTown`). Next day it stays as long as the threat does.
- **Where to hire otherwise** (no hero left, or enough to gather): first a threatened town the hero would hold; then a town no enemy hero can reach next turn, the one with the most things to gather nearer to it than to the player's other towns; then any other. Ties: the first in the list. A player with no hero still hires in a threatened town when it has no other: the hero can walk away from it.
- "Nearer" is counted in tiles as the crow flies, not by the route, as the engine has its own map of this and a wrong guess costs little.

### Left for later

- Dismissing a weak hero to hire a stronger one; counting the town's own growth on the next day.
- The limits by difficulty and for the whole map (8.4.13); casting Town Portal to get back to a town (8.4.14); passing creatures to the hired hero (8.4.10).

### Refactor first

Its own commit at the start of the PR, covered by `behavior.town-tavern.test.js`, `behavior.hero-in-tavern.test.js` and `behavior.computer-threats.test.js`:

- `heroAsHired` and `refilledSpellPoints` (`app/heroes/modules/tavern.module.js:124` and `:136`) move to a pure function in `game/heroes/`, so the computer weighs a hero for hire as the hero will be: a returning one with the level, skills and artifacts they left with.
- `garrisonStrength` (`game/heroes/computer-heroes.js:278`, private) moves beside `strengthInTown` (`game/heroes/computer-weighing.js:67`), so going back and hiring ask the same question.

### The build

- **`game/heroes/computer-threats.js`**: `threatenedTownIds` keeps only which towns are in danger; a version that gives each town's danger (the strongest enemy's strength) is needed, and the first can be built on it.
- **`game/heroes/computer-hiring.js`**: `decideTownToHireIn` (38) and `strongestHeroSlot` (56) become one decision giving `{ townId, slot }`, for a defence and for the other hires. `strengthInTown` takes the hired hero, with the town's garrison after `decideTownRecruits` (`computer-recruiting.js:24`) for what is left of the gold after the price. `MAX_HEROES` and the rule on gathering stay.
- **`app/heroes/modules/computer-players.module.js`**: `playNextMove` (304) tries a defence after its loop, before `APP_COMMAND_END_TURN_REQUESTED`; after a hire it puts the new hero in `turn.heroIds`, empties `turn.kept` and goes on playing. `hireHero` (409) asks for the week's heroes first (`APP_COMMAND_TAVERN_OFFER_REQUESTED`), then decides the town and the hero together. The danger is worked out again only when the player has the price, fewer than three heroes and a free town with a Tavern.
- **Events**: none new, and no new saved fact. A reload decides again from the saved state; a hired defender stands at the entrance, so the town isn't tried twice.
- The map, flags, minimap and attacks on a town with a hero in it need no change.

### Tests

`tests/behavior/behavior.computer-hiring.test.js`, in two new `describe` groups. Helpers: `aHiringScenario`, `blueHeroes` and `piles` there; the enemy's reach and the `WEAKLING` army (60 each) as in `behavior.computer-threats.test.js:20-70`, moved to a shared file if both need them; a hero for hire gets their army with `startingArmy`, as the test with two heroes for hire does. `expectHeroAt` with the id `hired-hero-N` shows who stands in the town. The scenarios of `behavior.computer-threats.test.js` have no Tavern built, so nobody is hired in them.

Defending a town

- given a red hero who could take blue's town and a blue hero too far away to defend it when blue's turn comes then it hires a hero who stays in the town
- given a hero for hire who holds the town only with `<help>` when blue's turn comes then it hires them: the garrison; the creatures it can recruit there
- given `<reason>` when blue's turn comes then it hires nobody to defend its town: no hero for hire would hold it; its own hero gets back in time; it has three heroes
- given blue is saving its gold for a building when a red hero threatens its town then it spends it on a defender

Choosing the town

- given a town a red hero could take and one out of reach when blue has no hero then it hires in the one out of reach
- given two towns out of reach when blue hires then the hero comes to the one with more to gather nearby

Already covered: a hero in a threatened town stays and one who can get back does (`behavior.computer-threats.test.js`, "defending towns"); the player fighting a hero in a town (`behavior.computer-town-attacks.test.js`).

**Recording**: on a small map made for it, the player's hero ends the day near a blue town, and a hero appears in its entrance and stays.
