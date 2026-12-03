# Adventure map buttons: status bar and right-click help (2026-12-03)

Roadmap 2.5, its last box: "hovering over HUD buttons shows what they do". The info box already does this ("Status Window", `2026-10-25-info-box-help.md`); this part gives the ten buttons under it the same.

## The rules, as checked

Checked against two copies of the game's help file (the original text file and the HD mod's English copy, which agree word for word), the wiki's copy of `Help.txt` (which has only the right-click column, and matches) and the reference engine's adventure map layout (which button reads which help line, and how a button shows it).

- Each button has a help line of two parts: the text the status bar shows while the mouse is over it, and the popup a right click shows.
- The status bar text is the button's name; the popup is that name as its title, over one line of text.
- A button the player can't use (greyed out) shows nothing in the status bar. The status bar empties when the mouse leaves the button.
- The Sleep hero and Wake hero buttons share one help line, "Sleep/Wake Hero", whichever is shown.
- Like the map's popup, the help popup opens while the right button is held and closes when it is let go. It shows in the middle of the map, as the info box's "Status Window" popup does.

| Button | Status bar | Popup text |
| --- | --- | --- |
| Kingdom overview | Kingdom Overview | Displays an overview of your Kingdom's towns and heroes |
| Underground | Surface/Underworld View | Switches the adventure map between map levels |
| Quest log | Quest Log | Displays a list of all current quests |
| Sleep hero / Wake hero | Sleep/Wake Hero | Sleeps the selected hero or wakes a sleeping hero.  Any sleeping heroes will be ignored by the Next Hero button. |
| Move hero | Move Hero | Moves the current hero along its selected path |
| Cast spell | Cast Spell | Cast a non-combat spell |
| Adventure options | Adventure Options | Allows you to dig for the Grail, view the current Grail Puzzle, World Map, or Scenario Briefing.  In multiplayer games you will also be allowed to view your opponents' last turn. |
| System options | System Options | Allows you to view and change the current game options |
| Next hero | Next Hero | Selects the next hero with remaining movement points.  Any sleeping heroes will be ignored. |
| End turn | End Turn | Ends the current turn |

The texts keep the game's two spaces between sentences in the data; the page shows them as one.

## What we decide

- The texts sit by the buttons' ids in `app/heroes/presentation/adventure-button-help.js`, as the "Status Window" text sits in the info box module: they are the screen's own texts, not game data, and the status bar and the popup read the same entry.
- One module (`adventure-button-help.module.js`) listens to pointer events on the button group: the browser still sends pointer events, though not mouse events, to a greyed-out button.
- The right-click popup shows on every button, greyed-out ones included: they are greyed out because the feature isn't built yet, and the popup says what it will do. Only the status bar follows the game's rule for greyed-out buttons.
- The browser's own tooltips (`title`, "Kingdom overview (not available yet)") go: the status bar now does their job, and the game has none. The `aria-label`s stay.
- Phones: a finger held on a button opens the popup, as on the map (`2026-10-18-info-popup.md`); there is no hover, so no status bar text.

## Refactor first

`app/heroes/presentation/info-box-help-popup.js` drew the "Status Window" popup with its title and text built in. It is now `help-popup.js` and takes the title and text, so the buttons' popups use it too.

## Left for later

- The hero list and town list: hovering a hero or town names it in the status bar in the reference engine (which adds the movement points left, its own addition). The game's help file has a right-click text for the portraits ("Click once to select this hero ..."), but a right click on a hero or town in the list shows its box instead. Not checked against a second source; left out.
- The resource bar and the date: the help file has "Amount of gold in your treasury", "Your total available wood", ... and "{Date} Current Month, Week, and Day". Left with the income items of 3.2.
- The minimap ("This is a zoomed out view of the world. ...") is the World Map's text in the help file, not the minimap's; left out.
- The battle screen's and town screen's buttons have help lines of their own; each screen's part takes them.
