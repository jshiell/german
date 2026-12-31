# Plan 101: Split up Settings

## Problem

Todo item 43: study options, sync, backup and import share one long page. Group them under
headings, put the storage warning beside Export instead of under Sync, explain what "Start
syncing" does before it is pressed, and show the last-sync time like the rest of the site.

- The page has one `h1` (`src/routes/settings/+page.svelte:146`) and then, with no headings, the
  level and limit fieldsets (`:152`, `:208`–`:209`), Export (`:211`), Import (`:218`), the
  syncing note (`:223`) and the export reminder (`:226`). The only `h2` is "Sync"
  (`src/routes/settings/Sync.svelte:36`).
- The storage status is the last thing on the page, after `<Sync />` (`+page.svelte:242`, `:244`).
  Two of its three texts say "Export your progress to keep a backup". It is empty until
  `requestPersistence` answers (`:53`).
- "Start syncing" (`Sync.svelte:40`) has no text before it. Pressing it sends the progress to the
  site's server (`begin` in `src/lib/sync/syncer.svelte.ts` runs `syncOnce`; `exchange` in
  `src/lib/sync/exchange.ts` PUTs the document). "Anyone who has it can read and change your
  progress" appears only afterwards.
- The last-sync time is `toLocaleString()` (`Sync.svelte:60`), so it follows the browser's locale.
  The home forecast uses `dayLabel`, which gives `Tue 9 Jun` in any locale
  (`src/lib/time/day.ts:33`–`:49`). No page shows a time of day today.

## Decisions

1. **Which headings?** Three `h2`s, in this order: "Study" (level and both limits), "Backup"
   (export, storage status, reminder, import) and "Sync". Each is a `<section>` named by its
   heading, so that tests and screen readers can find the group. Rejected: a separate "Import"
   heading (import and export are the two halves of one backup); "Sync" above "Backup" (sync is
   optional and is not a backup).
2. **Where "beside Export"?** Directly under the Export button (after its error, when there is
   one), with the reminder under that. Under, because the status is empty at first and fills in
   later (Firefox may wait for a permission prompt, unverified), so text above the button would
   move it just as it is about to be pressed. It moves Import and the Sync section instead, by a
   line or two. Rejected: above the button (read first, but moves Export); one line of height held
   empty (still shifts when the text wraps on a phone, and adds a style rule).
3. **Does the reminder move too?** Yes, from below Import to beside Export, as it says "Export a
   backup". "Storage is persistent." moves with the warnings, as it is the same paragraph.
4. **What does the explanation say?** "Start syncing copies your progress to this site’s server
   and shows a code. Enter it on your other devices to share your progress, level and daily
   limits. Anyone who has the code can read and change them, and the server’s copy is not a
   backup." It stands above the button, is the button's description, and goes once syncing is on.
   Rejected: a shorter "Share progress between your devices with a code" (does not say that data
   leaves the device); a confirmation step (not asked for).
5. **On a site with no sync service?** Show the explanation anyway; the page cannot know without
   asking the server, and pressing still says "This site has no sync service." Nothing is uploaded
   there: the first request has no body, and its answer lacks the service's header, which stops
   the exchange (`src/lib/sync/exchange.ts:49`, `:70`–`:76`).
6. **Which date format?** `Tue 9 Jun, 14:05`: the site's day label plus a 24-hour local time. No
   year, as `dayLabel` has none. Rejected: the date alone (the app syncs many times a day, so the
   date says little); "today at 14:05" (a second format, and it goes stale on an open page).

## Cycles (one commit each, suite green at every commit)

1. **Headings.** Failing test in `e2e/settings.spec.ts`: the page's `h2`s are "Study", "Backup",
   "Sync" in that order; region "Study" holds the three groups, region "Backup" the Export button
   and the Import input, region "Sync" the "Start syncing" button. Change: two `<section>`s with
   `aria-labelledby` in `+page.svelte`, and one in `Sync.svelte` around its content. Each group's
   alerts, status lines and the syncing note go inside its section; "Progress storage is
   unavailable" stays above all three. The storage status stays after `<Sync />` until cycle 2.
   Add to
   `docs/agents/ui.md` that Settings is grouped under these three headings and that a new setting
   goes into one of them.
2. **Storage status and reminder beside Export.** Failing test in `e2e/settings.spec.ts`: after an
   import that makes the reminder due (as `:74`–`:76` do), inside region "Backup"
   `button + [data-testid="persistence-status"] + [data-testid="export-reminder"] + label` matches
   one element. Change: move the two paragraphs in `+page.svelte` to follow the Export button and
   its error.
3. **Explain "Start syncing".** Failing test in `e2e/sync.spec.ts`: with syncing off, the button
   has the text of decision 4 as its accessible description and the text is visible; after
   `codeFrom`, the text is gone; after "Stop syncing", it is back. Change in `Sync.svelte`:
   `<p id="sync-note" class="muted">` before the button, inside the `code === null` branch, and
   `aria-describedby="sync-note"` on the button.
4. **Last-sync time.** Failing unit test in `src/lib/time/day.test.ts`:
   `dayTimeLabel(Date.parse('2026-06-09T12:05:00Z'), 'Europe/Berlin')` is `Tue 9 Jun, 14:05`, and
   `dayTimeLabel(Date.parse('2026-06-09T22:00:00Z'), 'Europe/Berlin')` is `Wed 10 Jun, 00:00`.
   Failing e2e test in `e2e/sync.spec.ts`: with `timezoneId: 'UTC'`,
   `locale: 'de-DE'` and `page.clock.setFixedTime('2026-06-09T14:05:00Z')`, starting to sync shows
   `Last synced: Tue 9 Jun, 14:05`. Change: `dayTimeLabel(at, timeZone = runtimeTimeZone())` in
   `day.ts`, built from `dayLabel(dayKey(at, timeZone))` and an `en-US` formatter with `hour` and
   `minute` `2-digit`, `hourCycle: 'h23'` and `numberingSystem: 'latn'`, read with `formatToParts`
   (checked on Node 26: midnight gives `00`, `00`); use it at `Sync.svelte:60`.
   Same commit: remove item 43 from `docs/todo.md`, and add a "Settings (plan 101)" entry to
   `docs/manual-checks.md`: on a phone, in light and dark, the three groups are easy to find; a
   screen reader reads the "Start syncing" explanation at a tolerable length; in Firefox, open
   Settings, answer the storage prompt, and note what moves.

## Tests touched by user-visible text

No existing assertion should need to change.

- `e2e/sync.spec.ts:33`, `:39`, `:145` and `e2e/a11y.spec.ts:370` match `/^Last synced: /`, which
  still holds.
- `e2e/sync.spec.ts:34` matches "Anyone who has it can read and change your progress", the text
  shown while syncing, which is unchanged and does not overlap the new explanation.
- The export reminder, storage status, "Export progress", "Import progress", "Start syncing" and
  the syncing note keep their words; `e2e/settings.spec.ts`, `e2e/sync.spec.ts`,
  `e2e/layout.spec.ts`, `e2e/a11y.spec.ts`, `e2e/flashcards.spec.ts:580` and `e2e/seed.ts` find
  them by role, label, text or test id, not by position.

## Deviations
