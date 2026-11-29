# Music Reach VS

A Kanye West vs Drake comparison site with Spotify, Apple Music, YouTube Music, and Amazon Music themes; cross-platform audience estimates; top-song comparisons; album artwork; audio previews; and a shared anonymous artist poll.

## Live site

Visit [music-reach-vs.pages.dev](https://music-reach-vs.pages.dev/). The project is connected to the `t3f2gh/music-reach-vs` GitHub repository and automatically deploys updates from `main` through Cloudflare Pages. The former GitHub Pages URL redirects to the live site.

## Shared voting

The Pages Functions in `functions/api/` provide `/api/votes` and `/api/vote`. A Cloudflare D1 database is bound to the project as `DB`; its `voters` table starts empty. Each browser gets one anonymous ballot cookie and can update its artist or platform choice. The poll is not tied to a verified identity, so clearing browser cookies can create another anonymous ballot.

## Run locally

Requires Node.js 18 or newer. Run `Start Site.bat`, then open `http://localhost:4173`. The Node server provides a local vote API and stores local ballots in `data/votes.json`.
