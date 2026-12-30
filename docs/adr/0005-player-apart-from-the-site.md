# 5. The player is a part of its own

Status: accepted, 2026-12-29

## Context

The same blocks, such as a release with its tracks, are needed inside the player and on pages. Pages need them as ready HTML for search engines, the player's window needs them in the browser. The owner may later turn the player into an open-source library.

## Decision

- `src/player` knows nothing about the site: not the band's name, addresses, content files or Astro. The site hands over the list of releases, with every address in it, through `setReleases`.
- A block is a function from data to markup (`markup.ts`) and a custom element that brings the markup to life. The function runs both at build time and in the browser, so a block is described once.
- A small `html` template function escapes values. The Astro components in `src/components` only wrap the blocks.

## Alternatives

- Astro components, copied into the window through a `<template>` in every page: more than half of each page was that list.
- The list as a separate HTML file, loaded on demand: a delay and one more thing that can fail, for data the player already has.
- A `<template>` filled in the browser, on pages too: nothing exists to fill it at build time, so pages would arrive empty.
- Lit: does all of this and more, but it is a dependency, and its rendering outside the browser is experimental.

## Consequences

The blocks' markup is not checked by Astro's compiler or by the linter's accessibility rules, only by tests. Moving the player into a package later means moving a folder, but its texts are in English only and its look relies on the site's CSS variables and base styles, listed in [its README](../../src/player/README.md).
