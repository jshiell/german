# Plan 78: Sync progress between devices

Line numbers are from `b6a0ed7`.

## Problem

Progress should follow the learner from one device to another without exporting and importing files.

What exists:

- Progress is in IndexedDB behind `ProgressStore` (`src/lib/progress/store.ts:6`). The only way to
  move it is the export file, and an import replaces everything (`idb-store.ts:149`).
- A record holds one card's or point's schedule and an `updatedAt` (`schema.ts:26`). The review log
  only grows (`idb-store.ts:134`, `:142`). Neither the level nor the limits have a time of change
  (`idb-store.ts:186`, `:216`).
- Every reader of the log compares times, not positions: `newItemsToday`
  (`scheduling/queue.ts:30`), `missedFirst` (`flashcards/gender.ts:33`), `currentStreak`
  (`stats/streak.ts:13`) and `weakSpots` (`review/weak-spots.ts:16`). Order matters only
  to `missedFirst`, for two answers at the same millisecond, and to which instant of a day
  `currentStreak` keeps, which does not change the streak. Entries can be merged in any order.
- The site is static files served by nginx in one container (`deploy/compose.yaml`,
  `deploy/Dockerfile:9`). An unknown path answers 200 with `200.html` (`deploy/nginx.conf`), as any
  other host of this app does, so “no sync service” does not look like an error.
- The service worker leaves alone any request that is not precached, not a navigation and not
  `_app/version.json` (`src/lib/offline/cache.ts:68-75`).
- The roadmap left accounts and sync for later, sketched as a Node adapter with SQLite
  (`docs/plans/1-german-review-site.md:48`, `:114`).

A spike (2026-12-26, sandbox Docker) baked a small TypeScript service into the nginx image:

- `apk add nodejs` in `nginx:alpine` gave Node 24.24, which runs `.ts` files as they are. The image
  went from 103 MB to 190 MB.
- A second Compose service from the same image, run as the `nginx` user, could write to a named
  volume whose directory the image creates for that user. The data survived `--force-recreate`.
- With the upstream in an nginx variable and Docker's resolver, `nginx -t` passes at build time with
  no such host. A 5 MB `PUT` and its `Authorization` header arrived, and with the service stopped
  `/sync` gave 502 while the site stayed up.

Sizes: a record is about 375 bytes and a log entry about 67. The content has 1725 words and at most
88 grammar points, so with both meaning cards of every word started the records come to about
1.3 MB. 100 reviews a day add about 2.4 MB a year.

## Decisions

Answered by the user:

- **Pairing:** a sync code. Settings starts syncing and shows it; other devices enter it once.
- **Server:** a small Node service with no dependencies in `deploy/sync/`, keeping one JSON file per code
  in a Docker volume. The site stays static. This replaces the roadmap's sketch.
- **The same card reviewed on two devices before they sync:** the latest review wins the schedule,
  and both reviews stay in the log.
- **The level and the daily limits sync too**, each by its latest change.
- **Import while syncing** merges, with a warning in Settings.
- **Wrong clocks** are accepted and documented, not worked around, except that a card must stay
  gradable (see “A clock set in the future”).
- **Review findings,** from both reviews: all folded, except the one under “Rejected” below.

Settled by me (override at approval):

- **What is sent:** the whole progress as one document, not changes. The server only stores text,
  so merging lives in one place, the app. On a home network the sizes above are fine for years. A
  delta protocol can replace it behind the same button if they stop being so.
- **Who merges:** the device. It fetches the document, merges it into its store, and sends the result
  back if it differs. The server refuses the send if the document has changed since (409), and the
  device starts again, at most five times. What is sent is the document as it stood in the merge's own
  transaction, never a later read, so it always holds everything the server had, even if an import
  replaces the store meanwhile.
- **How a version is named:** by the SHA-256 of the text, which both sides can compute. A device
  whose own document has the server's hash is in sync and sends nothing. No revision is stored, so
  restoring or losing the server's files cannot confuse a device.
