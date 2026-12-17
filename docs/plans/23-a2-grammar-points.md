# Plan 23: A2 grammar points

Adds the three grammar points `docs/a2-review.md` section 4 says would complete A2: `wenn`-clauses, polite requests and the superlative with `so … wie`. Plan 22 left them out (its decision 1). Content only. Implement on a new branch `23-a2-grammar-points` from main.

## Problem

- A2 has 15 points (`content/levels.json` `order.A2.points`). `connectors.json` teaches the word `wenn` (`gloss`: "if / when(ever)", line 42; example `Wenn es regnet, bleibe ich hier.`, line 43) but no point drills the verb-last clause or the swap in the main clause that follows it. `weil-clauses` and `dass-clauses` cover only their own conjunctions.
- `comparative.json` teaches `-er` and `als` and stops; nothing teaches `am schnellsten` or `so … wie`.
- The phrases deck (plan 22) holds `Könnten Sie mir bitte helfen`, `Können Sie das bitte wiederholen` and `Ich hätte gern` as cards, but no point drills the forms `könnten`, `würden` and `hätte` in a sentence. Plan 21 rules the Konjunktiv out as B1; the review asks for these as fixed forms only.
- The review's "next in line" points (`ob`, `deshalb` word order, time prepositions, simple-past modals) are not in this plan; the user chose the three.
- The `müssen` and `mögen` cards were my reading of the review (which names `dürfen`, `wollen` and `sollen`), not something it asks for. Both lemmas already exist in A1: `content/a1/words/verbs.json:150` (`muessen`) and `:158` (`moegen`, "to like"). Ids are unique across the tree (AGENTS.md "Content"), so a second card would duplicate a lemma. No card is added; the user was told and did not object.
- A released level may hold no unreviewed content (`validate.ts:40-41`; `unreviewedIn`, `validate.ts:123`). A2 is released, so drafts can only be committed with A2 un-released. Plans 17 and 20 did this (un-release first, re-release last; `main` stays released while the branch is open). `build` drops unreviewed content, so nothing unreviewed ships from the branch. That no route or component reads `released` is an unverified assumption; cycle 0 rechecks it.
- What pins the real tree: `seed.test.ts` (validates `content/`; every deck and point of each level is listed in `order.<LEVEL>`; the capital rule for a gap-first sentence covers every level, `seed.test.ts:27-43`) and `validate-content`. A grep of `src`, `e2e` and `scripts` finds no test that pins the A2 point count of the real tree; the `A2` hits are fixture levels.

## Decisions

