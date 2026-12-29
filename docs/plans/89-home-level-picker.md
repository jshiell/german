# Plan 89: Choose the level on home

## Problem

To-do item 36 (`docs/todo.md:70`): with no level set, home shows only "Choose a level to see your progress", with no link and no explanation of the app. The A1 to B2 row looks like a picker but is plain text. Make it the picker, and add a line on how to start.

What the code does now:

- The row is a list of plain text items. The stored level gets `aria-current` (`src/routes/+page.svelte:98-102`), and the stylesheet makes it bold and underlined, the others muted (`src/app.css:284-298`).
- The row renders before storage is read, outside the `{#if}` that waits for it (`src/routes/+page.svelte:98-106`).
- With no level, the only prompt is a status line (`src/routes/+page.svelte:153-155`).
- The only place to set a level is the radios on Settings (`src/routes/settings/+page.svelte`).
- `setLevel` writes the setting and calls `onWrite` (`src/lib/progress/idb-store.ts:372-375`, `176-182`), which tells the syncer (`src/lib/sync/browser.ts:7`). A level chosen on home therefore syncs. `putSetting` also stamps a new change time on every write, even of the same value, and the merge keeps the later one (`src/lib/sync/merge.ts:48-56`). Settings radios never re-save the stored level; a button would.
- The only call that asks the browser to keep the data is on Settings (`src/routes/settings/+page.svelte:52`), which everyone must open today to pick a level.
- Home already re-reads everything through `home.load()`, and only the latest read counts (`src/lib/reloader.svelte.ts:17-27`).

## Decisions

1. **What control is each level?** A button inside the existing `<li>`, with `aria-pressed="true"` on the stored one and `"false"` on the rest. The list gets `aria-label="Your level"`. It keeps the list the home spec pins, and one press chooses.
   - Radios as on Settings: one Tab stop, but arrow keys save on every move, and they need their own styling.
   - Keep `aria-current` on the button: smaller test change, but "current" does not say the button chooses anything.
