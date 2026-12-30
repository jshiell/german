# Plan 92: Five smaller fixes

## Problem

To-do item 22 (`docs/todo.md:11-16`).

1. **Double full stop.** `parseExport` returns `'The file is not valid JSON.'` (`src/lib/progress/export.ts:54`) and Settings appends `.` (`src/routes/settings/+page.svelte:232`). The same happens to any caught error whose message ends with a full stop (`+page.svelte:91`).
2. **Newer backup.** `migrate` only upgrades older versions (`export.ts:29`), so a newer one reaches the schema's `z.literal` (`src/lib/progress/schema.ts:64`) and shows "schemaVersion: Invalid input: expected 3". Sync checks for a newer version first (`src/lib/sync/document.ts:75-81`).
3. **File name.** `german-progress-${now.toISOString().slice(0, 10)}.json` is the UTC date (`+page.svelte:109`). `dayKey` gives the local one (`src/lib/time/day.ts`). No test reads the file name.
4. **Search "man".** `terms` puts German forms and English meanings in one list (`src/lib/search/search.ts:81-97`), and words with equal scores are ordered by level only (`search.ts:164`). "der Mann" (A1, gloss "man", `content/a1/words/family.json:110-114`) and "man" (A2, `content/a2/words/small-words.json:145-146`) both score 0, so Mann comes first.
5. **Double click on a word tile.** `add` and `takeBack` remove the clicked button (`src/lib/grammar/OrderAnswer.svelte:27-39`), the next one slides under the pointer, and the second click hits it. Spike in Playwright's Chromium 1259 with self-removing buttons: a mouse double click and two touch taps both gave `A` with `event.detail` 1, then its neighbour `B` with `event.detail` 2. Two separate Playwright clicks gave 1 and 1, and Enter gave 0.
6. **Rollback warning.** The Docker rollback bullet (`docs/deploy.md`, "With Docker") says nothing about the database version. The app opens version 2 (`src/lib/progress/idb-store.ts:152`). The same spike confirmed that Chromium refuses a lower version: `VersionError: The requested version (1) is less than the existing version (2).` Version 2 (commit `5b8b3ae`) is an ancestor of the commit that added `deploy/update.sh` (`57780b0`), so today's rollback cannot reach behind it.

## Decisions

1. **Where to fix the double full stop?** In Settings: drop one trailing full stop from the reason before adding its own. Covers browser error messages too. Not taken: removing it from `parseExport` only, which leaves browser messages doubled.
2. **What does a newer backup say?** "Import failed: The file was made by a newer version of the app. Close every window of this app, open it again and import the file again. Your existing progress is unchanged." `readExport` returns the reason with its final full stop, like the not-JSON one, and Settings strips it (decision 1). It matches sync's advice. The check goes in `readExport`, for a whole-number `schemaVersion` above the current one, before the schema check, and must accept any JSON value (a file holding `null` must not throw). Sync returns its own message before it gets there (`document.ts:75-81`), so it is unchanged.
3. **Which date names the file?** The local day of the export, from `dayKey`. `exportedAt` inside the file stays a UTC instant.
4. **How does search prefer German?** Only at an equal score: a word whose German term reaches that score comes before one that reaches it through its meaning, and level decides after that. German terms are everything but the gloss meanings. A better score still wins whatever the language. There is no preference when the query starts with "the " or "to ", which is plainly English, so "the man" still lists "der Mann" first. Accepted: "fast" lists "fast" (almost) above the word meaning "fast", and part-word ties prefer German too. Not taken: ranking every German match above every English one, which would put part-word German matches above an exact meaning.
5. **How is a double click ignored?** A tile press does nothing when `event.detail > 1` and it is under 44px (the smallest tile size, `src/app.css:310-311`) from the last tile press, in either group. Keyboard presses have `detail` 0 and are unaffected. `detail` alone would also drop a quick tap on a neighbouring word on Android, where Chromium is reported to count taps up to 100dp apart as one series (from reading its source, unverified on a device). Not taken: `detail` alone, simpler but with that loss; a 500 ms window with the distance test, which adds a time constant. Also unverified: a third-party report that iOS Safari gives `detail` 1 under `touch-action: manipulation`, which the app does not set.
6. **Is Check guarded too?** No. Check is enabled when the last tile leaves the bank, which is then on the bank's only row, and that row's height is kept (`src/app.css:137-154`). A sentence that wraps moves Check down, away from the pointer; a second click that then lands on a sentence tile is covered by cycle 8 (from reading the CSS, unverified).
7. **Is a held Enter on a tile in scope?** No: it is already blocked. `GapExercise`, the only user of `OrderAnswer`, cancels repeated Enter (`src/lib/grammar/GapExercise.svelte:81`, `src/lib/focus.ts:14-16`).
8. **Is a manual check needed?** Yes, one, on an Android phone and an iPhone: a double tap on a word adds only that word, and quick taps on two neighbouring words add both. The spike used Chromium's emulated touch only.

