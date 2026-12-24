# Plan 63: Content fixes C1–C6

Branch `plan-63-content-fixes`.

## Problem

`docs/todo.md`, "Content fixes": six faults left over from the B2 content review and glossary web checks. All confirmed in the content:

- **C1.** `content/b2/grammar/sodass-indem-falls.json:32` offers `Obwohl`, which makes a real sentence ("Obwohl es morgen schneit, bleiben wir zu Hause").
- **C2.** `content/b2/grammar/genitive-prepositions-b2.json:40` tests `Dank`; the explanation (`:5`) gives only its case, not its meaning.
- **C3.** The explanation at `content/b2/grammar/relative-was-wo.json:5` omits _das_ from the words that take `was`.
- **C4.** The `schneide` entry (`content/a2/glossary.json:1111-1113`) does not mention _kleinschneiden_, which `content/a2/words/food.json:92` uses ("Schneide bitte die Zwiebel klein.").
- **C5.** The `allgäu` entry (`content/b2/glossary.json:102-103`) has no `base` or `article`.
- **C6.** The `fc` entry (`content/b2/glossary.json:1683-1684`) has no `base` or `article`.

All six are content only. No content id changes, and nothing stored or exported changes.

The `schneide` entry wins over the word lists at every level (`src/lib/glossary/dictionary.ts:54-55`), so C4's new text also shows on the B1 example "Schneide das Brot in Scheiben." (`content/b1/words/cooking.json:98`). "cut, slice; chop up" still fits there.

With `base` and `article`, an answered definition of C5 and C6 reads "das Allgäu: …" and "der FC: …" (`dictionary.ts:65-69,78`).

## Decisions

1. **C1 replaces `Obwohl` with `Damit`** (user). `Damit` is grammatical too, but "we stay home so that it snows" is nonsense. `Denn` was rejected: it would test word order instead of meaning.
2. **No new tests** (user). No test pins any of these strings, and each commit is checked by `npm run validate-content` and the existing suite.
3. **The C2 sentence goes after "Aufgrund and infolge give a cause."**, so the meanings stay together in the second paragraph.
4. **Edited items stay `reviewed: true`.** B2 is released (`content/levels.json:2`), and unreviewed grammar fails validation there (`src/lib/content/validate.ts:163-183`). Approving the exact text below is the review.
5. **One commit per fix, C5 and C6 together**, as they are the same fault in one file.
6. **The whole "Content fixes" section leaves `docs/todo.md`** in the last commit, as nothing remains in it.
7. **Rejected in review:** rewording C4's note to "also kleinschneiden, separated part" (user), as the to-do list's text is clear; and dropping "the" from the `allgäu` meaning (user), as the "no article" rule (`docs/agents/content.md`) is about not giving away German articles.

## Cycles (one commit each, suite green at every commit)

First, create the branch and commit this plan on its own.

Every cycle is a guard (no new test, decision 2): run `npm run lint`, `npm run validate-content` and `npm test` before committing.

1. **C1.** In `content/b2/grammar/sodass-indem-falls.json:32`, the distractors become `["Indem", "Sodass", "Damit"]`.
2. **C2.** In `content/b2/grammar/genitive-prepositions-b2.json:5`, insert "Dank gives a welcome cause." after "Aufgrund and infolge give a cause."
3. **C3.** In `content/b2/grammar/relative-was-wo.json:5`, "alles, etwas, nichts, vieles" becomes "alles, etwas, nichts, das, vieles".
4. **C4.** In the `schneide` entry of `content/a2/glossary.json`: `base` "schneiden, command form; also ich form, and separated part of kleinschneiden", `meaning` "cut, slice; chop up".
5. **C5, C6.** In `content/b2/glossary.json`, add to `allgäu`: `base` "Allgäu", `article` "das"; to `fc`: `base` "FC", `article` "der". `base` and `article` go between `form` and `meaning`, as in the other entries.
6. **Docs.** Remove the "Content fixes" section from `docs/todo.md`. Then run `npm run verify`.

## Tests touched by user-visible text

None. A search of `src/` and `e2e/` for the ids and changed strings found no test that pins them; `e2e` builds from `e2e/content`.

## Deviations
