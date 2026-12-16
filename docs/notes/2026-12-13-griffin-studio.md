# Griffin Studio

Open [the studio](../../app/heroes/creator/index.html) on the running site at `app/heroes/creator/`. Design a Griffin, preview its flight, save a recipe in this browser or copy a link. Play launches the game with the design applied to the standard Griffin on both sides. Inspect the starting hero’s three Griffins. The Royal Griffin is a separate upgrade and keeps its normal rules.

## How to think about the pieces

A recipe records choices. An artist supplies the poses and which shades correspond to different materials. A small C++ program uses those shades and the recipe to calculate colors and markings. Identical inputs give identical results. Chrome runs the compiled WebAssembly in a worker. JavaScript packs each set of poses into a transparent bitmap in memory. The page creates a local URL for each strip and shares it between stacks. CSS shifts the background to animate the poses. Chrome scales each strip as a whole so gaps cannot open between rows at fractional zoom. A browser can download all of this from static hosting.

The template determines which changes work. A different wing color needs only a recipe. A dragon needs its own poses. A new mechanic needs a rule the game knows how to interpret. Never run code supplied in a recipe.

## Reading path

1. [Procedural Content Generation in Games](https://www.pcgbook.com/) covers generators, representations and how to give designers useful control. Start with chapters 1 and 2.
2. [The Book of Shaders on noise](https://thebookofshaders.com/11/) illustrates how mathematical functions make natural patterns. Try changing the scale and comparing the result across a surface.
3. [WebAssembly concepts](https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Concepts) explains modules, instances and memory. [Compiling C/C++](https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/C_to_Wasm) walks through a larger toolchain. This example only exports integer operations.
4. [Using Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) explains how generation can run away from the UI thread, and the cost of sending results back.
5. [Blob URLs](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/blob) explains how the page can use generated pixels as a CSS background. [CSS Paint API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Painting_API) covers the alternative of letting the browser invoke a custom painter during rendering.
6. [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) covers local databases and upgrades. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) describes what static deployment provides.

## Build and storage

The checked-in `app/heroes/creator/griffin.wasm` is a 523-byte shader for the existing animation templates. To rebuild with Zig 0.13 on PATH, run `sh scripts/build-griffin.sh`. The usual Pages build just copies the runtime under `app/`. Serve the project with `npm run dev` and visit [the local studio](http://localhost:8080/app/heroes/creator/).

The editor stores small versioned recipes in localStorage under the studio path. Play uses a URL with the validated settings. Each canonical recipe gets a separate IndexedDB event log within this deployment. The ordinary game still boots without the worker or a variant. The studio releases the previous preview URLs when a new design is ready. No sprite files are downloaded or saved. A normal reload regenerates the art. Browsers can evict storage, so keep a link for designs you care about. Links contain the recipe and no saved turns. Static hosting still requires a network connection to load uncached files.

## Left

Version 1 has one template. It changes all regular Griffins in a custom game, including the three in the starting army. The balance sliders are sandbox settings. Cost, weekly growth, AI valuation and abilities stay fixed. New creature IDs alongside standard Griffins, new poses, a tower editor, balance tooling and offline app installation remain separate work.
