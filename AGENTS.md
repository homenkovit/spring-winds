# Spring Winds

The band's own website: listen to all the music and download it for free, without depending on streaming platforms. The core requirement is **uninterrupted playback**: music goes on while the visitor moves between pages.

- [docs/behaviour.md](docs/behaviour.md): how the site is agreed to look and work, and the mockups. Read it before starting a feature. Update it in the same change when an agreement changes.
- [GitHub Issues](https://github.com/homenkovit/spring-winds/issues): what is still to do.
- [docs/adr/](docs/adr/): why the main choices were made. Read the matching record before changing navigation, the player's structure, hosting or where content lives. Add a record when a decision would be costly to reverse.

## Working with the owner

- Agree on every new dependency first, dev dependencies included.
- Everything in the repository is in English. Talk to the owner in Russian.

## Code

- Code explains itself through names and structure. Comment only what is truly not obvious from it, such as a browser's quirk, a race or a link to another file, and say why, not what. Before writing a comment, try a better name.
- A component or layout with two or more files gets a folder: `Header/Header.astro` and its `Header.module.css`. A single file stays flat. Import the file by name, without index files.
- Styles live next to what they style, as CSS Modules. `src/styles/global.css` holds only colour variables, base type and element resets.
- Units: `rem` for font sizes, vertical space around text and media queries; `px` for side margins, grid gaps, lines and icons, which must not take room from enlarged text. Boxes with text get `min-height`, not `height`. Check with the browser's font size at 32px.
- `:hover` in the player only inside `@media (hover: hover)`: after a tap phones keep it until the next one.
- Icons never go into component markup. One that keeps its own colours, like a platform's logo, is an SVG file next to its component, shown with `<img>`. Interface icons, which change colour, are `<symbol>`s in a shared SVG file, shown with `<use>` and coloured with `currentColor`. Serve such a file from the site's own domain and do not inline it into pages: `<use>` does not work across domains, and one file is cached once. The site and the player have a file each, so that the player can move out: `src/components/Icon/icons.svg`, used through `<Icon>`, and `src/player/elements/Icon/icons.svg`, used through `icon()`. An icon that both need is in both.
- `src/pages` is routing, so files there that are not pages start with `_`: `_index.module.css`.
- `src/content` is what the band publishes, `src/data` turns it into data for pages at build time. Browser code must not import from either: `src/components/Player.astro` hands the music to the player. How to add content is in [README.md](README.md#content).
- `audio.json` in a release's folder is written by `pnpm music`, never by hand. Why the files are as they are: [ADR 6](docs/adr/0006-audio-files.md).
- Mark invented content with the word PLACEHOLDER, except in `tests/site`, where everything is invented.
- `src/player` is a part of its own, which may become a library: it must not import from the rest of the site or from Astro, and must not hold the band's name or the site's addresses. They come with the data. Why: [ADR 5](docs/adr/0005-player-apart-from-the-site.md).
- The files right in `src/player` are logic without interface. Elements read the stores and call the commands in `player.ts`; only that module writes to the stores, and `offline.ts` to those about saved releases. They import each other with the `.ts` extension, so that Node can run their unit tests.
- `src/offline` keeps releases and pages on the device. Its service worker runs apart from the pages and shares no code with them, so the names that are in both have to match. Saving pages needs a built site, not `pnpm dev`. Why: [ADR 7](docs/adr/0007-offline-copies.md).
- `src/player/elements` holds the blocks, for the player and for pages. A block's markup is a function from data in its `markup.ts`, which also runs at build time, so it must not touch the DOM. An `undefined` in it is an error, because it is mostly a CSS class with a typo: write `false` for what is absent. Its custom element is in a file of its own.
- Navigation connects and disconnects custom elements many times. Extend `ConnectedElement` and subscribe through its `on` and `watch`, which clean up after themselves.
- TypeScript stays on 6 until `@astrojs/check` supports 7.

## Checks

- Every change: `pnpm lint`, `pnpm check:types`, `pnpm test:unit`.
- Changes to the player, navigation, layout or scripts: also `pnpm test:e2e`. The continuity tests are the core requirement written as code: when one fails, fix the cause.
- The browser tests build the site from the made-up releases in `tests/site` and never see `src/content`. Write tests against those releases. Requests that pass the service worker are seen by `context.route`, not by `page.route`. After a change in `src/content` run `pnpm build`, which checks the real content.
- Safari and an iPhone with a locked screen are outside the tests. Ask the owner to try them after changes to playback.
