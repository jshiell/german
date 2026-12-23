# Plan 53: Run offline as an installable PWA

Branch `53-offline-pwa`.

## Problem

"Make the application runnable offline as a PWA." Plan 9 decided on no manifest and no service worker in v1 (decision 2; `docs/deploy.md`, "PWA: not in v1"). This plan reverses that.

- The build is a static SPA: `build/200.html` and `build/_app`, no prerendered pages (`vite.config.ts`, `adapter({ fallback: '200.html' })`; `src/routes/+layout.ts`, `ssr = false`). There is no `static/` folder, manifest or icon.
- All content is compiled into the client bundle through `virtual:content`, and progress is in IndexedDB, so caching the build files is enough to work offline.
- SvelteKit 3.5.2 builds `src/service-worker/index.ts` into `build/service-worker.js` and registers it from the page on `load`, as `type: 'module'` (`runtime/server/page/render.js`). `$service-worker` is gone: the file list is `immutable` and `assets` from `$app/manifest` (`{ path }` objects with no leading slash), the version is `version` from `$app/env`, and `self` comes from `$app/service-worker`. `200.html` and `_app/version.json` are in neither list.
- `assets` lists every file in `static/`, dotfiles included.
- Kit's client fetches `_app/version.json` when a page has status 400 or more, or a route fails to load; if the version differs from its own, it updates the worker and reloads the page (`runtime/client/client.js`, `runtime/app/state/client.svelte.js`).
- Kit requires the root `tsconfig.json` to exclude `src/service-worker`, which needs its own `tsconfig.json` extending `$app/tsconfig/service-worker`. `svelte-check` then no longer type-checks the worker.
- `AGENTS.md` names a bare `tsconfig.json`, and the doc check (`src/lib/agents-doc.ts`, `unresolvedPaths`) wants exactly one file of a bare name, so a second `tsconfig.json` fails `npm test`.
- `sirv` without `dev` records each file's size at start-up, so a file changed while it serves is cut off.
- Spike on 2026-12-23 (throwaway, removed): with a worker that precaches the file lists and `200.html`, headless Chromium loaded `/`, `/settings`, a study page, a grammar point and an unknown path while offline; 62 files cached.
- The site has no images so far (`README.md`, `docs/agents/ui.md`).

Unverified assumptions:

- That some hosts answer `/200.html` with a redirect. A redirected response cannot answer a navigation, so the worker stores a fresh copy either way.
- How Safari treats an installed app's storage, including whether an iPhone Home Screen app has its own, separate from Safari.
- That Firefox supports module service workers only from version 147 (read as a search summary).

## Decisions

1. **Offline and installable** (user): service worker, manifest and icons.
2. **Updates apply silently** (user): no `skipWaiting`. A new worker downloads on one launch and takes over once every tab and app window is closed; a reload alone does not switch.
3. **Icon: a plain letter mark** (user): a white "D" on the accent blue `#2250c8`, drawn as a path (no font). It is used only for the app icon.
4. **No install UI** (user). The README says how.
5. **Precache** `immutable`, `assets` and `200.html` at install, about 1 MB (measured in cycle 10). Names in `assets` starting with `_` or `.` are left out: they are host settings such as `_redirects`, which a host does not serve.
6. **Install fails as a whole** if any file is not OK, if a file other than the shell comes back as `text/html` (a rewrite rule answering for a missing file), or if the shell text does not contain this worker's version (a deploy landed mid-install). Every file is fetched past the HTTP cache except `immutable` ones, whose names are content-hashed.
7. **Serving**, from the current version's cache by name: a same-origin GET for a precached file comes from the cache, and from the network if the entry has gone; `_app/version.json` is answered by the worker with its own version; any other same-origin navigation gets the cached `200.html`, or goes to the network if it has gone; everything else goes to the network untouched.
8. **Old caches** named `german-*` other than the current version are deleted on activate. The worker claims open pages, so a first visit works offline without a reload.
9. **No worker behaviour in development:** `immutable` is empty under `npm run dev`, and the worker then adds no listeners.
10. **The logic is in `src/lib/offline/cache.ts`** and unit tested, taking plain `{ method, url, mode }` for requests; `src/service-worker/index.ts` only wires events. `npm run check` gains `tsc --noEmit -p src/service-worker`, whose `tsconfig.json` repeats `noUncheckedIndexedAccess` and `erasableSyntaxOnly`.
11. **A bare name in the agent docs that is also a root file means the root file** (cycle 1).
12. **Existing e2e specs block service workers** (user, with the review findings); only `e2e/offline.spec.ts` allows them. Otherwise each test would precache the app, and `page.route` would not see requests.
13. **No offline indicator and no update message.**
14. **Manifest values:** name and short name "German Review", `start_url` and `scope` `.`, `display` `standalone`, `background_color` and `theme_color` `#f6f6f3` (the light `--bg`); two `theme-color` meta tags for the light and dark schemes. Links in `src/app.html` use `%sveltekit.assets%/`, so deep routes resolve them.

## Cycles (one commit each, suite green at every commit)

