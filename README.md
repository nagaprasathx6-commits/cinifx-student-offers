# CINI FX Student Offers
Independent India-focused directory of student benefits, software and educational resources. Prices and eligibility are dated editorial facts, not a guarantee of availability.

## Run safely
Serve this folder with any static HTTP server, for example:
```sh
python3 -m http.server 8000
```
Open http://localhost:8000. No accounts, paid APIs or database. A direct file:// opening can display the directory, but the browser may block its automated JSON report, so HTTP is recommended.

## Design and editorial model
- `offers.js`: curated listing data with unique numeric IDs, individual editorial review dates, official provider URLs, region and deadline fields. Preserve original IDs to preserve saved listings.
- `style.css`: responsive graphite/blue and independently specified light theme.
- `app.js`: local search (including Tamil category aliases), listing and source-status filters, pagination, bookmark persistence, details, expiry and retry states.
- `source-status.json`: last public-source observation, separate from editorial verification. A successfully fetched page does **not** verify eligibility, prices or the provider's checkout. Source changes stay flagged until an editorial review dated after that observation. Unreadable reports and reports over 72 hours old are visible as unchecked.
- Only an explicitly extracted, exact-provider Google One published deadline from a recent usable report can update the displayed timing; other claim terms require manual review. Failed reads cannot extend a deadline automatically.
- Do not add unannounced promotions or guessed deadlines. Official provider links open separately. Student proof and payment information are never collected here.
- Bookmarks and theme preference stay in local browser storage; clearing browser storage removes them. No authentication, analytics or private file upload. Illustrative WebP images are existing original CINI FX artwork, not provider product photos; the CINI FX logo is unchanged.

## Daily automatic checks
The existing GitHub Actions workflow checks listed official public pages daily (02:47 UTC / 08:17 IST), records `source-status.json`, and deploys GitHub Pages. Automated source checks respect access restrictions and use no paid service. Changed text is only a review signal. GitHub schedules can be delayed or disabled after inactivity.
Manual refresh: Actions > Student offers daily refresh > Run workflow. Use the existing Pages source (GitHub Actions).

## Validation
```sh
node --check offers.js
node --check app.js
python3 -m unittest -v test_source_watch.py
```
The unit tests do not call any external provider. Do not run the full source monitor simply to test the UI; use the latest report and controlled fixtures for unavailable/stale/date scenarios. An actual full run contacts each public source and may hit access restrictions.

## Deployment and rollback
The existing main-branch Pages workflow deploys the static site. Before publishing, preserve the current commit and run the validation commands with browser regression tests on desktop and mobile. Revert only the upgrade commit (or commits), never force-push or rewrite history. Then verify that the Pages workflow succeeds and that public file contents match the intended revision. Original pre-Elevate baseline: `e52b941a28a71bc64269924f3dfdd3960753dcd1`.
