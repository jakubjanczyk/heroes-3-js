# Griffin Studio

Open [the studio](../../app/heroes/creator/index.html) on the running site at `app/heroes/creator/`. Design a Griffin, preview its flight, save a recipe in this browser or copy a link. Play launches the game with the design applied to the standard Griffin on both sides. Inspect the starting hero’s three Griffins. The Royal Griffin is a separate upgrade and keeps its normal rules.

## How it works

The editor validates the name, colours, markings and stats in `recipe.js`. Studio and the custom game use the same gradient instructions. A worker passes colours and markings to the WebAssembly renderer in `scripts/castle/plumage.h`. It applies them to the shading of each pose. In Studio the worker retains the source instructions while the editor is open. Changing a stat alone does not redraw the Griffin. The [drawing guide](creature-art.md) covers the other creatures.

Serve the project over HTTPS or localhost in Chrome. Run `npm run dev:static` and visit [the local studio](http://localhost:8080/app/heroes/creator/). Static hosting needs no generation server. A new creature shape needs its own drawing code. Never run code supplied in a recipe.

## Storage

The editor stores versioned recipes in localStorage. Each canonical recipe gets a separate IndexedDB game log in this deployment. A shared URL carries the design and lighting. Saved turns stay in the local browser. Keep a link to designs you care about in case the browser evicts storage.

## Further reading

- [Procedural Content Generation in Games](https://www.pcgbook.com/) covers representations and how to give designers useful control.
- [The Book of Shaders on noise](https://thebookofshaders.com/11/) illustrates how mathematical functions make natural patterns.
- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) covers local databases and upgrades.
- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) describes what static deployment provides.

## Left

Version 1 has one template. It changes all regular Griffins in a custom game, including the three in the starting army. The balance sliders are sandbox settings. Cost, weekly growth, AI valuation and abilities stay fixed. New creature IDs alongside standard Griffins, new poses, a tower editor, balance tooling and offline app installation remain separate work.
