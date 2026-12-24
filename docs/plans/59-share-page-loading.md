# Plan 59: Share the page-loading code

Branch `plan-59-share-page-loading`.

## Problem

R6 in `docs/todo.md`: pages repeat the same loading code.

- Seven files turn a caught value into text with `error instanceof Error ? error.message : String(error)`: `src/lib/study/study-session.svelte.ts:85`, `src/routes/+page.svelte:56`, `src/routes/flashcards/+page.svelte:21`, `src/routes/flashcards/[deck]/+page.svelte:28` and `:38`, `src/routes/grammar/+page.svelte:21`, `src/routes/grammar/practice/+page.svelte:20`, and `src/routes/settings/+page.svelte:129` (already a local `errorMessage`).
- Three pages read the stored level on mount, then show a storage error, or ask for a level, or show their content: `src/routes/flashcards/+page.svelte:10-52`, `src/routes/grammar/+page.svelte:10-53`, `src/routes/grammar/practice/+page.svelte:12-45`.
- Each page has a test that follows its Settings link with no level stored (`e2e/flashcards.spec.ts:377`, `e2e/grammar.spec.ts:47`, `:202`). None checks the sentence, the storage error on these pages, the "Level A1" heading or the "at this level yet" lines.

## Decisions

1. **`WithLevel.svelte` loads and asks** (user). It reads the level, shows the storage error or the "Choose your level" line, and passes the level to a snippet. A message-only component that leaves the loading in each page was rejected.
2. **The storage alert stays written out elsewhere** (user). Only the three copies that move into `WithLevel` merge. A shared `StoreError` component was rejected as beyond R6.
3. **The prop is `purpose`, the end of the sentence** (`see your decks`, `see grammar points`, `practise grammar`). The rest of the sentence is the same on all three pages.
4. **The home page keeps its own loading.** It reads the level together with four other things and says "Choose a level to see your progress" (`src/routes/+page.svelte:30-36`, `:123`).
5. **Files: `src/lib/error-message.ts` and `src/lib/WithLevel.svelte`.** Both are used by routes; `SessionDone.svelte` already sits at that level.
6. **Headings and titles stay in the pages.** They show in every state.
7. **The component is tested through e2e.** Unit tests run in Node with no component renderer (`vite.config.ts`, `test.environment`).
8. **A throw while listing decks or points is no longer shown as a storage error.** The listing moves from inside the `try` to render time; it reads content that is validated at build time.

## Cycles (one commit each, suite green at every commit)

1. **Pin the three pages' states** (guard: it describes current behaviour). New `e2e/level.spec.ts`, parametrised over `/flashcards`, `/grammar` and `/grammar/practice` with their `purpose` text:
   - With no level stored, `getByText('Choose your level in Settings to <purpose>.')` is visible, its "Settings" link points to `/settings`, and there is no alert.
   - On `/flashcards` and `/grammar`, with A1 chosen on Settings, the "Level A1" heading is visible; with B2 chosen, which the fixtures leave empty (`e2e/content/levels.json`), "No decks at this level yet." or "No grammar points at this level yet." is visible.
   - With `IDBObjectStore.prototype.get` made to throw `QuotaExceededError` by `page.addInitScript`, the alert reads "Progress storage is unavailable: Quota exceeded" and "Choose your level" has count 0.

   Run with `npm run test:e2e -- level.spec.ts`, which builds with the fixture content first. Before committing, show it can fail, restoring each time: change one page's sentence and see that case fail; remove one page's `storeError` assignment and see its alert case fail. Then run it with `--repeat-each=10`. The three existing tests stay. File: `e2e/level.spec.ts`.
2. **One error formatter.** Test: new `src/lib/error-message.test.ts`: an `Error` gives its message; a thrown string or number gives its text. See it fail, the module being absent. Change: add `src/lib/error-message.ts` exporting `errorMessage(error: unknown): string`, and use it in all seven files; `settings/+page.svelte` drops its local function (`:128-130`). Files: the two new ones and those seven.
3. **`WithLevel`** (guard: cycle 1 covers it). Add `src/lib/WithLevel.svelte` with props `purpose: string` and `children: Snippet<[Level]>`: on mount it reads `(await getProgressStore()).getLevel()`; it renders the alert if that failed, else the snippet if there is a level, else the "Choose your level" line once loaded. Nothing renders before then, as now. The three pages drop their state and `onMount` and render their content in the snippet: the lists take `decks` or `points` from a `{@const}`, and practice passes the snippet's `level` to `queueFor`, which drops `level!`. Files: `WithLevel.svelte`, the three pages.
4. **Docs.**
   - `docs/agents/ui.md`, under Pages: a page that needs the stored level wraps its content in `WithLevel.svelte`; a caught error is shown with `errorMessage()`.
   - `AGENTS.md`: add `src/lib/WithLevel.svelte` to the `docs/agents/ui.md` row of the area table.
   - `docs/todo.md`: remove R6; "R6 to R8 as one plan." becomes "R7 and R8 as one plan."

## Tests touched by user-visible text

No string changes. `e2e/flashcards.spec.ts:377` and `e2e/grammar.spec.ts:47` and `:202` follow the Settings link in the "Choose your level" line. `e2e/pages.ts:55` matches "Choose your level" on `/grammar/practice`, and `e2e/settings.spec.ts:349` and `:371` match the storage alert on Settings.

## Deviations
