# 3. Cloudflare for the site and the audio

Status: accepted, 2026-12-28. Nothing is deployed yet.

## Context

Free downloads, FLAC included, make traffic the main cost. A CDN is required.

## Decision

Host the static site on Cloudflare and the audio in R2, which does not charge for outgoing traffic.

The site is static files on Cloudflare Workers, which Cloudflare recommends over Pages for new sites. GitHub Actions publishes it with Wrangler after all checks have passed. Cloudflare's own builds need no key in GitHub, but do not wait for the tests, so a broken player could go live.

## Alternatives

- Amazon S3 with CloudFront: works, but its free plan limits monthly traffic.
- Yandex Cloud: reachable from Russia, but the owner does not want to depend on it.
- Another static host for the site, such as Netlify, with only the audio in R2: works, but adds a second account, while the domain has to be on Cloudflare for R2 anyway.

## Consequences

Cloudflare has been throttled in Russia since 2025. The owner accepts that listeners there will need a VPN. R2 needs the band's domain on Cloudflare for production traffic.

R2 has no hard spending cap. Reads beyond the free 10 million a month cost $0.36 per million, so an attack could cause a small bill; the launch step lists the protection. CloudFront's free plan never bills for overage, but its monthly limits are too tight for FLAC downloads.
