# Plan 3: Content model and validation (module 2 of plan 1)

Implements module 2 of `docs/plans/1-german-review-site.md`: typed content, integrity validation, a reviewed-only build filter, a `released` level flag and a small unreviewed A1 seed set. No learner-facing UI.

## Problem

Plan 1, module 2 asks for a schema with inferred types for `Word`, `GrammarPoint` and `GrammarItem`, a `validate-content` script (integrity only), a build step excluding `reviewed: false`, a `released` level flag and a small unreviewed A1 seed (`docs/plans/1-german-review-site.md:74-77`, Decisions 9, 11, 12, 14, 17). Modules 3 to 8 depend on these types and on the guarantees validation gives (unique ids, exactly one gap per sentence, non-empty accepted answers).

Step 1 findings:
- The repo is the plan 2 scaffold, merged to `main` at `baf10ac`. Source is only `src/lib/levels.ts` (`LEVELS`, `Level`, `isLevel`), `src/routes/+page.svelte`, `+error.svelte` and `+layout.ts`. There is no `content/`, `scripts/` or `src/lib/content/`.
- `vite.config.ts` has `test.include: ['src/**/*.test.ts']`, so tests for scripts must live under `src/`. `tsconfig.json` includes `src/**/*`, `e2e/**/*`, `*.config.ts` and `*.config.js`; a `scripts/` directory needs adding.
- `@types/node` is not installed (`node_modules/@types` holds only `chai`, `deep-eql`, `esrecurse`, `estree`, `json-schema`) and the generated `$app/tsconfig` restricts `types`. Any file using `node:fs`, `process` or `node:child_process` fails `svelte-check` until both are fixed. Vitest does not type-check, so a green Vitest run is not a green `verify`.
- `prettier --check .` parses every `.json` file, and `.prettierignore` does not exclude content. All committed JSON must be Prettier-formatted, and no deliberately malformed file may be committed.
- `npm run verify` is `lint && check && test && test:e2e` (`package.json`). Plan 1 puts content validation in the gate; this plan adds it.
- Existing tests pin only the home page (`e2e/home.spec.ts`) and the 404 page (`e2e/deep-link.spec.ts`). None touches content.
- `AGENTS.md` documents layout and the gate; it needs a content section and the new gate step.

Verified by running in this session (scratch spike, not committed):
- `zod@4` is 4.6.7 on npm. `z.strictObject` reports `unrecognized_keys` for extra keys. `.refine` on a string reports its message at the field path. `.min(1)` on an array reports at the field path.
- Node 26.15.0 runs TypeScript directly: `node -e "import('#lib/levels.ts')"` prints `[ 'A1', 'A2', 'B1', 'B2' ]`. The spike did not import a third-party package or a type-only import. `$app/tsconfig` sets `verbatimModuleSyntax: true`, which covers type-only imports; cycle 14 adds `erasableSyntaxOnly` for enums and namespaces.

Unverified assumptions (each resolved by running, in the cycle named):
- Vite 8 plugin hooks for a virtual module (`resolveId`, `load`), how a plugin learns its command (`serve` or `build`), and whether Vitest reports `serve`: cycle 16b.
- Whether `vite.config.ts` can import the plugin through `#lib/...` or needs a relative path: cycle 16b.
- That a build of an app importing `virtual:content` contains no `reviewed: false` text: cycle 16c, one-off check.
- Zod 4 behaviour for object-level `.refine` when other issues exist, and discriminated-union issue paths: cycles 4 to 6. Each bad input is single-fault and each refine sets its `path`, so the assertions do not depend on it.

"Never reused" (Decision 12) cannot be enforced by a test: validation sees only current files, not history. It is a process rule, written into `AGENTS.md` in cycle 17.

## Decisions

