# Cosmos · 尺度之外

> 站在地平线，仰望星空。 Beyond the Scale.

Cosmos is the public brand and documentation website for six software products. Horizon is exclusively a literary and visual motif, not an integrated service.

## Development

Use Node.js 22 or newer. Run `npm install`, `npm run dev`, `npm run check`, and `npm run build`. The static output is `dist/`.

## Architecture

- `src/pages`: static routes, including independently addressable macrocosm and microcosm chapters.
- `src/content`: public product registry and editorial copy; never include private source, infrastructure or credentials.
- `src/components`: shared visual and semantic components.
- `src/engine`: progressive-enhancement WebGL scene; static fallback and reduced-motion support.
- `src/styles`: shared visual tokens.

## Deployment

Cloudflare Pages can build this public repository directly: production branch `main`, build command `npm install && npm run build`, output directory `dist`. Use a preview domain first. SoftwareCenter remains the release and approved-document distribution center. Do not change existing production DNS or remove previous websites before migration and link verification.

## Scope

The first milestone establishes the Horizon prologue, six macrocosm chapters and microcosm navigation. Technical descriptions are editorial summaries, not complete validated manuals. Import only explicitly approved public documents in a later milestone. No corporate intranet access, integration or implementation is included.
