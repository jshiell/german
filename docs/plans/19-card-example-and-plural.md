# Plan 19: Show the example and plural on the card back

Implements item 1 of section 4 of `docs/a1-review.md`. UI only; the content plan for items 2 to 6 follows as plan 20. Implement on a new branch `19-card-example-and-plural` from main.

## Problem

- Every word has an `example` (`{ de, en }`, required, `schema.ts:20`) and a noun may have a `plural` (`schema.ts:18`), but no screen shows either. `plural-nouns` tells learners to learn the plural with each noun, which they cannot do. Verified by grep of `src` in plan 18.
- The study page (`src/routes/flashcards/[deck]/study/+page.svelte`) renders `card.back` as `<p id="card-back" data-testid="back">` only after Reveal (line 191). After a typed answer it shows only the `feedback` paragraph (lines 161-170) inside the `role="status"` div (159-172). `FlashCard` already carries its `word` (`cards.ts:9`), so no queue or session change is needed.
- `plural` is stored without an article (`"Äpfel"`, `"Arme"`). The plural article is always `die`. 156 A1 words have one (grep count of `"plural"` in `content/a1/words`); no stored plural starts with an article and none is on a non-noun (checked by script). Mass nouns and others omit it.
- The page already imports a helper called `plural` (`+page.svelte:17`, used at line 157), so a new field of that name would shadow it.
- The example's German line contains the lemma, so it must not show before the answer on an `en-de` card. It appears only in the revealed and typed-feedback states, both after the answer.
- `app.html` is `lang="en"`; the site's German text carries no `lang` today.
- `layout.spec.ts` does not cover a revealed card for sideways scroll (its loops at lines 25-42 and 322-333 load the study page unrevealed). Only `:241-246` and `:258` reveal a card.
- Unverified: that screen readers read the new block sensibly. As elsewhere in the project, only the DOM is pinned.

## Decisions

1. **Shown after Reveal and after typed feedback** (user's answer). The same block in both states. Never before the answer.
2. **Plural reads `Plural: die Äpfel`** (user's answer). The code adds `die`; the stored value stays bare. Shown only when the word is a noun with a `plural`.
3. **Example is two lines**, German then English, the English in the `muted` class (user's answer).
4. **Pure function `cardDetails(word)`** in `src/lib/flashcards/cards.ts` returns `{ example, pluralForm? }` (reviewer finding: `plural` would shadow the page's helper). `pluralForm` is `die <plural>` only when `pos === 'noun'` and `plural` is set; otherwise the key is absent. No schema, store or content change.
5. **One shared snippet** in the study page renders the block, used in both states: `<div data-testid="details">` with `<p data-testid="example-de" lang="de">`, `<p data-testid="example-en" class="muted">` and, when present, `<p data-testid="plural" lang="de">`. No `<li>`, heading or link text, and no focusable element.
6. **Placement** (reviewer finding). Revealed: after `#card-back` and before the `.grades` group, outside both: inside `#card-back` it would change Good's description (`keyboard.spec.ts:21`), and inside `.grades` it would break the Tab order. Typed feedback: after the `role="status"` div and before Next, outside the status region, because `flashcards.spec.ts:192,197` pin the region's whole text. Next keeps focus.
7. **`lang="de"` on the new German elements only** (user's answer). The card front and gap sentences stay as they are; a site-wide fix is a separate piece of work.
8. **e2e fixture:** `e2e-brot` gets `"plural": "Brote"`; `e2e-milch` stays without one, so both branches run. No existing assertion mentions plurals.
9. **Out of scope:** the gender drill and the grammar pages; showing details before the answer; any content or validator change (a plural on a non-noun is hidden, not rejected).

## Cycles (one commit each, suite green at every commit)

1. **`cardDetails`.** Failing unit tests in `cards.test.ts` (compare the whole result with `toEqual`, so a missing key and an `undefined` key differ): a noun with `plural: 'Äpfel'` gives `pluralForm: 'die Äpfel'`; a noun without `plural` has no `pluralForm` key; a non-noun that has `plural` has no `pluralForm` key; the example is passed through (a weak, near-tautological test, kept as the shape check). Change: add `cardDetails` to `cards.ts`. Files: `cards.ts`, `cards.test.ts`.
2. **Details on a revealed card.** Failing e2e in `flashcards.spec.ts`: wait for `front` to read `das Brot`, assert `details` is absent, Reveal, then assert `Ich esse Brot.`, `I eat bread.` and `Plural: die Brote`. Grade it Easy; wait for `front` to read `die Milch`, Reveal, and assert the example shows and `plural` is absent. Change: fixture plural for `e2e-brot`; the snippet, rendered in the revealed state. Files: `e2e/content/a1/words/food.json`, `+page.svelte`, `flashcards.spec.ts`.
3. **Details after typed feedback, and docs.** Failing e2e: on an English card in typed mode, after Check the details show (the red part); Next is still focused (a guard, already true per `keyboard.spec.ts:85-86`). Change: render the snippet in the feedback state. Also add the details block to the `AGENTS.md` flashcards section: what is shown and when, the plural format, the test ids, `lang="de"`, that the block sits outside `role="status"` and `#card-back`, and that grade buttons describe only `card-back`. Files: `+page.svelte`, `flashcards.spec.ts`, `AGENTS.md`.
4. **Layout of the revealed card (guard).** A test in `layout.spec.ts`: with a card revealed and its example and plural showing, there is no sideways scroll at 320px (the width the spec already uses for containment). Expected to pass without a change; it covers a state the spec did not reach before. If it fails, fix with a `details` class in `src/app.css` using existing tokens. The existing `a11y.spec.ts` scans (revealed card at `:40`, typed feedback at `:44-53`, light and dark) cover contrast. Files: `layout.spec.ts`, `src/app.css` only if needed.

Each cycle runs `npm test`, `npm run check`, `npm run lint` and `npm run verify` before its commit. Rerun the new e2e tests 10 times for determinism.

## Tests touched by user-visible text

- `e2e/flashcards.spec.ts:56` (`back` has exact text `bread`): unchanged; details live outside `back`.
- `e2e/flashcards.spec.ts:181, 209, 231` (`feedback` text) and `:192, 197` (the `status` region is empty, then reads `Correct`): unchanged; details live outside the status region and `feedback`.
- `e2e/keyboard.spec.ts:21` (reads `back` text) and `:85-86` (typed feedback, Next focus): unchanged.
- `e2e/a11y.spec.ts:40` (revealed card) and `:44-53` (typed feedback): unchanged; both now render the Brot plural and example, so the axe scans cover the block.
- New: unit tests in `cards.test.ts`; e2e tests in `flashcards.spec.ts` and `layout.spec.ts`.

## Deviations

- Cycle 1: three unit tests, not four: the planned "example passed through" case is covered by the whole-object `toEqual` in each of the three.
- Cycle 4 passed without a CSS change, as the plan expected; it is a guard. The full gate ends at 190 e2e and 356 unit tests.
- The new e2e tests (cycles 2 and 3) and the 320px overflow tests were each rerun 10 times (`--repeat-each=10`) and passed.