1. **Schema library: Zod 4** (user-approved). Types come from `z.infer`. Every object is `z.strictObject`, so an unknown key is an error.
2. **Reviewed-only content reaches the app through a pure loader and a Vite virtual module** (user-approved). `loadContentDir` and `selectReviewed` are plain functions tested directly; a small Vite plugin exposes the result as `virtual:content`. Nothing generated is committed.
3. **Grammar: one file per grammar point, items nested** (user-approved). Item ids are still globally unique.
4. **E2E gets content through a `CONTENT_DIR` override** (user-approved). The plugin reads `CONTENT_DIR` (default `content`); `test:e2e` builds against a small reviewed fixture tree in `e2e/content/`. Production builds never set it, so unreviewed text cannot ship. Only the plugin and the `test:e2e` script know about it.
5. **File layout:** `content/<level>/words/<topic>.json` (one deck per file), `content/<level>/grammar/<point-id>.json`, and a required `content/levels.json`. `<level>` is the lowercase level (`a1`). JSON, no comments. Each file carries `level`; the directory must agree. The filename (without `.json`) must equal the file's `topic` (words) or `id` (grammar), which makes decks and points unique by construction.
6. **Gap marker is `___`** (three underscores), exactly one per sentence.
7. **Ids** match `^[a-z0-9]+(-[a-z0-9]+)*$` and share one namespace across words, grammar points and items.
8. **`Word`:** `id`, `lemma`, `pos` (`noun | verb | adjective | adverb | phrase | other`), `gloss` (English), `example` (`{ de, en }`), `reviewed`; nouns also require `article` (`der | die | das`) and may have `plural`. A word file is `{ level, topic, words }`.
9. **`GrammarPoint`:** `id`, `level`, `title`, `explanation` (plain text), `reviewed`, `items`.
10. **`GrammarItem`:** `id`, `sentence` (one `___`), `translation` (English), `accepted` (at least one string; the first is canonical), `reviewed`, and `type`: `typed`, or `choice` which also requires `distractors` (at least one, none equal to an accepted answer). A `typed` item may not have `distractors`. The `ae/oe/ue/ss` leniency is marking's job (module 4).
11. **Output shape** (`Content`): `{ decks: { level, topic, words }[], grammar: GrammarPoint[], released: Level[] }`. `released` is exported for the UI to decide how to use; it only gates validation here. `validateContent` builds `content` only from files with no errors. The plugin throws on any validation error, on `serve` and on `build`.
12. **`reviewed` lives on each word, point and item.** `selectReviewed` keeps a word if reviewed, a point only if the point is reviewed, with its reviewed items; a point left with no items is dropped. A deck left with no words is dropped.
13. **`content/levels.json`** is `{ "released": [] }`. Validation fails if a released level has any `reviewed: false` word, point or item. Plan 1 lists this check under module 8; it lands here with the flag, and module 8's test for it becomes a guard.
14. **Dev shows unreviewed content, builds do not.** The plugin includes unreviewed content when Vite's command is `serve` and excludes it on `build`.
15. **Validation is pure.** `validateContent(files)` takes `{ path, data }[]` and returns `{ errors, content }`. A `ContentError` is `{ file, path, message }`, where `path` is the dotted location inside the file; a cross-file error names the other file in `message`. Only the loader touches the filesystem.
16. **Scripts run on Node directly** (verified above): `node scripts/validate-content.ts [dir...]` and `node scripts/content-report.ts [dir]`, default dir `content`. They are thin; logic and tests live in `src/lib/content`. Tests spawn `process.execPath` and resolve paths from `import.meta.url`.
17. **`verify` gains a `validate-content` step** that validates `content` and `e2e/content`: `lint && check && test && validate-content && test:e2e`. `content-report` is non-gating (plan 1 Decision 9).
18. **Seed set (all `reviewed: false`):** `content/a1/words/food.json` with `der Apfel`, `das Brot`, `der Kaffee`, `die Suppe`, `essen`, `trinken`; `content/a1/grammar/sein-present.json` with three items (one `choice`, two `typed`) on present-tense `sein`. The e2e tree `e2e/content/` has one reviewed word and one reviewed point with one item.
19. **Node-only code stays out of the app bundle.** `load.ts` and `vite-plugin.ts` live in `src/lib/content` but app code imports only `virtual:content` and types from `schema.ts` (recorded in `AGENTS.md`).
20. **Dev watching.** The plugin calls `addWatchFile` for each content file; a content edit reloads the dev server.
21. **No volume gate** (plan 1 Decision 9).

## Cycles (one commit each, suite green at every commit)

Every commit must pass `npm run lint && npm run check && npm test` before it is made; from cycle 17 the full `npm run verify`. Run `npm run format` in any cycle that adds JSON or Markdown outside `docs/`. All new tests are Vitest unit tests under `src/lib/content/`, asserting on `file`, `path` and a key phrase of `message`. Every bad input is single-fault.

1. **Word file schema and first validation.**
   - Failing test (`validate.test.ts`): a good word file at `a1/words/food.json` gives no errors and one deck in `content`; a word file with no `level` errors at path `level`.
   - Change: add `zod` (dev dependency); `schema.ts` with `Word`, the word file schema, `Content` and `ContentError` types; `validate.ts` with `validateContent` handling word files.
   - Files: `package.json`, `package-lock.json`, `src/lib/content/schema.ts`, `src/lib/content/validate.ts`, `src/lib/content/validate.test.ts`.

2. **A noun needs an article.**
   - Failing test: a `pos: 'noun'` word without `article` errors at `words.0.article`. Guard: a verb without `article` passes.
   - Change: refine the word schema.
   - Files: `schema.ts`, `validate.test.ts`.

3. **Grammar files and non-empty accepted answers.**
   - Failing test: a good grammar file (typed items only) validates and appears in `content.grammar`; an item with `accepted: []` errors at `items.0.accepted`.
   - Change: grammar point and typed item schemas; `validateContent` routes by file kind.
   - Files: `schema.ts`, `validate.ts`, `validate.test.ts`.

