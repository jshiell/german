# Plan 35: B1 gaps

Adds the words and grammar points that section 5 of `docs/b1-review.md` lists as missing from B1: 61 words in 7 decks, and 4 grammar points of 5 items. Content only; no app code changes. Implement on a new branch `35-b1-gaps` from main. B1 is un-released while drafting and re-released before the merge.

## Problem

- B1 is released (`content/levels.json:2`): 407 words in 37 decks, 20 points, 100 items, all reviewed (plans 33 and 34). `docs/b1-review.md` section 5 lists words with no card at any level and seven missing grammar points. The user chose both word lists and the top four grammar points.
- A released level may contain no unreviewed content (`validate.ts:40-42`), so new drafts need B1 out of `released` while they are `reviewed: false`. Plans 21 to 24 did the same for A2 (commits `235c674`, `c5fbbf3`).
- I checked all 61 words against every lemma and `alternatives` entry in `content/*/words` (bare, case-insensitive): none exists, as the review says. The cycle 0 script repeats this against the final ids and glosses.
- What pins the real tree: `seed.test.ts` loops over `LEVELS` for explanation length (at most 300 characters) and the gap-first capital rule; the B1 cue-echo guard (`:55`) covers new typed items; `DETERMINER_ITEMS` pins B1 at 17 (`:97-102`). No test pins B1 word, deck or point counts, and e2e builds from `e2e/content`.
- Overlaps to avoid: B1 `da-compounds` (the wo- point must not re-drill it), A2 `weil-clauses`, `dass-clauses`, `wenn-clauses` and `deshalb-trotzdem`; B1 `nachdem-bevor`, `als-wenn` and `genitive-prepositions` (während as a preposition); B1 `passive-present`.
- Unverified: the German and English in my drafts is mine, checked only by the user's review. The grammar scope is the review's list, not a CEFR syllabus check.

## Decisions

