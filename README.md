# Spring Winds

The band's website. The header, the player, the home page, the releases and the photos follow the mockups.

How it is agreed to work: [docs/behaviour.md](docs/behaviour.md). Decisions: [docs/adr/](docs/adr/). To do: [GitHub Issues](https://github.com/homenkovit/spring-winds/issues).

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

A track. Its file name starts with its number and has only Latin letters, digits, `.`, `_` and `-`. Below the second `---` go the lyrics as plain text. Spaces and empty lines are shown as written. Leave it empty if there are none. A line may start with the time it is sung at, such as `[01:02.5]`: minutes, seconds and parts of a second. Then the lyrics in the player move with the song. A line before a long pause also ends with the time when the voice stops, and so does the last one. Either all lines of a song have it or none, and empty lines need none. Pages do not show it. `language` is for lyrics that are not in English, such as `language: ru`, so that screen readers read them in the right voice.

```md
---
title: Taste of Dust
---

[00:04.3] First line
[00:09.1] Second line [00:14]
```

Then make the audio. Until then the build fails.

### Make the audio

Needs `ffmpeg` (`brew install ffmpeg`). Put the masters anywhere outside the project, in a folder per release with the same name as in `src/content/releases`. WAV names start with the number of the track; a single may have any name.

```
masters/
  sway/
    01 Taste of Dust.wav
    02 Never Regret.wav
```

```sh
pnpm music ~/masters              # makes the files, uploads them and writes audio.json
pnpm music ~/masters --no-upload  # the same without uploading, to listen with `pnpm dev`
```

Without the upload `audio.json` says so, and `pnpm build` fails.

Run it again after any change of a title, a date, a cover or a master: it makes only what has changed. The files go to `recordings`, which is not in git. Commit `audio.json`.

Uploading needs a `.env` file with the keys of the R2 bucket, which is not in git either:

```sh
R2_ENDPOINT=https://<account id>.r2.cloudflarestorage.com
R2_BUCKET=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
```

In `audio.json` a path that starts with `/` is a file in `public`. Only the test tones of `tests/site` are there.

### Add a single from an album

A single that has the same recording as an album is not a release: it shows on the home page only and plays the song from the album. A folder in `src/content/singles` holds `single.yaml` and a square JPEG cover. No audio is made for it.

```yaml
track: sway/01-taste-of-dust # the release and the file name of the track
date: "2019-02-01"
cover: ./cover.jpg
spotify: https://open.spotify.com/album/...
appleMusic: https://music.apple.com/album/...
```

### Add a caption

`announcement` in `release.yaml` or `single.yaml` is what the band wrote when the music came out. The home page shows it under the release with the full date. Line breaks stay: `announcement: |` and the lines below it, indented.

### Add news

A Markdown file in `src/content/news` with a `date`. The text goes below the second `---` and may not be empty. The home page shows news and releases together, newest first. Links to other sites open in a new tab by themselves.

The home page is also the RSS feed, `/rss.xml`. There the address of the news is made from the name of its file, and the address of a single from the name of its folder, so renaming one shows it to subscribers as new.

A `link` shows a card under the text, with a title, the name of the site and a picture. For a repost of a show or a playlist write the news first, then let a command fill the card from the page:

```sh
pnpm news:link src/content/news/2019-09-20-thursday-thing.md https://soundcloud.com/...
```

It asks the page once and keeps the title and the picture here, because on other sites they disappear. Some sites do not answer it, such as decayfm.com, or give no picture, such as Facebook. Then write the card by hand; `image` is optional:

```yaml
link:
  url: "https://decayfm.com/..."
  title: "New Tracks Weekend"
  source: "DKFM Shoegaze Radio"
  image: "./2019-08-03-weekend.jpg" # next to the news
```

### Add a photo album

A folder in `src/content/photos` with the pictures and an `album.yaml`: `title`, `place`, `date`, `photographer` if known, with a `name` and a `url`, and `photos`, a list where each photo has `image` and `alt`, its description for people who cannot see it. Keep the pictures at most 2560px on the long side and without metadata: a camera or a phone may write down the place and its owner. The first photo is the cover of the album. The name of the folder and of each file become the address, as in `/photo/my-album/#stage`, so renaming one breaks links to it.

### About the band

`src/data/band.ts` holds the name, the description, the city, the year, the email address in the header and the band's pages on other sites, for search engines. The picture that messengers show with a link is the cover of a release or the first photo of an album; for other pages it is `src/data/default-preview.jpg`. The icons of the site are in `public`: `icon.png`, `icon-32.png` for browser tabs and the square `apple-touch-icon.png` for the home screens of iPhones, and the square `icon-512.png` for other home screens, which cut it to their own shape. The logo in the header is `src/components/Header/logo.png`.

A new kind of page has to be added to `src/pages/sitemap.xml.ts`. The browser tests find a page that is missing there.

### Links to other platforms

The icons in the header come from `src/data/platforms.ts`. A platform without an address is not shown.

## Publishing

Every push to `main` publishes the site to springwinds.band, but only after all checks in CI have passed. The settings are in `wrangler.jsonc`. Wrangler runs only in CI, with the secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` of the GitHub repository.

## Browser tests

`pnpm test:e2e` builds the site from made-up releases in `tests/site`: `content` stands in for `src/content` and `public` for `public`. The music of the band can change without breaking the tests. The result goes to `node_modules/.test-site`, never to `dist`.

## Player

- `src/player/player.ts`: the only `Audio` element and the commands. It is not in the markup, so navigation does not touch it.
- `src/player/store.ts`: state (Nano Stores). The interface only reads it.
- `src/player/queue.ts`: queue rules as pure functions.
- `src/player/saved.ts`: the track, position, queue and volume in `localStorage`, so that a reload goes on from there.
- `src/player/offline.ts`: which releases are saved on the device and whether there is a network. `src/offline` does the saving.
- `src/player/catalog.ts`: what the player knows about the music. `src/components/Player.astro` puts it into every page as JSON, built from the content files by `src/data/releases.ts`, and hands it over with `setReleases`.
- `src/player/README.md`: what the player expects from the site around it, CSS variables included.
- `src/player/elements/`: the blocks. Each has its markup as a function from data (`markup.ts`), its styles and its custom element. They work inside the player and on pages, and all control the same player: `<play-button>`, `<shuffle-button>`, `<download-button>`, `<offline-button>`, `<lyrics-button>`, `<release-item>`, `<release-list>` with `<release-view-switch>` for the list and tiles, and the bar itself, `<site-player>`.
- `src/components/PhotoAlbum`: the photo viewer. It follows the address, and borrows two things from the player, listed in [its README](src/player/README.md#what-the-site-uses).
- `src/components/Player.astro`, `ReleaseList.astro` and `ReleaseItem.astro`: thin wrappers that put a block into a page as ready HTML at build time. The player's windows draw their releases in the browser with the same functions.
- `src/player/elements/Player/view.ts`: what the visitor sees: the page, the song's own screen, the releases or the lyrics. One store holds it. The page behind it is `inert`, while the bar goes on working.
- Lyrics are loaded on demand, each song from its own text file, so that pages do not repeat the text of every song.
