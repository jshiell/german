# Plan 25: A2 time prepositions

Adds the last "next in line" grammar point from `docs/a2-review.md` section 4 (line 168): time prepositions (_am, im, um, vor, seit_). Content only. Implement on a new branch `25-a2-time-prepositions` from main. Same shape as plans 23 and 24.

## Problem

- A2 has 21 points (`content/levels.json` `order.A2.points`, after plan 24). No point teaches which preposition goes with a time expression. The cards exist as words only: `um` (`prepositions.json`, "around / at (a time) (+ accusative)", example `Der Zug kommt um acht Uhr.`), `seit` ("since / for (a time) (+ dative)", example `Ich lerne seit einem Jahr Deutsch.`), `bis` (`small-words.json`), and `in`, `an`, `vor` (`two-way.json`, all place examples, e.g. `Wir warten vor dem Kino.`). `vor` as "ago" and `am`/`im` as time words appear only in examples (`Am Montag arbeite ich.` in `a1/words/days.json`, `Im Januar ist es kalt.` in `a1/words/months.json`, `Am Morgen trinke ich Kaffee.` and `Am Abend sehe ich fern.` in `a1/words/clock.json`).
- The English-speaker mistakes the point addresses: `am` for days and parts of the day (English "in the evening" is `am Abend`, the main trap) but `im` for months and seasons; `um` only for clock times; `vor` meaning ago, not "in front of"; `seit` for something that began in the past and still goes on.
- No new word is needed: every preposition in the point already has a card (above). Words, UI, schema and existing points stay as they are.
- A released level may hold no unreviewed content (`validate.ts:40-41`; `unreviewedIn`, `validate.ts:123`). A2 is released, so drafts need A2 un-released on the branch, as in plans 17, 20, 23 and 24. A grep of `src/routes` and `src/lib` for `released` finds nothing outside `src/lib/content` except test fixtures (`decks.test.ts`, `due.test.ts`, `progress.test.ts`, `points.test.ts`); cycle 0 repeats it.
- What pins the real tree: `seed.test.ts` (every A2 point listed in `order.A2.points`; the capital rule for a gap-first sentence, `seed.test.ts:27-43`) and `validate-content`. A grep of `src`, `e2e`, `scripts`, `content` and `docs` for `time-prepositions` finds nothing outside this plan.
- Draft echo check already run on the final items and explanation (scratchpad script from plan 24, containment both ways): no id clashes and 0 echoes.

## Decisions

