# CINI FX Student Offers
Independent India-focused student benefits guide, verified 24 December 2026.
 
## Run
Open index.html in a browser. No server, build command, accounts or API keys are required. The single-file companion HTML has images, styles and data inlined and can also be opened directly.

## Edit
- offers.js: listings, official links, exact deadlines, prices, eligibility, theme. Add new items with unique numeric id.
- style.css: layout, brand styling, responsive behavior.
- app.js: search, filtering, saved offers (browser local storage), details, and deadline handling.

## Publish to GitHub Pages
Create a new public repository (e.g. cinifx-student-offers) under the intended GitHub account. Upload the contents of this folder to its root. Settings > Pages > Deploy from a branch > main / (root). Do not overwrite the existing CINI FX portfolio. Wait for Pages to publish and open the actual URL shown by GitHub.

## Editorial verification
Data is a dated snapshot, not a promise of ongoing availability. 2027 listings are confirmed semester courses, not speculative promotions. Check each listed official source before updating. Student documents and payments must only be submitted to official providers. No personal information is collected by this site.


## Independent daily refresh (no paid account required)
The workflow `.github/workflows/daily-student-offers.yml` checks listed official public pages once daily (02:47 UTC / 08:17 IST), saves `source-status.json`, then publishes via GitHub Pages using a standard Ubuntu runner. Expiry statuses work in the browser. Robots/access restrictions and unavailable pages remain clearly labelled; changed pages are not automatic proof of new offers. One explicitly worded Google terms deadline can update automatically; other price/eligibility changes need review. Keep Pages source on GitHub Actions. Manual refresh: Actions > Student offers daily refresh > Run workflow. Only the useful static files are deployed. The monitor stores public source status, not user data. GitHub scheduling can be delayed or disabled after inactivity; check Actions occasionally.

### No AI subscription required
Google Gemini API terms prohibit API clients directed towards or likely to be accessed by under-18 users (https://aistudio.google.com/docs/terms#age-requirements). This directory includes school students, so the independent updater does not use Gemini API or any paid API. It automatically checks approved public sources and flags text changes with short factual excerpts. Curated price and claim eligibility still require verification; the source status is not a claim guarantee.
