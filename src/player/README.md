# Player

A part of its own: it knows nothing about the site around it. Why: [ADR 5](../../docs/adr/0005-player-apart-from-the-site.md). This is what it expects from the site.

- **Music.** Call `setReleases` from `player.ts` with the releases, newest first, on the first page and after each navigation. The first one is in the player, paused, until the visitor chooses something else. The chosen track starts loading after the page has loaded, unless the browser reports that data is being saved. The types are in `catalog.ts`. A track plays from the first of its `sources` that the browser knows. If the files are on another domain, it has to answer with `Content-Disposition: attachment`, or browsers open a download instead of saving it.
- **Saving for offline**, optional. Call `setOfflineStorage` from `offline.ts` after `setReleases` with something that saves, lists and removes releases. Without it the buttons stay hidden. Call `renewOutdated` after the page has loaded, to save again the releases whose files have been replaced. The player shows the state and steps over what cannot play without a network.
- **Markup.** `<site-player>` with `playerClass` and `playerContents()` from `elements/Player/markup.ts`, kept between pages. Its neighbours in the parent element are the page: they become `inert` while the player covers them.
- **Scripts.** `elements/Player/site-player.ts` and `elements/Player/player-windows.ts`, and for a block on a page the script next to its `markup.ts`.
- **Lyrics.** `lyricsUrl` of a track is a text file. Its lines may start with the time they are sung at, as in LRC files: `[01:02.5] Words`. Then they move with the song in the player. A line may also end with the time when the voice stops: `[01:02.5] Words [01:06]`. Then a long pause after it is shown with dots. Elsewhere the times are not shown.
- **Base styles.** `src/styles/global.css` resets buttons, headings, links and `[hidden]`, and the blocks build on that.

## What the site uses

The photo viewer in `src/components/PhotoAlbum` lies between the page and the player and depends on these:

- `ConnectedElement` and `pullDown`, imported from here until the player moves out.
- `[data-bar]`, the bar, which it names in its own view transition.
- `inert` on the page while the player covers it, and `[data-pulled]` while a finger pulls a window down.
- `defaultPrevented` on a key press that the player has used.
- The player comes after the page in their parent, so that its windows lie above.

## CSS variables

The site has to set these on `:root`. They have no defaults.

| Variable | What it is |
| --- | --- |
| `--dark` | The bar's background, and text on light surfaces |
| `--light` | Text on dark buttons in a release |
| `--accent` | Hover, focus, and what is switched on |
| `--violet` | Pressed links |
| `--violet-dark` | The current song and hover on a light background |
| `--page-gutter` | The side margin of the page |
| `--player-bottom` | The space under the contents of the bar on phones and tablets |
| `--player-room` | The height of the bar, which windows keep free at the bottom |

What shows lyrics under their songs sets `--sticky-background`, the color under the row of an open song, and `--sticky-top`, the height of what is stuck to the top of the screen, if anything is.

The window with the lyrics of the current song sets `--sticky-bottom`, the distance of "Back to current line" from the bottom of its padding.

A page may set these around a release or a button to fit its background: `--highlight`, `--row-hover`, `--detail`, `--pill`, `--pill-text`, `--pill-hover`, `--pill-hover-text`, `--menu-room`, `--cover-size` (in the list) and `--song-weight`.
