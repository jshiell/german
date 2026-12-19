# Plan 35: B1 gaps

Adds the words and grammar points that section 5 of `docs/b1-review.md` lists as missing from B1: 61 words (45 in 5 new decks, 16 appended to 4 existing decks), and 4 grammar points of 5 items. Content only; no app code changes. Implemented on branch `35-b1-gaps` (already created from main, with the plan committed). B1 is un-released while drafting and re-released before the merge.

## Problem

- B1 is released (`content/levels.json:2`): 407 words in 37 decks, 20 points, 100 items, all reviewed (plans 33 and 34). `docs/b1-review.md` section 5 lists words with no card at any level and seven missing grammar points. The user chose both word lists and the top four grammar points.
- A released level may contain no unreviewed content (`validate.ts:40-42`), so new drafts need B1 out of `released` while they are `reviewed: false`. Plans 21 to 24 did the same for A2 (commits `235c674`, `c5fbbf3`).
- I checked all 61 words against every lemma and `alternatives` entry in `content/*/words` (bare, case-insensitive): none exists, as the review says. Cycle 0 repeats this against final ids and glosses. The reviewer verified that einfach, fehlen and gegenüber are not lemmas at any level.
- What pins the real tree: `seed.test.ts` loops over `LEVELS` for explanation length (at most 300 characters) and the gap-first capital rule; the order-coverage test (`:17-26`) needs every deck and point listed in `levels.json`; the B1 cue-echo guard (`:55`) covers new typed items; `DETERMINER_ITEMS` pins B1 at 17 (`:97-102`). No test pins B1 word, deck or point counts, and e2e builds from `e2e/content`.
- Overlaps to avoid: B1 `da-compounds` (the wo- point must not re-drill it), A2 `weil-clauses`, `dass-clauses`, `wenn-clauses` and `deshalb-trotzdem`; B1 `nachdem-bevor`, `als-wenn` and `genitive-prepositions`; B1 `passive-present`; A2 `seit` (preposition) and `bis`.
- Unverified: the German and English in my drafts is mine, checked only by the user's review. The grammar scope is the review's list, not a CEFR syllabus check. Why plan 33 dropped Meinung is not recorded (`33-b1-content.md:54`).

## Decisions

