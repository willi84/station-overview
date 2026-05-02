# Station Overview

Static station overview for passenger stations in Germany.

## Requirements

- Node.js 20 or newer
- npm

## Setup

```bash
npm install
```

## Scripts

- `npm run build` builds the static frontend into `dist/`
- `npm run frontend:dev` builds and serves the frontend locally on `http://localhost:4173`
- `npm run update` downloads and refreshes the NetEx source data
- `npm test` runs the Jest test command

## Build Output

The production build writes the following files to `dist/`:

- `index.html`
- `stations.json`

This is the directory used for Vercel deployments.

## Data Source

This project uses the DB Open Station API:

- API: https://developers.deutschebahn.com/db-api-marketplace/apis/product/open-station
- License: CC0

## Author

- Robert Willemelis
- Website: https://robert.berlin
- Repository: https://github.com/willi84/station-overview