- **The document:** `{ format: 1, changedAt: { level, cards, points }, progress }`, where `progress`
  is an export without `exportedAt`, which would make every text differ. Reading adds a constant
  `exportedAt` and uses the export's own migrations and checks (zod refuses `.omit()` on a schema
  with refinements, checked). `format` and `schemaVersion` are compared before the strict check, so
  that a newer document is not taken for a damaged one.
- **One text for the same progress:** object keys are sorted at every depth, and rows by code unit,
  not by locale. “Different” below means different text in this form.
- **Protocol**, one path, `/sync`, with the code in `Authorization: Bearer` so that it stays out of
  access logs:

  | Request                                    | Answer                                            |
  | ------------------------------------------ | ------------------------------------------------- |
  | `GET` with `Sync-Have: <hash>`             | 204 if it matches, else 200 and the document      |
  | `GET`, nothing stored                      | 404                                               |
  | `PUT` with `Sync-Base: <hash>` or `none`   | 204, or 409 if the stored document is another one |
  | no well-formed code                        | 401                                               |
  | a body over 32 MB, or one that is not JSON | 413, 400                                          |

  Every answer carries `Sync-Service: 1` and `Cache-Control: no-store`. An answer without the first
  is not from the service, so the app says “This site has no sync service” (as under `npm run dev`);
  a 502 or 413 from a proxy keeps its own message.

- **The code:** 16 characters (80 random bits) from Crockford's base 32, shown in groups of four.
  Entering it ignores case, spaces and dashes and reads O as 0 and I or L as 1. It is the only
  secret: anyone with it can read and change that progress, and Settings says so. The server names
  the file by the code's hash, so its files do not reveal codes.
- **Who can use the service:** anyone who can reach the site, since codes are made on the device.
  They could fill the disk with documents under made-up codes. Accepted on a home network.
- **Joining needs an existing document,** so a mistyped code is an error, not a new empty one. A
  device already syncing that gets 404 stores its document again, which repairs a lost server.
- **Joining with progress already on the device** merges the two; nothing is dropped. If a join
  fails after merging, that progress stays on the device, and trying again is safe.
- **Merge rules,** ties going to the server:
  - A record's `schedule` comes from the side with the later `lastReviewAt`; missing or unreadable
    is earliest. “I know this” sets `lastReviewAt` too (checked), so it counts as a review.
  - Its `suspended` comes from the side with the later `updatedAt`, and the later `updatedAt` is
    kept. So a suspension never replaces a newer schedule.
  - For each key, time and grade, the log keeps the larger of the two numbers of copies.
  - A setting comes from the side with the later time of change. The time is null if nothing
    readable is stored, which loses to anything, so a default never replaces a choice, and 0 if it
    was stored before this feature or by an import. Two nulls change nothing, and the document
    writes a fixed value beside a null, as app versions may differ in their defaults.
  - Records are never deleted.
- **A review can bring back a suspended card.** A review saves the suspended state it found
  (`scheduling/review.ts:26`, `:30`), so reviewing a card on a device that has not yet heard of its
  suspension unsuspends it. Accepted: nothing is lost, and it can be suspended again.
- **A clock set in the future:** what that device reviews or sets keeps winning until that date, so
  later reviews of those cards elsewhere do not move their schedule. The log is not affected. Today
  the scheduler refuses to grade a card last reviewed on a later UTC day than `now` (checked: “elapsedDays
  must be finite and non-negative”), which two clocks 20 seconds apart can cause around midnight UTC.
  Such a review is taken as made at `now` instead.
- **Times of change for settings** are stored beside them, like `lastExportAt`: not exported, so
  neither version number changes. The store takes a `Clock`, defaulting to `systemClock`.
- **Stopping and importing against a sync under way,** in this tab or another: `mergeDocument` and
  the last-sync time each check, in the transaction that writes, that the stored code is still the
  one the sync began with, and otherwise do nothing. The syncer reads the code for each sync. A code
  is stored only if none is, so two tabs that both start cannot replace each other's.
- **Import while syncing** replaces this device's progress and then merges, so all that the server
  has and the backup lacks comes back, and the synced settings win. While syncing, Settings says by
  the import: “Syncing is on, so progress from your other devices will be added back.” To go back to
  a backup for good: stop syncing on every device, import the backup on every device, then start
  with a new code. The docs say this.
