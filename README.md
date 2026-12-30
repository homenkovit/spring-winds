# Spring Winds

The band's website. The header, the player, the home page, the releases and the photos follow the mockups; drawn pictures stand in for the photos and test tones for the music.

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

`release.yaml`; the links and `archives` are optional:

```yaml
title: Sway
kind: EP # Single, EP or Album
date: "2019-03-01"
cover: ./cover.jpg
spotify: https://open.spotify.com/album/...
appleMusic: https://music.apple.com/album/...
archives: # ZIP files with all the songs. Not needed for a release with one song.
  mp3: /audio/test/archive-mp3.zip
  flac: /audio/test/archive-flac.zip
```

A track. Its file name starts with its number and has only Latin letters, digits, `.`, `_` and `-`. Below the second `---` go the lyrics as plain text. Spaces and empty lines are shown as written. Leave it empty if there are none. `duration` is in seconds. `audio` is a file in `public`, spelled in the same letter case, with only Latin letters, digits, `.`, `_` and `-` in its name. `flac` is optional and only for downloads. `language` is for lyrics that are not in English, such as `language: ru`, so that screen readers read them in the right voice.

```md
---
title: Taste of Dust
audio: /audio/test/tone-1.mp3
flac: /audio/test/tone.flac
duration: 20
---

First line
Second line
```

### Add news

A Markdown file in `src/content/news` with a `date`. The text goes below the second `---` and may not be empty. The home page shows news and releases together, newest first. Links to other sites open in a new tab by themselves.

### Add a photo album

A folder in `src/content/photos` with the pictures and an `album.yaml`: `title`, `place`, `date`, `photographer` if known, with a `name` and a `url`, and `photos`, a list where each photo has `image` and `alt`, its description for people who cannot see it. The name of the folder and of each file become the address, as in `/photo/my-album/#stage`, so renaming one breaks links to it.

### About the band

`src/data/band.ts` holds the name, the description, the city, the year and the band's pages on other sites, for search engines. The picture that messengers show with a link is the cover of a release or the first photo of an album; for other pages it is chosen in `src/data/preview-image.ts`. The icon of the site is `public/icon.png`.

A new kind of page has to be added to `src/pages/sitemap.xml.ts`. The browser tests find a page that is missing there.

### Links to other platforms

The icons in the header come from `src/data/platforms.ts`. A platform without an address is not shown.

## Browser tests

`pnpm test:e2e` builds the site from made-up releases in `tests/site`: `content` stands in for `src/content` and `public` for `public`. The music of the band can change without breaking the tests. The result goes to `node_modules/.test-site`, never to `dist`.

## Player

- `src/player/player.ts`: the only `Audio` element and the commands. It is not in the markup, so navigation does not touch it.
- `src/player/store.ts`: state (Nano Stores). The interface only reads it.
- `src/player/queue.ts`: queue rules as pure functions.
- `src/player/saved.ts`: the track, position and queue in `localStorage`, so that a reload goes on from there.
- `src/player/catalog.ts`: what the player knows about the music. `src/components/Player.astro` puts it into every page as JSON, built from the content files by `src/data/releases.ts`, and hands it over with `setReleases`.
- `src/player/README.md`: what the player expects from the site around it, CSS variables included.
- `src/player/elements/`: the blocks. Each has its markup as a function from data (`markup.ts`), its styles and its custom element. They work inside the player and on pages, and all control the same player: `<play-button>`, `<shuffle-button>`, `<download-button>`, `<lyrics-button>`, `<release-item>`, `<release-list>` with `<release-view-switch>` for the list and tiles, and the bar itself, `<site-player>`.
- `src/components/PhotoAlbum`: the photo viewer. It follows the address, and borrows two things from the player, listed in [its README](src/player/README.md#what-the-site-uses).
- `src/components/Player.astro`, `ReleaseList.astro` and `ReleaseItem.astro`: thin wrappers that put a block into a page as ready HTML at build time. The player's windows draw their releases in the browser with the same functions.
- `src/player/elements/Player/view.ts`: what the visitor sees: the page, the song's own screen, the releases or the lyrics. One store holds it. The page behind it is `inert`, while the bar goes on working.
- Lyrics are loaded on demand, each song from its own text file, so that pages do not repeat the text of every song.
