# Plan 45: Check names in AGENTS.md against the source

Item 4 of `docs/todo.md`. Branch `45-agents-doc-name-check`.

## Problem

- Plan 42 added a check that every file path named in `AGENTS.md` exists (`src/lib/agents-doc.ts`: `agentsPaths`, `unresolvedPaths`; test in `agents-doc.test.ts`, run by `npm test`). The doc also names identifiers, test ids and CSS selectors that nothing checks, so a rename in code leaves the doc wrong.
- `AGENTS.md` holds about 390 distinct backticked tokens; roughly 60 are code-like identifiers, 6 are `data-testid` values, and a handful are selectors or `class="..."` attributes.
- Length pruning (the file is 28 KB) is judgement work, not a check, and stays in the todo.

## Verified before planning

- A throwaway script run against the current tree (looser rules than below): every code-like identifier appeared as a whole word in tracked `src`, `e2e`, `scripts` and config files except `isMobile` (named as deliberately unused); all six `data-testid` values appeared; the hook classes in the Styling section appeared in `src/app.css`. The final rules are stricter in some places, so cycle 5 re-runs the real check and records any other failure.
- `agents-doc.test.ts` already reads `AGENTS.md` and lists files through `git ls-files -co --exclude-standard`; git works in the test environment because the existing paths test runs under `npm test`.
- `AGENTS.md` has no sentence about the paths check, so cycle 6 adds one.
- Unverified: whether every test id is written literally as `data-testid="x"` in the `.svelte` files, and whether `playwright.config.ts` mentions `isMobile`. Cycle 5 settles both by running.

## Decisions

1. **Scope: identifiers, test ids and CSS selectors.**
   - Identifiers, from backticked tokens: camelCase or PascalCase with an inner capital (`^[A-Za-z_$]*[a-z][A-Z][\w$]*$`); `SCREAMING_SNAKE` with an underscore (`^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$`); a call with no arguments (`^[A-Za-z_$][\w$]*(\.[\w$]+)*\(\)$`, `()` stripped, so `createScheduler`, `study.start`, `z.json`); and the head of a call with arguments when it has an inner capital (`^([a-z]\w*[A-Z]\w*)\(`, so `markChoice`, `dayKey`, `startOfNextDay`). Plain lowercase words (`status`), example words without an underscore (`STRASSE`, `AEPFEL`), generic types (`Session<T>`), path-like tokens (`WrongTyped.svelte`) and expressions (`await expect(target).toBeFocused()`, `new Date()`, `.last()`, `mark(answer, accepted)` as a whole) are not identifiers.
   - Test ids: `data-testid="x"` inside any token.
   - Selectors: `class="x"` inside any token; backticked tokens starting with `.` that are not a file extension (the `ts|svelte|json|md|toml|css` set of `PATH_TOKEN`, reused) and not a call, giving class names (`.levels`, `.muted`) and attribute names from `[attr...]`.
   - Not covered: CSS custom properties (`--error`), id selectors (`#card-back`), test ids named without `data-testid=` (`example-de`, `getByTestId('reviewed')`), routes, npm scripts. Left for later.
2. **Where a name must appear.** Sources are the files `git ls-files -co --exclude-standard` lists that exist on disk, under `src/`, `e2e/` and `scripts/`, plus root-level files that are not `.md`, lock files or `AGENTS.md`. Excluded: `docs/`, `content/`, `AGENTS.md`, and `src/lib/agents-doc.test.ts` (its fixtures would vouch for names). `agents-doc.ts` is searched, so a doc sentence can name its allowlist constant. Matching: whole word with an escaped regex for identifiers; the literal `data-testid="x"` for test ids (a bare substring would match `progress` in any path); `\.x(?![\w-])` in a `.css` source for classes; a substring for attribute names.
3. **Exceptions.** `unresolvedNames(names, sources, allowed)` takes the allowlist as a parameter; `agents-doc.ts` exports the real one (`isMobile`, named as unused), with a comment per entry. No inline markers in the doc.
4. **Pure functions.** `agentsNames(text)` extracts, `unresolvedNames` matches, both unit-tested with made-up names (`fooBar`, `FOO_BAR`) so the fixtures are not real names; one integration test applies them to the real tree, as plan 42 did for paths.
5. **Styling hook list rewritten.** The "Hooks are a few classes" sentence in AGENTS.md lists bare words the rules skip, so cycle 6 rewrites them as `.actions`, `.tiles` and so on, which the selector rule then checks.
6. **Length pruning stays in the todo.** Item 4 is cut down to the pruning note, not removed.
7. **No behaviour or version change.** Test-only code plus docs.

## Cycles (one commit each, suite green at every commit)

1. **Identifiers.** Red: unit tests in `agents-doc.test.ts` for `agentsNames(text)` returning `{ kind: 'identifier', name }`. Extracted: `fooBar`, `FOO_BAR`, `makeFoo()`, `foo.start()`, `fooBar(a, b)` (as `fooBar`). Not extracted: `status`, `STRASSE`, `Session<T>`, `Foo.svelte`, `await expect(target).toBeFocused()`, `new Date()`, `.last()`, `mark(answer, accepted)`, file paths. Deduplicated. Files: `agents-doc.ts`, `agents-doc.test.ts`.
2. **Test ids.** Red: a token such as `<p data-testid="progress">N left</p>` gives `{ kind: 'testid', name: 'progress' }`. Files: same.
3. **Selectors.** Red: `<p class="actions">`, `.muted` and `.levels [aria-current='true']` give classes `actions`, `muted`, `levels` and attribute `aria-current`; `.json` and `.last()` give nothing. Files: same.
4. **`unresolvedNames(names, sources, allowed)`.** Red, with made-up names: an identifier matches as a whole word only (`fooBar` does not match `fooBarX`; `a.b` does not match `aXb`); a test id needs `data-testid="x"`; a class needs `.x` followed by a non-word, non-hyphen character in a `.css` source (not in `.svelte` or `.ts`); an attribute is a substring; `allowed` suppresses a name; unmatched names are returned. Files: same.
5. **Real tree.** Red: a test that builds the sources per decision 2 and expects `unresolvedNames(agentsNames(text), sources, [])` to equal `[]`; it must fail on exactly `{ kind: 'identifier', name: 'isMobile' }` (record any other failure here as a finding and fix the rule or the doc, not the check). Green: export the allowlist constant with `isMobile` and pass it. Mutation checks, not committed: rename one identifier, one test id and one class in a copy of `AGENTS.md` text, confirm each is reported. Files: `agents-doc.ts`, `agents-doc.test.ts`.
6. **Docs.** AGENTS.md: rewrite the Styling hook list as `.class` tokens; add a line under Verify gate saying `npm test` checks the paths, identifiers, test ids and selectors the file names, with exceptions in the allowlist constant in `src/lib/agents-doc.ts` (it must not backtick an example that would itself extract, such as a literal `data-testid="x"`). Cut todo item 4 to the pruning note (items 5 and 7 keep their numbers). Docs only, but run `npm run verify`: the new check applies to the new text. Files: `AGENTS.md`, `docs/todo.md`.

## Tests touched by user-visible text

None: no app output changes. The new AGENTS.md text must itself pass the check.

## Deviations

- Cycle 5: the real tree also failed on `rgb` (the CSS colour function, from "`getComputedStyle` returns `rgb()`"), not only `isMobile`. Both are on the allowlist with a comment each, rather than rewording the doc.
