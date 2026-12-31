# 4. Content in the repository

Status: accepted, 2026-12-28

## Context

There are few releases, and new ones come rarely. The owner adds them by hand for now and wants an admin panel later.

## Decision

Releases, lyrics, news and photo albums are files in the repository, checked at build time. The band's recordings stay out of git and live in storage. Small test tones are the exception: they are in the repository, in `tests/site`, as few as the tests need, so that the tests work on any computer right after cloning and the tones never get into the published site. What the storage has is written next to the content, see [ADR 6](0006-audio-files.md).

## Alternatives

- A headless CMS or a database: a service to run and pay for before anyone needs it.

## Consequences

Publishing means a commit and a build. An admin panel should write these same files, so choose one that works on top of git.
