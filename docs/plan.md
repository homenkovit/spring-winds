# Plan

Mockups: Figma, page "UI". The page "Wireframes" holds early notes. Comments in the file override the drawings.

## First version

In: home with a news feed, list of releases, release pages with lyrics, photo albums, the player, downloads of tracks and whole releases in MP3 and FLAC.

Later, each to be discussed separately: admin panel, newsletter ("keep me informed" in the mockups). Concerts are left out: none are planned.

## Agreed behaviour

- When a release ends, the next older one plays. After the oldest, playback stops. Repeat makes the current queue or the current track loop.
- Shuffle covers one release on its own button, all music on the Releases page, and the current queue in the player.
- Links to other sites open in a new tab, because leaving the page stops the music.
- A short gap between tracks is fine: no gapless playback.
- The player plays MP3. FLAC is for downloads only.
- After a reload or on a later visit the player opens paused, at the track and position where the visitor stopped. The queue, shuffle and repeat are kept too.
- "Open releases" in the player shows releases without lyrics. The cover and names in the bar open the current release there. On phones and tablets they open the player to the full screen first.
- The name of a release leads to its page. Only in the list inside the player it opens the release in the same window, with "Back to releases" above it. On phones its cover is small, next to the name, so that the songs are on the screen at once. A release opened from the bar has "Open releases" there instead, the same words as in the bar, which on phones is the way to the whole list.
- In windows lower than 800px, as on a laptop, the bar of wide screens is 96px tall instead of the mockup's 124px. "Open releases" is an icon at its right end there, and the words appear under the mouse or with keyboard focus.
- Downloads are MP3 and FLAC, not WAV as drawn.
- On screens wider than the 1440px mockup the releases window keeps its width and stands in the middle. The Releases page is decided in step 5.
- Phones show releases as tiles until the visitor chooses a view, wider screens as a list. The choice is kept for later visits.
- The song's own screen on phones and tablets has "Open releases" too, under the buttons. The mockup has no way from there to all the music. Releases take the place of the song: closing them leads to the page, and the bar leads back to the song. Closing the lyrics shows the song again.
- On phones and tablets a finger can pull the song, the releases and the lyrics down by the strip at the top, and the song by its cover as well. It closes them the same way as the button does. The rest of the content only scrolls.
- The releases and the lyrics slide up from the bar and back down to it. The song grows out of the bar and turns into it again, also over an open window: the cover, the play button and the line of the track move to their places. A change inside a window fades. The browser's view transitions do it, so older browsers and visitors who ask their system for less motion see the change at once.
- In the player lyrics open full screen, as in the "Lyrics" mockup. The button is on the song's own screen, not in the list of releases, although the mockup draws one there.
- A release with several songs has buttons to shuffle it and to download it as a ZIP file, in the list and on its tile. A single has nothing to shuffle. Its song downloads from the row in the list, and from the tile, which has no rows.
- The volume slider is for desktop only: iOS does not let a page change the volume.
- News on the home page is a feed: newest first, older items stay below.
- The release page has no mockup. It follows the look of the Releases page.
- On the release page the lyrics open under the row of their song, with the lyrics icon of the player, and are plain text as in the player. Opening one leaves the others open, or the page would jump. While a text is being read, the row of its song stays on the screen, so that it can be closed at any point. A single shows its lyrics at once, and a song without lyrics has no button. The texts are in the HTML also when closed, so that search engines find them.

## Steps

1. **Player prototype.** Done. Checked by the owner in Safari and on an iPhone with a locked screen.
2. **Content model.** Done. Files for releases, tracks, lyrics, news and photo albums live in `src/content`. A missing or wrong field fails the build, and adding a release needs no code. The content itself is still placeholder: real dates, lyrics, news, photos and the rest of the catalogue come from the owner.
3. **Design foundation.** Built, waits for the owner: the original header photo, addresses on Spotify, YouTube Music and Apple Music, and where "more" leads. On phones the title and menu stay on the screen, on wider ones the header scrolls away. In windows lower than 800px, as on a laptop, the wide header is 200px tall instead of the mockup's 295px, and the space under it is 48px instead of 80px, to leave room for the page. Colours, type, header, navigation and breakpoints from the mockups. Done when every page has the final frame on phone and desktop.
4. **Full player.** Done. Checked by the owner in Safari and on an iPhone with a locked screen. The icons are redrawn by eye until the owner exports the "icons" frame. The designed bar, loading state, downloads, the releases window, full-screen lyrics and the mobile view. Done when it matches the mockups and the agreed behaviour above.
5. **Releases and home.** The Releases page gets the blocks of the player's releases window, `<release-list>`, `<release-item>` and `<release-view-switch>`, as a comment in the mockups asks, with their markup made at build time. On this light page the mockup has covers of 373px in the list on wide screens and song titles of weight 500. Then release pages with lyrics, and the home page: latest release and news feed. News without text must fail the build: the schema sees only the fields, not the text. Done when all three work on phone and desktop, and lyrics are in the HTML.
6. **Photos.** Albums and a full-screen viewer. Done when music plays on while photos are browsed.
7. **Search and accessibility.** Structured data, sitemap, link previews, keyboard and screen reader pass. Done when the whole site works from the keyboard and release pages pass a structured data test.
8. **Audio pipeline and content.** Tracks name their MP3 and duration by hand for now; this step decides how the script records them, along with FLAC and archives. A script turns WAV masters into tagged MP3 and FLAC with covers, builds release archives and uploads them to storage. Files go to the Standard storage class (Infrequent Access has minimum charges), under names that change with their contents, so they can be cached for a year. If the files are on another domain than the pages, storage has to send `Content-Disposition: attachment`, or browsers open a download instead of saving it. The button that downloads a whole release already works with stand-in archives. Then the real tracks, dates, lyrics, news and photos replace the placeholders. Done when one command publishes a release and running it again changes nothing, and `git grep PLACEHOLDER` finds no content.
9. **Launch.** Hosting, domain, a last check on devices. Audio is served from the band's domain, never from `r2.dev`, with long-lived caching that query strings cannot bypass, a rate limiting rule and a budget alert. Done when the site is live on the band's domain and those protections are on.

## Open questions

- **Linter.** Oxc instead of Biome is worth another look once Oxlint checks `.astro` markup.
