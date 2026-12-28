# 1. Static Astro with the client router

Status: accepted, 2026-12-28

## Context

Music must survive navigation, and pages must be indexable with their markup in the HTML. Content changes only when the band publishes something.

## Decision

Build every page ahead of time with Astro and navigate with its `<ClientRouter />`, which fetches the next page and swaps the contents.

## Alternatives

- Our own partial navigation: the same idea, but history, scroll, focus, `<head>` and scripts become our code to maintain.
- A pure SPA: the markup would not come from the server.
- Server rendering: a server to run for content that rarely changes.
- SvelteKit with prerendering: fits too, and is worth it only with far more interactivity.
- Next.js: ruled out by the owner.

## Consequences

Any static hosting works. Scripts run once and must cope with elements appearing and disappearing. If the router fails to fetch a page it falls back to a full load, which stops the music.