- **Not synced:** extra new cards asked for today (`allowance`), `lastExportAt`, and sync state. New
  items introduced on any device count against the day's limit on all, as the log is shared.
- **App versions:** a device that meets a newer document changes nothing and says to close every
  window and open the app again, which is how it updates (`docs/agents/ui.md`, Offline). After a
  rollback of the site past a version change, devices stop syncing until it is deployed again.
- **When it syncs:** when the app opens, comes back into view, goes out of view or comes online, and
  30 seconds after the last change, so not between the cards of a session. One sync runs at a time,
  and one asked for meanwhile runs after it. A phone may stop the page before the sync on leaving
  finishes (assumed); the change then goes the next time the app opens there.
- **A request gives up after 20 seconds,** so that a server that never answers does not block later
  syncs.
- **HTTPS is needed** (or localhost), as `crypto.subtle` is missing elsewhere. The app says “Syncing
  needs HTTPS.”
- **What refreshes:** home reloads its numbers, and Settings its choices, when a sync brings
  something in. Only the tab that merged refreshes; another open tab does so when next opened. A
  study session under way keeps its queue, so it can still offer a card just reviewed elsewhere;
  grading it is an ordinary early review.
- **Failures** never interrupt: the app works as before, and only Settings shows the reason. A
  failure to save only the last-sync time is not shown as a failed sync.
- **A damaged document on the server** stops syncing with an error. The way out is to stop syncing
  everywhere and start a new code; no device has lost anything. The service writes, syncs to disk
  and renames, so a power cut does not cause it.
- **The export reminder stays.** The server's copy is not a backup: a mistake syncs to it.
- **Out of scope:** deleting a server document from the app, a QR code or link for joining, sync
  away from home (it needs the server to be reachable, for example by VPN), and listing devices.
- **Docker:** the service runs from the site's own image, so the `previous` tag covers both.
  `update.sh` and its restore command gain `--remove-orphans`: without it, going back to a commit
  with no `sync` service leaves its container running (checked), and the flag keeps the volume.
- **Node version:** the tests run on Node 26 and the service on Alpine's, now 24. It needs only what
  runs `.ts` files unflagged, and uses no newer API.
- **Where code lives:** `deploy/sync/` for the service, which reads no app code and needs no
  `node_modules`; `src/lib/sync/` for the app's side.

Rejected in review:

- **Stamping changes with `max(now, previous + 1)`** against wrong clocks. It would not cover
  schedules, which go by `lastReviewAt`, and devices set their clocks themselves.

## Cycles (one commit each, suite green at every commit)

### The service

All in `deploy/sync/documents.ts` and `deploy/sync/documents.test.ts`, over a real port with a
temporary directory.

1. **Store and return a document.** Red: a `PUT` with `Sync-Base: none` then a `GET` returns the same
   text, also from a new server on the same directory; a `GET` for another code is 404. Change:
   `createSyncHandler({ dir })`, a request handler that other servers can use too, writing to a
   temporary file, `fsync`, then rename. Nothing from cycles 2 to 7 yet: the file is named by the code
   as sent. `deploy/**/*.test.ts` joins `vite.config.ts:12` and `deploy/**/*` joins
   `tsconfig.json:9`.
2. **Check the code.** Red: a missing or malformed code is 401; no file name contains the code.
3. **Mark the answers.** Red: every answer, errors included, has the two headers.
4. **Answer “nothing new”.** Red: `Sync-Have` with the current hash gives 204 with no body.
5. **Refuse what is out of date.** Red: a `PUT` whose base is not the stored hash gives 409 and
   changes nothing, `none` over an existing document included; of two `PUT`s sent together from the
   same base, one gets 409. Change: compare and write in one synchronous step.
6. **Refuse what is not a document.** Red: a body that is not JSON gives 400 and one over the limit
   413, with a small limit passed in, and the stored document stays.
7. **Answer only what is asked for.** Red: another method gives 405, another path 404, and
   `GET /health` 200.

### The document and the merge

