# Plan 37: B2 review fixes

Resolve the findings in `docs/b2-review.md` ("Current review", commit `0620ae8`) before the user's review of B2. Content only, on the branch `36-b2-content`; plan 36 cycle 11 follow-up. No app code changes.

## Problem

- The current review lists 6 certain rows, 4 likely grammar rows, 23 likely deck rows, 15 taste rows, 3 coverage notes and a "worth applying" group of older optional rows (`docs/b2-review.md:13-101`). All B2 content is `reviewed: false` and B2 is unreleased, so ids may still change (AGENTS.md, Content).
- Three certain rows are translations that were not updated when their sentences changed; two are typed cues that set no tense and so mark a correct answer wrong; one is an alternative (`die Königin`) that accepts a wrong answer.
- What pins the content: `seed.test.ts` (explanation paragraphs at most 300 characters; gap-first capital rule; typed-cue guard for B1 and B2; `DETERMINER_ITEMS` B2 = 4; the order lists), `validate.ts` and `schema.ts` (one `___` per gap, unique distractors, unique glosses per deck, alternative rules). No row changes the determiner count: the new answers are `hatte`, `Verspätung`, `Renovierung`, `dürfte`, `anrufen sollen`, `steigenden`. The plan reviewer checked `seed.test.ts` and `schema.ts` by reading and found no B2 text or count pinned beyond these.
- The review checked its suggested glosses, alternatives and lemma swap with `validate-content` on a scratch copy, not the German itself: the German is unverified until the user's review.

## Decisions

