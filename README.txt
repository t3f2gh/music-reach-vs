Music matchup site with live voting

Extract this ZIP with all files and folders together. Node.js 18 or newer is required. Run Start Site.bat on Windows, then open http://localhost:4173 in your browser. Keep the server window open while people are using the site. No npm packages need to be installed.

Votes start at zero and are stored in data/votes.json. Each browser gets one ballot and can update its artist or platform choice. Counts are shared among visitors using the same running server and refresh about every 10 seconds. Opening index.html directly will not connect to the voting service.

The production version is deployed through Cloudflare Pages with a D1 database binding named DB. The Pages Functions provide shared votes; apply migrations/0001_voters.sql to the production database. GitHub Pages only serves the static fallback and cannot run the vote API. The audio files are MP3 versions made from the supplied song files; artists contains the supplied Spotify profile images; covers contains the matching album fronts from the [MusicBrainz Cover Art Archive](https://coverartarchive.org/). Artwork rights remain with their respective holders.
