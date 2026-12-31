# Plan

Mockups: Figma, page "UI". The page "Wireframes" holds early notes. Comments in the file override the drawings.

## First version

In: home with a news feed, list of releases, release pages with lyrics, photo albums, the player, downloads of tracks and whole releases in MP3, FLAC and WAV.

Later, each to be discussed separately: admin panel, newsletter ("keep me informed" in the mockups). Concerts are left out: none are planned.

## Agreed behaviour

- When a release ends, the next older one plays. After the oldest, playback stops. Repeat makes the current queue or the current track loop.
- Shuffle covers one release on its own button, all music on the Releases page, and the current queue in the player.
- Links to other sites open in a new tab, because leaving the page stops the music.
- "more" next to the platforms opens a short menu with the band's other pages: Instagram, YouTube, Facebook, Deezer, TIDAL, SoundCloud and Yandex Music. The mockup draws only the word. VK is left out on purpose.
- The header photo is a little darker behind the white text only, because it has light spots there. Only "more" has a soft shadow instead. The owner turned down a shadow under the title and the menu, and darkening all of the photo, which takes away its mood.
- A short gap between tracks is fine: no gapless playback.
- The player plays Opus, and MP3 in browsers that do not know it.
- After a reload or on a later visit the player opens paused, at the track and position where the visitor stopped. The queue, shuffle and repeat are kept too.
- "Open releases" in the player shows the same releases as the Releases page. The cover and names in the bar open the current release there. On phones and tablets they open the player to the full screen first.
- The name of a release leads to its page. Only in the list inside the player it opens the release in the same window, with "Back to releases" above it. On phones its cover is small, next to the name, so that the songs are on the screen at once. A release opened from the bar has "Open releases" there instead, the same words as in the bar, which on phones is the way to the whole list.
- In windows lower than 800px, as on a laptop, the bar of wide screens is 96px tall instead of the mockup's 124px. "Open releases" is an icon at its right end there, and the words appear under the mouse or with keyboard focus.
- Downloads are MP3, FLAC and WAV, in the quality of the masters. The menu shows only the names of the formats.
- In such low windows covers in the list on pages are 274px instead of the mockup's 373px, so that the first songs are on the screen.
- On screens wider than the 1440px mockup the releases window keeps its width and stands in the middle. The Releases page keeps it too, but stands under the menu, as in the 1920px mockup.
- The switch between list and tiles is two round buttons, the chosen one filled, as in the mockup "Releases_as list", on every width and in the player's window. The dark box of the other mockups is out. On the dark window the filled circle is white.
- Phones show releases as tiles until the visitor chooses a view, wider screens as a list. The choice is kept for later visits.
- The song's own screen on phones and tablets has "Open releases" too, under the buttons. The mockup has no way from there to all the music. Releases and lyrics take the place of the song: closing them leads to the page, and the bar leads back to the song.
- On phones and tablets a finger can pull the song, the releases and the lyrics down by the strip at the top, and the song by its cover as well. It closes them the same way as the button does. The rest of the content only scrolls.
- The releases and the lyrics slide up from the bar and back down to it. The song grows out of the bar and turns into it again, also over an open window: the cover, the play button and the line of the track move to their places. A change inside a window fades. The browser's view transitions do it, so older browsers and visitors who ask their system for less motion see the change at once.
- In the player the lyrics of the current song open full screen above the bar, as in the "Lyrics" mockup, with the button on the song's own screen.
- A release with several songs has buttons to shuffle it and to download it as a ZIP file, in the list and on its tile. A single has nothing to shuffle. Its song downloads from the row in the list, and from the tile, which has no rows.
- The volume slider is for desktop only: iOS does not let a page change the volume.
- The home page is one feed of news and releases by date, newest first; on the same day the news are above the release. Older items stay below, also releases when a newer one is out. The release in the mockup only shows how one looks in the feed. News have their date under the text, which the mockup does not draw. A repost is a news with the band's own short words and a card that leads to the source; its title and picture are kept in the repository, because on other sites they disappear. The feed ends with the description of the band, under a divider of wind lines, which are not in the mockup either.
- Singles that came out of the album Destabilized, Wither, By the way no and Kindred soul, are not releases of their own on the site: their songs are in the album, and the home page shows each like a release that plays its song from the album. Chasing Tomorrow and Alpine Vic stay singles, because they are other recordings than on Sway and Destabilized.
- The release page has no mockup. It follows the look of the Releases page, but on phones its cover is small, next to the name, as for a release opened in the player, so that the songs and their lyrics buttons are on the first screen. "Back to releases" above the release always leads to the Releases page, also for those who came from a search engine or the home page.
- Everywhere a song has a row, on the Releases page, on the release page and in the player's releases window, its lyrics open under that row, with the lyrics icon of the player, and are plain text as in the player. Opening one leaves the others open, or the page would jump. While a text is being read, the row of its song stays on the screen, so that it can be closed at any point. In windows lower than 544px, like a phone on its side, the row scrolls away, or no room would be left for the text. "Back" in the browser shows the lyrics that were open again, and "Back to releases" in the player puts the release where it was on the screen. On its own page a single shows its lyrics at once, in lists they are closed like all others, and a song without lyrics has no button. On pages the texts are in the HTML also when closed, so that search engines find them. The player's window loads each when it is opened.
- A wrong address shows "Gone with the wind", with letters filled with the header photo. A gust hits the words once, on opening. The last letters tremble and are torn off one by one; they stay smaller towards the end and keep swaying a little. Nothing moves for visitors who ask for less motion. Under it "404" stands as a release that never came out, next to the newest real one.
- Every photo album has a page. An open photo adds `#` and its file name to the address, so "back" closes it and a link opens it. It is shown whole, with dark margins, above the player. It grows out of its tile and returns into the tile of the photo that is open. There are few photos for now, so they stay in the repository, at most 2560px on the long side. In the grid upright photos are cut to the shape of the others, near the top, where the faces are.
- Pinching a photo enlarges the page together with the player. Enlarging the photo alone would need a zoom of our own.
- An album may name its photographer, always with a link, under its title. The mockup does not draw it. Dates of albums are written as in the news, not in figures as drawn.
- In windows lower than 800px covers of albums are 274px instead of the mockup's 373px, like those of releases.

