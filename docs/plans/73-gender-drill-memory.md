# Plan 73: Gender drill that remembers

Line numbers are from `64f1107`. Plan 72 lands first and edits some of the same docs and specs, so find those places by their text.

## Problem

`docs/todo.md` item 10: "Gender drill that remembers. It saves nothing today. It could repeat missed nouns and teach patterns such as _-ung_ → _die_."

What the code does now:

- The drill is one pass through the deck's nouns by a `position` counter and writes nothing (`src/routes/flashcards/[deck]/gender/+page.svelte:11-16`, `:44-47`). `genderPrompts` says it is "never scheduled or stored" (`src/lib/flashcards/gender.ts:11`).
- The only write path for the log is `saveReview`, which also writes a record (`src/lib/progress/store.ts:12`, `idb-store.ts:134-141`).
- A log key is any non-empty string (`src/lib/progress/schema.ts:49-53`), and the export schema checks no log key against a record (`schema.ts:59-82`). So `gender:<word id>` entries export and import with no version bump.

What log entries with no record do elsewhere:

- **Export and import:** carried as they are (`idb-store.ts:142-150`, `:195-210`).
- **Export reminder:** `hasProgress` counts raw log rows (`idb-store.ts:186-190`), so drilling alone now shows the reminder on Settings.
- **Streak:** `currentStreak` counts every entry (`src/lib/stats/streak.ts:20-23`), so drill days count.
- **New-item allowance:** only keys with the `card:` or `point:` prefix count (`src/lib/scheduling/queue.ts:39`), so no effect.
- **Due counts, review session, started counts:** built from records (`src/routes/+page.svelte:46-49`, `src/lib/stats/progress.ts:33-35`), so no effect.

Noun endings in `content/*/words` (1028 nouns, counted by script 2026-12-25):

| Ending | Nouns by article | Note |
| --- | --- | --- |
| -ung, -heit, -keit, -schaft, -ion, -tät | die 105, 11, 16, 13, 16, 1; no others | |
| -chen | das 5, der 2 | Kuchen, Knochen |
| -ment | das 4 | der Moment and der Zement exist outside the content |
| -lein | none | |
| -e | die 155, der 15, das 9 | |
| -um | das 10, der 4 | Baum, Raum compounds |
| -ur, -ik | die 11 and 8, der 3 and 1 | |

## Decisions

Answered by the user:

- **Where are answers kept?** In the review log. No format or version change.
- **A missed noun?** Comes round again in the same drill, and goes first next time.
- **Do drill answers count for the streak?** Yes.
- **FSRS scheduling for gender?** No.

Settled by me (override at approval):

- **Key and grades:** `gender:<word id>`, graded `good` when right and `again` when wrong. The prefix joins `KEY_PREFIX`, so other code can recognise it.
- **Which answers are saved?** Only the first answer for each noun in one run of the drill. Saving the repeat too would make the latest entry `good` and nothing would ever go first next time.
- **What is "missed"?** The noun's latest entry by `at` is `again`; with equal `at`, the later one in the log wins. It clears when the noun is answered right first time in a later run.
- **Order:** missed nouns first, then the rest, each in deck order.
- **Repeat position:** to the end of the run. With one noun left it comes back at once. The run ends when every noun has been answered right.
- **Which patterns?** -ung, -heit, -keit, -schaft, -ion, -tät → die; -chen, -ment → das. Left out: -lein (no noun uses it), -e, -um, -ur, -ik, -er, -ei, -ling, -ismus, as exceptions are common or the content gives too little to check.
- **Exceptions:** the line shows only when the noun's article matches the pattern, so "der Kuchen" or "der Sprung" shows nothing rather than a wrong rule.
- **How shown?** After the answer, right or wrong: "Nouns ending in -ung are usually die", as its own `<p>` inside the status region, outside `data-testid="feedback"`. No pattern list elsewhere.
- **Queue states:** not loaded, empty and has items are distinct. "Drill complete" never shows before the log is read, and a deck with no nouns (such as `b1-verbs`) still says "No nouns in this deck".
- **Loading:** the first noun shows once the log is read, so the order does not jump. If the store cannot be opened or read, the drill runs in deck order and shows "Progress storage is unavailable: …".
- **Saving:** on the article press, not on Next. The press does not wait for the save. It takes `systemClock.now()` before any `await`, and calls `getProgressStore()` each time (which retries after a failed open, `browser.ts:8-13`).
- **A failed first save:** the noun still counts as answered, so its repeat is not saved as a `good` that would hide the miss.
- **The alert:** clears after a later successful save.
- **Older copies of the app:** they import a backup with `gender:` entries (same `schemaVersion`), ignore them for scheduling and count them for the streak. Accepted.

## Cycles (one commit each, suite green at every commit)

1. **Log an entry with no record.** Red: in `store.contract.ts`, `logReview` appends one entry, kept after reopen, with no record; it rejects an entry that fails `ReviewLogEntrySchema`. Guard: an export of that store imports with the entry. Change: `logReview(entry)` on `ProgressStore` and in `idb-store.ts`. Files: `src/lib/progress/store.ts`, `idb-store.ts`, `store.contract.ts`.

