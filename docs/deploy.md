# Deployment

The site is a static single-page app. `npm run build` writes it to `build/`. There is no server code.

## What the host must do

1. Serve the files in `build/` as they are.
2. For any path that is not a file, respond with the contents of `/200.html` and status **200**. Every route (`/flashcards/a1-food/study`, `/grammar/practice`, an unknown path) is rendered in the browser.
3. Not add or remove trailing slashes. `src/routes/+layout.ts` sets `trailingSlash = 'never'`: the app drops a trailing slash itself, and links never have one. A host rule that redirects `/settings` to `/settings/` loops with the app.

`e2e` serves the build this way with `sirv build --single 200.html`.

## Caching

- `200.html`: short-lived or revalidated on every load (`Cache-Control: no-cache`). It names the current hashed bundles.
- `_app/immutable/*`: file names are content-hashed, so cache for a year with `immutable`.
- `service-worker.js`, `manifest.webmanifest` and `_app/version.json`: revalidated, like `200.html`.
- Everything else (`robots.txt` and so on): the host default.

## Soft 404s

An unknown path returns 200 with the in-app "Page not found" page, so crawlers see a soft 404. This is accepted for v1: the site is a private study tool, not a search target.

## Example rules (unverified)

These come from each host's documentation and have not been run against a real deployment. Check them on the host before relying on them.

- Netlify: `_redirects` with `/*  /200.html  200`.
- Cloudflare Pages: a `_redirects` file with `/*  /200.html  200`.
- Vercel: `vercel.json` with `{ "rewrites": [{ "source": "/(.*)", "destination": "/200.html" }] }`.
- nginx: `location / { try_files $uri /200.html; }`.
- Caddy: `try_files {path} /200.html`.

No host-specific file is committed. Add the one for the chosen host when deploying.

## Offline use

The site is a PWA: a service worker (`src/service-worker/`) stores the whole app, about 1 MB, on the first visit, and it then runs with no network. It can be installed from the browser.

- **HTTPS is required.** Browsers run service workers only over HTTPS, or on localhost.
- **Updates** download in the background and take over once every tab and app window is closed, so usually on the launch after the one that downloads them. A reload alone does not switch.
- **A missing file fails the whole update**, and the old version stays. So does a rewrite rule answering HTML in place of a file.
- **Files starting with `_` or `.`** in `static/`, such as `_redirects`, are not stored for offline use, nor are files in folders so named: hosts often do not serve them.
- **To retire a bad worker**, deploy one that deletes the `german-*` caches and unregisters itself, with Kit's `serviceWorker.register` set to `false` for that build. Otherwise every page load registers it again. Deleting `service-worker.js` is not enough. Like any update, the replacement waits until every tab is closed, unless it calls `skipWaiting`, which a retiring worker can safely do if it also reloads nothing.
- **Older Firefox** is expected to stay online only: the worker is registered as a module, which Firefox is reported to support from version 147. Unverified.

## Storage and backup

Safari deletes script-written storage, IndexedDB included, for a site that has not been used for 7 days. The app mitigates this but does not cover it:

- It asks the browser for persistent storage with `navigator.storage.persist()`. Whether a granted request exempts a site from the 7-day deletion is unverified, as is how an installed app is treated.
- It reminds the learner to export after 14 days without an export.

Data Safari has already deleted cannot be recovered. **The export file is the only backup.**
