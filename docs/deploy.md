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

## PWA: not in v1

There is no manifest and no service worker. A service worker adds cache-invalidation risk and the site has no offline requirement in v1. Revisit only if offline study is wanted.

Safari deletes script-written storage, IndexedDB included, for a site that has not been used for 7 days. The app mitigates this but does not cover it:

- It asks the browser for persistent storage with `navigator.storage.persist()`. Whether a granted request exempts a site from the 7-day deletion is unverified.
- It reminds the learner to export after 14 days without an export.

Data Safari has already deleted cannot be recovered. **The export file is the only backup.**