1. **Doc check: a root file wins.** Red: in `src/lib/agents-doc.test.ts`, `tsconfig.json` against `tsconfig.json` and `src/service-worker/tsconfig.json` resolves; two non-root matches still do not. Change: `src/lib/agents-doc.ts`. Files: those two.
2. **What to precache.** Red: `src/lib/offline/cache.test.ts`: the URLs of `immutable`, `assets` and `200.html`, resolved against the worker's URL (also under a base path), without duplicates (`cache.addAll` rejects them), without `_` and `.` names from `assets`; empty when `immutable` is empty. Change: `src/lib/offline/cache.ts`. Files: those two.
3. **Which responses to store.** Red: decision 6's three rejections, and a redirected shell is copied to a response that is not redirected (a stub in the test). Change: `cache.ts`. Files: `cache.ts`, `cache.test.ts`.
4. **How to answer a request, and which caches to drop.** Red: the cases of decision 7, a missing shell included, and the stale names of decision 8. Change: `cache.ts`. Files: as cycle 3.
5. **Block workers in the existing specs (guard).** `serviceWorkers: 'block'` in `playwright.config.ts`. The suite is unchanged. Files: `playwright.config.ts`.
6. **The worker.** Red: `e2e/offline.spec.ts` (`test.use({ serviceWorkers: 'allow' })`) serves `build/` from an in-process `http.createServer` with `sirv(dir, { dev: true, single: '200.html' })` on port 0, loads `/`, waits until the page is controlled, stops it (`close` and `closeAllConnections`), then deep-loads `/settings`, a study page, a grammar point and an unknown path, grades one card, and reloads: the grade is still recorded. Change: `src/service-worker/index.ts`, `src/service-worker/tsconfig.json`, `tsconfig.json` (`exclude`), `package.json` (`check`; `sirv` in `devDependencies`, installed with a scratch npm cache), `AGENTS.md` (an area-rules row pointing `src/service-worker/` and `src/lib/offline/` at `docs/agents/ui.md`). Files: those, `package-lock.json` if tracked, the spec.
7. **An update waits, then takes over (guard).** Serve a copy of `build/` with the server of cycle 6; take control; rewrite the version string in the copy's text files; call `registration.update()`. Poll for `registration.waiting`; the controller is unchanged. Close every page, then retry with `expect(...).toPass()`: open a page, read the version with `fetch('/_app/version.json')` inside it, and close it again while it is the old one (activation is asynchronous, and a page opened too early keeps the new worker waiting). Then only the new cache remains. Confirm once that adding `skipWaiting` fails the test. Files: the spec.
8. **No reload loop (guard).** With a newer version in the copy and the old worker in control, `/zz-nope` shows "Page not found" after exactly one `load` event, counted by a listener attached before `goto`. Confirm once that letting `version.json` through to the network fails the test. Files: the spec.
9. **Manifest and icons.** Red: from a deep route, the page links a manifest and an `apple-touch-icon`; the manifest has the values of decision 14; each icon loads and has its declared size (192, 512, maskable 512, and 180 for Apple); with the server stopped, `fetch` inside the page still loads them. Change: `static/manifest.webmanifest`, `static/icons/icon.svg` and PNGs rendered from it with Playwright by a throwaway script, `src/app.html`, `AGENTS.md` (`static/` in the area row). Files: those and the spec.
10. **Documents** (docs only; run `npm test` for `src/readme.test.ts` and the doc check).
    - `docs/deploy.md`, replacing "PWA: not in v1": how offline and updates work ("the launch after the one that downloads it"); `service-worker.js` and `manifest.webmanifest` served revalidated; HTTPS required; files starting `_` or `.` are not precached; to retire a worker, deploy one that deletes the `german-*` caches and unregisters, with Kit's `serviceWorker.register` set to false for that build (otherwise every page load registers it again; deleting the file is not enough), and note that it waits for all tabs to close like any update; older Firefox stays online only (unverified); the measured precache size; keep the storage and backup warning.
    - `README.md`: offline use; installing, with "export first and import in the installed app" for iPhone, labelled unverified; "no images" corrected; `check` now also type-checks the worker; a rebuilt `build/` served on the same port shows the old version until its tabs close.
    - `docs/agents/ui.md`: an "Offline" section (no skip of the waiting phase, logic in `src/lib/offline/`, only `offline.spec.ts` allows workers and it stops its own server, the app icon is the only image); lines 22 and 37 updated. Any identifier in backticks must exist in `src`, `e2e` or `scripts`.
11. **Determinism (guard).** `npm run test:e2e -- --repeat-each=10 offline.spec.ts`, then `npm run verify`. Record both in Deviations.

## Tests touched by user-visible text

None: no page text changes. The existing e2e specs run with service workers blocked. `src/readme.test.ts` checks the README's scripts and links.

## Deviations

- Cycle 6 (`9603e72`): the spec's server is in a helper, `e2e/serve.ts`.
- Cycles 7 and 8 (`8d9ab22`, `9e3fcf0`): each guard was seen to fail once, with `skipWaiting` added and with `version.json` left to the network.
- Cycle 10 (`240d7b9`): the precache is 66 files, 975 KiB, in a build of the real content. `docs/deploy.md` says "about 1 MB", and the backup warning has its own heading, "Storage and backup". `_app/version.json` is listed with the files to serve revalidated.
- Cycle 11: `offline.spec.ts` passed 40 of 40 with `--repeat-each=10`; the gate passed with 543 unit and 252 browser tests. Not in the plan: under `npm run dev` the worker activates, stores no cache and logs no error.
- After the audit (the commit titled "Correct the offline notes"): the retiring-worker note in `docs/deploy.md` no longer says the replacement always waits, as the plan had it; one calling `skipWaiting` does not. Two README sentences were inaccurate, and the spec now stops its servers when a test fails.
