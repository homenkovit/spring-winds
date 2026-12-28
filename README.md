# Spring Winds

The band's website. For now it is a player prototype: the pages have no design, and test tones stand in for the music.

Plan: [docs/plan.md](docs/plan.md). Decisions: [docs/adr/](docs/adr/).

Requires Node 26 and pnpm.

```sh
pnpm install
pnpm dev        # http://localhost:4321, on a phone use the Network address
pnpm test:unit  # queue rules
pnpm test:e2e   # sound continuity across navigation, needs Chrome installed
```

## Player

- `src/player/player.ts`: the only `Audio` element and the commands. It is not in the markup, so navigation does not touch it.
- `src/player/store.ts`: state (Nano Stores). The interface only reads it.
- `src/player/queue.ts`: queue rules as pure functions.
- `src/player/connected-element.ts`: base class for the custom elements.
- `src/components/`: a folder per component with its markup, styles and custom element. The elements have no Shadow DOM: the markup arrives as ready HTML, and they bring it to life.
- `src/data/catalog.ts`: a temporary catalogue, to be replaced by content files.
