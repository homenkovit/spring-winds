# Plan

Mockups: Figma, page "UI". The page "Wireframes" holds early notes. Comments in the file override the drawings.

## First version

In: home with a news feed, list of releases, release pages with lyrics, photo albums, the player, downloads of tracks and whole releases in MP3 and FLAC.

Later, each to be discussed separately: admin panel, newsletter ("keep me informed" in the mockups). Concerts are left out: none are planned.

## Agreed behaviour

- When a release ends, the next older one plays. After the oldest, playback stops. Repeat makes the current queue or the current track loop.
- Shuffle covers one release on its own button, all music on the Releases page, and the current queue in the player.
- A short gap between tracks is fine: no gapless playback.
- The player plays MP3. FLAC is for downloads only.
- "Open releases" in the player shows releases without lyrics. Lyrics open full screen, as in the "Lyrics" mockup.
- The volume slider is for desktop only: iOS does not let a page change the volume.
- News on the home page is a feed: newest first, older items stay below.
- The release page has no mockup. It follows the look of the Releases page.

## Steps

1. **Player prototype.** Done. Checked by the owner in Safari and on an iPhone with a locked screen.
2. **Content model.** Done. Files for releases, tracks, lyrics, news and photo albums live in `src/content`. A missing or wrong field fails the build, and adding a release needs no code. The content itself is still placeholder: real dates, lyrics, news, photos and the rest of the catalogue come from the owner.
3. **Design foundation.** Built, waits for the owner: the original header photo, addresses on Spotify, YouTube Music and Apple Music, and where "more" leads. On phones the title and menu stay on the screen, on wider ones the header scrolls away. Colours, type, header, navigation and breakpoints from the mockups. Done when every page has the final frame on phone and desktop.
4. **Full player.** The designed bar, loading state, downloads, the releases window, full-screen lyrics and the mobile view. Done when it matches the mockups and the agreed behaviour above.
5. **Releases.** List and tile views, release pages with lyrics. Done when both work on phone and desktop, and lyrics are in the HTML.
6. **Home and photos.** Latest release, news feed, albums, full-screen viewer. News without text must fail the build: the schema sees only the fields, not the text. Done when music plays on while photos are browsed.
7. **Search and accessibility.** Structured data, sitemap, link previews, keyboard and screen reader pass. Done when the whole site works from the keyboard and release pages pass a structured data test.
8. **Audio pipeline and content.** Tracks name their MP3 and duration by hand for now; this step decides how the script records them, along with FLAC and archives. A script turns WAV masters into tagged MP3 and FLAC with covers, builds release archives and uploads them to storage. Files go to the Standard storage class (Infrequent Access has minimum charges), under names that change with their contents, so they can be cached for a year. Then the real tracks, dates, lyrics, news and photos replace the placeholders. Done when one command publishes a release and running it again changes nothing, and `git grep PLACEHOLDER` finds no content.
9. **Launch.** Hosting, domain, a last check on devices. Audio is served from the band's domain, never from `r2.dev`, with long-lived caching that query strings cannot bypass, a rate limiting rule and a budget alert. Done when the site is live on the band's domain and those protections are on.

## Open questions

- **Resume after a reload.** The player could remember the track and position. Decide in step 4.
- **Linter.** Oxc instead of Biome is worth another look once Oxlint checks `.astro` markup.
