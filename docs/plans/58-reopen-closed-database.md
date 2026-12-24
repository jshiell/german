# Plan 58: Recover from a lost database connection

Branch `plan-58-reopen-closed-database`.

## Problem

R5 in `docs/todo.md`: once the database connection closes, every page shows "Progress storage is unavailable" until a reload.

- `getProgressStore` caches the first store that opens and forgets it only if opening fails (`src/lib/progress/browser.ts:6-15`).
- The store holds one connection for its whole life (`src/lib/progress/idb-store.ts:63-75`). Its `blocking` handler closes that connection when another tab upgrades or deletes the database (`:72-74`), and nothing handles a close forced by the browser. Every later call fails.
- Some callers ask for the store once and keep it: the study session (`src/lib/study/study-session.svelte.ts:148`) and the deck page (`src/routes/flashcards/[deck]/+page.svelte:25`). Dropping the cache in `browser.ts`, as the todo suggests, would not help them.

Spike on 2026-12-24 (throwaway, removed), Vitest with `fake-indexeddb` 6.2.9 and `idb` 8.0.4:

- After `forceCloseDatabase` on the store's connection, `getLevel` failed with `InvalidStateError`. The `close` event fired synchronously.
- After `deleteDB`, `getLevel` failed with `InvalidStateError`.
- Opening a store when the database is at version 2 failed with `VersionError`.

`idb` calls `terminated` on the connection's `close` event and `blocking` on `versionchange` (`node_modules/idb/build/index.js:176-183`). An explicit `close()` fires no `close` event, so both handlers are needed.

## Decisions

1. **The store reopens its own connection** (user). It forgets a closed connection and opens a new one on the next call, so callers that keep the store recover without changes. `browser.ts` and the pages stay as they are. Re-asking `browser.ts` before each action, and fixing only `browser.ts`, were rejected.
2. **No retry** (user). A call made after the connection closes but before the browser announces it fails and shows its error. A save is never run twice. On grammar practice and deck study the error replaces the whole exercise (`src/lib/grammar/GrammarPractice.svelte:87`, `src/routes/flashcards/[deck]/study/+page.svelte:89`), so the learner leaves the page and comes back; no reload is needed. Accepted by the user; keeping the exercise on screen was rejected.
3. **`close()` stays final.** A closed store never reopens, including one closed while it had no connection.
4. **After another tab upgrades the database, the old tab keeps failing with the browser's `VersionError` text until reloaded.** Its code cannot read the newer database. There is only version 1 today.
5. **After the database is deleted, the next call creates an empty one.** That is what a reload does today. A session already on screen saves into the new database.
6. **An error already on screen is not cleared.** Pages clear errors as they do now.
7. **Tests are at the store, not end to end.** A browser-forced close cannot be triggered from a page script; the manual check covers the real browser.

## Cycles (one commit each, suite green at every commit)

Tests go in a new `describe('a connection that closes')` in `src/lib/progress/store.test.ts`. The code is all in `openProgressStore` in `src/lib/progress/idb-store.ts`. Each test closes the stores it opens, restores its spies in a `finally` (as `store.test.ts:132-140` does), and asserts errors with `rejects.toMatchObject({ name })`, except where a message is named below.

1. **A deleted database is reopened.** Test: open a store, `await deleteDB(name)`, then `setLevel('B1')` succeeds and `getLevel` returns `'B1'`. See it fail with `InvalidStateError`. Change:
   - Replace `const db` with a cached `connection` promise and a `connect()` that fills it with `openDB`. `openProgressStore` still awaits it once, so a failed first open rejects as now.
   - `connect()` is a plain function, not `async`, and returns the cached promise itself, so a call made just before `close()` still runs first.
   - Each `openDB` call gets its own `forget`, which clears the cache only if the cached promise is still the one that call made, so a late event cannot drop a newer connection.
   - `blocking` closes the connection it was called for (`event.target`) and calls `forget`.
   - Every method, and `writeAtomically`'s callers, take the database from `await connect()`. A method validates its input first, and creates its transaction with no `await` between `connect()` resolving and the requests.
   - `close()` closes through the cached promise, with a no-op rejection handler so a reopen that fails leaves no unhandled rejection.
2. **Calls share one reopen, and a save beats a close** (guard: cycle 1 covers it). Tests: after `deleteDB`, `Promise.all` of `listRecords`, `listReviewLog` and `getAllowance` adds exactly one `indexedDB.open` call; `const saved = store.setLevel('B1'); store.close(); await saved` succeeds.
3. **A failed reopen is tried again.** Test: open a store, `deleteDB`, create the database at version 2 with `openDB(name, 2)` and close it; `getLevel` rejects with `VersionError`; `deleteDB` again; `getLevel` returns `null`. See the last step fail, because the rejected promise is cached. Change: when opening fails, call `forget` and rethrow.
4. **A closed store stays closed.** Test: open a store, call `close()`, then `getLevel` rejects with the message `Progress store is closed`; the same after `deleteDB` then `close()`. See it fail: the first gives `InvalidStateError`, the second reopens. Change: `close()` sets a `closed` flag, and `connect()` throws `Progress store is closed` whenever it is set. Also in this commit, a guard: with the database at version 2 as in cycle 3, call `getLevel`, then `close()` before awaiting it; it rejects with `VersionError` and the run reports no unhandled rejection.
5. **A connection the browser closes is reopened.** Test: spy on `indexedDB.open` before opening a store, set level `'B1'`, pass the request's `result` to `forceCloseDatabase` (from `fake-indexeddb`), then `getLevel` returns `'B1'`. The package types the parameter as the class, not an instance (`node_modules/fake-indexeddb/types.d.ts:14`), so cast it `as never` with a comment saying so. See it fail with `InvalidStateError`. Change: `terminated` calls `forget`. Run `npm run check` before committing.

Run the new tests 10 times in a row after cycle 5.

6. **Docs.**
   - `docs/agents/progress-and-marking.md`, under Progress: the store reopens a connection that closed, so callers may keep the store; in `idb-store.ts`, get the database from `connect()` for each call, never hold it.
   - `docs/manual-checks.md`: "Storage cleared under an open page (plan 58)". That clearing site data closes the connection in a real browser is an unverified assumption, which this check tests.
     - Grammar practice: open it, clear site data in the browser's devtools without reloading, then answer the item. Expected: feedback appears with no error. If an error shows, go to the home page and back without reloading; it loads, and asks for a level because the data is gone.
     - Settings: open it, clear site data, choose a level. Expected: "Level saved". If the first try fails, a second works.
   - `docs/todo.md`: remove R5; "R5 to R8 as one plan." becomes "R6 to R8 as one plan."

## Tests touched by user-visible text

None: no user-visible string changes. `Progress store is closed` is reached only by calling a store after `close()`, which the app never does. `e2e/settings.spec.ts:349` and `:371` match "Progress storage is unavailable: Quota exceeded", which is unchanged.

## Deviations