8. **Grade a card reviewed in the future.** Red, in `scheduler.test.ts`: a card whose last review is
   a day later than `now` can be graded with every grade, as if last reviewed at `now`, and its new
   last review is `now`. Change: `grade` in `src/lib/scheduling/scheduler.ts`.
9. **Take the document from the store.** Red, in `store.contract.ts`: `syncDocument()` holds the
   valid records and log entries and the settings, from one transaction. Each `changedAt` is null
   where nothing, or nothing readable, is stored, with a fixed value beside it (level null, limit 0),
   and 0 where a value is stored. The type is in a new `src/lib/sync/document.ts`.
10. **Remember when a setting changed.** Red, in `store.test.ts` with a `fixedClock`, read through
    `syncDocument()`: the time of the last `setLevel` and of each `setLimit`; 0 again for each value
    `replaceAll` stores, and null for a level it deletes; `exportData` is unchanged. Change:
    `openProgressStore({ name, clock })`, and three `…ChangedAt` keys written with their setting in
    one transaction, which `replaceAll` deletes. File: `idb-store.ts`.
11. **Write it as text.** Red, in `document.test.ts`: `serialise` gives equal text whatever the order
    of rows and of keys, nested ones in `schedule` included.
12. **Read it from text.** Red: text reads back to an equal document; one with an older export
    version is migrated; a newer `format` or `schemaVersion` and a damaged document give two
    different errors. Change: `parseDocument`. `parseExport` (`export.ts:39`) is split so that its
    migration and check run on a parsed value; its tests stay as they are.
13. **Merge records.** Red, in `merge.test.ts`: the schedule and suspended rules above, each with its
    tie, an unreadable schedule, and a stale suspension against a newer schedule. Change:
    `changesFrom(local, remote)` in `src/lib/sync/merge.ts`, a pure function returning what to write.
14. **Merge the log.** Red: missing entries are added, and repeats go to the larger count.
15. **Merge settings.** Red: later wins, a tie goes to the server, null loses, and two nulls change
    nothing, for each setting.
16. **Remember the code.** Red, in `store.contract.ts`: the code and the last-sync time are null at
    first, survive a reopen and an import, can be cleared, and are in neither the export nor the
    document; `setSyncCode(code)` writes only if none is stored, and returns whether it did;
    `setLastSyncAt(at, code)` writes only if that code is still stored.
17. **Merge into the store.** Red, in `store.contract.ts`: `mergeDocument(remote, code)` applies the
    changes and returns whether there were any and the document that results; an import straight after
    does not change the document returned; a failure part-way leaves the store as it was; it does
    nothing, and says so, if the stored code is not `code` (null when joining); `lastExportAt` and
    `allowance` stay. Change: read, compute and write in one `readwrite` transaction, awaiting only
    its own requests. `writeAtomically` (`idb-store.ts:20`) queues without reading, so this needs its
    own, aborting on error in the same way.
18. **Devices converge.** Guard, on two real stores with `syncDocument`, `serialise`, `parseDocument`
    and `mergeDocument`: over a table of pairs (repeated entries, equal times, a damaged level, a
    damaged record row, an unreadable schedule, undated and never-set limits, different key order),
    two devices that sync in turn, in either order, end with equal text, and one more sync of each
    changes nothing.

### Syncing

19. **Codes.** Red, in `code.test.ts`: `newCode` gives 16 characters of the alphabet from the bytes
    given; `formatCode` groups them; `readCode` accepts lower case, spaces, dashes, O, I and L, and
    returns null for anything else. File: `src/lib/sync/code.ts`.
20. **One sync.** Red, in `exchange.test.ts`, with the real handler and two stores: progress on one
    reaches the other and back; in sync, only one `GET` is sent. Change:
    `syncOnce({ store, code, fetch })` in `src/lib/sync/exchange.ts`, which returns
    `{ merged, error }` and does not throw.
21. **Another device got there first.** Red: a 409 is retried after merging again; five give an
    error.
22. **Joining needs a document.** Red: a 404 is an error when joining, and stores nothing. Change: the
    `joining` parameter. Guard: when not joining, a 404 stores the document (cycle 20 needs it).
