# 7. Saved releases are kept by a service worker of our own

Status: accepted, 2027-01-01

## Context

Visitors want to listen without a network, also on an iPhone with a locked screen, and to go on moving between pages meanwhile.

## Decision

- All pages except photo albums are saved for every visitor: once, in the background after the page has loaded, one file at a time. It is about 2.2 MB, less than a song. Pictures that only messengers show are not in it, and of each picture in several sizes only the widest is, which the service worker shows in place of the others. Visitors whose browser saves data get them only with their first saved release.
- A release is saved only when the visitor asks for it, and its button is only about the songs.
- The service worker answers only for songs of saved releases, whose address the player marks with `#saved`. All other music does not go through it, because a phone with a locked screen may stop a worker and the song with it. Two workers, one of them for those with saved music, were tried: Chrome changes between them only after half a minute, and pages can hang meanwhile.
- A saved release whose files have been replaced is loaded again on the next visit. Then the pages are renewed, and the older files are deleted.
- Songs and pages are in the Cache API. The service worker in `src/offline` has no dependencies and answers from there. It cuts songs into the parts that browsers ask for: without that Safari does not play them.
- Pages come from the network first, and from the copy only without it, so that visitors never see an old site after an update. The copy is renewed on the next visit, and what has not changed is not loaded again.
- A page that is not in the copy is replaced by `/offline/`. The browser's own error page would stop the music.
- The player knows only the interface in `src/player/offline.ts`. The site hands it the storage, as it does with the music.

## Alternatives

- Only the downloads as files: they leave the player, and on an iPhone they end up in Files.
- Workbox or a PWA plugin: a dependency for about a hundred lines, and the parts of songs would still need care.
- Saving all music on the first visit: traffic and space that nobody asked for.
- Saving the pages only with the first release: then whether the site opens without a network depends on a button about music, and the site on a home screen may not open.

## Consequences

The audio is on another domain, so the R2 bucket has to allow `https://springwinds.band` in its CORS policy. Without it saving fails, while playback goes on working.

Safari may delete what a site keeps after a week without a visit. Sites on the Home Screen are free from that, but have a storage of their own: what was saved in Safari is not there. Checked in the iOS 27.3 simulator on 2027-01-01. So on an iPhone the site advises to add it first, before anything is saved.

Once registered, the service worker stays with the visitor. To take the feature back, publish one that removes itself under the same address; deleting the file is not enough.
