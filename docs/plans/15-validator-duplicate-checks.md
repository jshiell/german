# Plan 15: Validator checks for duplicate choice options and glosses

Prerequisite of `docs/plans/17-complete-a1-content.md`, which drafts about 260 words and 60 gap items by hand. Code only; no content changes.

## Problem

- A choice item shows `[accepted[0], ...distractors]` rotated (`choiceOptions`, `src/lib/grammar/options.ts:9-13`), keyed by option text in `GrammarPractice.svelte:197`. Two equal distractors give two equal keys, and Svelte throws `each_key_duplicate` in production as well as dev (`node_modules/svelte/src/internal/client/dom/blocks/each.js:481-487`, checked by the reviewer). The schema rejects only a distractor equal to an accepted answer (`src/lib/content/schema.ts:52-55`); it never compares distractors with each other, so the crash would surface only when a learner reaches the item.
- An en-de card shows `word.gloss` as the prompt (`src/lib/flashcards/cards.ts:19-20`). Two words in one deck with the same gloss give one prompt with two answers: in typed mode the learner can type only one lemma, so the other word is always marked wrong; in self-grade mode the prompt is just ambiguous. `WordFileSchema` (`schema.ts:28-32`) has no such check, and `validate.ts` checks only ids across files (`validate.ts:35-50`).
- Current content has no duplicates in `family.json` and `greetings.json` (reviewer checked); I checked `content/a1/words` and `e2e/content` for repeated `"gloss"` lines and found none. Distractors have not been checked, so cycle 0 runs `validate-content` first.
- Tests go through `validateContent` with `{ path, data }` files in `src/lib/content/validate.test.ts`: `describe('choice items')` at `:193` (helper `validateItem`) and `describe('word files')` at `:245`. Errors are `{ file, path, message }`; Zod issue paths become dotted strings in `toContentErrors` (`validate.ts:129-138`).
- In Zod 4, `.refine(fn, { path, message })` emits one issue with a fixed path and static message (reviewer, from `node_modules/zod/v4/classic/schemas.d.ts:41-42`). Both checks need an index-dependent path or a message holding the repeated text, so they use `superRefine` with `ctx.addIssue`. `refine` and `superRefine` both return the same object type, so the choice item stays valid inside `z.discriminatedUnion`.
- Unverified assumptions: that `ctx.addIssue({ path: ['words', i, 'gloss'] })` from a root `superRefine` comes out as `words.<i>.gloss` (the cycle 2 test pins it); and that object-level checks are skipped when an earlier issue aborts parsing of the same object, so a word with a bad `pos` hides its duplicate gloss until fixed (Zod 4 internals from memory, acceptable either way).

## Decisions

1. **Both checks live in `schema.ts`** as `superRefine` on the choice item and on `WordFileSchema`, beside the existing rules, so `validateContent`, `load.ts` and the CLI all get them.
2. **Duplicate options: compare distractors with each other after `trim()` and NFC normalisation** (user's answers). It catches the crash (exact repeats) and also buttons that look identical (`'ist '` against `'ist'`, composed against decomposed umlauts). One issue per later repeat at path `distractors`, message `a distractor repeats "<text>"` quoting the later one, so `['ist','ist','ist']` gives two issues. `accepted[0]` against a distractor stays with the existing rule.
3. **Duplicate gloss is per deck (file), compared after `trim()` and lower-casing.** Different decks may share a gloss, since queues and typed marking are per deck. One issue per later repeat at `words.<i>.gloss`, message `gloss "<text>" is already used by words.<j>` naming the first. `Bread` and `bread` look identical to the learner. English only, so no accent folding.
4. **Out of scope:** duplicate lemmas (already duplicate ids in practice), duplicate `accepted` entries, cross-deck gloss checks, the existing distractor-versus-accepted refine comparing raw strings (an NFD distractor equal to an NFC accepted answer passes the schema; noted, not changed), and plan 17's other checklist items (cues, ownership).
5. **No version or format change:** validation only. AGENTS.md gets one line under Content.

## Cycles (one commit each, suite green at every commit)

0. **Pre-check, no commit.** `npm run validate-content` passes on `content/` and `e2e/content`. If it reports a pre-existing duplicate, stop and fix that content first.
1. **Duplicate distractors.** Failing test in `describe('choice items')`: `distractors: ['ist', 'ist']` with `accepted: ['bin']` gives one error at `items.0.distractors`, message containing `"ist"`. Change: `superRefine` on the choice object after the existing `refine`, comparing trimmed NFC strings, one issue per later repeat. The existing accept test (`['ist','seid']`) guards the pass case. Files: `src/lib/content/schema.ts`, `src/lib/content/validate.test.ts`.
2. **Normalised distractors.** Failing test: `['ist', ' ist ']` is one error. Change: add `trim()` and `normalize('NFC')` to cycle 1's exact comparison, so this is a real red. Files: `schema.ts`, `validate.test.ts`.
3. **Exact duplicate gloss.** Failing test in `describe('word files')`: a second word with a different id (`brot-2`) and gloss `bread` gives exactly one error at `words.1.gloss`, message containing `words.0`. Change: `superRefine` on `WordFileSchema`, exact comparison, one issue per later repeat. Files: `schema.ts`, `validate.test.ts`.
4. **Gloss normalisation.** Failing test: `Bread` and ` bread ` give one error at `words.1.gloss`. Change: compare `trim().toLowerCase()`. Files: `schema.ts`, `validate.test.ts`.
5. **Cross-deck guard.** Test only (passes before and after): two word files, `a1/words/food.json` and `a1/words/drinks.json` (`topic: 'drinks'`), with distinct ids and a shared gloss give no errors. Files: `validate.test.ts`.
6. **Docs (guard).** AGENTS.md Content section: both checks, that the gloss check is per deck, and how each compares. Run `npm run verify`. Files: `AGENTS.md`.

## Tests touched by user-visible text

None. The new messages appear only in validator output. `grep` of `src`, `e2e` and `scripts` for the neighbouring wording (`already used`, `may not be an accepted`) finds it only in `validate.ts` and `schema.ts`, so no test pins it, and the existing messages do not change.

## Deviations