1. **Scope:** both word lists (61 words) and four grammar points (user's answers). Out of scope: relative pronouns after a preposition, ohne/statt ... zu, adjectives as nouns, the review's "Variety and level" items, UI and any A1 or A2 change.
2. **Release flow** (user's answer): cycle 1 removes B1 from `released`; drafts are `reviewed: false`; the user reviews in dev; flips happen only on the user's message, one commit per batch; the last commit re-releases B1; merge only after that, so `main` never has B1 un-released.
3. **Deck allocation** (user chose the hybrid after review). Ids are the lemma lower-cased, ae/oe/ue/ss for umlauts and ß, spaces and dots as hyphens with runs collapsed to one (`entweder-oder`).
   - New decks (45): `discussion` (10): Meinung, überzeugen, diskutieren, zustimmen, ablehnen, behaupten, Lösung, Eindruck, Gewohnheit, Verhalten. `verbs-change` (11): entwickeln, verbessern, lösen, unterstützen, schützen, stören, fehlen, genießen, verhindern, verbrauchen, löschen. `verbs-life` (8): leihen, vermieten, kündigen, zunehmen, abnehmen, wachsen, sterben, gelingen. `offices` (10): Amt, Behörde, Antrag, Unterschrift, Frist, Gebühr, wählen, Partei, Strafe, Dieb. `qualities` (6): einfach, zuverlässig, gerecht, peinlich, Glück, Liebe.
   - Appended (16): `linking` (9): entweder ... oder, weder ... noch, sowohl ... als auch, seitdem, sodass, statt, innerhalb, außerhalb, gegenüber. `adverbs` (4): sogar, fast, inzwischen, jedoch. `reflexive` (2): sich konzentrieren, sich bedanken (plan 33 puts reflexive verbs there). `internet` (1): Daten.
   - Sizes are a guide, not a gate (plan 1 decision 19). Order: `offices` goes straight after `home-life` in `order.B1.decks` (the review calls it daily life); the other new decks are appended after the existing 37. No id changes.
4. **Two-part connectors:** the lemma is `entweder ... oder` (three ASCII dots, spaces) with alternatives `entweder … oder` and `entweder oder`; likewise for the other two. Typed marking is whitespace-sensitive, so `entweder…oder` without spaces fails; accepted and stated. Glosses "either ... or", "neither ... nor", "both ... and". `seitdem` and `sodass` are single words.
5. **Grammar points** (ids and order, appended to `order.B1.points`): `wo-compounds`, `two-part-connectors`, `passive-modal-past`, `time-clauses`. Five items each, at least two typed and two choice, bracket cue on every gap, whole-word gaps, item ids `<point>-<tag>`, no item sentence repeats an explanation clause of its point (plan 34 decision 8). Designs, fixed after review:
   - `wo-compounds`: wo(r)- gaps cued by the preposition; one person item (preposition + wen/wem); "Auf was"/"Für was" never appears as a distractor (the explanation may call it colloquial); the explanation contrasts with `da-compounds` in one sentence.
   - `two-part-connectors`: gap the first word of the pair (choice) with the second half visible, the second half (typed), and one je ... desto. Typed items also accept `umso` for `desto` and `wie auch` for `als auch`; choice items never offer them. English-pair cues. No word-order items.
   - `passive-modal-past`: 2 modal items (choice `werden`; typed participle) and 3 past items (`wurde`, `wurden`, participle). Infinitive-`werden` gaps are choice only, because a typed one repeats the first word of its cue and fails the guard at `seed.test.ts:55`. No sein-forms (`sein`, `war`, `ist`) as distractors (state passive is grammatical). Past items carry a time marker; no `von` agent (plan 33 decision 7).
   - `time-clauses`: seit(dem), bis, während, sobald as conjunctions with the verb last. Conjunction gaps are choice items with a sense cue (plan 33 decision 7); typed items gap the final verb. One typed item on `seit` plus the present for "have been" (`Seit er hier ___ (wohnen)` gives `wohnt`); any typed `seit` gap accepts `seitdem`, capitalised where the gap opens the sentence. The explanation separates conjunction (verb last) from preposition for seit, bis and während, at most 300 characters per paragraph. No item repeats a `nachdem-bevor` or `als-wenn` sentence.
6. **Plan 33 override, recorded:** plan 33 decision 13 left passive beyond the present (Perfekt, with modals) to a later B2 plan. The user put modal and past passive into B1 here (section 5 scope). Plan 33's rule for plural-only nouns (`other`, no article) is not followed for `Daten`: it is pos `other` with article `die`, as A2 `Geschwister` is (user's answer); it is not pos `noun`, so it stays out of the gender drill. `Meinung` is kept (user's answer); the reason plan 33 dropped it is not recorded.
7. **Determiner guard:** an item whose `accepted` answer is in `DETERMINERS` needs `noun` and a bumped `DETERMINER_ITEMS` B1 count in the same commit. I expect none (a wo- person item gaps `wen`/`wem`, not an article), so each point commit runs `npm test` and states the count. `EXEMPT_FROM_NOUN` is not extended.
8. **Order and files:** each commit that adds or appends a deck or point also updates `order.B1.decks` or `order.B1.points` in `content/levels.json` (an append to an existing deck needs no order change).
9. **Rules carried over from plans 33 and 34:** a gloss is unique within a deck and not shared with a gloss elsewhere (the clash check splits glosses on " / " and covers lemmas and alternatives); a noun has an article and a plural where one exists; a person noun gets a feminine alternative with its own article (`die Diebin`); a preposition kept out of the lemma may be added as a bare alternative (`sich konzentrieren auf`, `überzeugen von`); the example for a strong or irregular verb shows the changed form; the B1 typed-cue guard holds; a verb with a fixed preposition has it in the lemma only in `verbs-prepositions`. Known gloss clashes, settled in cycle 0: `sodass` is glossed "so that (result)" with alternative `so dass` (B1 `damit` is "so that (verb last)"); `seitdem` is glossed "since (verb last)" and has `seit` as an alternative (A2 `seit` is also a valid conjunction; the one accepted clash); the B1 `damit` gloss "so that (verb last)" is re-glossed "so that (purpose)" in its own commit, since `sodass` would otherwise share it; `jedoch` is glossed "however (formal)" against B1 `allerdings` ("however / admittedly"; kept as is, since the glossed senses differ only by register, and the example uses a different sentence); `sich bedanken` against A2 `danken`; `Amt` against `Behörde`; `statt` gets alternative `anstatt`; `außerhalb` against any "outside" card. Senses pinned in glosses: abnehmen, zunehmen, leihen, kündigen, wählen.
10. **Echo check:** a scratchpad script compares each new item sentence and each new word example, in both directions by containment, with all B1 word examples (for example `linking`: "sobald ich zu Hause bin", "Während ich koche") and with every B1 point's explanation clauses and items, not only the A2/B1 items and the point's own explanation.
11. **Review batches:** J = `discussion`, `verbs-change`, `verbs-life`; K = `offices`, `qualities`; M = the appended words in `linking`, `adverbs`, `reflexive`, `internet`; L = the four points. Each: the user reads it in dev (restart after adding files), sends corrections, I commit "Fix batch X after review" if needed, then "Mark batch X reviewed" on the user's message. Flips are per word in the appended decks.
12. **Gate per commit:** `npm run format`, `lint`, `check`, `test`, `validate-content`, then the clash script over the whole tree; `npm run verify` after the first deck and the last commit and each flip. I read the "Tests N passed" line myself. (`npm run verify` itself stops at the first failure; the remark is about my scratchpad gate helper, which once printed OK on a red test, plan 34 Deviations.)

## Cycles (one commit each, suite green at every commit)

0. **Draft the word lists.** Write a scratchpad script (not committed) that checks every lemma, id, bare alternative and gloss (split on " / ", case-insensitive) against all A1, A2 and B1 content. Fill a `## Word lists` section in this plan with the 61 lemmas, ids, glosses, articles, plurals, alternatives and one-line examples; resolve the clashes of decision 9. Then run `/review-plan` on the lists and get the user's approval before cycle 1 (plan 33 cycle 0 gate). Files: this plan. Commit: "Draft the plan 35 word lists".
1. **Un-release B1.** Remove `"B1"` from `released`. No new test: the existing validator test for released levels is the guard. Files: `content/levels.json`. Commit: "Un-release B1 while drafting plan 35".
2. to 6. **One new deck per commit:** `discussion`, `verbs-change`, `verbs-life`, `offices` (order entry after `home-life`), `qualities`. Each adds `content/b1/words/<deck>.json` and its `order.B1.decks` entry. Guards: `validate-content` (schema, ids, glosses, alternatives), the existing `seed.test.ts` checks and the clash script. Run `npm run verify` after cycle 2.
7. to 10. **One append per commit:** `linking` (9, plus a separate preceding commit re-glossing `damit`), `adverbs` (4), `reflexive` (2), `internet` (1). Each edits the existing `content/b1/words/<deck>.json`, new words `reviewed: false`. Same guards.
11. to 14. **One point per commit,** in the order of decision 5: `wo-compounds`, `two-part-connectors`, `passive-modal-past`, `time-clauses`. Each adds `content/b1/grammar/<id>.json` (5 items) and appends to `order.B1.points`. Guards: `validate-content`, `seed.test.ts` (explanation length, gap-first capital, cue echo, determiner count) and the extended echo check of decision 10. State the determiner count in each commit's report.
15. **Review and release** (user input needed). Batches J, K, M, L: fix commits and flip commits as in decision 11. Then re-add `"B1"` to `released` in a final commit, run `npm run verify` and `npm run content-report`, and record the totals in Deviations (expected B1: 468 words, 24 points, 120 items).

After cycle 15: audit the commits against this plan and report drift. Merge when the user asks: rebase onto main, `git merge --ff-only`, delete the branch.

## Word lists

Checked by the scratchpad clash script against all A1, A2 and B1 lemmas, alternatives, ids and glosses (split on " / "): 0 clashes, with one accepted exception (`seit` as an alternative of `seitdem`). A second reviewer pass fixed the examples and glosses below. Format: id, lemma (article, plural) [pos] – gloss; alternatives; example.


### linking (append)

- `entweder-oder` entweder ... oder [other] – either ... or; alt: entweder … oder, entweder oder; "Entweder kommst du mit, oder du bleibst hier." / "Either you come along or you stay here."
- `weder-noch` weder ... noch [other] – neither ... nor; alt: weder … noch, weder noch; "Er hat weder Zeit noch Geld." / "He has neither time nor money."
- `sowohl-als-auch` sowohl ... als auch [other] – both ... and; alt: sowohl … als auch, sowohl als auch, sowohl ... wie auch; "Sie spricht sowohl Deutsch als auch Englisch." / "She speaks both German and English."
- `seitdem` seitdem [other] – since (verb last); alt: seit; "Seitdem ich in Berlin wohne, fahre ich mehr Rad." / "Since I moved to Berlin, I have been cycling more."
- `sodass` sodass [other] – so that (result); alt: so dass; "Es regnete stark, sodass wir zu Hause blieben." / "It rained hard, so we stayed at home."
- `statt` statt [other] – instead of (+ genitive); alt: anstatt; "Statt eines Autos kauft er ein Fahrrad." / "Instead of a car he buys a bicycle."
- `innerhalb` innerhalb [other] – within (+ genitive); "Innerhalb einer Woche bekommst du eine Antwort." / "Within a week you will get an answer."
- `ausserhalb` außerhalb [other] – outside of (+ genitive); "Außerhalb der Stadt ist es ruhig." / "Outside the city it is quiet."
- `gegenueber` gegenüber [other] – opposite (+ dative); "Gegenüber dem Bahnhof gibt es ein Café." / "Opposite the station there is a café."

### adverbs (append)

- `sogar` sogar [adverb] – even; "Sogar mein Opa spielt Computerspiele." / "Even my grandad plays computer games."
- `fast` fast [adverb] – almost; alt: beinahe; "Ich habe fast alles vergessen." / "I have forgotten almost everything."
- `inzwischen` inzwischen [adverb] – by now / meanwhile; alt: mittlerweile; "Inzwischen ist es dunkel geworden." / "It has got dark by now."
- `jedoch` jedoch [adverb] – however (formal); "Er wollte kommen, er hatte jedoch keine Zeit." / "He wanted to come; however, he had no time."

### reflexive (append)

- `sich-konzentrieren` sich konzentrieren [verb] – to concentrate (oneself); alt: sich konzentrieren auf; "Ich konzentriere mich auf die Arbeit." / "I concentrate on my work."
- `sich-bedanken` sich bedanken [verb] – to say thank you; alt: sich bedanken bei; "Er hat sich bei mir für das Geschenk bedankt." / "He thanked me for the present."

### internet (append)

- `daten` Daten (die) [other] – data (information); "Die Daten sind auf dem Server gespeichert." / "The data is stored on the server."

### discussion

- `meinung` Meinung (die, Meinungen) [noun] – opinion; "Meiner Meinung nach ist das richtig." / "In my opinion that is right."
- `ueberzeugen` überzeugen [verb] – to convince; alt: überzeugen von; "Er hat mich von seiner Idee überzeugt." / "He convinced me of his idea."
- `diskutieren` diskutieren [verb] – to discuss; "Wir diskutieren oft über Politik." / "We often discuss politics."
- `zustimmen` zustimmen [verb] – to agree; "Ich stimme dir zu." / "I agree with you."
- `ablehnen` ablehnen [verb] – to reject; "Sie hat das Angebot abgelehnt." / "She rejected the offer."
- `behaupten` behaupten [verb] – to claim; "Er behauptet, dass er nichts gesehen hat." / "He claims that he saw nothing."
- `loesung` Lösung (die, Lösungen) [noun] – solution; "Wir suchen eine Lösung für das Problem." / "We are looking for a solution to the problem."
- `eindruck` Eindruck (der, Eindrücke) [noun] – impression; "Ich habe einen guten Eindruck von ihr." / "I have a good impression of her."
- `gewohnheit` Gewohnheit (die, Gewohnheiten) [noun] – habit; "Rauchen ist eine schlechte Gewohnheit." / "Smoking is a bad habit."
- `verhalten` Verhalten (das) [noun] – behaviour; "Sein Verhalten war nicht höflich." / "His behaviour was not polite."

### verbs-change

- `entwickeln` entwickeln [verb] – to develop; "Die Firma entwickelt neue Software." / "The company develops new software."
- `verbessern` verbessern [verb] – to improve; "Ich möchte mein Deutsch verbessern." / "I want to improve my German."
- `loesen` lösen [verb] – to solve; "Kannst du das Problem lösen?" / "Can you solve the problem?"
- `unterstuetzen` unterstützen [verb] – to support; "Meine Eltern unterstützen mich." / "My parents support me."
- `schuetzen` schützen [verb] – to protect; "Eine Mütze schützt vor der Kälte." / "A hat protects against the cold."
- `stoeren` stören [verb] – to disturb; "Entschuldigung, störe ich gerade?" / "Excuse me, am I disturbing you?"
- `fehlen` fehlen [verb] – to be missing; "Auf dem Foto fehlt mein Bruder." / "My brother is missing from the photo."
- `geniessen` genießen [verb] – to enjoy; "Er genoss den Abend im Garten." / "He enjoyed the evening in the garden."
- `verhindern` verhindern [verb] – to prevent; "Der Fahrer konnte den Unfall nicht verhindern." / "The driver could not prevent the accident."
- `verbrauchen` verbrauchen [verb] – to use up; "Das Auto verbraucht viel Benzin." / "The car uses a lot of petrol."
- `loeschen` löschen [verb] – to delete / to extinguish; "Ich habe die Datei versehentlich gelöscht." / "I deleted the file by mistake."

### verbs-life

- `leihen` leihen [verb] – to lend / to borrow; "Er lieh mir sein Fahrrad." / "He lent me his bicycle."
- `vermieten` vermieten [verb] – to rent out; "Sie vermietet eine Wohnung im Zentrum." / "She rents out a flat in the centre."
- `kuendigen` kündigen [verb] – to cancel / to give notice; "Ich habe meinen Vertrag gekündigt." / "I have cancelled my contract."
- `zunehmen` zunehmen [verb] – to increase / to gain weight; "Der Verkehr nimmt jedes Jahr zu." / "Traffic increases every year."
- `abnehmen` abnehmen [verb] – to decrease / to lose weight; "Im Winter nimmt die Zahl der Touristen ab." / "In winter the number of tourists decreases."
- `wachsen` wachsen [verb] – to grow; "Letzten Sommer wuchs er zehn Zentimeter." / "Last summer he grew ten centimetres."
- `sterben` sterben [verb] – to die; "Seine Oma ist letztes Jahr gestorben." / "His grandma died last year."
- `gelingen` gelingen [verb] – to succeed / to manage (+ dative); "Es gelang ihr, die Prüfung zu bestehen." / "She managed to pass the exam."

### offices

- `amt` Amt (das, Ämter) [noun] – government office; "Ich muss morgen zum Amt gehen." / "I have to go to the council office tomorrow."
- `behoerde` Behörde (die, Behörden) [noun] – authority; "Die Behörden antworten in zwei Wochen." / "The authorities will reply in two weeks."
- `antrag` Antrag (der, Anträge) [noun] – application (to an authority); "Ich habe einen Antrag auf Wohngeld gestellt." / "I have submitted an application for housing benefit."
- `unterschrift` Unterschrift (die, Unterschriften) [noun] – signature; "Hier fehlt noch Ihre Unterschrift." / "Your signature is still missing here."
- `frist` Frist (die, Fristen) [noun] – deadline; "Die Frist läuft am Freitag ab." / "The deadline is on Friday."
- `gebuehr` Gebühr (die, Gebühren) [noun] – fee; "Die Gebühr beträgt zehn Euro." / "The fee is ten euros."
- `waehlen` wählen [verb] – to vote / to elect; "Wir wählen im September ein neues Parlament." / "We elect a new parliament in September."
- `partei` Partei (die, Parteien) [noun] – political party; "Die Partei hat viele junge Mitglieder." / "The party has many young members."
- `strafe` Strafe (die, Strafen) [noun] – punishment / penalty; "Die Strafe für zu schnelles Fahren ist hoch." / "The penalty for driving too fast is high."
- `dieb` Dieb (der, Diebe) [noun] – thief; alt: die Diebin; "Der Dieb ist mit dem Handy weggelaufen." / "The thief ran away with the phone."

### qualities

- `einfach` einfach [adjective] – simple / plain; "Das Rezept ist ganz einfach." / "The recipe is really simple."
- `zuverlaessig` zuverlässig [adjective] – reliable; "Mein Bruder ist sehr zuverlässig." / "My brother is very reliable."
- `gerecht` gerecht [adjective] – fair; "Der Lehrer ist streng, aber gerecht." / "The teacher is strict but fair."
- `peinlich` peinlich [adjective] – embarrassing; "Das ist mir wirklich peinlich." / "I am really embarrassed about that."
- `glueck` Glück (das) [noun] – luck; "Viel Glück bei der Prüfung!" / "Good luck in the exam!"
- `liebe` Liebe (die) [noun] – love; "Die Liebe zur Musik verbindet uns." / "Our love of music unites us."

## Tests touched by user-visible text

None. No test pins B1 content strings or counts, except `DETERMINER_ITEMS` (B1 stays 17 unless a point commit adds a determiner item) and the order-coverage test (satisfied by decision 8). The B1 typed-cue guard and the explanation-length test run on the new points.

## Deviations

- Cycle 0 took two commits: `ed6f969` drafted the lists and `c832e0f` folded the word-list review (examples, glosses, alternatives). The user approved the lists after the second.
- `jedoch` is glossed "however (formal)" and `allerdings` was left as it was (`c832e0f`, Decision 9 amended there).
- Cycles 2 to 10 and 11 to 14 matched the plan. The `damit` re-gloss (`37c6102`) is the separate commit Decision 9 announced.
- The `wo-compounds` explanation example and the `passive-modal-past` explanation example were changed before their commits (`f12ea47`, `e7a93a7`), because the echo check found copies of an item and of the `home-life` example `Das Dach muss repariert werden`.
- Cycle 15 as four flip commits (J `b6ce3a1`, K `993cea6`, M `f2bc8ec`, L `eb5ce82`) after the user wrote "Reviewed, no changes", then re-release `d1b18fc`. Totals: B1 468/468 words, 24 points, 120/120 items reviewed, released; 440 unit and 238 e2e tests pass. `DETERMINER_ITEMS` stayed 17.
- Choice items carry no bracket cue where the existing B1 choice items have none (47 of 66); Decision 5 said every gap. Affected: `wo-compounds-mit`, `-fuer`, `-person`, `two-part-connectors-weder`, `-entweder`, `passive-modal-past-hausaufgaben`, `-auto`.
