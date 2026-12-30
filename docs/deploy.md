# Deployment

The site is a static single-page app. `npm run build` writes it to `build/`. The site itself needs no server code; only the optional [syncing](#syncing) does.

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

For these hosts, add the file for the chosen one when deploying.

## With Docker

`deploy/` holds everything that builds and runs the site in a container: `Dockerfile` and its `Dockerfile.dockerignore`, `nginx.conf`, `compose.yaml`, `update.sh` and `sync/`. Compose runs two services from the one image: `web`, the site, and `sync`. The nginx rules in `deploy/nginx.conf` have been run in this container.

The container serves plain HTTP on port 8060, by default on `172.17.0.1`, the Docker bridge address of a standard Linux install. Put a reverse proxy that provides HTTPS in front of it, and let it take request bodies of 32 MB (in nginx, `client_max_body_size 32m;`). On a machine without that address, export `GERMAN_BIND` in the shell for every command below and for every `docker compose` command:

```sh
export GERMAN_BIND=127.0.0.1
```

Deploy from a clone kept only for this. The script checks out what it deploys, which detaches `HEAD`, and it refuses to run with uncommitted or untracked files, because they would be built into the image.

- **First deploy and updates:** `./deploy/update.sh` deploys `origin/main`. It prints the commit that was running and the one now deployed. A failed build leaves the running site as it is.
- **Rollback:** `./deploy/update.sh <branch, tag or commit>` rebuilds that commit. It reaches back to the commit that added `deploy/update.sh`, and runs it with that commit's `compose.yaml`. A run that changes `update.sh`, forwards or back, still uses the old script; the new one applies from the next run.
- **Restore:** if a new container does not become healthy, the script prints a command that checks out the previous commit and starts the image already built from it. Run it from the root of the clone. A first deploy has nothing to restore. On the run that first adds the `sync` service the script printing it is the older one, so add `--remove-orphans` to the command, or the new container keeps running.
- **The database version:** rolling back or restoring past an increase of the IndexedDB version (the number passed to `openDB` in `src/lib/progress/idb-store.ts`) makes progress unavailable on devices that have opened the newer one, until that version is deployed again. The data is kept. `update.sh` cannot roll back past any of today's increases, as they are older than the script.

## Syncing

The `sync` service keeps one file for each sync code in the `progress` volume of the Compose project. nginx passes `/sync` to it; the site works without it. Devices need HTTPS, or localhost.

- **Copying the data out**, to a directory outside the clone (in it, the copy would stop the next deploy): `docker compose -f deploy/compose.yaml cp sync:/srv/progress /path/to/copy`.
- **Deleting it:** `docker compose down -v` removes the volume. `update.sh` never does. Devices keep their own progress, and one that is still syncing stores it again.
- **Rollback:** deploying a commit with no `sync` service removes its container and keeps the volume. After a rollback past a change of the document or export version, devices that have the newer one stop syncing until it is deployed again.
- **Going back to a backup for good:** stop syncing on every device, import the backup on every device, then start syncing with a new code.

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

Data Safari has already deleted cannot be recovered from the browser. **The export file is the only backup:** the copy kept for syncing follows every change, a mistake included.
