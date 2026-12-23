# Plan 56: Show failed saves on Settings

Branch `plan-56-settings-save-errors`.

## Problem

R3 in `docs/todo.md`: Settings hides failed saves, and export is the only backup.

- `chooseLevel` catches nothing (`src/routes/settings/+page.svelte:37-43`). The radio the browser has checked stays checked, because `level` only changes after a successful save and so `checked={level === option}` (`:109`) is not applied again.
- `importProgress` handles a file that does not parse (`:50-54`) but not a failure to read, open or write (`:50`, `:55-56`).
- `exportProgress` catches nothing (`:63-77`). It has two writes of different weight: the download (`:66-74`) and then `setLastExportAt` (`:75`), which can fail after the file is saved.
- `refreshReminder` (`:79-86`) is caught on mount (`:30-32`) but not after an import (`:60`) or export (`:76`).

Spike on 2026-12-23 (throwaway, removed), e2e build in headless Chromium:

- Replacing `IDBObjectStore.prototype.put` or `getAll` with a throwing function in `page.evaluate`, after the page has loaded, makes the app's next call fail. The store is reached through `idb` (`src/lib/progress/idb-store.ts`).
- A failed export is an unhandled page error with nothing on screen.
- Setting `level` to the choice before the save and back on failure leaves the earlier radio checked.
- Calling `this.transaction.abort()` from a replaced `put` fails that write late: a save started before it succeeds first and stays stored.
- Playwright's `setInputFiles` fires `change` even for the same file, so a test cannot show that re-selecting a file does nothing. It can check that the file box is empty.

Unverified assumption: a person picking the same file again in a real file dialog gets no `change` event.

## Decisions

1. **A failed level save puts the radio back on the last saved level**, or on none (user). The screen matches storage, and choosing again retries.
2. **A failure after the download says so** (user): "Backup downloaded, but the export date was not saved: <error>". The backup is good.
3. **The file box is emptied once the file is taken** (user), so the same file can be retried. It no longer shows the file name.
4. **Each action has its own alert**, shown next to its control (level under the fieldset, export under its button) and cleared when that action is tried again: "Level not saved: <error>", "Export failed: <error>", and for import the existing "Import failed: <error>. Your existing progress is unchanged." A storage failure in import can use it, because `replaceAll` writes all or nothing (`src/lib/progress/idb-store.ts:19-41`, `:103-115`). A successful import also clears "Level not saved".
5. **A failed reminder refresh after an import or export uses the existing "Progress storage is unavailable: <error>" alert.** The action itself succeeded, so it must not report failure. The alert clears when a later refresh succeeds.
6. **The level to go back to is the last one saved, not the one on screen before the click.** Two quick choices that both fail would otherwise leave an unsaved one selected.
7. **The error formatting is one local function in the page.** Sharing it across pages is R6.
8. **With overlapping level choices the latest result sets the message** (user): a success clears "Level not saved" and a failure clears "Level saved". IndexedDB finishes overlapping writes in the order they were started (unverified beyond the spike), so that is the latest click. A counter of attempts was rejected as more code for no case seen.
9. **The radio ends on the stored level.** Every successful save sets `level` again, and the mount only fills `level` if nothing has set it (`level ??= savedLevel`), so it cannot overwrite a click.
10. **No fallback to `error.name` for an empty message** (user, review finding rejected): an empty browser message is unverified, and the failure would still be shown.

## Cycles (one commit each, suite green at every commit)

All tests are in `e2e/settings.spec.ts`. Cycle 1 adds `breakStorage(page, method)`, which waits for `persistence-status` to have text (the page has finished mounting, `+page.svelte:27-35`), keeps the original `IDBObjectStore.prototype[method]` on `window` and replaces it with a function throwing `new DOMException('Quota exceeded', 'QuotaExceededError')`, and `repairStorage(page)`, which puts it back. Cycles 3 and 4 replace `put` inline, failing only when the value written is one level.

A check that something is absent or unchanged comes after the check that waits for the new message.

Playwright runs against `build/`, so rebuild (`CONTENT_DIR=e2e/content npm run build`) after each change to the page.

