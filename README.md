# Music Reach VS

A Kanye West vs Drake comparison site with Spotify, Apple Music, YouTube Music, and Amazon Music themes; cross-platform audience estimates; top-song comparisons; album artwork; audio previews; and a shared anonymous artist poll.

## Production deployment on Cloudflare Pages

The site source is hosted in `t3f2gh/music-reach-vs`. Connect that repository to Cloudflare Pages with the production branch set to `main`, build command `npm run build:pages`, and build output directory `public`.

Create a D1 database and bind it to the Pages project as `DB` under **Settings → Bindings → D1 database bindings**. Apply `migrations/0001_voters.sql` to the production database, then redeploy the Pages project so the binding is available to the Functions.

The Pages Functions in `functions/api/` provide `/api/votes` and `/api/vote`. Ballots live in D1 and start at zero in a fresh database. Each browser gets one anonymous ballot cookie and can update its artist or platform choice. The poll is not tied to a verified identity, so clearing browser cookies can create a new anonymous ballot.

The GitHub Pages workflow publishes the static site and media as a fallback. GitHub Pages cannot run the Functions or D1, so the shared voting poll works on the Cloudflare Pages deployment.

## Run locally

Requires Node.js 18 or newer. Run `Start Site.bat`, then open `http://localhost:4173`. The Node server provides a local vote API and stores ballots in `data/votes.json`.