2. **Order by misses.** Red: in `gender.test.ts`, `genderKey('brot')` is `gender:brot`; `missedFirst(prompts, log)` puts nouns whose latest entry is `again` first, keeps deck order otherwise, ignores a miss followed by a `good`, takes the later of two entries with the same `at` (`>=`), and ignores `card:` keys. Change: `KEY_PREFIX.gender`, `genderKey`, `missedFirst`; the comment on `KEY_PREFIX` (`schema.ts:9`) says a `gender:` key has no record. The expected object at `schema.test.ts:32` gains `gender`. Files: `progress/schema.ts`, `schema.test.ts`, `flashcards/gender.ts`, `gender.test.ts`.

3. **A miss comes round again.** Red: `afterAnswer(queue, correct)` drops the head when right and moves it to the end when wrong. Change: `gender.ts` and its test.

4. **The drill repeats misses.** Red e2e: on `a1-food`, answer Brot wrong, Milch right; Brot is shown again; answer it right and see "Drill complete". Change: the page holds a queue built from `data` (the root layout remounts the page per path) and uses `afterAnswer` on Next; "No nouns in this deck" is decided from the prompts, not the queue. `npm run check` shows whether building state from `data` draws a Svelte warning (unverified). Files: `routes/flashcards/[deck]/gender/+page.svelte`, `e2e/flashcards.spec.ts`.

5. **The drill saves first answers.** Red e2e: rewrite `flashcards.spec.ts:389` as "the gender drill marks the article and logs each first answer", in this order: das (Brot), Next, der (Milch); poll until the log holds 2 entries, and `lastReview` matches `{ key: 'gender:e2e-milch', grade: 'again' }` (`toMatchObject`: it returns the whole row); Next, die (Milch again), Next, "Drill complete"; the log still holds 2; then Settings shows the export reminder. A double-click on an article (`clickTwice`) adds one entry. Log counts are read with `expect.poll`, as the feedback shows before the save ends. Change: the page ignores a press once answered and calls `logReview` for a noun not yet answered in this run; a failed open or save shows the storage alert, and a later successful save clears it. A second e2e makes `IDBObjectStore.prototype.add` throw by `page.evaluate` (patched inline; `breakStorage` in `settings.spec.ts:153` waits for a Settings element), sees the alert while Next still works, and sees the repeat of that noun add no entry once storage is repaired. The same commit corrects the comment at `gender.ts:11` and the `docs/agents/ui.md` line "The gender drill writes no log, so it does not extend the streak". Files: the page, `gender.ts`, `e2e/flashcards.spec.ts`, `docs/agents/ui.md`.

6. **Misses go first next time.** Red e2e: miss Milch, poll the log, reload: the first noun is Milch. Second red e2e: with `IDBObjectStore.prototype.getAll` made to throw by `page.addInitScript`, the drill shows Brot and the alert, and answering still works. Change: the page reads `listReviewLog()` and builds the queue with `missedFirst` before showing a noun; until then it shows neither a noun nor "Drill complete"; on failure, deck order. Guard: a drill-only day shows "Streak: 1 day" on home. Files: the page, `e2e/flashcards.spec.ts`, `e2e/home.spec.ts`.

7. **Which pattern.** Red: a table in `gender.test.ts` with one noun for each of the eight endings (die Zeitung, die Freiheit, die Möglichkeit, die Mannschaft, die Station, die Universität, das Mädchen, das Parlament) and nothing for der Kuchen, der Sprung, der Moment or das Brot. Change: `genderPattern(prompt)` in `gender.ts`.

8. **Show the pattern.** New fixture deck `e2e/content/b1/words/endings.json` (B1, topic `endings`, one reviewed noun: die Zeitung), listed after `verbs` in `e2e/content/levels.json`; `vite-plugin.test.ts:37` becomes 4. A new deck, so no existing deck's card counts change. Red e2e, one test: no pattern line before the answer; answer der (wrong) and "Nouns ending in -ung are usually die" is in the status region, outside `feedback`; Next, and Zeitung returns with no line; answer die (right) and the line shows. Change: the page. Files: the fixtures, `vite-plugin.test.ts`, the page, `e2e/flashcards.spec.ts`.

9. **Docs** (no test). `docs/agents/ui.md` (patterns are plain text in the status region); `docs/agents/study.md` (what counts as missed, first answers only, patterns shown only when the article matches); `docs/agents/progress-and-marking.md` (`gender:` log entries have no record); `README.md:34` (misses come back, endings are pointed out); `docs/manual-checks.md` (with a screen reader, answer a noun that has a pattern: the verdict and the pattern line are both read out); remove item 10 from `docs/todo.md`.

## Tests touched by user-visible text

The new strings are "Nouns ending in -… are usually die/das" and the reused storage alert. No existing string changes.

- `e2e/flashcards.spec.ts:389-405` asserts the drill writes no progress: rewritten in cycle 5.
- `e2e/flashcards.spec.ts:407-418` pins the status text "Correct" on Brot, which has no pattern: unchanged.
- `src/lib/progress/schema.test.ts:32` pins `KEY_PREFIX` (cycle 2).
- `src/lib/content/vite-plugin.test.ts:37` pins the fixture deck count (cycle 8).
- Other gender drill specs (`a11y`, `keyboard`, `layout`, `history`) look only at the first noun or do not depend on the order or the end of the run; `layout.spec.ts:122-129` answers Brot wrong and still finds Next. Expected to pass unchanged (read, not run).

## Deviations
