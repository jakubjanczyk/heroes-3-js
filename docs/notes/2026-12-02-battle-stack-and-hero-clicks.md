# Clicking stacks and the hero in battle

The roadmap's 5.3 item "Clicking your own stack shows its creature's details and clicking the hero the hero's". The ? and helmet cursors already show over them (`2026-10-20-monster-stacks-double-wide-and-battle-cursors.md`), but a click does nothing yet.

## The rules, as checked

- **Own stack, left click.** Opens the creature window (4.3.3, `2026-12-01-creature-info-window.md`) with an OK button. It stays until OK, Enter or Escape, unlike the right-click window, which closes when you let go of the button. There's no Dismiss or Upgrade. Checked against the reference engine (the battle's "creature info" action opens the stack window as a full window, not a popup) and the existing note on battle cursors. Clicking the active stack does the same thing, because its own hexes show the ? cursor too.
- **Own hero, left click.** Opens the spell book, the same as the Cast Spell button, but only when the button would work: it's your turn, you aren't aiming a spell, and the hero can cast this round. Otherwise nothing happens. Source: the reference engine; decided with the user to follow it.
- **Either hero, right click, on the player's turn.** A popup shows while the button is held, on that hero's side of the battlefield: the portrait (the hero's initial for now), then three framed boxes: "Att:", "Def:", "Pwr:", "Know:" with their values (`core.genrltxt.380`-`383`); "Morale:" and "Luck:" with their pictures (`384`, `385`); "Spell Points" with current/maximum (`387`), which can be over the maximum. The texts were checked on the wiki's `GENRLTXT.TXT` and in the reference engine's battle hero panel, the layout on a screenshot the user shared. Decided with the user to follow the reference engine.
- While aiming a spell, a click keeps its spell meaning (4.8.3.4). Behind a dialog, nothing happens.

## Decided

- Nothing is saved; these windows only read the battle.
- The view module only: `app/heroes/modules/battle-view.module.js`, plus `index.html` for the hero popup.

## Left for later

- A primary skill changed in battle shown as "30(22)": nothing changes a hero's skills during a battle yet.
- The side panels beside the battlefield (both heroes' panels and one for the hovered or active stack) are the HD mod's and the reference engine's, not the original game's: a later optional part in 5.3 of the roadmap. A click still opens the big creature window.
- The enemy hero's popup shows the same numbers. Hiding them (the game shows less for an enemy without a Thieves' Guild) waits for 8.1.
- The spell and creature descriptions on a click inside the window (already listed in the creature window note).
