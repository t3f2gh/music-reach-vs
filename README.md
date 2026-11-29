# Music Reach VS

A Kanye West vs Drake comparison site with four music service themes, listener reach estimates, career totals, top songs, album artwork, and audio previews from the supplied song files.

## Run locally

Requires Node.js 18 or newer. Run `Start Site.bat`, then open `http://localhost:4173`. The Node server provides the shared poll API and stores ballots in `data/votes.json`.

## GitHub Pages

Pushing to `main` runs the workflow in `.github/workflows/pages.yml` and publishes the static site and its media files. GitHub Pages hosts HTML, CSS, JavaScript, images, and audio, but it does not execute the Node server. The live Pages copy therefore needs a separately hosted vote API before its poll can accept shared votes. The Node server source is included for deployment to a Node host with persistent storage.

The preference selection in each browser changes the visual theme. Artist choices are counted by the poll service when the API is available.
