# Plan 42: Audit AGENTS.md against the code and guard its file paths

Item 4 of `docs/todo.md`. Branch `42-agents-md-audit`.

## Problem

`AGENTS.md` is 131 lines and 27 KB. The todo says the problem is wrong statements, not length: much of the text is test-pin knowledge agents need (`following::` lookups, substring constraints, title format, Tab order), but some claims have drifted.

Known case: the Styling "Hooks are a few classes" bullet (`AGENTS.md:103`) says that on home "the progress panel now comes first". That is a statement about a past change, not about the code. The code simply renders the `progress` panel first inside the dashboard, with the Study and Practise links after it (`src/routes/+page.svelte`, the `div.progress` block before the `p.actions` links).

Plan 41 had to hand-edit two path mentions (`AGENTS.md:64`, `:74`) because nothing flags a moved file.

Nothing checks the paths in the file. A prototype (scratchpad, not committed) applying the rule decided below to the current `AGENTS.md` checks 69 backticked tokens that end in a known extension. 45 resolve by a path with a directory. 24 are bare filenames, of which 21 match exactly one repo file; `schema.ts` (2 files), `+error.svelte` (3) and `levels.json` (5) are ambiguous. No path with a directory is missing.

Unit tests are `src/**/*.test.ts` only (`vite.config.ts:12`), so the check lives under `src/`.

## Verified before planning

- `AGENTS.md` has 13 `##` sections: Verify gate, Layout, Content (about 17 dense bullets), Progress, Marking and time, Flashcards and scheduling, Grammar, Dashboard, Styling, Accessibility and hosting, SvelteKit 3 names, Pins, Sandbox limits. Content, Flashcards and scheduling and Styling are the large ones.
- The path rule's numbers above come from running it (`git ls-files -co --exclude-standard` for the file list).
- `src/lib/content/seed.test.ts:5` already resolves repo files from `import.meta.dirname`.
- Not verified: how many behavioural claims are wrong. The audit cycles measure that.

## Decisions

- Method: claim audit by section, fixed in place. For each section, list the checkable claims (paths, names, numbers, selectors, test ids, behaviours), check each against source or the tests that pin it, correct the wrong ones, and reword time-relative phrasing ("now comes first"). No pruning for length: the todo says pin knowledge must stay. User chose this.
- Automated check: a unit test that every path-shaped backticked token in `AGENTS.md` exists. Catches moved or renamed files; not behavioural claims. User chose this.
- Path rule (one rule, pinned by the sample test):
  - A token is checked only if the whole backticked token matches `[\w@.#$/[\]+-]+` and ends in `.ts`, `.svelte`, `.json`, `.md`, `.toml` or `.css`. So routes (`/grammar/practice`), `~/...` paths, `$app/...` module names and `Pacific/Apia` never qualify, and there is no exemption list.
  - Tokens containing `<`, `*` or `{` (`content/<level>/words/<topic>.json`, `src/**/*.test.ts`, `e2e/*.spec.ts`) are not checked: they are patterns, not paths. Other extensions (`.js`, `.html`, `.yml`) are not checked either.
  - `#lib/x` resolves to `src/lib/x`.
  - A token with a `/` resolves if it equals a repo file or is a suffix of one aligned on a `/` boundary (`study/session.ts` matches `src/lib/study/session.ts`; `ession.ts` would not).
  - A bare filename resolves only if exactly one repo file has that name. Rationale: the doc abbreviates on purpose, but a bare name that matches several files proves nothing. This is a refinement of the user's "2-segment suffix" choice: requiring a directory on every mention would force 24 mentions (including `vite.config.ts` and `tsconfig.json`) to be rewritten for no gain. The 3 ambiguous names are qualified in the audit cycles.
  - The file list is `git ls-files -co --exclude-standard` (tracked plus untracked, ignoring ignored files), so a new file resolves before it is committed, and `node_modules`, `build`, `test-results` and the like are excluded by the repo's ignore rules.