## Cycles (one commit each, suite green at every commit)

1. **One full stop.** Failing e2e in `e2e/settings.spec.ts`: importing a file holding `nope` shows an alert with exactly "Import failed: The file is not valid JSON. Your existing progress is unchanged." Change: strip a trailing full stop where `+page.svelte:232` shows `importError`.
2. **Newer backup.** Failing unit test in `src/lib/progress/export.test.ts`: `parseExport` of `schemaVersion: CURRENT_SCHEMA_VERSION + 1`, with an extra key, returns the error of decision 2 (without "Import failed: ", with its final full stop). A guard: a `'null'` row in the `rejects %s` table of `describe('parseExport')`. Change: the check in `readExport` (`export.ts`), which reads the version only from an object.
3. **Local date in the file name.** Failing e2e in `e2e/settings.spec.ts`, in a `describe` with `test.use({ timezoneId: 'Pacific/Auckland' })` and `page.clock` at `2026-06-09T13:00:00Z`: the download's `suggestedFilename()` is `german-progress-2026-06-10.json`. Change: `dayKey(now.getTime())` in `+page.svelte`.
4. **German word first.** Failing unit test in `src/lib/search/search.test.ts`: with "Mann" (gloss "man") in an A1 deck and "man" (gloss "one") in an A2 deck, searching "man" gives `['man', 'Mann']`. In the same test file, a guard: an exact meaning still beats a German word that only starts with the query. Change: the tie-break in `createSearch` (`search.ts`).
5. **English queries keep level order.** Failing unit test: with the same two words, "the man" gives `['Mann', 'man']`; likewise a "to " query (two verbs, one matched by meaning at A1, one by lemma at A2). Change: no tie-break when the trimmed query starts with "the " or "to ", in any case.
6. **Double click adds one word.** Failing e2e in `e2e/word-order.spec.ts`: `dblclick({ position: { x: 5, y: 5 } })` on the first word of `e2e-order` leaves "Your sentence" with just "Ein Buch" and three words in "Words". Change: `add` ignores `event.detail > 1` (`OrderAnswer.svelte`).
7. **A second tap elsewhere counts.** Failing e2e in the same file: click the first word, then on "lese", over 44px away, `page.mouse.down({ clickCount: 2 })` and `up({ clickCount: 2 })`; the sentence is "Ein Buch", "lese". Change: also require the press to be under 44px from the last tile press (`clientX`, `clientY`), in one helper.
8. **Double click takes back one word.** Failing e2e in the same file: with three words built, the same `dblclick` on the first word of the sentence leaves two. Change: `takeBack` uses the same helper. Also a sentence in `docs/agents/ui.md` (beside the `OrderAnswer.svelte` line, noting that `touch-action: manipulation` may disable the check on iPhone, unverified) and the open check of decision 8 in `docs/manual-checks.md`, above `## Verified`.
9. **Rollback warning** (documentation, no test). In the Docker section of `docs/deploy.md`, covering both Rollback and Restore: going back past an increase of the IndexedDB version (the number passed to `openDB`) leaves progress unavailable on devices that have opened the newer one, until it is deployed again; the data is kept; today's versions cannot be rolled back that far with `update.sh`. Remove item 22 from `docs/todo.md`.

This plan file is committed first on the branch, before cycle 1.

Finish with `npm run verify`.

## Tests touched by user-visible text

None needs changing.

- `e2e/settings.spec.ts:308` pins "Import failed: Quota exceeded. Your existing progress is unchanged.", which has no full stop to strip.
- `e2e/settings.spec.ts:133`, `:339` and `e2e/a11y.spec.ts:337` only look for "Import failed".
- `src/lib/progress/export.test.ts` only checks that a newer or non-JSON file is refused.

Not text, but touched by cycles 6-8: `e2e/layout.spec.ts:826` clicks the first word four times in one spot, as separate clicks with `detail` 1, so it stays green.

## Deviations
