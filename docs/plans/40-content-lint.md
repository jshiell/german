# Plan 40: content lint tier for `validate-content`

Item 2 of `docs/todo.md`. Branch `40-content-lint`. No user-visible change in the app: this moves rules from `seed.test.ts` into the validation CLI path and corrects AGENTS.md.

## Problem

`seed.test.ts` holds content rules that `npm run validate-content` lacks, so a contributor can pass `validate-content` and still fail `npm test`:

- every deck and point of a level is listed in `levels.json` `order` (`seed.test.ts:17-26`). `validate.ts` only rejects listed names with no file or listed twice (`orderErrors`, `validate.ts:81-104`); unlisted content is allowed by design ("Unlisted decks and points follow in path order").
- explanation paragraphs of at most 300 characters (`seed.test.ts:28-35`).
- options of a gap that starts the sentence are capitalised (`seed.test.ts:37-53`).
- typed B1/B2 answers do not repeat the first word of the bracketed cue (`seed.test.ts:55-76`).
- a `noun` on every determiner item (`seed.test.ts:86-121`), the strong-verbs glosses (`:78-84`) and the language names (`:123-132`).

AGENTS.md is wrong about the first: it says the order check covers "every A1 deck" (`AGENTS.md:30`); the test runs per level in `LEVELS`. It also says the paragraph limit and the `noun` rule are checked by `npm test` and not `validate-content`.

Verified before planning (probe script run over `content/`, `e2e/content` and `src/lib/content/fixtures/good`):

- `content/` passes the order, paragraph and capitalisation rules at all levels.
- The cue rule is not generic: it passes only for B1 and B2. At A1 there are 4 offenders and at A2 there are 3, which is why the test lists `['B1', 'B2']`. It stays a test.
- `e2e/content/levels.json` is `{ "released": [] }`, so the order rule would fail it; `fixtures/good/levels.json` is the same and `cli.test.ts:36-38` expects `validate-content` to exit 0 on it. Both need an `order`.
- `validateContent` is also what the Vite plugin calls through `loadContentDir` (`vite-plugin.ts:25`), and any error there throws and stops the dev server and build (`contentFor`). Rules added to it would fail a build for an unlisted new deck.
- `validateContent` holds `order` locally and does not return it (`validate.ts:24`, `:74`); a lint rule that needs it must get it from there.

## Decisions

