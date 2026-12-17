# Plan 24: A2 grammar points, second set

Adds three of the four "next in line" grammar points from `docs/a2-review.md` section 4 (line 168): `ob` and indirect questions, word order after `deshalb` and `trotzdem`, and the simple past of the modals. Time prepositions stay out (user's answer). Content only. Implement on a new branch `24-a2-grammar-points-2` from main. Same shape as plan 23.

## Problem

- A2 has 18 points (`content/levels.json` `order.A2.points`, lines 103-122, after plan 23). `weil-clauses`, `dass-clauses` and `wenn-clauses` drill the verb-last clause, but nothing drills `ob` or an indirect question word. `ob` has only a card (`content/a2/words/small-words.json:18`, example `Ich weiß nicht, ob er kommt.`).
- `deshalb` (`connectors.json:48`, gloss "therefore", example `Ich bin krank, deshalb bleibe ich im Bett.`) and `trotzdem` (`small-words.json:7`, example `Es regnet, aber wir gehen trotzdem spazieren.`) have cards but no point drills their word order: at the start of a clause the verb comes straight after them, unlike after `weil`. The `trotzdem` card has the word mid-clause, so the explanation must say both positions exist.
- The modals are present tense only (`modal-muessen-duerfen.json`, `modal-wollen-sollen.json`). `praeteritum-sein-haben.json` teaches the simple past for `sein` and `haben` and says "most other verbs use the Perfekt in speech"; the modals are the other common exception. No word deck needs a new card: the infinitives exist (`müssen` in `a1/words/verbs.json:150`; `dürfen`, `können`, `wollen`, `sollen` in `a2/words/modals.json`).
- A released level may hold no unreviewed content (`validate.ts:40-41`; `unreviewedIn`, `validate.ts:123`). A2 is released, so drafts need A2 un-released on the branch, as in plans 17, 20 and 23. No code under `src/routes` reads `released` (plan 23 cycle 0; only `src/lib/content` does; cycle 0 here greps again).
- What pins the real tree: `seed.test.ts` (every A2 point listed in `order.A2.points`; the capital rule for a gap-first sentence, `seed.test.ts:27-43`; no drafted gap starts a sentence) and `validate-content`. A grep of `src`, `e2e`, `scripts`, `content` and `docs/plans` for the three point ids finds nothing outside this plan.

## Decisions

1. **Scope** (user's answer): `ob-clauses`, `deshalb-trotzdem` and `modals-past`. Time prepositions, new words and every other point stay out.
2. **Point ids** `ob-clauses`, `deshalb-trotzdem`, `modals-past`; item ids `<point>-<tag>`, unique across the tree (tags below). Each point is listed in `order.A2.points` in the commit that adds it, after the existing points, in that order. A2 goes from 18 to 21 points and from 109 to 124 items.
3. **Release flow** (as plan 23, user's precedent): A2 is un-released in cycle 1 and re-released in the last commit. All new text is `reviewed: false`; I never set `reviewed: true` on my own. A global sign-off gets one flip commit per point. A rejected point is removed together with its `order.A2.points` entry in one commit, checked by `npm run validate-content`. If review stalls the branch stays open and `main` stays released.
4. **Item style** is plan 21 decision 6 as in plan 23: a bracket cue on every gap; five items per point, at least two typed and two choice; a distractor is never correct for the sentence and its cue; a gap may start the sentence only when capital and lower case mean the same, and then every accepted variant and distractor is capitalised; no `Sie`/`sie` gap subject; no item repeats a sentence from its explanation, a deck example, a phrase lemma or another point's items or explanation (cycle 0 check, as a containment test both ways). **Exactly one multi-word choice item, in `deshalb-trotzdem`, on `trotzdem`** (user's answer: the word-order exception approved for `wenn-clauses` in plan 23, repeated once). Every other item has a one-word gap. The other choice items in `deshalb-trotzdem` carry an order-revealing cue and distractors the order rules out, so they test order too.
5. **`ob-clauses`** (explanation: `ob` means whether and starts an indirect yes/no question; a question word such as `wo`, `wann`, `was` also starts an indirect question; the verb goes last; a comma separates the clauses; `ob` is not `wenn`, which sets a condition, shown as a stand-alone contrast: `Ich komme, wenn ich Zeit habe. Ich frage, ob sie Zeit hat.`). Items (tags `museum`, `zeit`, `wohnt`, `bahnhof`, `weiss`):
   - choice: `Er fragt, ___ das Museum heute offen ist. (whether)`, `ob`; distractors `wenn`, `dass`, `denn`.
   - typed: `Ich frage, ob du morgen Zeit ___. (haben)`, `hast`.
   - typed: `Weißt du, wo er ___? (wohnen)`, `wohnt`.
   - choice: `Sie fragt, ___ der Bahnhof ist. (where)`, `wo`; distractors `ob`, `wer`, `wann`.
   - choice: `Ich weiß nicht, ___ ich Zeit habe. (whether)`, `ob`; distractors `wenn`, `als`, `denn`.
   `weil`, `dass` and `wann` are not distractors where the sentence would be grammatical with another meaning. `wenn` stays: the cue rules it out and it is the contrast the point teaches.
6. **`deshalb-trotzdem`** (explanation: `deshalb` means therefore / that is why and `trotzdem` means nevertheless; at the start of the second clause neither sends the verb to the end, unlike `weil`: the verb comes straight after, then the subject, as in `Es ist spät, deshalb gehen wir nach Hause.` and `Er ist müde, trotzdem arbeitet er.`; both words can also stand after the verb, as in `Wir bleiben trotzdem zu Hause.`). Items (tags `bestellen`, `test`, `kinder`, `trotzdem`, `deshalb`):
   - typed: `Ich habe Hunger, deshalb ___ ich eine Pizza. (bestellen)`, `bestelle`.
   - typed: `Der Test ist schwer, trotzdem ___ sie keine Angst. (haben)`, `hat`.
   - choice, word order (the one exception): `Es ist kalt, trotzdem ___ draußen. (spielen, die Kinder)`, `spielen die Kinder`; distractors `die Kinder spielen`, `die Kinder spielt`.
   - choice: `Er ist krank, ___ geht er zur Arbeit. (nevertheless, verb next)`, `trotzdem`; distractors `weil`, `dass`, `denn`.
   - choice: `Es regnet, ___ nehme ich einen Schirm. (that is why, verb next)`, `deshalb`; distractors `weil`, `dass`, `denn`.
   Items avoid `müde` and `ins Bett`, which the explanation or other points use.
7. **`modals-past`** (explanation: in speech the modals use the simple past, not the Perfekt: müssen, musste; können, konnte; wollen, wollte; dürfen, durfte; sollen, sollte; the umlaut is dropped; ich and er take the same form, du adds `-st`, wir and sie `-n`, ihr `-t`; the other verb stays an infinitive at the end: `Er musste gestern zum Arzt gehen.`). Items (tags `muessen`, `koennen`, `wollen`, `duerfen`, `sollen`):
   - typed: `Gestern ___ ich lange arbeiten. (müssen)`, `musste`.
   - typed: `Als Kind ___ ich nicht schwimmen. (können)`, `konnte`.
   - typed: `Wir ___ gestern ins Kino gehen. (wollen)`, `wollten`.
   - choice: `Du ___ gestern nicht fernsehen. (dürfen)`, `durftest`; distractors `darfst`, `durfte`, `gedurft`.
   - choice: `Früher ___ er jeden Tag Klavier üben. (sollen)`, `sollte`; distractors `soll`, `sollen`, `gesollt`; translation "Earlier he was supposed to practise piano every day."
   No Konjunktiv-only form (`könnte`, `müsste`, `dürftest`) is an accepted answer or a distractor. `sollte` and `wollte` share a spelling with the Konjunktiv; the past-time words (`früher`, `gestern`) fix the reading. `polite-requests` is unaffected (`könnten`, `würden`, `hätte` appear nowhere here).
8. **Explanations** follow the house style: two to four short sentences, full example sentences that differ from every item's filled sentence, no Konjunktiv terminology.
9. **Out of scope:** time prepositions, new words, UI changes, new exercise types, schema changes, changes to existing points.
10. **TDD:** all content cycles are guards (the validator and seed tests already fail on a malformed point, an unlisted id or unreviewed content in a released level). No source changes, so no red cycle. `npm run verify` runs after cycles 1 and 6; the e2e suite builds `e2e/content` only, so the user's smoke test covers the new points. "The gate" means `npm run format`, `npm run lint`, `npm run check`, `npm test` and `npm run validate-content`.

## Cycles (one commit each, suite green at every commit)

0. **Check (no commit).** A script confirms that the new point and item ids (the tags above) clash with nothing in `content/` and `e2e/content/`. It tests containment both ways, with final punctuation removed: each drafted item's filled sentence against its own explanation, every other point's explanation and items, every deck `example-de` and every phrase lemma, and each explanation sentence against the filled items. Known echoes to avoid: `Ich weiß nicht, ob er kommt` (card), `Ich bin krank, deshalb bleibe ich im Bett` (card), `Es regnet, aber wir gehen trotzdem spazieren` (card), `Ich weiß, ___ du Hunger hast` (`dass-clauses`). A quoted-glob grep of `src/routes` and `src/lib` re-confirms that nothing reads `released` outside `src/lib/content`.
1. **Un-release A2 (guard).** `content/levels.json`: `released` to `["A1"]`, `order` kept. Records the cycle 0 notes in Deviations. The gate and `npm run verify` pass. Files: `content/levels.json`, this plan.
2. **`ob-clauses` (guard).** `content/a2/grammar/ob-clauses.json`, five items, `reviewed: false`, plus its `order.A2.points` entry. `npm run format`, the gate and `npm run validate-content` pass. Files: the point file, `content/levels.json`.
3. **`deshalb-trotzdem` (guard).** As cycle 2.
4. **`modals-past` (guard).** As cycle 2.
5. **User review, then flips.** The user reviews the three points (`npm run dev`, restarted to pick up the new files, or the files). Per sign-off, one commit sets `"reviewed": true` across a point's file. Edits the user asks for go in separate commits first. A rejected point goes per decision 3. I flip only on the user's explicit sign-off.
6. **Re-release A2 and final check (guard).** `content/levels.json`: `released` back to `["A1", "A2"]`. `npm run verify` exits 0; `npm run content-report` shows A2 points 21, items 124/124 reviewed, words 441/441, released; `npm run build` on the real `content/` succeeds. Record totals under "Final results" in Deviations. The smoke test (`npx sirv build --single 200.html`) is the user's.

## Tests touched by user-visible text

None. A grep of `src`, `e2e`, `scripts`, `content` and `docs/plans` finds no use of the new ids, and no test names an A2 point title or explanation; `seed.test.ts` reads `content/` generally. The e2e suite builds `e2e/content`, which this plan does not touch.

## Deviations

- Cycle 0 (recorded in cycle 1): no id clashes; no code under `src/routes` reads `released`. The echo check (containment both ways) found one hit: `ich habe hunger` inside the e2e fixture item `e2e-haben-ich` (`Ich ___ Hunger`). It is a fixture that never ships and a different sentence, so the draft `Ich habe Hunger, deshalb bestelle ich eine Pizza` stands.
- Final results (cycle 6): `npm run verify` exit 0 (380 unit, 191 e2e); content-report A2 words 441/441, points 21, items 124/124 reviewed, released; `npm run build` on real content succeeded. Cycle 5 flips: one commit per point after the user wrote "Reviewed, no changes required."