- The test locates the repo from `import.meta.dirname`, never the working directory.
- Audit work may be given to a sonnet-class agent per section, which returns a table of claim, evidence (`file:line`) and verdict. The main session spot-checks the table (at least the claims it corrects and a sample of the ones it passes), applies the edits and commits. Rationale: large intermediate output, but edits stay with commit authority.
- A clean audit is recorded, not skipped: if a section needs no change, its cycle is dropped and `## Deviations` says "audited, no change" with the section name, so a clean result is distinguishable from a skipped one.
- If the audit finds the code is wrong rather than the doc, do not change the code in this plan: note it under Deviations and add a todo item.
- Docs-only cycles have no failing test (TDD exempt: no source behaviour changes); the gate is `npm run verify`. Prettier checks `AGENTS.md` (only `docs/` is ignored), so run `npm run format` after each doc edit.
- Todo item 4 is deleted at the end, but the part this plan does not do is carried forward: a new item 4 ("check that identifiers, selectors and test ids named in `AGENTS.md` still exist") replaces it, so the numbers of 5–8 do not change.
- Out of scope: pruning for length, a check on identifiers or selectors, `docs/deploy.md`, earlier plans.

## Cycles (one commit each, suite green at every commit)

1. **Extractor (red first).** New `src/lib/agents-doc.ts` exports `agentsPaths(text)` as a stub returning `[]`, and `src/lib/agents-doc.test.ts` has a sample test: a string with a path with a directory, a `#lib/` path, a bare filename, a placeholder path, a `src/**` pattern, `Pacific/Apia`, a route, a `~/` path and a `$app/…` name expects exactly the first three, `#lib/` resolved. It fails on the assertion. Then implement the rule. Files: `src/lib/agents-doc.ts`, `src/lib/agents-doc.test.ts`. (The module has no app importer; it is test support in `src/lib` so the plan's check and any later one share it.)
2. **Resolver (red first).** Test `unresolvedPaths(paths, files)` over a small file list: a directory path matches by suffix on a `/` boundary; `ession.ts` does not match `session.ts`; a bare name with one match passes and with two fails; a missing path is returned. Stub, then implement. Files: `agents-doc.ts`, `agents-doc.test.ts`.
3. **Real-file guard (guard, not red).** Test that `unresolvedPaths(agentsPaths(AGENTS.md), repoFiles)` is empty, reading `AGENTS.md` and running `git ls-files -co --exclude-standard` relative to `import.meta.dirname`. It is red on the current file only for the 3 ambiguous bare names, so this commit also qualifies those in `AGENTS.md` (`content/levels.json`, `src/lib/content/schema.ts` / `src/lib/progress/schema.ts` as the context says, and the `+error.svelte` mentions as `src/routes/flashcards/+error.svelte` and `src/routes/grammar/+error.svelte`). Mutation check, done by hand and not committed: change `study/session.ts` to `flashcards/session.ts` in `AGENTS.md`, see the test fail, restore. Files: `agents-doc.test.ts`, `AGENTS.md`.
4. **Audit: Content.** Files: `AGENTS.md`.
5. **Audit: Verify gate, Layout, SvelteKit 3 names, Pins, Sandbox limits.** Files: `AGENTS.md`.
6. **Audit: Progress, Marking and time.** Files: `AGENTS.md`.
7. **Audit: Flashcards and scheduling.** Files: `AGENTS.md`.
8. **Audit: Grammar, Dashboard.** Files: `AGENTS.md`.
9. **Audit: Styling, Accessibility and hosting.** Includes rewording the `AGENTS.md:103` "now comes first" claim to say what the page does (the progress panel comes first, the links follow). Files: `AGENTS.md`.
10. **Todo.** Replace item 4 in `docs/todo.md` with the remainder described in Decisions. Files: `docs/todo.md`.

Each commit ends with `npm run verify` green. A corrected claim that names an e2e or unit test is checked against that test's current assertions, not from memory.

## Tests touched by user-visible text

None. No app text changes. The audit may find `AGENTS.md` statements about pinned strings that are wrong; fixing them edits the doc, not the tests.

## Deviations

- Audited, no change: Grammar, Dashboard, Verify gate, Layout, SvelteKit 3 names, Pins, Sandbox limits. `$app/env` holds: Kit's `app/environment` re-exports `app/env` and warns it is deprecated. Sandbox limits are environment claims, unverifiable from the code and left as is. The Vite 8 watch claim in Content is also unverifiable and left as is.
- Cycles 4, 6, 7 and 9 landed as one commit per audited section (Content `508c270`, Marking and time `7a43f0b`, Flashcards `ffe6fbe`, Styling `bc83cf8`). Progress needed no change; the Marking agent covered lines 41-58 and its findings were all in Marking and time. Cycles 5 and 8 were dropped as clean.
- The plan file itself was committed with cycle 1 (`d951edc`).
- No code defect found, so no todo item for one.