23. **Answers that are errors.** Red, one test each: no `Sync-Service` header, 413 and another status
    each give their message and leave the store as it was, except that a merge made before a failed
    send stays and is reported as `merged`.
24. **No answer.** Red, one test each: no network, no answer before a short timeout passed in, and no
    `crypto.subtle` each give their message, with the same rule about the store.
25. **Documents that cannot be used.** Guard: a newer and a damaged document each give the message
    from cycle 12, change nothing in the store and send nothing.
26. **When to sync.** Red, in `syncer.test.ts`, with a stand-in for `syncOnce` and fake `setTimeout`
    and `clearTimeout` only (Vitest also fakes `setImmediate`, which `fake-indexeddb` needs): nothing
    is sent with no code; `changed()` syncs 30 seconds after the last call; `now()` syncs at once; two
    calls during a sync cause one more. Change: `src/lib/sync/syncer.svelte.ts`.
27. **What a sync reports.** Red: a failure is kept as `error` and cleared by the next success; a
    success stores the time, and failing to store it is not an error; `onMerged` listeners run only
    when something came in, also when the send then failed, and can be removed.
28. **Begin, join and stop.** Red: `begin()` makes a code and `join(text)` reads one, and both store
    it only once the first sync succeeds; if another tab has stored a code meanwhile, ours is dropped
    and theirs is shown; `stop()` clears the code, and during a begin or join cancels it, as there is
    no stored code to compare yet. With the real `syncOnce` and handler: after `stop()`, neither a
    sync under way here nor one in a second syncer on the same database stores the code again or
    merges.
29. **Tell the syncer about changes.** Red, in `store.test.ts`: `onWrite` runs after each write of
    progress or settings, and not after `mergeDocument`, `setAllowance`, `setLastExportAt` or the sync
    state, nor after a failed write. Change: the option on `openProgressStore`;
    `src/lib/progress/browser.ts` passes one that tells listeners; `src/lib/sync/browser.ts` holds the
    one syncer.

### The pages

End-to-end tests are in a new `e2e/sync.spec.ts`, with two browser contexts on one server: `serve()`
(`e2e/serve.ts`) hands `/sync` to the real handler. Every state added must fit the existing 320px and
axe checks of `/settings` in the same commit (`e2e/layout.spec.ts:605`).

30. **Start.** Red e2e: “Start syncing” shows a code and “Last synced: …”, which survive a reload;
    with no service, an alert says “Not synced: This site has no sync service.”. Change:
    `src/routes/settings/Sync.svelte` under an `<h2>Sync</h2>` after the import, with “Enter this code
    in Settings on your other devices. Anyone who has it can read and change your progress.” It asks
    the syncer to load the stored code on mount.
31. **Join.** Red e2e: the second context enters the code under “Sync code from another device”,
    presses “Join”, and the Level radios show the first one's level at once; a wrong code gives “No
    progress is stored under this code.”. Change: the form, and Settings reloading its choices with
    `choice.replace` on `onMerged`.
32. **Sync now.** Red e2e: pressing “Sync now” on both brings a later change of level across.
33. **Stop.** Red e2e: “Stop syncing” brings the first form back, also after a reload.
34. **Warn about importing.** Red e2e: the import warning shows only while syncing.
35. **Sync by itself.** Red e2e: with both paired, a card graded on one is on the server 30 seconds
    later (`page.clock`), and reaches the other's store after a reload (`expect.poll` on `recordCount`,
    `e2e/seed.ts:47`). Change: `+layout.svelte` starts the syncer from `onMount` and passes on
    `visibilitychange` and `online`. Guards: with `/sync` blocked, studying works and shows no alert;
    with sync off, no page in `e2e/pages.ts` requests `/sync`.
36. **A loader that can run again.** Red, in a new `src/lib/reloader.test.ts`: of two loads that
    overlap only the later counts; a failed first load gives the error; a success clears it; a failed
    reload keeps the last result and shows no error. Change: `src/lib/reloader.svelte.ts`. Home
    (`src/routes/+page.svelte:36`) loads through it, with no change to what it shows.
