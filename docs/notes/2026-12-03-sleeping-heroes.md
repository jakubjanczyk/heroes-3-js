# Sleeping heroes and the end-turn reminder (2026-12-03)

Roadmap 4.5.6 Sleeping heroes and 4.5.7 The end-turn reminder. The HUD's Sleep hero button has been shown disabled since 1.3.

## The game's rules

Checked against the wiki's copies of the game's help texts (`HELP.TXT`) and messages (`GENRLTXT.TXT`), the game's manual (as quoted in a web search) and the reference engine's adventure map (its shortcuts, its player's local state and its adventure map's button layout).

- **One button, Sleep and Wake.** The help text: "{Sleep/Wake Hero}  Sleeps the selected hero or wakes a sleeping hero.  Any sleeping heroes will be ignored by the Next Hero button." The manual says the same: a hero is woken by selecting it (on the map or in the hero list) and clicking the button. The reference engine shows the button with a sleeping picture over an awake hero and an awake picture over a sleeping one, in the same place.
- **Next Hero** passes sleeping heroes: "{Next Hero}  Selects the next hero with remaining movement points.  Any sleeping heroes will be ignored." (help text; the manual says "the next awake hero with any movement points").
- **Putting a hero to sleep selects the next hero** in the reference engine (it calls Next Hero straight after). The manual and help texts don't say.
- **Moving a sleeping hero wakes it** in the reference engine (a walk started on a sleeping hero wakes it first). The manual and help texts don't say, and the web search found nothing either way.
- **A new day** selects the first awake hero in the reference engine; today we select the first hero.
- **Saved**: the reference engine saves which heroes sleep with the game, and they stay asleep over new days until woken.
- **The hero list**: the reference engine's hero list draws nothing for a sleeping hero. The manual and help texts don't mention a mark. Unconfirmed.
- **Keys**: keyboard guides give Z to sleep the hero and W to wake it. Keys for the adventure map buttons are 10.6, so they're left for then.
- **The end-turn reminder**: "One or more heroes may still move, are you sure you want to end your turn?" (`core.genrltxt.55`), a yes/no question. The help text of the Adventure Options' "Show Hero Reminder" box: "When a player has any heroes with movement points remaining, they will asked to confirm an End Turn order." The reference engine asks when an awake hero has movement points left and either has no planned route or can take the route's next step today; a sleeping hero, or one whose next step must wait for tomorrow, doesn't count. The box is on by default there. The Adventure Options window doesn't exist yet, so the reminder is always on.
- **The town list's mark**: the reference engine draws a town in the town list with one of four pictures, by whether it has a Fort and whether it has built today. We have no town pictures yet (the list shows each town's initial), so the mark is our own.

## Plan for 4.5.6

- The Sleep hero button is enabled while one of the player's heroes is selected. On an awake hero it reads "Sleep hero" and puts them to sleep; on a sleeping one it reads "Wake hero" and wakes them. With a town selected it is disabled.
- Putting a hero to sleep selects the next awake hero with movement points left, as Next Hero would; with none, the sleeping hero stays selected.
- Next Hero passes over sleeping heroes and is disabled when only sleeping heroes have movement points left.
- A sleeping hero that starts walking wakes up first. Planning a route alone doesn't wake them.
- A new day selects the first awake hero; with every hero asleep, the first hero.
- The hero list marks a sleeping hero with our own mark (agreed; neither the game's texts nor the reference engine show one): the portrait dimmed with a small "z" in its corner, and its tooltip "<name>, asleep".
- Saved as facts (`fact.hero.slept`, `fact.hero.woke`), so a reload keeps them asleep; a new day doesn't wake them.

## Plan for 4.5.7

Checked again on 2026-12-03: the text against the wiki's `GENRLTXT.TXT` (row 55) and the rule against the game's help text and the reference engine's End turn shortcut. The help text says "any heroes with movement points remaining"; the reference engine also leaves out a hero whose route's next step has to wait for tomorrow. We go by movement points alone (agreed): the route doesn't matter.

- Clicking End turn while an awake hero of the player's has movement points left asks "One or more heroes may still move, are you sure you want to end your turn?" with Yes and No (the yes/no notice the Dismiss question uses). Yes ends the turn, No closes the question and nothing changes: the routes, the selected hero and the movement points stay.
- A sleeping hero, or one with no movement points left, doesn't count.
- Only the player's own End turn asks; the computer players' turns end as now.
- The reminder comes after the checks End turn already makes (a hero still walking, the game over).
- Tests: the behavior helper that ends a turn answers Yes when asked, so the tests that end a day with heroes still able to move stay as they are; the reminder's own tests click the button alone.

## Left for later

- The Z and W keys (10.6).
- The Adventure Options' "Show Hero Reminder" box (with the Adventure Options window).
- The town list's mark for a town that built today (2.3b): a later part (agreed).