4. **A sentence has exactly one gap.**
   - Failing test, parametrised over zero and two `___`: error at `items.0.sentence`. The good fixture (one gap) is the guard.
   - Change: refine the item sentence.
   - Files: `schema.ts`, `validate.test.ts`.

5. **Choice items.**
   - Failing test: `type: 'choice'` with no `distractors` errors at `items.0.distractors`; `type: 'typed'` with `distractors` errors as an unrecognised key at `items.0`.
   - Change: item becomes a discriminated union on `type`.
   - Files: `schema.ts`, `validate.test.ts`.

6. **A distractor may not be an accepted answer.**
   - Failing test: a choice item whose distractor equals an accepted answer errors at `items.0.distractors`.
   - Change: refine the choice item.
   - Files: `schema.ts`, `validate.test.ts`.

7. **Ids.** Two commits:
   - 7a. Failing test: an id such as `Apfel` fails the pattern, for a word, a point and an item. Change: id pattern in the schema.
   - 7b. Failing test: two files that share an id (a word in one, a grammar item in the other) give an error naming the second file with the first named in `message`. Guard: a duplicate inside one file also errors. Change: a cross-file pass in `validateContent`; files with errors are left out of `content`.
   - Files: `schema.ts`, `validate.ts`, `validate.test.ts`.

8. **Path shape.**
   - Failing test: a file at `a2/words/food.json` whose `level` is `A1` errors at `level`; a path that is not `<level>/<kind>/<file>.json`, and an unknown kind, each error; a word file whose filename differs from its `topic`, and a grammar file whose filename differs from its `id`, each error. Guard: `a1/words/food.json` with `level: 'A1'` and `topic: 'food'` passes.
   - Change: path parsing in `validate.ts`.
   - Files: `validate.ts`, `validate.test.ts`.

9. **`levels.json` and the released flag.**
   - Failing test: a missing `levels.json` errors; `released: ['A1']` with a `reviewed: false` word in A1 errors naming the item; with every A1 item reviewed it passes; `released: ['C1']` errors. `content.released` carries the list.
   - Change: `levels.json` schema (Decision 13) and the released check.
   - Files: `schema.ts`, `validate.ts`, `validate.test.ts`.

10. **Only reviewed content ships.**
    - Failing test (`reviewed.test.ts`): `selectReviewed` drops an unreviewed word, drops an unreviewed point with its items, keeps a reviewed point's reviewed items only, drops a point left with no items and a deck left with no words, and keeps `released`.
    - Change: `reviewed.ts`.
    - Files: `src/lib/content/reviewed.ts`, `src/lib/content/reviewed.test.ts`.

11. **Loading from disk, with Node types.**
    - Failing test (`load.test.ts`): a committed good fixture directory (Prettier-formatted) loads with no errors; a directory with malformed JSON gives an error naming that file; a missing directory gives one error; a non-JSON file is ignored. The malformed and non-JSON cases are written to a temp directory (`fs.mkdtempSync` under `os.tmpdir()`) inside the test, never committed.
    - Change: `loadContentDir(dir)` reads `**/*.json` and calls `validateContent`; add `@types/node` (a major matching Node 26 or the nearest published) and set `"types": ["$app/types", "node"]` in `tsconfig.json`, keeping `$app/types` (Kit warns without it).
    - Files: `src/lib/content/load.ts`, `src/lib/content/load.test.ts`, `src/lib/content/fixtures/good/**`, `tsconfig.json`, `package.json`, `package-lock.json`.

12. **The seed set validates.**
    - Failing test (`seed.test.ts`): `loadContentDir('content')` has no errors, at least one A1 deck with a word and at least one A1 grammar point. It does not assert that items are unreviewed, so module 8 can review them without editing the test. Red because `content/` does not exist.
    - Change: the seed files (Decision 18) and `content/levels.json`.
    - Files: `content/levels.json`, `content/a1/words/food.json`, `content/a1/grammar/sein-present.json`, `src/lib/content/seed.test.ts`.

13. **Counts per level.**
    - Failing test (`report.test.ts`): `contentReport` returns, per level, words, grammar points, items, how many are reviewed and whether the level is released.
    - Change: `report.ts`.
    - Files: `src/lib/content/report.ts`, `src/lib/content/report.test.ts`.

14. **`validate-content` script.**
    - Failing test (`cli.test.ts`): spawning `process.execPath scripts/validate-content.ts <good fixture>` exits 0; `<bad fixture>` (valid JSON with one integrity error, so Prettier passes) exits 1 and prints the error with its file; two directory arguments are both checked.
    - Change: the script (imports `zod` through the library, which exercises third-party imports under native type stripping); `scripts/` added to `tsconfig.json` `include`; `"erasableSyntaxOnly": true` in `tsconfig.json`; `validate-content` npm script (not yet in `verify`).
    - Files: `scripts/validate-content.ts`, `tsconfig.json`, `package.json`, `src/lib/content/cli.test.ts`, `src/lib/content/fixtures/bad/**`.

