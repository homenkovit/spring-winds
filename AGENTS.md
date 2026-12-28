# Spring Winds

The band's own website: listen to all the music and download it for free, without depending on streaming platforms. The core requirement is **uninterrupted playback**: music goes on while the visitor moves between pages.

- [docs/plan.md](docs/plan.md): scope, agreed behaviour, steps and open questions. Read it before starting a feature. Update it in the same change when a step is finished or an agreement changes.
- [docs/adr/](docs/adr/): why the main choices were made. Read the matching record before changing navigation, the player's structure, hosting or where content lives. Add a record when a decision would be costly to reverse.

## Working with the owner

- Agree on every new dependency first, dev dependencies included.
- Everything in the repository is in English. Talk to the owner in Russian.

## Code

- A component or layout with two or more files gets a folder: `Player/Player.astro`, its `Player.module.css` and its custom element `site-player.ts`. A single file stays flat. Import the file by name, without index files.
- Styles live next to what they style, as CSS Modules. `src/styles/global.css` holds only colour variables, base type and element resets.
- Units: `rem` for font sizes, vertical space around text and media queries; `px` for side margins, grid gaps, lines and icons, which must not take room from enlarged text. Boxes with text get `min-height`, not `height`. Check with the browser's font size at 32px.
- Icons never go into component markup. One that keeps its own colours, like a platform's logo, is an SVG file next to its component, shown with `<img>`. Interface icons, which change colour, are `<symbol>`s in one shared SVG file, shown with `<use>` and coloured with `currentColor`. Serve that file from the site's own domain and do not inline it into pages: `<use>` does not work across domains, and one file is cached once. It appears with the first such icon.
- `src/pages` is routing, so files there that are not pages start with `_`: `_index.module.css`.
- `src/content` is what the band publishes, `src/data` turns it into data for pages at build time. Browser code must not import from either: it gets the music from `src/player/catalog.ts`. How to add content is in [README.md](README.md#content).
- Mark invented content with the word PLACEHOLDER.
- `src/player` is logic without interface, plus the elements' base class. Elements read the stores and call the commands in `player.ts`; only that module writes to the stores.
- Navigation connects and disconnects custom elements many times. Extend `ConnectedElement` and subscribe through its `on` and `watch`, which clean up after themselves.
- TypeScript stays on 6 until `@astrojs/check` supports 7.

## Checks

- Every change: `pnpm lint`, `pnpm check:types`, `pnpm test:unit`.
- Changes to the player, navigation, layout or scripts: also `pnpm test:e2e`. The continuity tests are the core requirement written as code: when one fails, fix the cause.
- Safari and an iPhone with a locked screen are outside the tests. Ask the owner to try them after changes to playback.
