# 2. The player's sound lives outside the page

Status: accepted, 2026-12-28

## Context

The router replaces the document's body on every navigation.

## Decision

- One `Audio` object, created in `src/player/player.ts` and never added to the page.
- State in Nano Stores. The interface subscribes to it, so a page that has just arrived shows the right state.
- The interface is custom elements without Shadow DOM, over markup that comes ready in the HTML.

## Alternatives

- A UI framework: more code on every page for a few buttons and one bar.
- Web Audio or `ManagedMediaSource`, for gapless playback: see below.
- Shadow DOM: isolates styles, which CSS Modules already do, and complicates ready-made HTML.

### Gapless playback, checked December 2026

Reconfirmed 2026-12-28: one plain `Audio` element, with a short pause between tracks. Only one place in the band's music flows from one track into the next, and it is not critical. What follows comes from documentation, bug trackers and developers' reports. We have not tested it.

**Web Audio: rejected.** It would give gapless playback, crossfades, an equaliser, visualisation and our own volume on iPhone.

- Fixed, but only with `navigator.audioSession.type = "playback"`: sound stopping with the screen locked, reportedly since iOS 17.5 ([261554](https://bugs.webkit.org/show_bug.cgi?id=261554)), and silence caused by the mute switch, since iOS 17 ([237322](https://bugs.webkit.org/show_bug.cgi?id=237322)).
- Still open: sound may not come back after returning from the background ([263627](https://bugs.webkit.org/show_bug.cgi?id=263627)) or after closing another tab with audio ([276687](https://bugs.webkit.org/show_bug.cgi?id=276687)). One report from December 2026 has Safari dropping the start of tracks when `Audio` is routed through Web Audio (comment in [221334](https://bugs.webkit.org/show_bug.cgi?id=221334)).
- Decoding needs the complete file and about 85 MB of memory for four minutes of 44.1 kHz stereo. Seeking, pausing and buffering become our code.

**`MediaSource` and `ManagedMediaSource`: not now, but the preferred route if gapless playback is ever needed.** The sound still plays through `Audio`.

- [`ManagedMediaSource`](https://developer.mozilla.org/en-US/docs/Web/API/ManagedMediaSource) is Safari only: 17 on Mac, 17.1 on iPhone. Chrome and Firefox use `MediaSource`.
- Fetching, seeking, buffer cleanup, track boundaries and the lock screen's position become our code, and [encoder padding must be trimmed](https://web.dev/articles/mse-seamless-playback).
- Firefox did not accept MP3 there in a [2024 table](https://www.gatlin.io/content/browser-media-capabilities), so we would probably need AAC in fragmented MP4 too.
- Safari requires AirPlay to be turned off with `disableRemotePlayback`, or a separate source for it.

Revisit when more tracks flow into each other. The first step then is a throwaway test page on a real iPhone with the screen locked, because loading the next track in the background there is unverified.

## Consequences

Navigation cannot interrupt the sound. There may be a short gap between tracks. A reload stops playback.