1. **Scope** (user's answer): one point `time-prepositions` covering `am`, `im`, `um`, `vor`, `seit`. No `bis`, no `in` for "in a week", no new words, no other points.
2. **Point id** `time-prepositions`; item ids `time-prepositions-<tag>` (tags `im`, `um`, `am`, `seit`, `vor`), unique across the tree. Listed in `order.A2.points` after `modals-past` in the commit that adds it. A2 goes from 21 to 22 points and from 124 to 129 items.
3. **Release flow** (as plans 23 and 24): A2 is un-released in cycle 1 and re-released in the last commit. All new text is `reviewed: false`; I never set `reviewed: true` on my own. A sign-off gets one flip commit. A rejected point is removed together with its `order.A2.points` entry in one commit, checked by `npm run validate-content`. If review stalls the branch stays open and `main` stays released.
4. **Item style** is plan 21 decision 6 as in plan 24: a bracket cue on every gap; five items, three typed and two choice; one-word gaps (no word-order item); at least one item whose English cue would lead to the wrong preposition (the part of the day); a distractor is never correct for the sentence and its cue; no gap starts a sentence; no `Sie`/`sie` gap subject; no item repeats a sentence from its explanation, a deck example, a phrase lemma or another point's items or explanation (cycle 0 containment test, both ways).
5. **Title** `Time prepositions`. **Items** (sentence; translation):
   - choice: `Wir fahren ___ Juli nach Italien. (in)`; "We are going to Italy in July."; `im`; distractors `am`, `um`, `an`. `seit` and `vor` are not distractors: `seit Juli` and `vor Juli` are correct German there.
   - typed: `Wir essen ___ halb eins. (at)`; "We eat at half past twelve."; `um`.
   - typed: `Er liest ___ Abend die Zeitung. (in the)`; "He reads the newspaper in the evening."; `am`. The English cue misleads on purpose.
   - choice: `Ich wohne ___ drei Jahren in Berlin. (since / for)`; "I have been living in Berlin for three years."; `seit`; distractors `vor`, `am`, `um`.
   - typed: `Er ist ___ zwei Tagen angekommen. (ago)`; "He arrived two days ago."; `vor`.
   A weekday (`am Montag`) appears in the explanation only.
6. **Explanation** (house style: short sentences, full examples that differ from every filled item, no Konjunktiv; six sentences, within the range of `dative-articles`): "Use am for days and parts of the day, but in der Nacht: am Montag, am Abend. Use im for months and seasons: im Mai, im Winter. Use um for clock times: um halb sieben. Vor means ago and comes before the time, and seit means since or for; both take the dative: vor einer Woche, seit zwei Monaten. After seit German uses the present tense where English says have been: Er arbeitet seit zwei Monaten hier."
7. **Out of scope:** `bis`, `von … bis`, `nach`, `ab`, `in` + time, `für`, `während`, new words, UI changes, new exercise types, schema changes, changes to existing points.
8. **TDD:** all content cycles are guards (the validator and seed tests already fail on a malformed point, an unlisted id or unreviewed content in a released level). No source changes, so no red cycle. `npm run verify` runs after cycles 1 and 4; the e2e suite builds `e2e/content` only, so the user's smoke test covers the new point. "The gate" means `npm run format`, `npm run lint`, `npm run check`, `npm test` and `npm run validate-content`.

## Cycles (one commit each, suite green at every commit)

0. **Check (no commit).** A script confirms the new ids clash with nothing in `content/` and `e2e/content/` (and that no `im Juli`, `halb eins`, `vor zwei Tagen` or `seit drei Jahren` sentence exists there), and tests containment both ways, with final punctuation removed: each filled item sentence against its own explanation, every other point's explanation and items, every deck `example-de` and every phrase lemma, and each explanation sentence against the filled items. Known echoes to avoid: `Am Abend sehe ich fern`, `Am Morgen trinke ich Kaffee`, `Ich lerne seit einem Jahr Deutsch`, `Der Zug kommt um acht Uhr`. Rerun after any item change. A quoted-glob grep of `src/routes` and `src/lib` re-confirms that nothing but `src/lib/content` and test fixtures reads `released`.
1. **Un-release A2 (guard).** `content/levels.json`: `released` to `["A1"]`, `order` kept. Records the cycle 0 notes in Deviations. The gate and `npm run verify` pass. Files: `content/levels.json`, this plan.
2. **`time-prepositions` (guard).** `content/a2/grammar/time-prepositions.json`, five items, `reviewed: false`, plus its `order.A2.points` entry. `npm run format`, the gate and `npm run validate-content` pass. Files: the point file, `content/levels.json`.
3. **User review, then flip.** The user reviews the point (`npm run dev`, restarted to pick up the new file, or the file). One commit sets `"reviewed": true` across the file on explicit sign-off. Edits the user asks for go in separate commits first. A rejected point goes per decision 3.
4. **Re-release A2 and final check (guard).** `content/levels.json`: `released` back to `["A1", "A2"]`. `npm run verify` exits 0; `npm run content-report` shows A2 points 22, items 129/129 reviewed, words 441/441, released; `npm run build` on the real `content/` succeeds. Record totals under "Final results" in Deviations. The smoke test (`npx sirv build --single 200.html`) is the user's.

## Tests touched by user-visible text

None. A grep of `src`, `e2e`, `scripts`, `content` and `docs` finds no use of `time-prepositions` outside this plan, and no test names an A2 point title or explanation; `seed.test.ts` reads `content/` generally. The e2e suite builds `e2e/content`, which this plan does not touch.

## Deviations
- Cycle 0 (recorded in cycle 1): no id clashes; echo check 0 hits; nothing under `src/routes` or `src/lib` outside `src/lib/content` and test fixtures reads `released`. The only content hit for the phrase list was `Im Juli ist es heiß.` (`a1/words/months.json`), a different sentence from `Wir fahren im Juli nach Italien`, so the draft stands.
- Final results (cycle 4): `npm run verify` exit 0 (380 unit, 191 e2e); content-report A2 words 441/441, points 22, items 129/129 reviewed, released; `npm run build` on real content succeeded. Cycle 3 flip: one commit after the user wrote "Approved".