1. **Tier** (user): a separate `lintContent(content, order)` in `src/lib/content/lint.ts`, run only by `validate-content` and the seed test through `loadContentDir(dir, { lint: true })`. The dev server, build and `content-report` keep plain validation, so unfinished content still builds. `validate.test.ts` fixtures are untouched.
2. **Noun rule** (user): the determiner-noun test stays in `seed.test.ts`. It names exempt ids and pins per-level counts, which todo item 2 says stay as tests, and the pinned counts guard against the detector matching nothing.
3. **e2e fixture** (user): add `order` to `e2e/content/levels.json` (`food`; `e2e-haben` then `e2e-sein`, today's path order, so behaviour is unchanged) and to `fixtures/good/levels.json`, in the commit that wires lint into the CLI. The rule applies uniformly: an unlisted deck or point is an error whether or not the level has an `order` entry.
4. **Rules moving**: order completeness, paragraph length, sentence-start capitalisation. **Staying as tests**: the cue rule (level-scoped policy; fails A1/A2), the noun rule, strong-verbs glosses, language names, "has an A1 deck and point".
5. **Error shape**: `{ file, path, message }` like the validator. Content carries no file paths, so `file` is rebuilt as `<level lower-case>/words/<topic>.json` or `<level>/grammar/<id>.json`; the validator already guarantees the filename equals the topic or id and the directory the level. Order errors use the path `order.<LEVEL>.<decks|points>` (no index; the validator's own order errors add `.<i>`) and the message says the name is not listed; paragraph errors use `explanation`; capitalisation errors use `items.<i>`.
6. **`validateContent` returns `order`** alongside `errors` and `content`, so `loadContentDir` can pass it to `lintContent`. It is `undefined` when `levels.json` is missing or fails its schema (review 1); an absent `order` key in a valid file is `{}`. `lintContent(content, order | undefined)` skips the order rule when `order` is `undefined`, so a broken `levels.json` reports its own error only, not one per deck. `loadContentDir` and its callers otherwise keep the same shape. No existing test does an exact `toEqual` on the whole `validateContent` result (checked in cycle 1 by running `npm test`).
7. **Lint runs even when validation fails**: it checks only the content that parsed, so no spurious errors for broken content files. A listed name whose file failed to parse is not in `content`, so it is not reported twice.
8. **Seed test** keeps the `validates` test but loads with `{ lint: true }`; the three moved tests are deleted, since `lint.test.ts` now owns them and the seed content is linted by `validates`. No `it.each(LEVELS)` per-level reporting is kept: the lint errors name the file.
9. **Docs** (review 2): in AGENTS.md, the `levels.json` bullet (line 26) no longer calls `order` optional for content that `validate-content` checks; the layout/validator bullet (line 27) names `lint.ts`; the order bullet (line 30) keeps "unlisted follow in path order" for the build and dev server, adds that `validate-content` (the lint tier, every level) rejects unlisted decks and points, and replaces the `seed.test.ts requires every A1 deck` sentence; the paragraph bullet (line 32) says `validate-content` and the seed test (through lint) enforce the limit; the noun bullet (line 33) still says `validate-content` does not; Verify gate line 4 mentions the lint tier; add a note that `loadContentDir(dir, { lint: true })` is the lint entry and the dev server, build and `content-report` skip it. Item 2 is removed from `docs/todo.md` and item 4's "see item 2" reference is dropped, in the last commit. Remaining items keep numbers 3–8.

## Cycles (one commit each, suite green at every commit)

Unit tests for the rules live in `src/lib/content/lint.test.ts` and build `Content` literals directly.

1. **Red: `lintContent` flags unlisted content.** Red test (first): a deck of a level with no `order` entry gives one error with file `a1/words/<topic>.json`, path `order.A1.decks`, and a message saying the topic is not listed. Guards (covered by the same minimal implementation): a deck missing from a non-empty `order.A1.decks`; a point and `order.A1.points` (`a1/grammar/<id>.json`); fully listed content gives none; `order` of `undefined` gives none. Then red in `validate.test.ts`: `validateContent` returns `order` from `levels.json` (`{}` when the key is absent) and `undefined` when `levels.json` is missing or invalid (decision 6). Minimal `lintContent` with the order rule; `validateContent` returns `order`. Run `npm test` to confirm no exact `toEqual` on the whole result breaks. Files: `lint.ts`, `lint.test.ts`, `validate.ts`, `validate.test.ts`.
2. **Red: paragraph length.** Red test: a paragraph of 301 characters errors at path `explanation`. Guards: 300 does not; length is per paragraph (two 200-character paragraphs split at a blank line pass). Uses `explanationParagraphs`. Files: `lint.ts`, `lint.test.ts`.
3. **Red: capitalised sentence-start options.** Red test: an item whose sentence starts with `___` and has a lower-case accepted answer errors at `items.<i>`. Guards or small reds as the implementation dictates: a lower-case distractor errors (a second red if the first implementation only checks `accepted`); all-capital answers pass; a gap mid-sentence may be lower-case. Files: `lint.ts`, `lint.test.ts`.
4. **Red: `loadContentDir(dir, { lint: true })` and the CLI.** First the unit test, then the fixtures. Add the fixture `src/lib/content/fixtures/lint` (one A1 deck, `levels.json` without an `order`). Tests: `load.test.ts`: without the option `loadContentDir(lintFixture).errors` is `[]`, with `{ lint: true }` it holds the unlisted error; `cli.test.ts`: `validate-content` on the lint fixture exits 1 and its output contains `a1/words/food.json` and `order.A1.decks` (the file name alone would also match a validation error, review 5). Wire the option; `scripts/validate-content.ts` passes `{ lint: true }`. Add the `order` to `fixtures/good/levels.json` (the existing `exits 0 for good content` guards it) and `e2e/content/levels.json` (decision 3). Run `npm run verify` (the e2e levels file changed). Files: `load.ts`, `load.test.ts`, `cli.test.ts`, `scripts/validate-content.ts`, `fixtures/lint/**`, `fixtures/good/levels.json`, `e2e/content/levels.json`.
5. **Refactor: seed test uses lint.** `seed.test.ts` `validates` loads with `{ lint: true }`; delete the order, paragraph and capitalisation tests and the imports they alone used: `fs`, `explanationParagraphs` and `LEVELS` (the cue test uses the literal `['B1', 'B2']`). `path` stays (`seedDir`). Unused imports pass `npm test` but fail `npm run lint`, so run lint. Not red: cycles 1-3 already cover the rules. Before committing, a one-off manual check (review 7): temporarily leave one seed deck unlisted, and separately push one explanation paragraph past 300 characters, and confirm `validates` goes red each time; revert, and note the check in the commit message or Deviations. Files: `seed.test.ts`.
6. **Docs.** AGENTS.md per decision 9; remove item 2 from `docs/todo.md` and the "see item 2" reference in item 4. Run `npm run verify`. Files: `AGENTS.md`, `docs/todo.md`.

Cycles 1-3 and 5 run lint, check and `npm test`; cycles 4 and 6 run the full `npm run verify`.

## Tests touched by user-visible text

- `src/lib/content/cli.test.ts`: asserts `a1/words/food.json` and `words.0.article` in output for the bad fixture; the new lint-fixture test adds one more output assertion. No existing assertion changes.
- `src/lib/content/seed.test.ts`: three tests removed (cycle 5); no strings pinned elsewhere.
- Grep of `e2e/*.spec.ts` for the new messages is unnecessary: they appear only in `validate-content` output.

## Deviations