2. **Can the picker also change a level already chosen?** Yes. It is always the same control. Pressing the level already chosen (the last press still saving, else the stored one) saves nothing, as a re-save would get a new change time and could override a newer choice from another device. It only clears a save error.
3. **Before storage is read, or when it cannot be read?** The buttons are `disabled` until the first read succeeds, so a press cannot be saved over a level that has not been read. A press in that moment does nothing.
4. **Confirmation after choosing?** None beyond the pressed button and the progress appearing. Home shows no "Level saved".
5. **A save that fails?** `<p role="alert">Level not saved: {reason}</p>` under the row, as on Settings. The stored level stays pressed. Each press clears the message first, so a second failure is announced again.
6. **Share `createSavedChoice` with Settings?** No. It keeps its own copy of the value (`src/routes/settings/saved-choice.svelte.ts`), and home already has the stored level from its reader; two sources could disagree. Home needs only a save, a reload and an error. Known limit: if the save works and the re-read fails, the old level stays pressed with no message (`src/lib/reloader.svelte.ts:17-27`) until the next visibility change.
7. **The line on how to start.** Replace "Choose a level to see your progress" with "Pick your level above to start. You then get German flashcards and grammar practice to do each day." It goes directly under the level row, before the streak, and shows only with no level (user's choice).
8. **The other pages' "Choose your level in Settings to …"** (`src/lib/WithLevel.svelte:31`): unchanged. The item is about home.
9. **Look.** Every level is outlined (`class="secondary"`); the pressed one is bold, underlined and has a thicker edge, so colour is not the only signal. "Filled" on home keeps meaning "waiting to study" (user's choice). `button:disabled` follows `button.secondary` at equal weight (`src/app.css:347-357`), so disabled buttons look disabled; the pressed rule must set no colours.
10. **Keeping the data.** A level saved on home also calls `requestPersistence(navigator.storage)` (user's choice). The result is not shown. Whether a browser prompts for it is unverified.
11. **Export reminder.** Stays on Settings only.

## Cycles (one commit each, suite green at every commit)

1. **A press chooses the level.**
   - Red (`e2e/home.spec.ts`): on a fresh home, press the button "A2"; the flashcards and grammar progress lines appear, "A2" has `aria-pressed="true"` and the other three `"false"`; after a reload the same holds.
   - Change "the level list" tests (`e2e/home.spec.ts:60-78`) to the buttons: with A2 stored, `aria-pressed` is true on A2 only; with none, wait for `dashboard`, then expect four buttons, all `"false"`. Change the look test (`e2e/layout.spec.ts:187-201`) to read the buttons: bold, underline and a thicker edge on A2, none of them on A1.
   - Minimal change: a `<button type="button" class="secondary">` in each `<li>` in `src/routes/+page.svelte`; on press, `await (await getProgressStore()).setLevel(level); await home.load();`. In `src/app.css`, replace the `.levels [aria-current='true']` rule with a `.levels [aria-pressed='true']` rule (weight, underline, border width), drop the muted colour, and add `.levels button { margin: 0 }`.
2. **No press before storage is read.**
   - Red (`e2e/home.spec.ts`): with `IDBObjectStore.prototype.get` throwing (as `e2e/level.spec.ts:29`), the storage alert shows, all four buttons are disabled, and a button's background equals that of a probe element with `background: var(--border)`.
   - Minimal change: `disabled={home.value === null}`.
3. **A failed save is shown.**
   - Red (`e2e/home.spec.ts`): choose A2, `breakStorage(page, 'put')`, press B1; the alert reads "Level not saved: Quota exceeded" and A2 stays pressed. `repairStorage`, press B1; B1 is pressed and no alert is left.
   - Minimal change: a `saveError` state, cleared at the start of each press, set by a `catch` round `setLevel`.
4. **Pressing the chosen level saves nothing.**
   - Red (`e2e/home.spec.ts`): choose A2, `breakStorage(page, 'put')`, press A2 again; no alert.
   - Guard (`e2e/home.spec.ts`): with A1 stored, press A2 and then A1 in one task (as `clickLevels` in `e2e/settings.spec.ts`); A1 ends pressed, and still is after a reload.
   - Minimal change: keep the level being saved, cleared when its save and reload end; after clearing `saveError`, return early when `level` equals it, or equals `storedLevel` with no save in progress.
5. **Choosing asks to keep the data.**
   - Red (`e2e/home.spec.ts`): an init script makes `navigator.storage.persisted` return false and counts calls to `persist`; press A2; the count becomes 1.
   - Minimal change: `void requestPersistence(navigator.storage)` after a save that works.
6. **Say how to start.**
   - Red: change `e2e/home.spec.ts:176` and `e2e/layout.spec.ts:724` to the new line, and in the home test expect the line's box to be above the streak's.
   - Minimal change: move the line to directly under the list in `src/routes/+page.svelte`, still `class="status"`, shown only once a read has succeeded and found no level, with the new text.
7. **Guards and docs.** No red expected; fix in this commit anything a guard finds.
   - Guard (`e2e/keyboard.spec.ts`): wait for "A1" to be enabled; the first Tab reaches it; Tab to "A2", press Enter; it is pressed and keeps focus. `toBeFocused` before each key.
   - Guard (`e2e/layout.spec.ts`): the four level buttons are at least 44px high.
   - Guard (`e2e/a11y.spec.ts`): home with the save alert has no violations in both schemes. Home with and without a level is already scanned.
   - `README.md:33`: "Pick your level on the home page or in Settings."
   - `docs/agents/ui.md`, Dashboard: the level row is the picker (`aria-pressed`, outlined, disabled until storage is read, asks to keep the data). Rewrite the sentence at line 7 that puts the review and weak spots links "between the streak and the status sentence": with no level the start line is above the streak and no status sentence follows.
   - `docs/manual-checks.md`: home level picker, on a real phone: the look in light and dark, how quickly a press shows with a large review log, accidental presses while scrolling, and whether a press raises a storage prompt.
   - `docs/todo.md`: remove item 36, as earlier finished items were.

## Tests touched by user-visible text

- `e2e/home.spec.ts:57`: the list items' text, unchanged, since each holds only its button.
- `e2e/home.spec.ts:60-78`: `aria-current` becomes `aria-pressed` on the buttons (cycle 1).
- `e2e/home.spec.ts:176`: the old line (cycle 6).
- `e2e/layout.spec.ts:187-201`: the stored level's look (cycle 1).
- `e2e/layout.spec.ts:724`: the old line (cycle 6).
- `src/lib/agents-doc.test.ts:67`: quotes `.levels [aria-current='true']` as a sample string for its own parser, not checked against the source; unchanged.

## Deviations

- "Save nothing when the chosen level is pressed again": the planned test (no alert with `put` broken) passed before any change, as it did not wait for the save. The test instead records the levels written, presses A2 again and then B1, and expects only B1.
- Added "Clear a failed level save when a later one works": the plan cleared the message only when a press starts, so a failure arriving after that press stayed on screen beside the level that was saved. Settings already clears it on success.
- Added "Finish an overtaken reload only once the newer value is shown" (`src/lib/reloader.svelte.ts`): the audit found that a read starting before home's re-read ended let the press's save count as over while the old level still showed, so a press back to it was dropped. A reload that fails after being overtaken still ends at once.
