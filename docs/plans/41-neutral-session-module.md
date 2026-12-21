# Plan 41: Move `Session<T>` to `study/` and make its names kind-neutral

Item 3 of `docs/todo.md`. Branch `41-neutral-session-module`.

## Problem

`Session<T>` is generic and used by flashcards and grammar, but lives in `src/lib/flashcards/session.ts` and exports `currentCard` (`session.ts:23`). Importers:

- `src/lib/SessionDone.svelte:4` (type `SessionSummary`)
- `src/lib/study/study-session.svelte.ts:4` (`startSession`, `Session`)
- `src/lib/grammar/GrammarPractice.svelte:5` (`answer`, `currentCard`, `summary`, `Session`; `currentCard` used at line 59)
- `src/routes/flashcards/[deck]/study/+page.svelte:8-14` (`answer`, `currentCard`, `removeCurrent`, `summary`; import block lines 8-14, `currentCard` used at line 38)

`answer`, `removeCurrent`, `startSession` and `summary` already carry no card word; only `currentCard`, the `cards` parameter of `startSession` and the doc comments do. AGENTS.md line 64 (`session.ts`) and line 74 (`Session<T>` in `flashcards/session.ts`) name the old path. `docs/todo.md` item 3 asks for this.

Behaviour does not change, so no user-visible string is touched.

## Verified before planning

- `grep -rnE 'session\.ts|currentCard|flashcards/session' AGENTS.md docs/*.md src e2e scripts` matches only: the four importers above, `session.ts` and its test, AGENTS.md lines 64 and 74, and `docs/todo.md` item 3. Earlier `docs/plans/*.md` are history and stay unchanged.
- Line numbers above were read from the files.

## Decisions

- Target folder: `src/lib/study/session.ts` (and `session.test.ts`), beside `study-session.svelte.ts`, its shared consumer. No new folder. Rationale: the session is study-queue state, not scheduling maths. User chose this.
- Rename `currentCard` to `currentItem`; rename the `startSession` parameter `cards` to `items`; reword doc comments to say item. `answer`, `removeCurrent`, `startSession`, `summary` keep their names (fewer call-site changes). User chose this.
- `SessionDone.svelte` stays in `src/lib/`; only its import path changes. Out of scope.
- Test data in `session.test.ts` keeps using `FlashCard`-shaped keys (`card:a:de-en`): the module only needs `{ key: string }`, so the fixture is left as is, except that the `FlashCard` import is replaced by a plain `{ key }` object so the test no longer depends on `flashcards/`. Rationale: removes the reverse dependency at no cost.
- Two commits: the move (pure path change, tests green unchanged) and the rename (test first). `git mv` keeps history.

## Cycles (one commit each, suite green at every commit)

1. **Move (guard, not red).** `git mv src/lib/flashcards/session.ts src/lib/study/session.ts` and the same for `session.test.ts`. Update the four importers and the test's own import to `#lib/study/session.ts`; drop the `FlashCard` import and the `as FlashCard` cast in the test (`{ key }` already fits `{ key: string }`). Update AGENTS.md line 64 (`session.ts` becomes `study/session.ts`) and line 74 (`Session<T>` in `study/session.ts`) in this same commit. Existing tests are the guard; `npm run check` catches any missed importer. Files: the two moved files, `SessionDone.svelte`, `study-session.svelte.ts`, `GrammarPractice.svelte`, `flashcards/[deck]/study/+page.svelte`, `AGENTS.md`.
2. **Rename `currentCard` to `currentItem` (red first; the red is a rename, not new behaviour).** Change `session.test.ts` to import and call `currentItem`, and reword its titles and helper (`starts at the first item`, `ends with no current item`, `card()` becomes `item()`, and the other test titles that say card); it fails (no such export). Local `card`/`entry` variables in the pages stay. Rename the export, the `cards` parameter of `startSession` to `items`, and reword the comments; update the two call sites (`GrammarPractice.svelte:59`, `study/+page.svelte:38`). Remove item 3 from `docs/todo.md` (items 4–8 keep their numbers). Files: `study/session.ts`, `study/session.test.ts`, the two call sites, `docs/todo.md`.

Each commit ends with `npm run verify` green.

## Tests touched by user-visible text

None. The grep under "Verified before planning" finds no e2e spec or unit test, other than `session.test.ts` itself, that pins text affected by the move.

## Deviations
