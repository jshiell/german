# Plan 88: Three result looks, and what counts as slightly wrong

## Problem

To-do item 56 (`docs/todo.md:77`) asks for right, wrong and slightly wrong results to look different, and for a decision on what is slightly wrong and whether it passes.

What the code does now:

- The feedback box has two looks. `src/lib/marking/Feedback.svelte:24` gives `wrong` to a wrong result and `right` to everything else, so an answer accepted with a note looks exactly like an exact one.
- The gender drill has its own feedback element with the same two classes (`src/routes/flashcards/[deck]/gender/+page.svelte:94-104`).
- The looks differ only in the left edge: every box has the `--surface` background (`src/app.css:187-202`).
- A typo is plain wrong: `mark` returns `wrong` for anything that no accepted answer and spelling rule explains (`src/lib/marking/mark.ts:73`).
- Vocabulary answers are marked by `markTyped` (`src/lib/flashcards/typed.ts:42-50`), which dictation reaches through `markHeard` (`src/lib/flashcards/typed.ts:27-36`). `CardExercise.svelte:110` is the only app caller.
- A wrong result grades Again and anything else Good (`src/lib/marking/grade.ts:4-6`).

## Decisions

1. **What does each result look like?** Three looks, each a tinted background and the 4px left edge in a matching colour: green for right, amber for slightly wrong, red for wrong. The words stay the signal that does not depend on colour. Not taken: an icon or symbol as well (more to design and name for screen readers, and the first word already says it); edge colours alone (what the item complains about).
2. **What is slightly wrong?** Two things: an answer accepted with a note (ae/oe/ue/ss or capitals), and a near-miss typo (decision 4). Not taken: typos only, leaving a with-note answer green (keeps today's mixing of exact and inexact, which the item names).
3. **Does a slightly wrong answer pass?** An answer accepted with a note still passes (Good), as now. A near miss still fails (Again), and “I was right” counts it Good, as now. So no grade, schedule, log or export changes. Not taken: a near miss passes by itself (one slip can make another word or form, such as “Mutter” for “Butter” or a plural for a singular, and it would be scheduled as known without the learner being asked); a near miss grades Hard (a new grade path, and the same risk).
4. **What is a near miss?** All of:
   - a typed or dictated vocabulary card (`markTyped`, `markHeard`);
   - the answer has as many words as `article lemma`, or as the bare lemma, and exactly one word is not accepted by the spelling and case rules, ignoring case;
   - that word differs by one slip: one letter missing, extra or replaced, or two neighbouring letters swapped. ß typed for ss is also one slip (“daß” for “dass”);
   - the expected word, as written in the form, has at least 4 letters. So a wrong article (der, die, das) is never “nearly”, and neither is a slip in “Tür”, although “Tuer” has four letters.

   Each word is compared both as typed and with both sides' umlauts and ß written out, and the smaller distance counts (“Kaes” nearly matches “Käse”). Words that do not differ may use capitals or ae/oe/ue/ss freely. Alternatives are not compared, so `expected` stays the first form, which keeps the rule simple. Not taken: two slips in long words (more wrong words would read as close); comparing alternatives.

   Known limits, accepted:
   - Two real words one letter apart (Juni and Juli, Hund and Mund) read as nearly right. They still grade Again. Not taken: a 5-letter minimum (loses common A1 typos such as “Brod”); excluding answers that are another word on the site (brings the content list into marking).
   - A bare noun is matched against the bare lemma but diffed against `article lemma`, so “Brod” also shows “das ” in red. This is the existing diff, pinned by `e2e/flashcards.spec.ts:366`.
5. **Which other exercises get near misses?** None. Grammar gaps and verb forms test the ending, so one wrong letter is the mistake being tested; word order and choices have no typos. They still get the amber look for a with-note answer (gaps and verb forms only, being typed). Not taken: near misses in gap answers (would call a wrong conjugation “nearly”).
6. **What does a near miss say?** “Wrong, but nearly. You wrote X. Expected Y”, with the same character diff, so the words still say it failed. Not taken: “Nearly.” alone (amber also means a pass, so only the “I was right” button would show the failure). A with-note answer keeps its words, “Correct, written with … Expected Y”.
7. **How is a near miss carried?** `outcome` stays `wrong` and `MarkResult` gains an optional `nearMiss: true`. Every test of `outcome === 'wrong'` keeps working. Not taken: a fourth `outcome` value (each of those checks would need to learn it, and a missed one would pass a typo).

## Cycles (one commit each, suite green at every commit)

1. **Right and wrong are tinted.**
   - Red: in `e2e/layout.spec.ts`, beside the two edge tests (`:514`, `:528`), assert that the box's `background-color` is `--success-bg` when right and `--error-bg` when wrong, for a gap and for the gender drill, and that the two differ.
   - Green: add `--success-bg` (`#e6f4ea`, dark `#17301f`) and `--error-bg` (`#fdeceb`, dark `#3a1f1d`) to `src/app.css`, and set them on `.feedback.right` and `.feedback.wrong`.
   - Guard: extend the a11y “gender drill feedback” test (`e2e/a11y.spec.ts:196`) with a wrong answer and a second axe scan, in both schemes.
   - Files: `src/app.css`, `e2e/layout.spec.ts`, `e2e/a11y.spec.ts`.
2. **A with-note answer is amber.**
   - First, a refactor with the suite green: move `reachEnglishCards` (`e2e/flashcards.spec.ts:213-221`) to `e2e/seed.ts`, for both specs.
   - Red: `e2e/layout.spec.ts`: on an English card, typing `brot` gives a box with edge `--warning` and background `--warning-bg`.
   - Green: add `--warning` (`#8a5a00`, dark `#f2c062`) and `--warning-bg` (`#fff3d6`, dark `#33290f`), and a `.feedback.close` rule; `Feedback.svelte` gives `close` to `accepted-with-note`.
   - Guard: an a11y state for the with-note feedback, both schemes.
   - Files: `src/app.css`, `src/lib/marking/Feedback.svelte`, `e2e/layout.spec.ts`, `e2e/a11y.spec.ts`, `e2e/seed.ts`, `e2e/flashcards.spec.ts`.
   - The layout colour tests run in the light scheme only; the axe scans check the dark tints for contrast.
3. **A near miss is one slip in one word.**
   - Red, then green, in small steps in a new `src/lib/marking/near-miss.test.ts`: one letter replaced, missing, extra and swapped are near. Then each limit, written after the positive it narrows so that it fails first: two slips, a different word count, two differing words, an expected word under 4 letters, an empty answer. Capitals and a final full stop are ignored.
   - Green: `isNearMiss(answer, forms)` in `src/lib/marking/near-miss.ts`, reusing `normaliseAnswer` and `withoutFinalPunctuation` (`src/lib/marking/mark.ts:49-56`).
   - Files: `src/lib/marking/near-miss.ts`, `near-miss.test.ts`.
4. **Umlauts and ß.**
   - Red, in `near-miss.test.ts`: “Kaes” for “Käse” and “daß” for “dass” are near; a multi-word form with an umlaut written out in one word and a slip in another is near; a mixed spelling such as “Gruße” written for “Grüße” with a further slip is judged by the smaller distance. Guard: a slip in “Tür” typed from “Tuer” is not near.
   - Green: compare each word as typed and written out, using `REPLACEMENTS` from `mark.ts`, not a second table. A word accepted by the rules does not count as differing.
   - Files: `near-miss.ts`, `near-miss.test.ts`, `mark.ts`.
5. **Vocabulary marking reports a near miss.**
   - Red, in `src/lib/flashcards/typed.test.ts`: `markTyped` sets `nearMiss` for “der Tsich” and “Tisc” and keeps `outcome: 'wrong'`; `markHeard` sets it too. Guards: not for “die Tisch” or a slip in an alternative.
   - Green: `nearMiss?: true` on `MarkResult`; `markTyped` sets it on a wrong result, given its `lemmaForms` (`src/lib/flashcards/typed.ts:48`).
   - Files: `mark.ts`, `src/lib/flashcards/typed.ts`, `typed.test.ts`.
6. **A near miss reads and looks “nearly”.**
   - Red: `e2e/flashcards.spec.ts`: typing `Brod` gives “Wrong, but nearly. You wrote Brod. Expected das Brot”; `e2e/layout.spec.ts`: that box is amber.
   - Guards: “I was right” is offered; typing `Käse` there is red.
   - Green: `Feedback.svelte` gives `close` when `result.nearMiss`, and passes it to `WrongTyped.svelte`, which starts “Wrong, but nearly.” in place of “Wrong.” (its one-line markup stays on one line).
   - Guard: the a11y test “a wrong typed answer on an English card” (`e2e/a11y.spec.ts:87`) types `Brod`. Have it assert “Wrong, but nearly.” before its axe scan, so the scan covers red `.miss` letters on amber, in both schemes.
   - Files: `src/lib/marking/Feedback.svelte`, `src/lib/marking/WrongTyped.svelte`, `e2e/flashcards.spec.ts`, `e2e/layout.spec.ts`, `e2e/a11y.spec.ts`.
7. **Docs.**
   - `docs/agents/ui.md:28`: the three looks and their classes, and that feedback says “Correct”, “Wrong.” or “Wrong, but nearly.”.
   - `docs/agents/progress-and-marking.md`, “Marking and time”: the near-miss rule, that it stays wrong, and that only vocabulary answers have it. Reword “a near-miss of an alternative” (`:18`) so the term has one meaning.
   - `README.md:34`, the Flashcards bullet: a small typo on a card says “Wrong, but nearly” and can be counted with “I was right”.
   - `docs/manual-checks.md:139-143`: replace the edge-colour check, heading and body, with one for the three looks, on a phone and a laptop, light and dark.
   - `docs/todo.md:77`: remove item 56.
   - Guard: `npm test` checks the names the agent docs put in backticks.

## Tests touched by user-visible text

The only new words are “Wrong, but nearly.” in place of “Wrong.” for a near miss. No existing assertion breaks:

- E2e tests that type a near miss: `e2e/a11y.spec.ts:87`, `e2e/flashcards.spec.ts:344` and `:362`. All type `Brod`, and none asserts the word “Wrong.”.
- `e2e/verb-forms.spec.ts:81` asserts “Wrong. You wrote gehte”: verb forms do not use `markTyped`.
- `e2e/speech.spec.ts:252` types “der Laib” in dictation and `:255` asserts “Wrong.”: a different word, not a near miss.
- Every other “Wrong. You wrote …” assertion is for an empty answer, another word or a grammar gap, none of which can be a near miss.
- No unit test compares a whole wrong result for a near-miss input (`src/lib/flashcards/typed.test.ts:126` uses “Gruppe” for “Mannschaft”).
- The two edge-colour tests (`e2e/layout.spec.ts:514`, `:528`) use exact and wrong answers, so their colours do not change.

## Deviations

- “Count umlaut and ß slips as near misses”: the mixed-spelling example “Gruße” for “Grüße” is already a single slip, so the tests use “Gruesee” (nearer written out) and “Grüe” (nearer as typed, a guard) instead.
