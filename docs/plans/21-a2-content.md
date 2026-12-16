# Plan 21: A2 content

Content for level A2: about 310 words in 30 decks and 15 grammar points of 5 items, drafted by me, reviewed by the user in batches, then released. Same shape as plans 17 and 20. Content only, with two guard tests in cycle 1. Implement on a new branch `21-a2-content` from main.

## Problem

- `content/` holds only `a1/` (368 words, 15 points, 76 items, all reviewed, released; `content/levels.json` is `released: ["A1"]` plus `order.A1`). `content-report` prints A2 as 0 words, 0 points (`scripts/content-report.ts`; `report.test.ts:69` pins the four level keys).
- Plan 1 decision 19 sets about 300 words and 15 points per level, as a guide and never a gate. The user chose the full target in one plan.
- A2 starts unreleased, so unlike plans 17 and 20 there is no un-release step: a level not in `released` may hold unreviewed content (`validate.ts:40-42` checks only released levels). `build` drops unreviewed content, `serve` shows it (`vite-plugin.ts:42-48`). No route or component reads `released`.
- The level choice is already four-way (`src/lib/levels.ts`, `home.spec.ts:39`, `settings.spec.ts`). A learner who picks A2 sees an empty list today. The routes already filter by stored level, so no code changes.
- What pins the real tree: `seed.test.ts` (validates `content/`; every A1 deck and point is listed in `order.A1`; the capital rule for a gap-first sentence covers `level === 'A1'` only, `seed.test.ts:26-39`), `virtual-content.test.ts` (ids `sein-present`, `food`), `cli.test.ts:23` (a line per level) and `npm run validate-content`. Both A1-only seed tests would let an A2 deck or point go unlisted, or an uncapitalised gap-first option through, so cycle 1 generalises them over `LEVELS`. `seed.test.ts:41-50` pins five language-name ids (pos and article); no test pins other German text or counts.
- Known, out of scope: `buildKeyedQueue` counts every `card:` and `point:` log key toward today's new allowance across all levels (`scheduling/queue.ts:21-35`). A learner who has done 10 new A1 cards gets no new A2 cards that day. A2 content makes this visible; it is not changed here.
- A1's real order and rules carry over: ids unique across words, points and items and never reused, ASCII; one `___` per sentence; distractors do not repeat; glosses unique within a deck; a bracket cue on every gap; typed en-de cards accept only the lemma; a noun needs an article and, where natural, a plural (plan 19 shows it on the card); `wie viel`-style lemmas are typed as written (plan 20).
- Verified (reviewer, `validate.ts:81-104`, `validate.test.ts:194`): an `order.A2` entry needs its input file, and `released` plays no part. So each deck or point file and its order entry go in the same commit. Unverified: that no route outside the files read hard-codes A1 (`settings.spec.ts` and the grammar routes were not read; cycle 1 runs `npm run verify`). The German and English in my drafts is mine, checked only by the user's review. I assume no A2 id has shipped.

## Decisions

