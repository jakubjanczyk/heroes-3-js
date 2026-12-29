# Ideas for improving the browser (2026-12-29)

Four changes to CSS, Chromium and V8 that would make a game like this one easier or faster to draw and run, written down so we can propose them to the Chrome team later. Nothing here is planned work, and nothing has been sent to anyone.

**None of this is measured.** The performance ideas come from how the engines are understood to work, not from recordings of our game. The CSS syntax below is made up to show the idea.

| Idea | Where it would go | State of the discussion on 2026-12-29 |
| --- | --- | --- |
| 1. Noise as a CSS image | CSS Working Group | An issue from 2017, still open, no decision shown |
| 2. Sprite sheets in CSS | CSS Working Group | No current proposal found in a quick search |
| 3. Draw a complex CSS picture once, then reuse it | Chromium bug tracker | Not searched |
| 4. Let workers share objects without copying | JavaScript's committee (TC39), V8 | Shared structs proposal, stage 2 |

Of the CSS ideas, noise comes first. Of the engine ideas, reusing drawn pictures comes first: it could speed up existing sites without anyone changing their code.

## CSS

### 1. Noise as a CSS image

**Problem**: gradients are perfectly smooth, so grass, stone, parchment and water look like plastic unless dozens of them are stacked or a picture is loaded.

**Idea**: a function that draws a natural texture, used like a gradient:

```css
background: noise(fractal, scale 40px, seed 7, #3a5a2a, #6b8f3f);
```

- One line gives a texture with no download. The same seed always gives the same pattern, and animating it could make water or fog.
- It suits our CSS-drawn towns and terrain, and ordinary sites want grain too, which makes it easier to argue for.
- Today's workaround is an SVG filter (`feTurbulence`), which is awkward to use and may be slow at large sizes.

**Already proposed**: [w3c/csswg-drafts#1273](https://github.com/w3c/csswg-drafts/issues/1273), opened in April 2017, suggests `turbulence()` and `fractal-noise()` with an optional seed. The last comment we saw is from July 2023. Revive that issue rather than open a new one.

**What would help it**: a working demo and speed numbers against the SVG filter.

### 2. Sprite sheets in CSS

**Problem**: showing one frame of a sprite sheet means calculating background positions and sizes by hand, and again for every sheet with another layout.

**Idea**: name the sheet's layout and pick a frame, then animate the frame number:

```css
background: sprite(units.png, 8 columns, frame 3);
```

- We would use it for the animated entities of roadmap 10.1.

**What exists**:

- The `steps()` timing function already plays a sheet by jumping between background positions. It was [welcomed for sprites in 2010](https://lists.w3.org/Archives/Public/www-style/2010Aug/0479.html), so "`steps()` is enough" is the objection to expect. The answer is that it still leaves the positions to the author.
- The [CSS Image Animation draft](https://drafts.csswg.org/css-image-animation-1/) only covers playing and pausing animated images (GIF, PNG, WebP), not sheets or choosing a frame.

### Left out: mesh gradients

Colours blending across a grid of points are the obvious next step for gradients, but they already have an active discussion ([w3c/csswg-drafts#7648](https://github.com/w3c/csswg-drafts/issues/7648), last comment seen from September 2026) and are hard to write by hand.

## Engine performance

### 3. Chromium: draw a complex CSS picture once, then reuse it

**Problem**: if 50 trees share the same stack of gradients and shadows, Chromium may draw that stack 50 times, and again when something nearby changes or the page zooms. Google's article on [CSS paint times](https://web.dev/articles/css-paint-times) shows that some combinations of styles cost more to paint than their parts. It is from 2013 and says its numbers will date, so it supports the idea but not any figure for today.

**Idea**: spot identical results and keep one finished copy on the graphics card, as is done with decoded image files.

**Hard part**: deciding what is worth keeping. The copies use memory, which is tight on phones.

**Check first**: how much of this Chromium already does, and whether a bug for it exists.

**What would help it**: a small test page, a performance recording and a bug report. One of our CSS towns could be the test page, and measuring it would also show what to speed up in our own game.

### 4. V8: let background workers share objects without copying

**Problem**: ordinary objects sent to a worker are copied. A computer player thinking on four cores would need four copies of the whole game. (`SharedArrayBuffer` avoids the copy, but only holds raw numbers.) Our game has no workers today, so this would matter only if the computer players moved into some.

**Idea**: every worker reads the same game state.

**Already proposed**: [shared structs](https://github.com/tc39/proposal-structs), at stage 2 of JavaScript's process: agreed in principle, not final. These are a new kind of object with fixed fields that can't point to ordinary objects, so our state would have to be rebuilt from them.

**What would help it**: before and after numbers from a real game, more than a new proposal.

## Where to propose

- New CSS is agreed in the [CSS Working Group's GitHub](https://github.com/w3c/csswg-drafts/issues), where Chrome's engineers take part.
- Chromium speed-ups go to the [Chromium bug tracker](https://issues.chromium.org/), with the evidence listed above.
- Check each discussion again before posting: the states above are from 2026-12-29.