1. **A failed level save is shown.** Test: choose A2 and wait for "Level saved", reload, break `put`, click B1: the alert is "Level not saved: Quota exceeded", A2 is checked and "Level saved" is absent. Repair, click B1: "Level saved", no alert. Use `click()`, not `check()`, which fails if the radio does not stay checked. Change: a plain `savedLevel`; on mount `savedLevel = await store.getLevel()` then `level ??= savedLevel`; an import sets both; `chooseLevel` clears `levelSaved` and `levelError` and sets `level = chosen` **before the first `await`** (so that the rollback reaches the radio), then saves inside `try` and sets `savedLevel`, or on failure sets `level = savedLevel` and `levelError`; the `errorMessage` helper, also used on mount. Files: `+page.svelte`, `e2e/settings.spec.ts`.
2. **Failures go back to the saved level** (guards: cycle 1 covers them). Tests: with A2 saved and `put` broken, click A1 then B1 inside one `evaluate`: after the alert, A2 is checked. With no level stored and `put` broken, click A1: after the alert, no radio is checked. File: `e2e/settings.spec.ts`.
3. **A later success wins.** Test: with A2 saved and `put` throwing only for `'A1'`, click A1 then B1 inside one `evaluate`: "Level saved" shows, there is no alert and B1 is checked. Change: a successful save sets `savedLevel = level = chosen` and clears `levelError`. Files: `+page.svelte`, `e2e/settings.spec.ts`.
4. **A later failure wins.** Test: `put` calls the original and then, for `'B1'`, `this.transaction.abort()`; click A1 then B1 inside one `evaluate`: the alert contains "Level not saved", "Level saved" is absent and A1 is checked. Change: the failure path sets `levelSaved = false`. Files: `+page.svelte`, `e2e/settings.spec.ts`.
5. **A failed export is shown.** Test: import `validExport`, wait for the reminder, break `getAll`, listen for `download`, click "Export progress": the alert is "Export failed: Quota exceeded", no `download` event has fired and the reminder is still shown. Repair and export: the file downloads and the alert goes. Change: `try` around the whole of `exportProgress`, with `exportError`. Files: `+page.svelte`, `e2e/settings.spec.ts`.
6. **A failure after the download is told apart.** Test: import `validExport`, break `put`, export: the file downloads, the alert is "Backup downloaded, but the export date was not saved: Quota exceeded" and the reminder stays. Change: `setLastExportAt` gets its own `try` after the download, returning after the message without refreshing the reminder. Files: `+page.svelte`, `e2e/settings.spec.ts`.
7. **A failed import write is shown.** Test: import `validExport` (level A2), break `put`, import it again with level B1: the alert is "Import failed: Quota exceeded. Your existing progress is unchanged.", "Progress imported" is absent, and after a reload A2 is checked. Change: `try` around reading, parsing, opening and `replaceAll`. Files: `+page.svelte`, `e2e/settings.spec.ts`.
8. **An import clears a level error.** Test: break `put`, click B1, wait for the alert, repair, import `validExport`: "Progress imported" shows and there is no alert. Change: a successful import clears `levelError`. Files: `+page.svelte`, `e2e/settings.spec.ts`.
9. **The same file can be retried.** Test: import a file that is not JSON, wait for "Import failed": the "Import progress" input has the value `''`. Change: keep `event.currentTarget` in a constant, take the file and set its `value` to `''` before the first `await`. The import tests show the file is still readable afterwards. Files: `+page.svelte`, `e2e/settings.spec.ts`.
10. **A failed reminder refresh is not a failed import.** Test: wait for the page to mount, break `count`, import `validExport`: "Progress imported" shows and the only alert is "Progress storage is unavailable: Quota exceeded". Repair and export: the alert goes. Change: `refreshReminder` catches its own failure into `storeError` and clears `storeError` on success; mount keeps its outer `try` for opening and reading the level. Files: `+page.svelte`, `e2e/settings.spec.ts`.
11. **Nor a failed export** (guard: cycle 10 covers it). Test: import `validExport`, break `count`, export: the file downloads, with that same single alert. File: `e2e/settings.spec.ts`.
12. **Docs.**
    - `docs/agents/progress-and-marking.md`: every Settings action catches its own failure and shows it; a new action must too.
    - `docs/manual-checks.md`: re-selecting the same file after a failed import, in a real browser. Steps: import a file that is not JSON, correct it on disk, then pick the same file again. Expected: it imports. Plan 56.
    - `docs/todo.md`: remove R3; the "Suggested order" line becomes "R4 as one plan, with a failing test, then R5 to R8 as a second."

## Tests touched by user-visible text

The existing strings do not change. These pin them and must stay green:

- "Import failed": `e2e/settings.spec.ts:122`, `e2e/a11y.spec.ts:167`.
- "Level saved": `e2e/settings.spec.ts:21`, `e2e/a11y.spec.ts:151`, `e2e/flashcards.spec.ts:7`, `e2e/grammar.spec.ts:7`, `e2e/home.spec.ts:75`, `e2e/layout.spec.ts:166`, `:184`, `:202`, `:386`, `:453`.
- "Progress imported": `e2e/settings.spec.ts:118`, `:123`, `:137`, `e2e/home.spec.ts:230`, `e2e/seed.ts:36`, `e2e/layout.spec.ts:434`.

The new messages do not contain "Level saved" or "Progress imported".

## Deviations

- Cycle 4's test aborts the transaction from the `success` event of the `'B1'` request, not straight after calling `put`: an immediate abort fails B1 before the earlier save completes (the commit with this note).
