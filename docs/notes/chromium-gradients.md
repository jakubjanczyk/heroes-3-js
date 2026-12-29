# Profiling CSS gradients in Chromium

The [Castle renderer](2026-12-13-castle-renderer.md) gives us a large, repeatable CSS workload. The first Chromium experiment worth trying is a small change to how Blink parses colour stops. The measurements below establish a baseline. No patched browser has been measured.

## What the game sends to Chromium

At game revision `98d827b`, the [worker](../../app/heroes/gradients/castle-gradients.js) expands a 588,364-byte Castle pack into daylight CSS. The [loader](../../app/heroes/gradients/castle.js) installs the result once per document as a linked stylesheet backed by a Blob.

| Scope | CSS bytes | Linear gradients | Hex colour stops |
| --- | ---: | ---: | ---: |
| Whole Castle sheet, including building variants and card tiles | 6,733,119 | 7,752 | 508,146 |
| Valley background declaration value alone | 1,266,596 | 412 | 89,643 |

These are counts in the generated text. Only some rules apply in a given town. Reopening a town can reuse the sheet, so measure first load and repaint separately.

## Baseline on stock Chromium

The two cases used the same 412 valley rows. The control kept only the first and last stop of each row. This changes the picture and reduces the input to 824 stops. It helps isolate the cost of long lists, but the timing difference cannot predict the benefit of any browser patch.

| Median elapsed time | Full valley | Two stops per row |
| --- | ---: | ---: |
| Assign `style.background` on a detached element | 35.2 ms | 0.8 ms |
| Assign `style.backgroundImage` without layer positions | 33.9 ms | 0.5 ms |
| Attach a linked sheet, wait for load and read the first matching element's width | 81.7 ms | 9.0 ms |

These were separate experiments in headless Chromium 156.0.8078.79 on one Linux machine. Each used five warm-up rounds and 15 measured rounds, rotating the order of the cases. The linked-sheet test included scheduling, style resolution and layout. None of the timers included WebAssembly generation or waited for a painted frame. Do not add these times together or use them as a frame budget.

### Repeating the measurement

1. Run the Castle worker with `{ name: 'castle', season: 0 }`. Read the returned Blob as text. Count `linear-gradient(` and hex colours across the sheet, then extract the `background` value of the rule beginning with `.castle-landscape::before`.
2. Split the value at commas immediately preceding `linear-gradient(`. For the control keep the direction, first and last colour stops, and the layer position after each closing parenthesis. Build both strings outside the timer.
3. For each assignment create a fresh detached div and time just the setter with `performance.now()`. For `backgroundImage`, strip the layer positions from both inputs first.
4. For the linked test put the background in a single rule with a fresh class name, a 765 × 412 px box, `background-size: 100% 2px` and `background-repeat: no-repeat`. Start timing when appending the Blob link. After its load event, append a matching div and read `offsetWidth`. Verify 765, then remove the link and div and revoke the URL.

## First patch to investigate

Blink's [ConsumeGradientColorStops](https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/css/properties/css_parsing_utils.cc#L2798-L2850) accepts a second position on a colour stop, as in `red 10px 20px`. After parsing the first position, it calls the position parser again. A comma or the end of the function already rules out a second position.

The valley contains **68,560** hex colours with one pixel position immediately followed by a comma or closing parenthesis. That is a count of candidate shortcuts in the text. A token check might cost as much as the existing parser's early return. Profile both before keeping the change.

Compare release builds from the same Chromium revision with and without the change. Include ordinary two- and three-stop gradients, long lists, two-position stops, interpolation hints, percentages, `calc()`, comments and invalid input. Check acceptance, CSS serialization and rendered pixels. Discard the change if the gain falls within run-to-run variation or common cases regress.

## Other experiments

| Question | How to test it |
| --- | --- |
| Do temporary stop arrays account for much of the cost? | Profile allocations during parsing and [stop resolution](https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/css/css_gradient_value.cc#L616-L645). Try fewer copies for literal colours and fixed positions. Compare peak memory as well as time. |
| Does reopening a town repeat work? | Trace a first visit, a return visit and repeated portraits. Blink [already caches eligible gradients](https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/css/css_gradient_value.cc#L145-L163). Identify misses and separate image creation from raster work before expanding a cache. |
| Can adjacent rows share drawing work? | Count paint operations and raster time. The game's two-pixel rows overlap by one pixel. Preserve paint order, transparency and clipping when testing any batching. |
| What causes horizontal seams? | Reduce the case to adjacent solid bands. Vary zoom, device scale and overlap. Compare reference pixels to distinguish rounding during paint from artefacts in the source colours. |

For an upstream contribution, reproduce the finding with synthetic CSS that needs no game assets. Share a trace and benchmark with the relevant Chromium owners, then submit a focused change with regression tests through Gerrit. The [Chromium contribution guide](https://chromium.googlesource.com/chromium/src/+/main/docs/contributing.md) covers the contributor agreement, review and `git cl upload`.