- The violet of the mockups is too pale for text on the light background, so there it is darker, `#7d5bb8`. On dark it stays as drawn.
- Songs have no pages of their own: search engines find them, with lyrics, on the page of their release.
- The first press of Tab on every page offers "Skip to content".

## Steps

1. **Player prototype.** Done. Checked by the owner in Safari and on an iPhone with a locked screen.
2. **Content model.** Done. Files for releases, tracks, lyrics, news and photo albums live in `src/content`. A missing or wrong field fails the build, and adding a release needs no code. The releases, news and photo albums are real; the names of the photographers are not known, and the launch does not wait for them.
3. **Design foundation.** Done. When the page scrolls, the title and menu stay on the screen, on tablets and wider also the links to other platforms with "more", and in wide windows lower than 800px only the menu. In windows lower than 544px the whole header scrolls away. In those lower than 800px, as on a laptop, the wide header is 200px tall instead of the mockup's 295px, and the space under it is 48px instead of 80px, to leave room for the page. Colours, type, header, navigation and breakpoints from the mockups. Done when every page has the final frame on phone and desktop.
4. **Full player.** Done. Checked by the owner in Safari and on an iPhone with a locked screen. The designed bar, loading state, downloads, the releases window, full-screen lyrics and the mobile view. Done when it matches the mockups and the agreed behaviour above.
5. **Releases and home.** Done. The Releases page gets the blocks of the player's releases window, `<release-list>`, `<release-item>` and `<release-view-switch>`, as a comment in the mockups asks, with their markup made at build time. On this light page the mockup has covers of 373px in the list on wide screens and song titles of weight 500. Then release pages with lyrics, and the home page: one feed of news and releases. News without text must fail the build: the schema sees only the fields, not the text. Done when all three work on phone and desktop, and lyrics are in the HTML.
6. **Photos.** Done. Two real albums, from MOD club and Fish Fabrique. Albums and a full-screen viewer. Done when music plays on while photos are browsed.
7. **Search and accessibility.** Built. The owner has passed the photos, the release page and the player with VoiceOver. The logo is the blurred name in Special Gothic Expanded One. It is in the header, in the icons and in the picture for link previews. Structured data, sitemap, link previews, keyboard and screen reader pass. Done when the whole site works from the keyboard and release pages pass the [schema.org validator](https://validator.schema.org/), which is checked after the launch. Google's own test does not fit: it has no kind of result for music.
8. **Audio pipeline and content.** The command is built: `pnpm music` turns WAV masters into all formats and archives, uploads them and records them in `audio.json`, see [ADR 6](adr/0006-audio-files.md). All releases are in the R2 bucket, which stays private until the launch. Done when a release is published with this command, running it again changes nothing, and `git grep PLACEHOLDER` finds no content.
9. **Launch.** Hosting, the domain springwinds.band and a last check on devices and of link previews in messengers. The sitemap goes to Google Search Console. Audio is served from `audio.springwinds.band`, never from `r2.dev`, with long-lived caching that query strings cannot bypass, a rate limiting rule and a budget alert. The cache rule has to include WAV, which Cloudflare does not cache by itself. To check in Safari: a download from the storage saves the file and does not stop the music. Done when the site is live on the band's domain and those protections are on.

## Open questions

- **Linter.** Oxc instead of Biome is worth another look once Oxlint checks `.astro` markup.
