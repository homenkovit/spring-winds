# Spring Winds

The band's website. The header and base styles follow the mockups; the player and the pages are not designed yet, and test tones stand in for the music.

Plan: [docs/plan.md](docs/plan.md). Decisions: [docs/adr/](docs/adr/).

Requires Node 26 and pnpm.

```sh
pnpm install
pnpm dev        # http://localhost:4321, on a phone use the Network address
pnpm test:unit  # queue rules, how releases are put together
pnpm test:e2e   # sound continuity across navigation, needs Chrome installed
```

## Content

Everything the band publishes is a file in `src/content`. A missing or wrong field fails `pnpm build` with the entry's name and the field. Fields are defined in `src/content.config.ts`.

A file that would silently stay off the site fails the build too: one with an unexpected extension or in the wrong place, and a release or album folder without its `.yaml`. Extensions are in lower case.

Dates are written in quotes: `"2019-03-01"`. Test content is marked: `git grep PLACEHOLDER` lists what has to be replaced before launch.

### Add a release

Make a folder in `src/content/releases`. Its name becomes the address: `sway` is `/releases/sway/`.

```
sway/
  release.yaml
  cover.jpg             square JPEG
  01-taste-of-dust.md   one file per track, numbered from 01 in playing order
  02-never-regret.md
```

`release.yaml`; the links are optional:

```yaml
title: Sway
kind: EP # Single, EP or Album
date: "2019-03-01"
cover: ./cover.jpg
spotify: https://open.spotify.com/album/...
appleMusic: https://music.apple.com/album/...
```

A track. Below the second `---` go the lyrics as plain text, with an empty line between verses. Leave it empty if there are none. `duration` is in seconds. `audio` is a file in `public`, spelled in the same letter case, with only Latin letters, digits, `.`, `_` and `-` in its name.

```md
---
title: Taste of Dust
audio: /audio/test/sway-1.mp3
duration: 20
---

First line
Second line
```

### Add news

A Markdown file in `src/content/news` with a `date`. The text goes below the second `---`.

### Add a photo album

A folder in `src/content/photos` with the pictures and an `album.yaml`: `title`, `place`, `date` and `photos`, a list where each photo has `image` and `alt`, its description for people who cannot see it.

### Links to other platforms

The icons in the header come from `src/data/platforms.ts`. A platform without an address is not shown.

## Player

- `src/player/player.ts`: the only `Audio` element and the commands. It is not in the markup, so navigation does not touch it.
- `src/player/store.ts`: state (Nano Stores). The interface only reads it.
- `src/player/queue.ts`: queue rules as pure functions.
- `src/player/connected-element.ts`: base class for the custom elements.
- `src/components/`: a folder per component with its markup, styles and custom element. The elements have no Shadow DOM: the markup arrives as ready HTML, and they bring it to life.
- `src/player/catalog.ts`: what the player knows about the music. `BaseLayout` puts it into every page as JSON, built from the content files by `src/data/releases.ts`.