15. **`content-report` script.**
    - Failing test (`cli.test.ts`): `scripts/content-report.ts content` exits 0 and prints a line for each of A1, A2, B1 and B2.
    - Change: the script and `content-report` npm script.
    - Files: `scripts/content-report.ts`, `package.json`, `src/lib/content/cli.test.ts`.

16. **The virtual module.** Three commits:
    - 16a. Failing test (`vite-plugin.test.ts`): a pure `contentFor(command, loaded)` drops unreviewed content for `build`, keeps it for `serve`, and throws with the error list when `loaded.errors` is non-empty. Change: the function in `vite-plugin.ts`.
    - 16b. Failing test (`virtual-content.test.ts`): `import content from 'virtual:content'` returns the seed grammar point, so the plugin is registered in `vite.config.ts`, `resolveId`/`load` (`\0virtual:content`) work, and the type declaration compiles. Change: the plugin (`resolveId`, `load`, `addWatchFile`), registration in `vite.config.ts`, `src/content.d.ts`. Resolves the Vite-hook, Vitest-command and `#lib`-in-config unverified items; if Vitest reports `build`, the test imports a fixture-backed plugin instead and the plan records the deviation.
    - 16c. Failing test (`vite-plugin.test.ts`): `createContentPlugin({ dir })` loads from the given directory; the e2e tree `e2e/content/` validates. Change: `vite.config.ts` passes `process.env.CONTENT_DIR ?? 'content'`; `e2e/content/**` (Decision 18); `test:e2e` becomes `CONTENT_DIR=e2e/content npm run build && playwright test`. One-off check, not committed: import `virtual:content` in `+page.svelte`, build with and without `CONTENT_DIR`, confirm the seed sentences appear in neither `build/` and the e2e sentence appears in the first, then revert. Module 5, the first real consumer, adds the committed build-level test for a sentinel unreviewed sentence.
    - Files: `src/lib/content/vite-plugin.ts`, `src/lib/content/vite-plugin.test.ts`, `src/lib/content/virtual-content.test.ts`, `vite.config.ts`, `src/content.d.ts`, `e2e/content/**`, `package.json`.

17. **Gate and docs.**
    - Failing test: none (config and docs). Gate: `npm run verify` exits 0 with the new step; as a one-off (not committed), putting two gaps in one seed sentence makes `verify` exit non-zero at `validate-content`.
    - Change: `verify` becomes `lint && check && test && validate-content && test:e2e`, with `validate-content` run on `content` and `e2e/content`; `AGENTS.md` gains the content layout, the `___` marker, the id and filename rules, the never-reuse process rule, the reviewed and released rules, `CONTENT_DIR`, the rule that app code imports only `virtual:content` and `schema.ts` types, a note to run `npm run format` after editing JSON, and the `@types/node` and `types` note.
    - Files: `package.json`, `AGENTS.md`.

## Tests touched by user-visible text

None existing. This module has no learner-facing text. The new tests pin error wording only loosely (`file`, `path` and a key phrase), so rewording a message does not break them.

## Deviations

- Cycle 7b (`56e8c8f`): the within-file duplicate id test was red, not a guard, because the cross-file pass did not exist yet.
- Cycle 9: `validateContent` treats a missing `levels.json` as `released: []`, so earlier tests stay unchanged. The "missing `levels.json` errors" rule moves to `loadContentDir` (cycle 11).
- Cycle 16b: `vite.config.ts` imports the plugin by relative path (`./src/lib/content/vite-plugin.ts`), not `#lib`; I did not test `#lib` in the config. Vitest runs the plugin with command `serve`, so the seed's unreviewed items reach the test. `createContentPlugin({ dir })` takes `dir` from 16b, so the `dir` part of the 16c test is a guard.
- Cycle 17: the one-off two-gap check made `verify` exit 1 at `npm test` (`seed.test.ts`), not at `validate-content`, because the seed test runs first. `validate-content` also reported the error when run alone.
- Cycle 16c: the one-off build check ran. With the default `content` dir, none of the seed sentences appear in `build/`; with `CONTENT_DIR=e2e/content`, the e2e sentence appears and the seed sentences do not. The `createContentPlugin({ dir })` guard test was missing from `2e33267` and was added afterwards.
- Decision 20: the plugin calls `addWatchFile` once on the content directory, not per file. Unverified: whether editing a file inside reloads the dev server.
- Decision 11: a file that fails only the released-level check still appears in `content`. The plugin throws on any error, so this has no effect.