1. **Scope** (user's answer): the 6 certain rows, the 4 likely grammar rows, the 23 likely deck rows, the "worth applying" group and three coverage items. The other taste rows are left as they are, as the review says ("fine as they are").
2. **Commit layout** (user's answer): by theme, one commit each, gate green on each.
3. **Coverage items** (user's answer: replace, so each point stays at 5 items):
   - `partizip-attributes-preise` stays a choice item with the same distractors: sentence `Die seit Jahren ___ Preise machen vielen Sorgen. (steigen, Partizip I)`, answer `steigenden`, translation `Prices that have been rising for years worry many people.`
   - `modal-verbs-subjective-schwester` is replaced by `modal-verbs-subjective-verkehr`, typed: `Bei diesem Verkehr ___ er erst gegen acht ankommen. (dürfen, probability)`, accepted `dürfte`, translation `With this traffic he will probably not arrive until about eight.` Reason: it is the second `soll` item and its sentence near-echoes the explanation. A `dürfte` choice item is avoided because `muss` against `dürfte` differs by degree (plan 36 decision 7). The point stays 2 typed, 3 choice.
   - `double-infinitive-warten` is replaced by `double-infinitive-anrufen`, typed: `Du hättest mich ___. (anrufen, sollen)`, accepted `anrufen sollen`, translation `You should have called me.` Reason: `warten` overlaps `aufstehen` (`müssen`); the new item avoids an echo of the explanation's `Wir hätten früher gehen sollen`. The point stays 2 typed, 3 choice.
4. **Nominalisation** (user's answer):
   - `nominalisation-wegen` becomes typed, distractors removed: `Wegen der ___ des Zuges begann das Treffen später. (sich verspäten)`, accepted `Verspätung`, translation `Because of the train's delay the meeting started later.`
   - `nominalisation-waehrend` becomes a noun choice item mirroring `verarbeitung`: `Während der ___ des Hauses wohnten wir bei Freunden.`, accepted `Renovierung`, distractors `renovieren`, `renoviert`, `renovierend`, translation `During the renovation of the house we lived with friends.` The point then drills no B1 preposition.
   - The point ends with 3 typed and 2 choice items or better; the cycle checks decision 7 of plan 36 (at least 2 of each).
5. **Echo and clash**: the clash and echo scripts run on the final wording of each commit. A suggested German sentence that echoes an item, explanation example or other word example is reworded and the change recorded in Deviations. The new typed answer `Verspätung` also occurs in `sodass-indem-falls-verspaetung` and `nouns-with-prepositions-verspaetung`; if the echo script flags it, the sentence is reworded.
6. **`verantwortung-uebernehmen` lemma swap**: the lemma becomes `die Verantwortung übernehmen` with the alternative `Verantwortung übernehmen`; the id stays. Its example change is in the same commit as the swap (cycle 4). B2 has not shipped, so this is safe.
7. **"…" in the review's suggestions** means "keep the current rest of the sentence".
8. **Worth-applying rows** (the older optional group): each is applied as the "Earlier batch reviews" tables suggest, with these choices: `verhaeltnis` uses the Lehrer/Schüler sentence (`Das Verhältnis von Lehrern zu Schülern liegt bei eins zu zwanzig.`); `hinweis` takes the gloss `indication (of) / hint` and its example English is changed to say "indication"; `passive-perfekt-gebaeude` is `(abreißen)`, answer `abgerissen`, translation `…had already been demolished before the war.`; `vorgesetzte` gloss `superior (at work)`; `massstab` gloss `standard (yardstick)`; `abhaengigkeit` gets `"plural": "Abhängigkeiten"`. A suggestion that fails the clash or echo scripts is adjusted and recorded.
9. **Review file**: `docs/b2-review.md` is committed in cycle 1, so the findings travel with the fixes.
10. **Not applied, on purpose**, to list in Deviations for the audit: the other taste rows. Rows made obsolete by this plan: current taste `nominalisation-wegen` translation (item replaced), old taste `verantwortung-uebernehmen` "add alternative" (replaced by the swap), old taste `erzaehler` "erzählt" and `mittelalter` "Dorf" (replaced by the current likely rows). The "Easy cards" note needs no action. Known, out of scope: the `lassen-causative` explanation's `Ich lasse mir die Haare schneiden` near-echoes `double-infinitive-haare`; left for the user's review.

## Cycles (one commit each, suite green at every commit)

Each content cycle has no new test: the existing `seed`, `virtual-content` and `cli` tests plus `validate-content` are the guard, and a mistake in an id, cue or distractor fails them. Edits go through a JSON-load, edit, dump script, then `npm run format`.

0. **Prerequisites (no commit).** Locate the scratchpad clash, echo and cue scripts (`clash36.py`, `echo36.py`, `fix36a.py`); if missing, rebuild them from plan 36 decisions 7 and 8 and name their paths in Deviations. Run them on the current tree and record the baseline (the `mass`/`Abschluss` gloss clash is expected). Grep `src/` and `e2e/` for each changed B2 string: expected no hits.
1. **Certain rows, with this plan and `docs/b2-review.md`.**
   - `sodass-indem-falls-zeit`, `modal-verbs-subjective-minister` and `-zeuge`: new translations (the review's wording).
   - `passive-substitutes-fenster` and `lassen-causative-mutter`: cue `(lassen, present)`.
   - `history.json` `koenig`: delete the `alternatives` key.
   Files: `content/b2/grammar/sodass-indem-falls.json`, `modal-verbs-subjective.json`, `passive-substitutes.json`, `lassen-causative.json`; `content/b2/words/history.json`; `docs/b2-review.md`; this plan.
2. **Likely rows, grammar points.**
   - `concessive-connectors-pruefung` becomes typed: `Sie hat die Prüfung bestanden, wenngleich sie kaum gelernt ___. (haben, past)`, accepted `hatte`, distractors removed, translation unchanged.
   - `nominalisation-wegen` and `-waehrend` per decision 4.
   - `nominalisation` explanation: the example `Nach dem Wachstum der Firma` becomes `Nachdem der Zug angekommen war` → `nach der Ankunft des Zuges`.
   - `nouns-with-prepositions` explanation, second paragraph in full: `The noun does not always share the preposition of the related verb, and the verb may take none at all: die Kritik an, but etwas kritisieren.` (the existing first paragraph is kept).
   - Paragraphs stay at most 300 characters; point item counts and types per decision 7 of plan 36.
   Files: `content/b2/grammar/concessive-connectors.json`, `nominalisation.json`, `nouns-with-prepositions.json`.
3. **Coverage items** (decision 3). Files: `content/b2/grammar/partizip-attributes.json`, `modal-verbs-subjective.json`, `double-infinitive.json`. The cue check and echo script run on each new item.
4. **Likely rows, decks: typed cards and glosses.**
   - Alternatives: `bio-landwirtschaft` (`die Biolandwirtschaft`), `beispielsweise` (`zum Beispiel`), `eine-entscheidung-treffen` (`eine Entscheidung fällen`, `Entscheidung fällen`).
   - `verantwortung-uebernehmen`: lemma swap and example per decision 6.
   - Glosses: `herrschaft`, `verzicht`, `eingriff`, `mass`, `andauern`, `verstaendigung`, `auskunft`, `ansicht`, `zur-sprache-bringen` as the review gives them; `vorgesetzte`, `hinweis`, `massstab` and the `abhaengigkeit` plural per decision 8.
   - The clash script runs over A1–B2 (`mass` against B1 `Abschluss`; `zum Beispiel` against all levels).
   Files: the matching `content/b2/words/*.json`.
5. **Likely rows, decks: example sentences.** `wissenschaftler`, `getreide`, `landwirtschaft`, `kohle`, `zensur`, `umstand`, `bedingung`, `mittelalter`, `erzaehler`, `ethik` (English only), each with its translation as the review gives it (decision 7). The echo script runs on every new sentence. Files: the matching `content/b2/words/*.json`.
6. **Worth-applying optional rows** (decision 8): `amtszeit`, `aktie`, `zins`, `migrant`, `aufenthaltserlaubnis`, `epoche`, `dilemma`, `verdichtung`, `verhaeltnis`, `ohnehin`, `zustimmung`, `erledigen`, `erinnerung`, `veroeffentlichen`, `hinweis` (example English), and the items `passive-perfekt-gebaeude`, `sodass-indem-falls-loesen`, `double-infinitive-haare`, `lassen-causative-arzt`. Files: the matching deck and point files.
7. **Final check (guard).** `npm run verify` exits 0; the clash and echo scripts report 0 problems (or the cycle 0 baseline minus the fixed `mass` clash); a note at the top of `docs/b2-review.md` says the current review was resolved by plan 37; Deviations lists the not-applied and obsolete rows (decision 10).

## Tests touched by user-visible text

None. `seed.test.ts` pins counts and rules, not B2 text; e2e builds from `e2e/content` (A1 only). Cycle 0 greps `src/` and `e2e/` to confirm. `DETERMINER_ITEMS` B2 stays 4.

## Deviations

- Cycle 0 baseline: `echo36` reported 0 problems for all 20 points. The `mass`/`Abschluss` clash the review expected did not appear in the new `glossclash37.py` (it compares whole glosses; `degree / measure` split on ` / ` was not flagged), so the baseline was 0. Scripts used: `echo36.py`, `glossclash37.py` (exact gloss and alternative-vs-lemma against A1–B1) and `wordecho37.py` (containment between all example sentences and filled items, which reports 39 pre-existing pairs in A1–B1 and none involving the rows changed here), all in the session scratchpad. `clash36.py` is tied to the plan 36 word lists and was not used. `src/` and `e2e/` contain no changed B2 strings.
- Commits: `87943ec` (cycle 1), `77a3b1f` (2), `7a86fb1` (3), `828a459` (4), `ad1d962` (5), `27129df` (6), then the cycle 7 docs commit. Cycle 4 (typed alternatives and glosses) includes the `verantwortung-uebernehmen` example as decision 6 says.
- Not applied, on purpose: the taste rows `sodass-indem-falls-schnee`, the `genitive-prepositions-b2` and `relative-was-wo` explanations, `verbs-with-prepositions-b2-alkohol`, `nachweisen`, `betrieb`, `berichten`, `boden`, `artenvielfalt`, `bebauungsplan`, `gemeinsamkeit`, `veranlassen`, `ausgebildet`, `ausgerechnet`, and the old-review rows outside the worth-applying group.
- Obsolete by this plan: the `nominalisation-wegen` translation row, the `verantwortung-uebernehmen` "add alternative" row and the `erzaehler`/`mittelalter` old rows. The `lassen-causative` explanation's `Ich lasse mir die Haare schneiden` near-echo of `double-infinitive-haare` is left for the user's review.
- `aufenthaltserlaubnis` (`27129df`): the English was also changed to "so he has to have it renewed" to match the new German; the review gave only the German.
- Cue check: `fix36a.py` was not rerun in cycle 3. The new typed items (`modal-verbs-subjective-verkehr`, `double-infinitive-anrufen`) were checked by `echo36.py`, and `validate-content` and `seed.test.ts` enforce the cue rules.
- The Deviations above were written in the cycle 7 commit, not as each one happened.