1. **Scope:** both word lists (61 words) and four grammar points (user's answers). Out of scope: relative pronouns after a preposition, ohne/statt ... zu, adjectives as nouns, the review's "Variety and level" items, UI and any A1 or A2 change.
2. **Release flow** (user's answer): cycle 1 removes B1 from `released`; drafts are `reviewed: false`; the user reviews in dev; flips happen only on the user's message, one commit per batch; the last commit re-releases B1; merge only after that, so `main` never has B1 un-released.
3. **Decks** (7, ids = lemma lower-cased, ae/oe/ue/ss for umlauts and ß, spaces and `…` as hyphens):
   - `connectors` (9): entweder … oder, weder … noch, sowohl … als auch, seitdem, sodass, jedoch, sogar, fast, inzwischen.
   - `discussion` (10): Meinung, überzeugen, diskutieren, zustimmen, ablehnen, behaupten, Lösung, Eindruck, Gewohnheit, Verhalten.
   - `verbs-change` (11): entwickeln, verbessern, lösen, unterstützen, schützen, stören, fehlen, genießen, verhindern, verbrauchen, löschen.
   - `verbs-life` (10): leihen, vermieten, kündigen, zunehmen, abnehmen, wachsen, sterben, sich konzentrieren, sich bedanken, gelingen.
   - `offices` (10): Amt, Behörde, Antrag, Unterschrift, Frist, Gebühr, wählen, Partei, Strafe, Dieb.
   - `qualities` (7): einfach, zuverlässig, gerecht, peinlich, Glück, Liebe, Daten.
   - `prepositions` (4): statt, innerhalb, außerhalb, gegenüber.
   Decks are smaller than B1's usual 11 because the review's groups are; sizes are a guide, not a gate (plan 1 decision 19). Core daily-life decks come first in `order.B1.decks`; new decks are appended after the existing 37.
4. **Two-part connectors:** the lemma is written with three ASCII dots and spaces (`entweder ... oder`), with the typographic form (`entweder … oder`) as an alternative. Glosses: "either ... or", "neither ... nor", "both ... and". The example shows the verb position. `seitdem` and `sodass` are single words.
5. **Grammar points** (ids and order, appended to `order.B1.points`): `wo-compounds`, `two-part-connectors`, `passive-modal-past`, `time-clauses`. Five items each, at least two typed and two choice, bracket cue on every gap, whole-word gaps, item ids `<point>-<tag>`, no item sentence repeats an explanation clause of its point (plan 34 decision 8).
   - `wo-compounds`: questions with wo(r)- + preposition (`Worauf wartest du?`); the explanation contrasts with `da-compounds` in one sentence and does not re-drill it; people use preposition + wen/wem.
   - `two-part-connectors`: sowohl ... als auch, entweder ... oder, weder ... noch, je ... desto; gaps are the second half or the first word; no word-order items.
   - `passive-modal-past`: `muss repariert werden`, `wurde gebaut`, `wurden gebaut`; gap `werden`/`wurde`/the participle; no `von` agent (as plan 33 decision 7).
   - `time-clauses`: seit(dem), bis, während, sobald as conjunctions with the verb last; the explanation contrasts während as a conjunction with the genitive preposition (`genitive-prepositions`); no item repeats a `nachdem-bevor` or `als-wenn` sentence.
6. **Determiner guard:** an item whose `accepted` answer is in `DETERMINERS` needs `noun` and a bumped `DETERMINER_ITEMS` B1 count in the same commit. I expect none, so each point commit runs `npm test` and states the count. `EXEMPT_FROM_NOUN` is not extended.
7. **Order and files:** each deck or point commit appends its id to `order.B1.decks` or `order.B1.points` in `content/levels.json`, in the same commit as the file.
8. **Rules carried over from plans 33 and 34:** gloss unique within a deck and not shared with a gloss elsewhere (the `glossclash` check, extended to lemmas and alternatives); a noun has an article and a plural where one exists; a person noun gets a feminine alternative with its own article; the example for a strong or irregular verb shows the changed form; the B1 typed-cue guard holds (no answer repeats the first word of its cue); a verb with a fixed preposition has it in the lemma only in `verbs-prepositions`, so none appears here.
9. **Review batches:** J = decks `connectors`, `discussion`, `verbs-change`, `verbs-life`; K = decks `offices`, `qualities`, `prepositions`; L = the four points. Each: the user reads it in dev (restart after adding files), sends corrections, I commit "Fix batch X after review" if needed, then "Mark batch X reviewed" on the user's message.
10. **Gate per commit:** `npm run format`, `lint`, `check`, `test`, `validate-content`; `npm run verify` after the first and last commit and each flip. I read the "Tests N passed" line myself; the gate script does not stop on a failed test unless it has been fixed to.

## Cycles (one commit each, suite green at every commit)

0. **Draft the word lists.** Write a scratchpad script (not committed) that checks every lemma, id, gloss and alternative against all A1, A2 and B1 content. Fill a `## Word lists` section in this plan with the 61 lemmas, ids, glosses, articles, plurals and one-line examples; fix any clash. Files: this plan. Commit: "Draft the plan 35 word lists".
1. **Un-release B1.** Remove `"B1"` from `released`. No new test: the existing validator test for released levels is the guard. Files: `content/levels.json`. Commit: "Un-release B1 while drafting plan 35".
2. to 8. **One deck per commit,** in the order of decision 3: `connectors`, `discussion`, `verbs-change`, `verbs-life`, `offices`, `qualities`, `prepositions`. Each adds `content/b1/words/<deck>.json` and appends to `order.B1.decks`. Guards: `validate-content` (schema, ids, glosses, alternatives) and the existing `seed.test.ts` checks; the script of cycle 0 for clashes. Run `npm run verify` after cycle 2.
9. to 12. **One point per commit,** in the order of decision 5: `wo-compounds`, `two-part-connectors`, `passive-modal-past`, `time-clauses`. Each adds `content/b1/grammar/<id>.json` (5 items) and appends to `order.B1.points`. Guards: `validate-content`, `seed.test.ts` (explanation length, gap-first capital, cue echo, determiner count). A no-echo script checks each new item against the A2 and B1 items and the point's own explanation.
13. **Review and release** (user input needed). Batches J, K, L: fix commits and flip commits as in decision 9. Then re-add `"B1"` to `released` in a final commit, run `npm run verify` and `npm run content-report`, and record the totals in Deviations.

After cycle 13: audit the commits against this plan and report drift. Merge when the user asks: rebase onto main, `git merge --ff-only`, delete the branch.

## Tests touched by user-visible text

None. No test pins B1 content strings or counts, except `DETERMINER_ITEMS` (B1 stays 17 unless a point commit adds a determiner item). The B1 typed-cue guard and the explanation-length test run on the new points.

## Deviations