1. **Scope** (user's answer): `wenn-clauses`, polite requests and the superlative. No other grammar and no new words.
2. **The superlative is a new point `superlative`** (user's answer), covering `am schnellsten`, the umlaut and `-esten` forms, the irregular `am besten`, `am liebsten`, `am meisten`, and `so … wie`. Only the `am …sten` form, used predicatively or adverbially (`Der Zug ist am schnellsten`, `Ich esse am liebsten Pizza`); no attributive `der schnellste Zug`, since `adjective-endings` stops at the dative and plural. The explanation names `am größten` as the `-esten` exception (optionally `am höchsten`). `comparative` is not changed. A2 goes from 15 to 18 points.
3. **Release flow** (user's answer, as plans 17 and 20): A2 is un-released in cycle 1 and re-released in the last commit. All new text is `reviewed: false`; I never set `reviewed: true` on my own. The user reviews the three points, I flip. A global "reviewed, continue" gets one flip commit per point. A rejected point is removed together with its `order.A2.points` entry in one commit, checked by `npm run validate-content`. If review stalls the branch stays open and `main` stays released.
4. **Point ids** `wenn-clauses`, `polite-requests`, `superlative`; item ids `<point>-<tag>`, unique across the tree. Each point is listed in `order.A2.points` in the commit that adds it, after the existing points, in the order above (the seed test fails otherwise).
5. **Item style** is plan 21 decision 6: every gap has a bracket cue; five items per point, at least two typed and two choice; a distractor is never correct for the sentence and its cue; a gap may start the sentence only when capital and lower case mean the same, and then every accepted variant and distractor is capitalised (the seed test); no `Sie`/`sie` gap subject; no item repeats a sentence from its point's explanation or from a deck example or phrase (plan 22 cycle 0 check, widened in cycle 0 here). **One exception to "no word-order items"** (user's answer): `wenn-clauses` has one multi-word choice item that tests the swap (the schema allows multi-word options, `schema.ts:92,102`). Every other item has a one-word gap.
6. **`wenn-clauses` patterns** (five items; `als` is taught in one line, user's answer):
   - choice, gap-first: `___ du Hunger hast, koche ich Suppe. (if, verb last)`, `Wenn`; distractors `Weil`, `Dass`, `Denn` (every option capitalised).
   - typed, verb last: `Wenn ich Zeit ___, rufe ich dich an. (haben)`, `habe`.
   - typed, verb after the clause (the swap): `Wenn du müde bist, ___ du nach Hause gehen. (können)`, `kannst`.
   - choice, word order (the exception): `Wenn es kalt ist, ___ einen Tee. (trinken, ich)`, `trinke ich`; distractors `ich trinke`, `ich trinken`.
   - choice, habitual or future: `Ich rufe dich an, ___ ich Zeit habe. (if / whenever)`, `wenn`; distractors `als`, `ob`, `dass`.
   The explanation says: `wenn` = "if / whenever / when (present or future)"; the verb goes last in the `wenn` clause and the main clause then starts with its verb (`Wenn es regnet, bleibe ich …` is the card's sentence, so the explanation uses another); a comma separates the clauses; and one line: `als` is for a single event in the past. Nothing more on `als`.
7. **`polite-requests` patterns:** `könnten`, `würden` and `hätte` as fixed forms, with the infinitive at the end. No Konjunktiv explanation and no general `-te` rule. Cues name the verb. Items:
   - choice: `___ Sie mir bitte den Weg erklären? (können, polite)`, `Könnten`; distractors `Könnte`, `Kannst`, `Kann` (not `Können` or `Konnten`, which are correct German here).
   - typed: `Ich ___ gern einen Kaffee. (haben, polite)`, `hätte` (`mark` accepts `haette` with a note, AGENTS.md "Marking").
   - typed, gap-first: `___ Sie bitte das Fenster schließen? (werden, polite)`, `Würden`.
   - choice, infinitive at the end (the only infinitive item): `Würden Sie mir bitte das Salz ___? (to give)`, `geben`; distractors `gibt`, `gegeben`, `gab`.
   - choice: `Ich ___ gern ein Zimmer für zwei Nächte. (haben, polite)`, `hätte`; distractors `hätten`, `hättest`, `hatte`.
   `Ihnen`/`Sie` appears in sentences but never as a gap. No item uses `helfen` or `wiederholen` after `Könnten Sie`, which would echo the phrase cards.
8. **`superlative` patterns:** typed regular (`Der Zug ist am ___. (schnell)`, `schnellsten`); typed umlaut and `-esten` (`Mein Bruder ist am ___. (alt)`, `ältesten`; `ae` spellings get the note), checked against the `comparative-alt` item so no sentence repeats; choice irregular (`Dieser Kuchen ist am ___. (gut)`, `besten`; distractors `gutesten`, `guter`, `meisten`); typed `gern` (`Ich esse am ___ Pizza. (gern)`, `liebsten`); choice `so … wie` (`Er ist so groß ___ sein Vater. (as)`, `wie`; distractors `als`, `dass`, `denn`). `groß` is not a superlative gap (`am größten`). The `so … wie` sentence avoids `… als möglich` contexts (that `so … als` is dated is the reviewer's recollection, unverified).
9. **Explanations** follow the house style: two to four short sentences, example sentences that differ from every item's filled sentence, no Konjunktiv terminology.
10. **Out of scope:** the four "next in line" points, new words, UI changes, new exercise types, schema changes, changes to existing points.
11. **TDD:** all content cycles are guards (the validator and seed tests already fail on a malformed point, an unlisted id or unreviewed content in a released level), as plan 21 decision 11. No source code changes, so there is no red cycle. `npm run verify` runs after cycles 1 and 6; the e2e suite builds `e2e/content` only, so the new points are not exercised in a browser, and the user's smoke test covers them. "The gate" means `npm run format`, `npm run lint`, `npm run check`, `npm test` and `npm run validate-content`.

## Cycles (one commit each, suite green at every commit)

0. **Check (no commit).** A script confirms that the new point and item ids (`wenn-clauses`, `polite-requests`, `superlative` and their `-<tag>` items) clash with nothing in `content/` and `e2e/content/`, and that no drafted item's filled sentence appears in its own explanation, in any deck's `example-de`, in any phrase lemma, or in another point's items. Known echoes to avoid: `Wenn es regnet, bleibe ich hier` (card), `Könnten Sie das bitte wiederholen`, `Mein Bruder ist am ___. (alt)` against `comparative-alt`. It also greps `src/routes` and `src/lib` (quoted globs) for any read of `released`, so the dev review path works with A2 un-released; if something reads it, stop and ask. Record the dropped `müssen`/`mögen` request under Deviations in cycle 1.
1. **Un-release A2 (guard).** `content/levels.json`: `released` to `["A1"]`, `order` kept. Also records the cycle 0 notes in Deviations. The gate and `npm run verify` pass. Files: `content/levels.json`, this plan.
2. **`wenn-clauses` (guard).** `content/a2/grammar/wenn-clauses.json`, five items, `reviewed: false`, plus its `order.A2.points` entry. `npm run format`, the gate and `npm run validate-content` pass. Files: the point file, `content/levels.json`.
3. **`polite-requests` (guard).** As cycle 2, for `polite-requests`.
4. **`superlative` (guard).** As cycle 2, for `superlative`.
5. **User review, then flips.** The user reviews the three points (in the app with `npm run dev`, or in the files). Per sign-off, one commit sets `"reviewed": true` across a point's file (point and items). Edits the user asks for go in separate commits before the flip. I flip only on the user's explicit sign-off.
6. **Re-release A2 and final check (guard).** `content/levels.json`: `released` back to `["A1", "A2"]`, `order` kept. `npm run verify` exits 0; `npm run content-report` shows A2 points 18 and every word, point and item reviewed, released; `npm run build` on the real `content/` succeeds. Record totals under "Final results" in Deviations. The user's smoke test (`npx sirv build --single 200.html`: the three points, practice and a one-point page) is theirs to do.

## Tests touched by user-visible text

None. A grep of `src`, `e2e` and `scripts` finds no test that names `wenn-clauses`, `polite-requests`, `superlative`, an A2 point title or an A2 explanation; `seed.test.ts` reads `content/` generally and `report.test.ts`, `cli.test.ts` and `decks.test.ts` use fixtures. The e2e suite builds `e2e/content`, which this plan does not touch.

## Deviations

- Cycle 0 (recorded in cycle 1): no id clashes; no code under `src/routes` reads `released` (only `src/lib/content`). The `müssen`/`mögen` card request was dropped (lemmas already in A1).
- Cycle 0 echo fixes, applied in cycles 2–3: the `wenn` choice item uses `Wenn der Zug zu spät kommt, nehme ich ein Taxi.` (the drafted `du Hunger hast` echoed the `dass-clauses` item `Ich weiß, ___ du Hunger hast`); the `hätte` items use `einen Tee` and `ein Zimmer mit Bad` (a deck example has `ein Zimmer für zwei Nächte`).
- Final results (cycle 6): `npm run verify` exit 0 (380 unit, 191 e2e); content-report A2 words 441/441, points 18, items 109/109 reviewed, released; `npm run build` on real content succeeded. Cycle 5 flips: one commit per point after the user wrote "Approved".