37. **Home keeps up.** Red e2e: a home page already open shows a card graded on the other device as
    started when it comes back into view (the test dispatches `visibilitychange`, as Playwright pages
    stay visible). Change: home reloads on `onMerged`.
38. **Accessibility and layout.** Guards, fixed if they fail: axe on Settings with sync on, and with
    an error, in both schemes; at 320px the code, the form and the warning fit, and the new controls
    are 44px high. Files: `e2e/a11y.spec.ts`, `e2e/layout.spec.ts`, `src/app.css`.

### Deployment and docs

39. **Run it in the container.** No unit test; checked by running it. `deploy/sync/main.ts` listens on
    8070 and stores in `/srv/progress`. `deploy/Dockerfile` adds `nodejs`, `deploy/sync/` and that
    directory, owned by `nginx`. `deploy/nginx.conf` gains `location = /sync` as in the spike, with
    `client_max_body_size 32m`. `deploy/compose.yaml` gains the `sync` service, with the same image,
    `pull_policy: never`, the `nginx` user, `init`, `stop_signal: SIGTERM`, a named volume and a
    health check on `/health`. `deploy/update.sh:28` and `:76` gain `--remove-orphans`. Check, with
    `GERMAN_BIND=127.0.0.1`: `./deploy/update.sh` in a scratch clone from the commit before this one,
    then to this one; two browser contexts sync through it; the data survives a second run; after a
    rollback to the commit before, the `sync` container is gone, and on return the data is there; a
    broken service makes the script offer the restore command, which works; plan 76's step 4 table
    still holds.
40. **Docs** (no test).
    - No server, or only one copy: `README.md:5`, `:44` and `:99`, `docs/deploy.md:3` and `:70`,
      `AGENTS.md:3` and `docs/agents/progress-and-marking.md:8` now say that sync is optional and the
      export is still the backup. `README.md:62` adds `deploy/sync/` to where unit tests live.
    - `docs/deploy.md`: `:38` names the service; a proxy in front must allow 32 MB bodies; HTTPS; how
      to copy the volume out to a directory outside the clone; that `docker compose down -v` deletes
      it; what a rollback past a version change does; and going back to a backup for good, which the
      README has too.
    - A new `docs/agents/sync.md` holds the merge rules and the protocol, with a row in `AGENTS.md`'s
      table for `src/lib/sync/` and `deploy/sync/`; `isSourceFile` (`src/lib/agents-doc.test.ts:32`) gains
      `deploy/sync/`, so that names in it are found.
    - `docs/plans/76-host-on-this-server.md:17`, `:120` and `:146` (no server code, no body size, no
      user data) are marked as replaced.
    - `docs/manual-checks.md` gains the checks below.

    Check: `npm run verify` passes.

## Manual checks (you)

- **On the server:** add `client_max_body_size 32m;` to the site's HTTPS block in `/var/nginx` and
  deploy. Without it, nginx's 1 MB default refuses the document after, say, 1500 cards and 8000
  reviews. Then pair a phone and a laptop, study on one, leave the app, and open the other: home
  shows the new numbers. Do the same with the phone in flight mode while studying, then back online.
- **Speed:** on a phone with a few thousand reviews imported and syncing on, study for some minutes:
  no wait is noticeable when a sync runs.

## Tests touched by user-visible text

None change. The Settings texts that tests pin (“Export progress”, “Import progress”, “Progress
imported”, and alerts read with `getByRole('alert')` in `e2e/settings.spec.ts` and
`e2e/a11y.spec.ts:296`) stay, and the new alert shows only once sync has been tried. No test pins the
README or docs sentences that cycle 40 changes; `src/readme.test.ts` checks its links, scripts and
last heading, and `agents-doc.test.ts` that names in the agent docs exist.

## Deviations

- `259ff7c` (after cycle 7), not in the plan: an error in the service's handler (a send cut off
  part-way, a file that cannot be read) is logged and answered 500, instead of ending the process as
  an unhandled rejection.
- `fa7e966` (cycle 39), not in the plan: `deploy/update.sh` keeps an image as `previous` only when
  every container is healthy, not only `web`. Otherwise a second deploy after a broken `sync`
  service replaced the good image with the broken one.
