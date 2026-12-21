# Architecture review

Findings from an architecture read of the code, corrected after an independent review. Nothing here was run or measured. Items are in priority order.

## Worth changing

1. **Study screens duplicate session logic.** `src/routes/flashcards/[deck]/study/+page.svelte` and `src/lib/grammar/GrammarPractice.svelte` both repeat:
   - the `onMount` sequence (store, scheduler, load)
   - `load()` (records, log, allowance, queue, session)
   - the `studyMore` / `practiseMore` handler with its pending flag
   - the `storeError` catch blocks
   - the feedback rendering for correct, accepted-with-note and wrong

   Extract a `createStudySession` in a `.svelte.ts` module that owns the store, scheduler, allowance, `more` state and error state, and takes a `queueFor` function. Constraints:
   - The store opens only from `onMount` (AGENTS.md), so the helper exposes a `start()` that the page calls from `onMount`; it must not open anything when created.
   - Grammar's `load` also builds a `reps` map from the records, so the helper must expose the records or take a hook.
   - Flashcards has Suspend and a Reveal-then-self-grade flow, so one `grade` function does not cover both pages; keep grading in the pages.
   - A shared `Feedback.svelte` needs a typed/choice flag (grammar uses `WrongTyped` only for typed items, "Wrong. Expected X" for choice). It must reproduce the markup exactly: e2e specs pin the text, `WrongTyped` keeps its `prettier-ignore`, and `gender-note` stays inside `role="status"` but outside the `feedback` paragraph.

2. **Content rules are split between the validator and tests, and AGENTS.md is stale about it.** `seed.test.ts` holds rules `validate.ts` lacks: the 300-character paragraph limit, `noun` on determiner items, every deck and point listed in `order`, sentence-start capitalisation, typed answers repeating the bracketed cue, strong-verbs glosses and language names. A contributor can pass `validate-content` and still fail `npm test`.
   - The order check covers every level, not only A1; AGENTS.md says "every A1 deck" and is wrong.
   - Add a content-lint tier to the validator for the generic rules. `validate-content` also runs on `e2e/content`, so check that the fixtures pass before moving a rule.
   - Keep checks that name specific decks or ids as tests.
   - Keep the pinned determiner counts, or replace them with a `> 0` check: they guard against the detector silently matching nothing.

3. **`Session<T>` lives under `flashcards/`.** Grammar imports it from there, and `currentCard`, `answer` and `removeCurrent` are card-named. Move it to `scheduling/` or a neutral `session/` folder and rename the functions to be kind-neutral. Update the "Shared by flashcards and grammar" line in AGENTS.md in the same commit.

4. **AGENTS.md drifts from the code.** The problem is wrong statements, not length (132 long lines). Much of the behaviour text is test-pin knowledge agents need (`following::` lookups, substring constraints, title format, Tab order). Prune section by section, fix stale claims (see item 2 and "the progress panel now comes first"), and consider a check that factual claims match the code.

5. **Content ships in one virtual module.** `vite-plugin.ts` inlines the whole `content/` tree with `JSON.stringify`, so every level is in the bundle though only the stored level is needed. The size is unmeasured: `content/` is 1.1 MB on disk as formatted JSON, so the minified and gzipped transfer will be much smaller. Measure the built chunk first. If it matters, per-level virtual modules loaded by dynamic `import()` would help, at the cost of making the stats and level screens async.

6. **Queue key prefixes are loose literals.** `buildQueue` and `buildPointQueue` pass `'card:'` and `'point:'` as literals, while `recordKey` builds the same prefixes separately (`pointKey` and the card keys already go through `recordKey`). Derive the prefixes from one constant next to `recordKey` in `progress/schema.ts`. A full item-kind descriptor would mostly churn call sites and tests; `reviewCard` also sits beside `cardRecord`, `setSuspended` and `listSuspended`, and `stats/due.ts` calls the queue wrappers too.

7. **`ProgressStore` is wide.** `store.ts` has 14 methods plus `close`. A type-level split would let the study pages take a narrower type. Corrected split: device state is only `lastExportAt` and `allowance` (not exported, survive an import). `level` is exported and replaced on import. `exportData` and `replaceAll` span all object stores in one transaction, so one implementation still backs the whole interface. Small payoff; do it only if item 1 makes the narrower type useful.

8. **Stored records are not validated on read.** `listRecords` and `getRecord` in `idb-store.ts` cast without parsing. `parseSchedule` returns `null` for an unreadable schedule, so "absent" and "unreadable" both read as a new card, and a damaged or incompatible schedule resets silently. Fix without a version bump: parse records on read, make `parseSchedule` tell "absent" from "present but unreadable", surface the unreadable case (a count or warning), and add a store-contract test. Making `schedule` nullable would not fix this and would be the project's first migration on both version numbers (both are 1).

## Leave alone

- `Clock` injection and `day.ts` as the only owner of day arithmetic
- The `store.contract.ts` shared contract tests
- `virtual:content` with build-time reviewed filtering
- The e2e fixture content tree
- The single global stylesheet
- `docs/plans/`: the plan lookup and numbering rule, the `## Deviations` sections the audit reads, and the roadmap link in AGENTS.md all depend on the current layout