1. **Scope: 30 decks (about 312 words) and 15 points of 5 items (75 items)** (user's answer: full target). Totals are reported at the end, not asserted.
2. **A2 is not released while drafting; it is released in the last commit** (user's answer). Drafts are `reviewed: false`. A1 stays released throughout, so `main` and the branch always validate.
3. **Review flow:** the user reviews, I flip. I never set `reviewed: true` on my own. A global "reviewed, continue" still gets one flip commit per batch (plan 20). A rejected deck or point is removed together with its `order.A2` entry in one commit (else the validator fails with `no file for "<name>"`), checked by `npm run validate-content`; a stalled review leaves the branch open and A2 unreleased.
4. **Decks, single-word topics** (override at approval; sizes are guides). In cycle order, so core decks come first and the home study link starts with them:
   - A (66): `prepositions` (12, mit, ohne, bei, nach, von, zu, für, gegen, durch, um, seit, aus), `connectors` (12, weil, dass, wenn, deshalb, dann, danach, zuerst, auch, nur, sondern, denn, plus one more chosen in cycle 0), `irregular` (12 common strong and mixed verbs: bringen, denken, geben, finden, bleiben, ...), `reflexive` (10), `communication` (10, fragen, antworten, erzählen, telefonieren, ...), `adverbs` (10, vielleicht, wirklich, leider, schon, noch, bald, ...).
   - B (62): `people` (10, Nachbar, Gast, Leute, Paar, ...), `household` (10), `kitchen` (10), `places` (12, Bank, Post, ...; Apotheke already exists in A1 `health`), `directions` (10), `railway` (10).
   - C (62): `traffic` (10), `hotel` (10), `holiday` (10), `feelings` (12), `character` (10), `appearance` (10).
   - D (60): `doctor` (10), `sports` (10), `technology` (10), `office` (10), `course` (10), `money` (10).
   - E (62): `mail` (10), `nature` (10), `ordinals` (10, `pos: "other"`), `celebrations` (10), `culture` (10), `opposites` (12).
5. **Points** (user's answer: keep my list), in cycle order:
   - F: `perfekt-haben`, `participles-irregular`, `perfekt-sein`, `praeteritum-sein-haben`, `dative-articles`.
   - G: `dative-verbs`, `prepositions-direction` (accusative or dative), `modal-muessen-duerfen`, `modal-wollen-sollen`, `reflexive-verbs`.
   - H: `imperative`, `comparative`, `weil-clauses`, `dass-clauses`, `adjective-endings`.
6. **Item style carries over from plan 17 decisions 6 to 8, 10 and 11:** every gap has a bracket cue; at least two typed and two choice items per point; a distractor is never correct for the sentence and its cue; a gap may start the sentence only when capital and lower case mean the same, and then every accepted variant and distractor is capitalised (the seed test); no `Sie`/`sie` gap subject; item ids `<point>-<tag>`. Perfekt gaps cue the infinitive and accept the participle (`Ich habe Fußball ___. (spielen)`, `gespielt`); no item tests word order, because a one-gap item cannot. Per-point patterns (reviewer finding 4):
   - `perfekt-sein`: at least two items gap the auxiliary (`Ich ___ nach Berlin gefahren. (sein or haben)` gives `bin`, distractor `habe`), since the participle is the same either way. No regional verbs (sitzen, stehen, liegen) and no transitive fahren.
   - `weil-clauses`, `dass-clauses`: conjunction gaps are choice items only (so `da` as an alternative to `weil` never arises), with denn, deshalb or das as distractors; typed items gap a verb-final verb, including modals and separable verbs (`..., weil ich heute arbeiten ___. (müssen)` gives `muss`; `..., dass der Zug um acht ___. (ankommen)` gives `ankommt`).
   - `prepositions-direction`: wohin? accusative items use masculine and feminine nouns, or gap the contraction (`___ Kino. (in + das)` gives `ins`); no article gap after in or an with a neuter noun. Items stay on wohin? and on non-place datives, since A1 `prepositions-place` already drills wo?.
   - `adjective-endings`: only endings after der- and ein-words (`Ich sehe einen ___ Hund. (klein)`); none without an article.
   - `imperative`: the cue names the person (`(sprechen, du)`); a gap-first option is capitalised (the seed guard).
   - `irregular` deck (decision 8): see there.
7. **Id and ownership rules** are plan 17 decision 9 and plan 20 decisions 4 to 7: one owning deck per word, ASCII ids, spelled-alike words get distinct ids, no existing id reused (a script checks each deck's ids against every id in the tree before its commit), separable verbs list the infinitive and the example shows the split, feminine or masculine forms are separate words only where the other form is a distinct everyday word.
8. **Examples:** a verb's example uses ich, du, er or sie (not wir) and shows the changed form for stem-changing verbs; the `irregular` deck's examples use the Perfekt so the irregular participle shows (`Ich habe es gebracht.`; user's answer, this deck only); other words use the lemma. Nouns carry the article and a `plural` where one exists; mass and plural-only nouns omit it, and a plural-only noun is `pos: "other"` with its article (plan 20, Eltern).
9. **Order:** each deck and point cycle appends its id to `order.A2.decks` or `order.A2.points` in `content/levels.json` in the same commit; cycle 1 adds the seed test that enforces it.
10. **Review batches** (small): A to E are the deck groups in decision 4, F to H the point groups in decision 5. Each: the user reads it in dev (restart after new files), sends corrections, I commit "Fix batch X after review" (skipped if none), then "Mark batch X reviewed" on the user's message.
11. **Guard commands for every content cycle:** `npm run format`, `npm run lint`, `npm run check`, `npm test`, `npm run validate-content`. `npm run verify` runs in cycle 1, in the last cycle and after each flip. Content cycles are guards, not red tests: the validator and seed tests can already fail.
12. **Gloss conventions** for same-deck near-synonyms (a clash is a validator error and makes en-de cards unanswerable): `weil` "because (verb last)" and `denn` "because (main clause)"; `zu` "to (a person or place)" and `nach` "to (a town or country) / after"; `von` "from (a person)" and `aus` "out of / from (a place)"; `um` "around / at (a time)" and `bei` "at / near (a place)". Cycle 0 settles the rest.
13. **Overlap and homographs.** Every A2 lemma is checked, case-insensitively, against all A1 lemmas and ids and across A2 decks; an existing word is dropped, never re-added as a synonym. Homographs get one owning deck and distinct ids, set in cycle 0 (candidates: Post, Rezept, See, Bank, Gast, buchen, Ampel, Kreuzung, Termin; for example `die-post` in `mail`, `das-postamt` in `places`; `der-see` and `die-see` as separate words). Decks that overlap A1 topics (`holiday` and `hotel` against `travel`, `opposites` against `adjectives`, `money` against `shopping`, `course` against `school`, `sports` against `hobbies`, `kitchen` against `restaurant` and `rooms`, `communication` against `verbs`, `people` against `family`, `railway` against `transport`) take only words A1 lacks.
14. **Known behaviour, not changed:** the daily new-item allowance is shared across levels (see Problem).
15. **Out of scope:** UI, new exercise types, word-order items, B1 grammar (obwohl, Konjunktiv), and any change to A1.

## Word lists (cycle 0 draft, for the user's approval)

Ids are the lemma lowercased and transliterated to ASCII (ä ae, ö oe, ü ue, ß ss), with the article and plural as in decisions 7 and 8. Exceptions: reflexive ids are `sich-<verb>` and the lemma is `sich <verb>`; `E-Mail` is `e-mail`; Post is `die-post` (mail) and the post office is `das-postamt` (places). Homograph allocation: Post, Postamt (mail, places); Rezept only in `doctor` (kitchen has Kochbuch); Bank only in `places` (money has Konto); Gast only in `people` (hotel has no Gast); buchen only in `hotel`; Ampel only in `traffic`, Kreuzung only in `directions`; Termin only in `office`; See (der, lake) only in `nature` (Meer exists in A1); Schlüssel only in `household`. Glosses follow decision 12 and are fixed when drafting.

- **prepositions (12):** mit, ohne, bei, nach, von, zu, für, gegen, durch, um, seit, aus.
- **connectors (12):** weil, denn, dass, wenn, deshalb, dann, danach, zuerst, auch, nur, sondern, außerdem.
- **irregular (12):** bringen, denken, geben, finden, bleiben, kennen, helfen, treffen, tragen, lassen, gewinnen, bekommen.
- **reflexive (10):** sich freuen, waschen, setzen, fühlen, interessieren, erinnern, anziehen, beeilen, ausruhen, entschuldigen.
- **communication (10):** fragen, antworten, erzählen, telefonieren, erklären, rufen, bitten, einladen, vorschlagen, besprechen.
- **adverbs (10):** vielleicht, wirklich, leider, schon, noch, bald, wieder, ziemlich, zusammen, allein.
- **people (10):** Nachbar, Gast, Leute (plural-only, `other`), Paar, Mensch, Person, Junge, Mädchen, Chef, Kollege.
- **household (10):** Schlüssel, Spiegel, Waschmaschine, Fernseher, Vorhang, Handtuch, Seife, Dusche, Müll, Wand.
- **kitchen (10):** Löffel, Gabel, Messer, Topf, Pfanne, Herd, Kühlschrank, Tasse, Kochbuch, Ofen.
- **places (12):** Bank, Postamt, Bibliothek, Rathaus, Polizei, Schwimmbad, Theater, Bäckerei, Café, Spielplatz, Fabrik, Zentrum.
- **directions (10):** links, rechts, geradeaus, Ecke, Kreuzung, Norden, Süden, Osten, Westen, Weg.
- **railway (10):** Gleis, Fahrkarte, Fahrplan, Abfahrt, Ankunft, Verspätung, Bahnsteig, Anschluss, Abteil, umsteigen.
- **traffic (10):** Ampel, Verkehr, Stau, Parkplatz, Unfall, Führerschein, Tankstelle, Benzin, Autobahn, Fußgänger.
- **hotel (10):** Rezeption, Doppelzimmer, Einzelzimmer, Frühstück, Reservierung, Aufzug, Übernachtung, buchen, Etage, Ausweis.
- **holiday (10):** Sehenswürdigkeit, Reiseführer, Souvenir, Foto, Zelt, Insel, Wanderung, Sonnenbrille, Ferien (plural-only, `other`), besichtigen.
- **feelings (12):** glücklich, traurig, wütend, nervös, froh, zufrieden, überrascht, einsam, stolz, Angst, Freude, lieben.
- **character (10):** freundlich, nett, lustig, ernst, ruhig, ehrlich, höflich, fleißig, faul, klug.
- **appearance (10):** hübsch, hässlich, dünn, dick, schlank, blond, Bart, Brille, Glatze, Locke.
- **doctor (10):** Rezept, Praxis, Patient, Untersuchung, Verband, Impfung, Allergie, Grippe, Zahnarzt, Wartezimmer.
- **sports (10):** Mannschaft, Tor, Ball, Training, Spieler, Wettkampf, schwimmen, trainieren, Verein, Schiedsrichter.
- **technology (10):** Computer, Handy, Internet, Bildschirm, Tastatur, Drucker, Kamera, Datei, Passwort, Ladegerät.
- **office (10):** Büro, Termin, Besprechung, Vertrag, Bewerbung, Lebenslauf, Gehalt, Firma, Kunde, Aufgabe.
- **course (10):** Kurs, Teilnehmer, Übung, Wörterbuch, Satz, Grammatik, Aussprache, Fehler, wiederholen, üben.
- **money (10):** Konto, Kreditkarte, Bargeld, Münze, Euro, Cent, sparen, Rabatt, Quittung, abheben.
- **mail (10):** Post, Brief, Briefmarke, Paket, Umschlag, Adresse, E-Mail, Postkarte, schicken, Absender.
- **nature (10):** Wald, Fluss, Berg, See, Baum, Blume, Feld, Himmel, Natur, Wiese.
- **ordinals (10, `other`):** erste, zweite, dritte, vierte, fünfte, sechste, siebte, achte, zehnte, letzte.
- **celebrations (10):** Geburtstag, Fest, Party, Geschenk, Hochzeit, Weihnachten, Ostern, Kuchen, Kerze, gratulieren.
- **culture (10):** Kunst, Geschichte, Roman, Gedicht, Bild, Ausstellung, Konzert, Tradition, Sprache, Zeitung.
- **opposites (12):** hell, dunkel, laut, leise, leicht, schwer, voll, leer, richtig, falsch, nah, weit.

Total 312 (66, 62, 62, 60, 62).

## Cycles (one commit each, suite green at every commit)

Files are under `content/` unless noted.

0. **Word lists (no commit; plan edit, then your approval).** Add a `## Word lists` section to this plan: lemma, id and gloss for each of the 30 decks, the homograph allocation and the connectors' twelfth word. A script checks lemmas and ids, case-insensitively, against the whole tree and across A2 decks. You approve or amend the lists before cycle 2; deviations from the approved lists go in Deviations.
1. **Seed guards over all levels (guard).** In `src/lib/content/seed.test.ts`, loop the existing order test and gap-first capital test over `LEVELS` (the capital test's A1 filter becomes the loop's level), so A2, B1 and B2 are covered; the tests check what they checked, only wider. Both still pass (A2, B1 and B2 are empty) and fail for a later unlisted deck or point, or a lowercase gap-first option. Run `npm run verify`. Files: `seed.test.ts`.
2. **Batch A decks, one commit each:** prepositions, connectors, irregular, reflexive, communication, adverbs. `a2/words/<topic>.json`, `"reviewed": false`, plus the `order.A2.decks` entry (first commit creates `order.A2`).
3. **Batch B decks:** people, household, kitchen, places, directions, railway.
4. **Batch C decks:** traffic, hotel, holiday, feelings, character, appearance.
5. **Batch D decks:** doctor, sports, technology, office, course, money.
6. **Batch E decks:** mail, nature, ordinals, celebrations, culture, opposites.
7. **Batch F points, one commit each:** perfekt-haben, participles-irregular, perfekt-sein, praeteritum-sein-haben, dative-articles. `a2/grammar/<point>.json`, explanation and 5 items, plus the `order.A2.points` entry.
8. **Batch G points:** dative-verbs, prepositions-direction, modal-muessen-duerfen, modal-wollen-sollen, reflexive-verbs.
9. **Batch H points:** imperative, comparative, weil-clauses, dass-clauses, adjective-endings.
10. **User review, batches A to H** (decision 10).
11. **Release A2 and final check (guard).** `levels.json`: `released` to `["A1", "A2"]`, `order` kept. `npm run verify` exits 0; `npm run content-report` shows A2 all reviewed, 15 points, released; `npm run build` on the real `content/` succeeds and is served (`npx sirv build --single 200.html`) for the user's smoke test of an A2 deck, a study session and a point. Record totals under "Final results" in Deviations.

## Tests touched by user-visible text

None change in meaning. Two `seed.test.ts` tests are generalised over `LEVELS` (cycle 1). `cli.test.ts`, `report.test.ts`, `virtual-content.test.ts` and `validate-content` stay green at every commit; the e2e specs build `e2e/content`, so A2 content does not reach them. No test pins A2 German text or counts (`seed.test.ts:41-50` pins five A1 language ids).

## Deviations

- Plan 22 (A2 review fixes) runs before cycle 10. Cycle 10 also reviews the new batches I to K (decks `separable`, `everyday-verbs`, `verbs-dative`, `positions`, `modals`, `two-way`, `small-words`, `adjectives`, `everyday-nouns`, `family`, `food`, `housing`, `phrases`).
