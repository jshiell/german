# Plan 62: Share the grading rule, `Level` and the article list

Branch `plan-62-small-tidy-ups`.

## Problem

R9 in `docs/todo.md`: three small duplications or misplacements. No behaviour changes.

- The rule that turns a marking result into a grade, `autoGrade`, lives in flashcards (`src/lib/flashcards/typed.ts:24-26`), and grammar imports it from there (`src/lib/grammar/gap.ts:1,6`).
- `Level` is defined twice: from the level list (`src/lib/levels.ts:3`) and again from the zod schema (`src/lib/content/schema.ts:186`). Both are the same union, as the schema is built from that list (`schema.ts:5`).
- der/die/das is written out in five places: the word schema (`schema.ts:18`), the glossary entry schema (`schema.ts:162`), the gender drill (`src/lib/flashcards/gender.ts:4-5`), the article-stripping pattern (`src/lib/content/bare-form.ts:1`) and the gender note's map (`src/lib/grammar/gender-note.ts:5-10`).

## Decisions

1. **The grading rule moves to `src/lib/marking/grade.ts`** (user). It reads a marking result, and scheduling stays unaware of marking. Its only tie to scheduling is the `GradeName` type.
2. **One article list for every use** (user), in `src/lib/articles.ts`, beside `levels.ts`. The schemas and the drill use it, the pattern is built from it and the gender note's map is typed by it.
3. **The names `autoGrade` and `gapGrade` stay.** `gap.ts` keeps its alias, so the grammar screen and `gap.test.ts` are unchanged. `typed.ts` does not re-export `autoGrade`: its tests move with the function, and the flashcard study page imports from the new file.
4. **`schema.ts` re-exports `Level` from `levels.ts`.** `AGENTS.md:26` says app code takes content types from the schema, so no importer changes. It must also import the type, as `Deck` and `Content` use it (`schema.ts:193,200`).
5. **The error message keeps its literal "der, die or das"** (`schema.ts:39`). It is prose, and building it from the list would add code to say the same thing.
6. **The gender note's map keeps its literal values.** It maps a gender to an article, so it cannot be built from the list; the type rejects anything not in it.
7. **Rejected in review:** naming extra checks for each commit, as `implement-plan` already runs a full build before each one; and a step to commit this plan first, as `ship-plan` does that.

## Cycles (one commit each, suite green at every commit)

1. **Move the grading rule.** Test: new `src/lib/marking/grade.test.ts` holding the `autoGrade` cases moved unchanged from `typed.test.ts:65-73`. Red, as the module does not exist. Change: move `autoGrade` to `grade.ts`; remove the moved block and import from `typed.test.ts`; import from `grade.ts` in `gap.ts` and in `src/routes/flashcards/[deck]/study/+page.svelte:10`. Drop the then-unused `GradeName` import in `typed.ts`. Files: `grade.ts`, `grade.test.ts`, `typed.ts`, `typed.test.ts`, `gap.ts`, the study page.
2. **One article list.**
   - First, in new `src/lib/articles.test.ts`, pin current behaviour with a literal `['der', 'die', 'das']` (guard): the word and glossary entry schemas accept each article and reject `den`; `bareForm` strips each, and leaves `dasselbe` unchanged and `den Tisch` whole. See it pass.
   - Then add the test that `ARTICLES` equals `['der', 'die', 'das']`, as `levels.test.ts` does for levels, and take the guards' list from `ARTICLES`. Red, as the module does not exist.
   - Change: add `articles.ts` with `ARTICLES` and `Article`; `z.enum(ARTICLES)` at `schema.ts:18` and `:162`; in `bare-form.ts`, ``new RegExp(`^(${ARTICLES.join('|')})(\\s+|$)`)``, with the doubled backslash; `gender.ts` drops its declarations and imports `type Article` only; the drill page imports `ARTICLES` from `articles.ts` (`src/routes/flashcards/[deck]/gender/+page.svelte:4`); `gender-note.ts` types its map `Record<Gender, Article>`.
   - Files: the two new files, `schema.ts`, `bare-form.ts`, `gender.ts`, the drill page, `gender-note.ts`.
3. **One `Level`** (guard: a type-only change, checked by `npm run check`). Change: in `schema.ts`, import `type Level` with `LEVELS` at line 3, and replace line 186 with `export type { Level };`. `validate.ts` and `lint.ts` import the type from the schema, so they need no change. Files: `schema.ts`.
4. **Docs.**
   - `AGENTS.md:45`: `src/lib/articles.ts` owns the article list; import it, never redefine it.
   - `docs/todo.md`: remove R9 and its now empty "Strengthen the design" heading, and drop "None of these is planned or approved yet." from the "Architecture review" intro, which then introduces only "Leave alone".

   Then run `npm run verify`.

## Tests touched by user-visible text

None. No string changes.

## Deviations
