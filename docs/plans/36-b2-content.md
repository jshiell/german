# Plan 36: B2 content

Content for level B2: about 440 words in about 40 decks and 20 grammar points of 5 items, drafted by me, checked by a language review, reviewed by the user in batches, then released. Same shape as plans 21 to 24 and 33 to 35. Content only; no app code changes, one test widening. Implement on a new branch `36-b2-content` from main.

## Problem

- `content/` holds A1 (368 words, 15 points), A2 (441 words in 43 decks, 22 points, 129 items) and B1 (468 words in 42 decks, 24 points, 120 items), all reviewed and released (`content/levels.json:2`, `released: ["A1","A2","B1"]`). `npm run content-report` prints B2 as 0 words, 0 points, not released. `LEVELS` already lists B2 (`src/lib/levels.ts:1`).
- The user chose a B1-sized B2 in one plan, the standard 20-point grammar set and general B2 vocabulary themes (this conversation).
- B2 starts unreleased, so there is no un-release step: `validate.ts:40-42` checks only released levels, `build` drops unreviewed content, `serve` shows it. A learner who picks B2 sees an empty list until release; routes filter by the stored level (verified for A2 in plan 21, for B1 in plan 33). No code changes.
- What pins the real tree: `seed.test.ts` loops over `LEVELS` for the order-coverage test (`:17`), explanation length (`:28`) and the gap-first capital rule (`:37`). The typed-cue guard (`:55`, which compares each accepted answer exactly with the first comma-separated part of the cue) and the strong-verbs gloss test (`:73`) are B1 only. The determiner guard `DETERMINER_ITEMS` pins B2 at 0 (`:97-102`): every B2 item whose `accepted` answer, lowercased, is in `DETERMINERS` (`:82-89`) needs `noun` unless exempt, and bumps the B2 count in the same commit. `report.test.ts:69` and `cli.test.ts:23` use fixtures or only print a line per level, so B2 content does not touch them. e2e builds from `e2e/content` (A1 only), so it is unaffected.
- Lessons from plans 34 and 35 that this plan builds in, because the B1 review found them after the fact: explanations and items must not copy each other or another point's examples; a typed cue must not contain its answer (the guard compares only the first comma part, so decision 7 sets a wider check); glosses clash across words of one deck (`einfach`); `damit` needed a re-gloss when two words overlapped. These checks run before each commit, not in a later review.
- Plan 33 left out of B1: `ohne/statt ... zu`, adjectives as nouns, and Konjunktiv I and Partizip attributes (plan 33 decision 13). B1 `relative-dative` already teaches and drills the dative relative after a preposition (`mit denen`, `mit der`), so B2 does not repeat it (decision 2, H). They are in the B2 set. Plan 35 put `passive-modal-past` and `two-part-connectors` at B1, so B2 passive is Perfekt, Zustand and substitutes only.
- Known, out of scope: the daily new-item allowance is shared across levels (`scheduling/queue.ts:21-35`).
- Unverified: the German and English in my drafts is mine, checked by the language review and the user. The B2 grammar set is my list, not a CEFR syllabus check. I assume no B2 id has shipped.

## Decisions

1. **Scope** (user's answer): one plan, about 40 decks (~440 words, 11 each) and 20 points of 5 items (100 items). Totals are reported at the end, not asserted.
2. **Grammar set** (user's answer: standard B2 set), in cycle order:
   - F: `konjunktiv2-past` (hätte/wäre + Partizip II, past unreal; excludes the modal double infinitive), `konjunktiv1-indirect` (indirect speech, er sei/habe/gehe, with the Konjunktiv II substitute), `passive-perfekt` (ist/sind ... worden for the Perfekt, war ... worden for the Plusquamperfekt, contrasted with B1 `passive-present` and `passive-modal-past`'s wurde + participle), `zustandspassiv` (sein + Partizip II, result), `passive-substitutes` (sich lassen + infinitive, -bar, sein + zu; owns `sich lassen`).
   - G: `concessive-connectors` (obgleich, wenngleich, zwar ... aber), `sodass-indem-falls` (result sodass, means indem, condition falls and sofern; the explanation keeps the three senses apart; sodass, indem, falls and innerhalb are B1 `linking` cards, so their examples enter the echo check), `genitive-prepositions-b2` (aufgrund, infolge, dank, angesichts, innerhalb; typed cues must accept every fitting synonym or disambiguate; the `aufgrund` item is a choice item because `auf Grund` is a valid variant; no article gap after `dank`, which also takes the dative), `ohne-statt-zu` (ohne zu, (an)statt zu, ohne dass), `nominalisation` (verb to noun phrase: wegen der Verspätung for weil er sich verspätet).
   - H: `relative-with-preposition` (accusative and two-way prepositions: für den, über die, an das; `wo(r)` + preposition: worüber, womit; genitive dessen/deren; not the dative after a preposition, which is B1 `relative-dative`), `relative-was-wo` (alles, was; nichts, was; das, was; wo for places; wo for time only taught as colloquial, never the sole answer and never a marked-wrong distractor), `partizip-attributes` (der laufende Motor, das gekaufte Buch), `adjectives-as-nouns` (der Angestellte, etwas Neues), `double-infinitive` (main clauses in items: er hat gehen können, wir hätten kommen sollen; the explanation also gives the subordinate order with the auxiliary first, weil er hat kommen können, and one choice item tests it; owns `hätte kommen sollen`).
   - I: `modal-verbs-subjective` (müsste/dürfte/soll/will for presumption and report), `futur-ii` (wird gegangen sein), `lassen-causative` (lassen + infinitive for having something done: ich lasse das Auto reparieren; excludes `sich lassen`, which `passive-substitutes` owns; `hat reparieren lassen` belongs to `double-infinitive`'s explanation only), `verbs-with-prepositions-b2` (beruhen auf, verzichten auf, abhängen von; a different set from B1 `verbs-with-prepositions`), `nouns-with-prepositions` (die Angst vor, das Interesse an, die Lust auf).
   - Each explanation names the B1 or A2 point it builds on (`konjunktiv2-unreal`, `passive-present`, `passive-modal-past`, `relative-nominative` to `-dative`, `genitive-prepositions`, `verbs-with-prepositions`, `infinitive-zu`, `da-compounds`) and does not re-drill it.
3. **Decks** (user's answer: general B2 themes). Single-word topics in the A1 to B1 manner, 11 words each, core themes first so the home study link starts with them. Cycle 0 drafts the full lists. Names and batches (filenames are per level, so they do not clash, but many themes overlap existing decks in role, and cycle 0 resolves that before any list is final):
   - A: `politics`, `law`, `finance`, `business`, `careers`, `research`, `social-issues`, `migration`
   - B: `press`, `technology-b2`, `medicine`, `psychology`, `lifestyle`, `energy`, `agriculture`, `ecology`
   - C: `culture`, `literature`, `history`, `ethics`, `tourism`, `urban-planning`, `infrastructure`, `sport`
   - D: `abstract-nouns`, `development`, `cause-effect`, `comparison`, `time-sequence`, `attitudes`, `behaviour`, `communication`
   - E: `verbs-prepositions-b2`, `nouns-prepositions`, `verbs-formal`, `verbs-prefix`, `adjectives-formal`, `adjectives-participles`, `connectors-adverbs`, `fixed-phrases` (verb + noun, the lemma is the full phrase with its article, such as `eine Entscheidung treffen`; decision 9)
   - Overlap cycle 0 must resolve (words already at A1 to B1 are dropped, so these decks need B2-only vocabulary): `social-issues` and B1 `society`; `finance`, `business` and B1 `economy`, A2 `money`; `research` and `science`; `press` and `media`; `medicine` and B1 `health`, A2 `doctor`; `energy`, `ecology` and `environment`; `abstract-nouns` and B1 `abstract`; `connectors-adverbs` and B1 `linking`, `adverbs`, A2 `connectors`; `adjectives-participles` and B1 `participles`; `sport` and A2 `sports`; `culture` and `communication` (A2 decks of the same name); `attitudes` and `emotions`.
   - A deck that cannot reach 11 new words is merged into a neighbour or dropped, so the total can fall below 40 decks; it is not padded with words from other levels. Cycle 0 may rename or resize a deck.
4. **Release flow, same as A2 and B1:** B2 is not released while drafting. Drafts are `reviewed: false`. The language review (decision 11) fixes land first. The user reviews in batches; I flip `reviewed` only on the user's message, one flip commit per batch. B2 is released in the last commit. A rejected deck or point is removed together with its `order.B2` entry in one commit.
5. **Order:** each deck or point commit appends its id to `order.B2.decks` or `order.B2.points` in `content/levels.json` (the first creates `order.B2`), in the same commit as the file. `seed.test.ts:17` enforces it.
6. **Determiner guard and `noun`**, as plan 33 decision 6:
   - Every item whose `accepted` answer is in `DETERMINERS` carries `noun`, and the commit bumps `DETERMINER_ITEMS` B2 by that number. The commit body states the expected count; `npm test` runs before the commit.
   - A relative pronoun item (`der die das dem den`) carries `noun` = the antecedent, as a whole word of the sentence and only where the antecedent appears uninflected in it (otherwise the gender note would be false). `deren`/`dessen` are not in `DETERMINERS` and carry no `noun` unless the antecedent is clear. A preposition + pronoun answer (`mit dem`) is not in `DETERMINERS` and is not counted.
   - A genitive article gap uses a feminine or plural noun only (no `-s` ending); a masculine or neuter genitive is a choice item with whole-phrase options.
   - An id goes into `EXEMPT_FROM_NOUN` only for a stated reason (the usual error is not gender), recorded in Deviations.
7. **Item style:**
   - Every typed gap has a bracket cue: English (a gloss, a pair, "the missing word", "preposition") or, for a verb-form gap, the German infinitive as in B1 (`(sein)`, `(werden)`). No accepted answer may equal a comma part or a whole word of the cue (case-sensitive, NFC): a stricter check than the seed guard, run by the scratchpad script. A typed gap whose answer is the cue verb itself (`sein`, `haben`, `werden`) is a choice item instead.
   - A choice item may omit the cue where the sentence is clear (as 47 of 66 B1 choice items do, `35-b1-gaps.md` Deviations); one that needs a sense cue has it.
   - Whole-word gaps only; at least two typed and two choice items per point; a distractor is never correct for the sentence and cue; a gap may start the sentence only when every option is capitalised (seed test); no `Sie`/`sie` gap subject; item ids `<point>-<tag>`; typed items accept every correct variant (`umso`/`desto`-style).
   - A script checks that no item sentence or answer, and no explanation example, repeats another item, another point's explanation example or a word example of any level (containment both ways; including the B1 `linking` and `verbs-prepositions` cards and the B1 explanations of `genitive-prepositions`, `passive-present` and `relative-dative`). Run before every commit.
   - Per-point patterns:
     - `konjunktiv1-indirect`: typed items gap the Konjunktiv I form (cue the infinitive; `sei`, `habe`, `komme` are choice items because they equal the cue); choice distractors are wrong forms (`seien` for `sei`, `hat sei`), never Konjunktiv II or the indicative, which are acceptable in indirect speech. Where Konjunktiv I equals the indicative (`sie gehen`), the item tests the Konjunktiv II substitute (`gingen`, `würden gehen`).
     - `konjunktiv2-past`: gap `hätte`/`wäre` (choice) or the participle (typed); every item carries a past time marker; `würde` is a distractor only where the cue rules it out.
     - `passive-perfekt`, `zustandspassiv`: gap `worden` (choice against `geworden`), `ist`/`war`, or the participle; no agent (`von`) items; the Zustand items choose between Vorgang and Zustand with a sense cue.
     - `concessive-connectors`, `sodass-indem-falls`, `ohne-statt-zu`: conjunction gaps are choice items; typed items gap the verb or `zu`; no item tests word order alone.
     - `relative-with-preposition`: typed items give the preposition and gap the pronoun (`für ___`, answer `den`; the answer is in `DETERMINERS`, so it needs `noun` and the count bump) or the `wo(r)-` form; choice items use whole-phrase options; the cue names the noun referred to.
     - `partizip-attributes`, `adjectives-as-nouns`: gap the whole inflected word, never a bare ending.
     - `double-infinitive`: main-clause items gap the verb group as one typed answer (`gehen können`, cued with both infinitives) or choose among forms; one choice item on the subordinate order; no other item tests only word order.
     - `modal-verbs-subjective`: distractors differ in sense class (`soll` = others report, `will` = the subject claims, `muss` = presumption), not in degree; where a degree matters the cue states it.
     - `futur-ii`, `lassen-causative`: gap `werden`/`sein` (choice) or the infinitive or participle (typed); one answer per item.
     - `verbs-with-prepositions-b2`, `nouns-with-prepositions`: at least two typed items with a `(preposition)` cue, as B1 `verbs-with-prepositions-denken`, and the rest choice; the case of the following noun is not tested; avoid `Auf was`/`Für was` style distractors.
8. **Gloss, overlap and homograph rules** as plans 21, 33 and 35: a scratchpad script (`clash`) checks every B2 lemma, id, gloss (split on " / ") and `alternatives` (bare form) case-insensitively against all A1, A2 and B1 content and across B2 decks before each deck commit. An existing word is dropped, never re-added; homographs get one owning deck and distinct ids; glosses are unique within a deck. It also checks every B2 point and item id against all word ids at every level (a point `lassen` would collide with the verb). The script lives in the scratchpad, not the repo.
9. **Multi-word lemmas:** only `fixed-phrases` and `verbs-prepositions-b2` use them (lemma `verzichten auf`, id `verzichten-auf`; B1 `verbs-prepositions` does the same). A noun with a fixed preposition in `nouns-prepositions` uses the noun lemma with its article and puts the preposition in the example, not the lemma, so the typed answer is the noun alone. A `fixed-phrases` lemma is the full phrase with its article (`eine Entscheidung treffen`), the typed answer is the phrase, and a bare alternative (`Entscheidung treffen`) is accepted. `alternatives` are listed in cycle 0.
10. **Examples:** a verb's example shows the changed form for stem-changing verbs and the Perfekt for irregular verbs where that is the point; nouns carry article and `plural` where one exists; plural-only nouns are `pos: "other"` with their article. Examples use B2-level grammar naturally but never copy an item or explanation example.
11. **Language review before the user's review** (new in this plan; accept or drop at approval): a general-purpose agent on `model: "opus"` with web search (for Duden checks) reads every B2 word and point and writes `docs/b2-review.md` (errors, translations, glosses, explanations, distractors). It also runs as a calibration pass on batch A (after cycle 2) and on batch F (after cycle 7), so a systematic drafting error is caught before it spreads. I check each suggestion against the house rules (echo, gloss clash, cue and distractor rules) before applying it, because the B1 review fixes reintroduced echoes and clashes. A drafter and reviewer of the same model family make correlated errors, so this does not replace your review. I fix what it finds in commits recorded in Deviations. Plans 33 and 34 show that this review found about 35 errors in B1 after the user had read it; running it first spends the user's time on content that is already clean. The user may skip it.
12. **Review batches:** deck batches A to E, point batches F to I (decision 2). Each: the user reads it in dev (restart after adding files), sends corrections, I commit "Fix batch X after review" (skipped if none), then "Mark batch X reviewed" on the user's message.
13. **Guard commands for every content cycle:** `npm run format`, `lint`, `check`, `test`, `validate-content`; `npm run verify` after the first deck, the last commit and each flip.
14. **Out of scope:** UI, new exercise types, word-order items, C1 grammar, any change to A1, A2 or B1 (a B1 gap found on the way goes into a note for a later plan), the shared new-card allowance.

## Cycles (one commit each, suite green at every commit)

0. **Word lists (a plan-edit commit, then a second `/review-plan` and your approval).** Add a `## Word lists` section: lemma, id and gloss for every deck, deck sizes, the batch split, homograph allocation, the multi-word lemma conventions (decision 9) and `alternatives`. The `clash` script runs over A1, A2, B1 and the lists: 0 clashes before approval. Deviations go in Deviations.
1. **Widen the typed-cue guard to B2 (guard).** In `seed.test.ts:55`, loop the cue-echo test over `['B1','B2']` with `it.each`. It passes at once (no B2 typed items yet), so it is a guard, not red; it then covers every later cycle. Files: `src/lib/content/seed.test.ts`.
2. **Batch A decks, one commit each; calibration pass (decision 11) after the batch.** `content/b2/words/<topic>.json`, `"reviewed": false`, plus the `order.B2.decks` entry (the first commit creates `order.B2`). Run `npm run verify` after the first. Failing check: `seed.test.ts:17` is red for B2 until the entry is in the same commit, so file and entry go together.
3. **Batch B decks.**
4. **Batch C decks.**
5. **Batch D decks.**
6. **Batch E decks.**
7. **Batch F points, one commit each:** `content/b2/grammar/<point>.json` (explanation, 5 items, paragraphs at most 300 characters, `reviewed: false`) plus the `order.B2.points` entry; `noun` and the `DETERMINER_ITEMS` B2 bump per decision 6, with the expected count in the commit body. The echo script runs first. Order: konjunktiv2-past, konjunktiv1-indirect, passive-perfekt, zustandspassiv, passive-substitutes. Calibration pass (decision 11) after this batch.
8. **Batch G points.** Order: concessive-connectors, sodass-indem-falls, genitive-prepositions-b2, ohne-statt-zu, nominalisation.
9. **Batch H points.** Order: relative-with-preposition, relative-was-wo, partizip-attributes, adjectives-as-nouns, double-infinitive.
10. **Batch I points.** Order: modal-verbs-subjective, futur-ii, lassen-causative, verbs-with-prepositions-b2, nouns-with-prepositions. Run `npm run verify` after the last.
11. **Language review (decision 11), full pass after batch I.** `docs/b2-review.md` from the Opus agent; one commit adds it; then one fix commit per theme (words, then each point), each recorded in Deviations. Skipped if you drop decision 11.
12. **User review, batches A to I** (decision 12). One flip commit per batch on your message; "Fix batch X after review" when you send corrections.
13. **Release B2 and final check (guard).** `levels.json`: `released` to `["A1","A2","B1","B2"]`, `order` kept. `npm run verify` exits 0; `npm run content-report` shows B2 all reviewed with its points and released; `npm run build` on the real `content/` is served (`npx sirv build --single 200.html`) for your smoke test of a B2 deck, a study session and a point. Record totals under "Final results" in Deviations.

## Word lists

Generated by the scratchpad `clash36` script and checked against all A1, A2 and B1 words: 0 lemma, id or gloss clashes, 0 duplicates within B2. Ids are the lemma without article, lower-cased, umlauts and ß written out. Each deck has 11 words, except `culture` with 10 (see the total below). Fixed-phrase ids keep the indefinite article (`eine-entscheidung-treffen`). Alternatives are listed in brackets; fixed phrases have no article field, so `eine`/`einen` prefixes are allowed. Adjectival nouns (`Abgeordnete`, `Vorgesetzte`) take no feminine alternative, since the bare form equals the lemma. Homographs: `Erbe` is das Erbe (heritage), `Reich` is das Reich (empire), `Boden` is soil, `Gericht` is court (the dish is not taught), `Meister` is champion; the owner is the one deck listed here and the other sense is not taught. `nouns-prepositions` pins only the noun when typed; the preposition lives in the examples (the point `nouns-with-prepositions` tests it). The reviewer flagged `Bereitschaft` and `Fähigkeit` (zu + infinitive) as weak for that deck; kept, with examples using the infinitive. Known overlaps accepted: `behandeln` (B1 `Behandlung`), `überzeugt` (B1 `überzeugen`), `Entwicklung`/`Verbesserung` (B1 verbs). Plurals of n-declension nouns (`Lieferant`, `Migrant`, `Zeitzeuge`), `Zins` (`Zinsen`) and adjectival plurals are pinned in the deck commits. A lemma that already exists at A1–B1 is excluded, so the deck themes lean on the new, more formal vocabulary; the overlap rule of decision 3 is resolved by this exclusion. Plurals, articles, alternatives and examples are written in the deck commits and checked by the language review. A noun with a feminine `-in` counterpart (`Wählerin`) carries it as an alternative, as in A2/B1; multi-word lemmas follow decision 9.

### politics (11)

- das Parlament (`parlament`) — parliament
- der Abgeordnete (`abgeordnete`) — member of parliament
- der Wähler (`waehler`) — voter [alt: die Wählerin]
- die Opposition (`opposition`) — opposition
- der Minister (`minister`) — minister [alt: die Ministerin]
- die Verfassung (`verfassung`) — constitution
- die Demokratie (`demokratie`) — democracy
- das Bündnis (`buendnis`) — alliance
- der Beschluss (`beschluss`) — resolution
- die Abstimmung (`abstimmung`) — vote
- die Amtszeit (`amtszeit`) — term of office

### law (11)

- das Gericht (`gericht`) — court (of law)
- der Richter (`richter`) — judge [alt: die Richterin]
- der Anwalt (`anwalt`) — lawyer [alt: die Anwältin]
- der Zeuge (`zeuge`) — witness [alt: die Zeugin]
- das Urteil (`urteil`) — verdict
- das Verbrechen (`verbrechen`) — crime
- der Täter (`taeter`) — offender [alt: die Täterin]
- das Opfer (`opfer`) — victim
- die Klage (`klage`) — lawsuit
- verurteilen (`verurteilen`) — to convict
- beweisen (`beweisen`) — to prove

### finance (11)

- die Hypothek (`hypothek`) — mortgage
- der Zins (`zins`) — interest (on money)
- die Börse (`boerse`) — stock exchange
- die Aktie (`aktie`) — share (stock)
- die Rente (`rente`) — pension
- die Inflation (`inflation`) — inflation
- der Haushalt (`haushalt`) — budget (public)
- die Investition (`investition`) — investment
- investieren (`investieren`) — to invest
- finanzieren (`finanzieren`) — to finance
- das Defizit (`defizit`) — deficit

### business (11)

- der Konzern (`konzern`) — corporation
- der Verlust (`verlust`) — loss
- der Umsatz (`umsatz`) — turnover
- die Branche (`branche`) — sector
- das Angebot (`angebot`) — offer
- die Produktion (`produktion`) — production
- der Lieferant (`lieferant`) — supplier [alt: die Lieferantin]
- die Filiale (`filiale`) — branch
- herstellen (`herstellen`) — to manufacture
- verhandeln (`verhandeln`) — to negotiate
- die Bilanz (`bilanz`) — balance sheet

### careers (11)

- das Vorstellungsgespräch (`vorstellungsgespraech`) — job interview
- die Beförderung (`befoerderung`) — promotion
- der Vorgesetzte (`vorgesetzte`) — superior
- die Fortbildung (`fortbildung`) — further training [alt: die Weiterbildung]
- der Betrieb (`betrieb`) — firm
- die Karriere (`karriere`) — career
- einstellen (`einstellen`) — to hire
- entlassen (`entlassen`) — to dismiss
- der Aufstieg (`aufstieg`) — advancement
- die Berufserfahrung (`berufserfahrung`) — work experience
- das Arbeitsverhältnis (`arbeitsverhaeltnis`) — employment relationship

### research (11)

- die Studie (`studie`) — study (research)
- die Theorie (`theorie`) — theory
- die Erkenntnis (`erkenntnis`) — insight
- die Annahme (`annahme`) — assumption
- die Methode (`methode`) — method
- der Wissenschaftler (`wissenschaftler`) — scientist [alt: die Wissenschaftlerin]
- die Umfrage (`umfrage`) — survey
- die Statistik (`statistik`) — statistics
- erforschen (`erforschen`) — to research
- nachweisen (`nachweisen`) — to demonstrate
- schlussfolgern (`schlussfolgern`) — to conclude

### social-issues (11)

- die Armut (`armut`) — poverty
- die Gleichberechtigung (`gleichberechtigung`) — equal rights
- die Gerechtigkeit (`gerechtigkeit`) — justice
- das Vorurteil (`vorurteil`) — prejudice
- die Diskriminierung (`diskriminierung`) — discrimination
- der Konflikt (`konflikt`) — conflict
- die Gewalt (`gewalt`) — violence
- die Kluft (`kluft`) — divide (gap)
- die Generation (`generation`) — generation
- der Wohlstand (`wohlstand`) — prosperity
- benachteiligen (`benachteiligen`) — to disadvantage

### migration (11)

- die Einwanderung (`einwanderung`) — immigration
- der Flüchtling (`fluechtling`) — refugee
- das Asyl (`asyl`) — asylum
- die Heimat (`heimat`) — home country
- die Integration (`integration`) — integration
- der Ausländer (`auslaender`) — foreigner [alt: die Ausländerin]
- die Staatsbürgerschaft (`staatsbuergerschaft`) — citizenship
- die Aufenthaltserlaubnis (`aufenthaltserlaubnis`) — residence permit
- der Migrant (`migrant`) — migrant [alt: die Migrantin]
- die Herkunft (`herkunft`) — origin
- die Einbürgerung (`einbuergerung`) — naturalisation

### press (11)

- die Meldung (`meldung`) — news item
- der Kommentar (`kommentar`) — commentary
- die Zensur (`zensur`) — censorship
- die Berichterstattung (`berichterstattung`) — coverage
- die Quelle (`quelle`) — source
- die Öffentlichkeit (`oeffentlichkeit`) — public
- die Presse (`presse`) — press
- die Auflage (`auflage`) — circulation
- berichten (`berichten`) — to report
- veröffentlichen (`veroeffentlichen`) — to publish
- recherchieren (`recherchieren`) — to research (a story)

### technology-b2 (11)

- die Entwicklung (`entwicklung`) — development
- die Schnittstelle (`schnittstelle`) — interface
- der Datenschutz (`datenschutz`) — data protection
- die Datenbank (`datenbank`) — database
- der Algorithmus (`algorithmus`) — algorithm
- der Roboter (`roboter`) — robot
- die Automatisierung (`automatisierung`) — automation
- die Verschlüsselung (`verschluesselung`) — encryption
- programmieren (`programmieren`) — to program
- die Digitalisierung (`digitalisierung`) — digitalisation
- die Anwendung (`anwendung`) — application (software)

### medicine (11)

- die Diagnose (`diagnose`) — diagnosis
- die Therapie (`therapie`) — therapy
- das Symptom (`symptom`) — symptom
- die Nebenwirkung (`nebenwirkung`) — side effect
- die Heilung (`heilung`) — cure
- die Vorsorge (`vorsorge`) — prevention
- behandeln (`behandeln`) — to treat
- heilen (`heilen`) — to heal
- verschreiben (`verschreiben`) — to prescribe
- der Eingriff (`eingriff`) — procedure
- die Genesung (`genesung`) — recovery

### psychology (11)

- die Psyche (`psyche`) — psyche
- das Gedächtnis (`gedaechtnis`) — memory (faculty)
- das Bewusstsein (`bewusstsein`) — consciousness
- das Selbstbewusstsein (`selbstbewusstsein`) — self-confidence
- die Erinnerung (`erinnerung`) — recollection
- die Motivation (`motivation`) — motivation
- das Bedürfnis (`beduerfnis`) — need
- verdrängen (`verdraengen`) — to repress
- beeinflussen (`beeinflussen`) — to influence
- die Persönlichkeit (`persoenlichkeit`) — personality
- das Unterbewusstsein (`unterbewusstsein`) — subconscious

### lifestyle (11)

- das Gleichgewicht (`gleichgewicht`) — balance
- der Ausgleich (`ausgleich`) — counterbalance
- die Fitness (`fitness`) — fitness
- die Entspannung (`entspannung`) — relaxation
- der Verzicht (`verzicht`) — renunciation
- der Genuss (`genuss`) — pleasure
- die Achtsamkeit (`achtsamkeit`) — mindfulness
- die Sucht (`sucht`) — addiction
- der Lebensstil (`lebensstil`) — lifestyle
- sich entspannen (`sich-entspannen`) — to relax
- sich ernähren (`sich-ernaehren`) — to feed oneself / to eat (healthily)

### energy (11)

- das Kraftwerk (`kraftwerk`) — power plant
- die Windkraft (`windkraft`) — wind power
- die Solaranlage (`solaranlage`) — solar installation
- die Atomkraft (`atomkraft`) — nuclear power
- der Brennstoff (`brennstoff`) — fuel
- der Verbrauch (`verbrauch`) — consumption
- die Kohle (`kohle`) — coal
- das Erdöl (`erdoel`) — crude oil
- die Wasserkraft (`wasserkraft`) — hydropower
- einsparen (`einsparen`) — to save (cut consumption)
- der Ausstoß (`ausstoss`) — emissions

### agriculture (11)

- die Landwirtschaft (`landwirtschaft`) — agriculture
- der Landwirt (`landwirt`) — farmer [alt: die Landwirtin]
- die Ernte (`ernte`) — harvest
- der Boden (`boden`) — soil
- der Dünger (`duenger`) — fertiliser
- das Getreide (`getreide`) — grain
- die Viehzucht (`viehzucht`) — livestock farming
- der Bauernhof (`bauernhof`) — farm
- die Dürre (`duerre`) — drought
- das Pestizid (`pestizid`) — pesticide
- die Bio-Landwirtschaft (`bio-landwirtschaft`) — organic farming

### ecology (11)

- das Ökosystem (`oekosystem`) — ecosystem
- die Artenvielfalt (`artenvielfalt`) — biodiversity
- der Klimawandel (`klimawandel`) — climate change
- das Treibhausgas (`treibhausgas`) — greenhouse gas
- das Aussterben (`aussterben`) — extinction
- der Lebensraum (`lebensraum`) — habitat
- der Naturschutz (`naturschutz`) — nature conservation
- die Abholzung (`abholzung`) — deforestation
- die Nachhaltigkeit (`nachhaltigkeit`) — sustainability
- das Recycling (`recycling`) — recycling
- verschmutzen (`verschmutzen`) — to pollute

### culture (10)

- das Erbe (`erbe`) — heritage
- die Aufführung (`auffuehrung`) — performance
- das Festival (`festival`) — festival
- die Kultur (`kultur`) — culture
- aufführen (`auffuehren`) — to perform
- ausstellen (`ausstellen`) — to exhibit
- der Brauch (`brauch`) — custom
- die Skulptur (`skulptur`) — sculpture
- die Kulisse (`kulisse`) — backdrop
- das Ensemble (`ensemble`) — ensemble

### literature (11)

- die Handlung (`handlung`) — plot
- die Figur (`figur`) — character
- der Erzähler (`erzaehler`) — narrator [alt: die Erzählerin]
- das Kapitel (`kapitel`) — chapter
- das Märchen (`maerchen`) — fairy tale
- das Zitat (`zitat`) — quotation
- die Übersetzung (`uebersetzung`) — translation
- verfassen (`verfassen`) — to write (formal)
- übersetzen (`uebersetzen`) — to translate
- zitieren (`zitieren`) — to quote
- die Lektüre (`lektuere`) — reading matter

### history (11)

- die Revolution (`revolution`) — revolution
- das Reich (`reich`) — empire
- der König (`koenig`) — king [alt: die Königin]
- die Epoche (`epoche`) — epoch
- die Besatzung (`besatzung`) — occupation
- der Zeitzeuge (`zeitzeuge`) — eyewitness of the time [alt: die Zeitzeugin]
- das Mittelalter (`mittelalter`) — Middle Ages
- erobern (`erobern`) — to conquer
- gründen (`gruenden`) — to found
- die Herrschaft (`herrschaft`) — rule
- der Aufstand (`aufstand`) — uprising

### ethics (11)

- die Ethik (`ethik`) — ethics
- die Moral (`moral`) — morals
- das Gewissen (`gewissen`) — conscience
- der Glaube (`glaube`) — belief
- die Religion (`religion`) — religion
- die Toleranz (`toleranz`) — tolerance
- der Wert (`wert`) — value
- die Würde (`wuerde`) — dignity
- die Pflicht (`pflicht`) — duty
- das Dilemma (`dilemma`) — dilemma
- das Mitgefühl (`mitgefuehl`) — compassion

### tourism (11)

- der Tourismus (`tourismus`) — tourism
- der Reiseveranstalter (`reiseveranstalter`) — tour operator
- das Fernweh (`fernweh`) — wanderlust
- die Hochsaison (`hochsaison`) — peak season
- der Aufenthalt (`aufenthalt`) — stay
- die Rundreise (`rundreise`) — tour (several stops)
- verreisen (`verreisen`) — to go away
- die Nebensaison (`nebensaison`) — off-season
- der Urlaubsort (`urlaubsort`) — holiday resort
- die Anreise (`anreise`) — journey there
- erkunden (`erkunden`) — to explore

### urban-planning (11)

- die Stadtplanung (`stadtplanung`) — urban planning
- die Wohnungsnot (`wohnungsnot`) — housing shortage
- der Neubau (`neubau`) — new building
- der Bebauungsplan (`bebauungsplan`) — zoning plan
- die Grünfläche (`gruenflaeche`) — green space
- sanieren (`sanieren`) — to refurbish
- abreißen (`abreissen`) — to demolish
- renovieren (`renovieren`) — to renovate
- der Wohnblock (`wohnblock`) — block of flats
- der Stadtrand (`stadtrand`) — city outskirts
- die Verdichtung (`verdichtung`) — densification

### infrastructure (11)

- die Infrastruktur (`infrastruktur`) — infrastructure
- das Verkehrsnetz (`verkehrsnetz`) — transport network
- die Baustelle (`baustelle`) — building site
- der Tunnel (`tunnel`) — tunnel
- der Güterverkehr (`gueterverkehr`) — freight transport
- die Leitung (`leitung`) — pipe / line (utility)
- das Stromnetz (`stromnetz`) — power grid
- ausbauen (`ausbauen`) — to expand
- erschließen (`erschliessen`) — to open up
- der Verkehrsknotenpunkt (`verkehrsknotenpunkt`) — transport hub
- die Anbindung (`anbindung`) — connection (transport)

### sport (11)

- der Sieg (`sieg`) — victory
- die Niederlage (`niederlage`) — defeat
- der Schiedsrichter (`schiedsrichter`) — referee [alt: die Schiedsrichterin]
- der Meister (`meister`) — champion [alt: die Meisterin]
- das Doping (`doping`) — doping
- der Ehrgeiz (`ehrgeiz`) — ambition
- die Meisterschaft (`meisterschaft`) — championship
- das Turnier (`turnier`) — tournament
- antreten (`antreten`) — to compete
- der Spitzensport (`spitzensport`) — elite sport
- der Rekord (`rekord`) — record

### abstract-nouns (11)

- die Voraussetzung (`voraussetzung`) — prerequisite
- die Bedeutung (`bedeutung`) — meaning
- der Gegensatz (`gegensatz`) — contrast
- die Tendenz (`tendenz`) — tendency
- die Ursache (`ursache`) — cause
- die Auswirkung (`auswirkung`) — effect
- der Anspruch (`anspruch`) — claim
- das Ausmaß (`ausmass`) — extent
- die Grundlage (`grundlage`) — basis
- der Umstand (`umstand`) — circumstance
- der Aspekt (`aspekt`) — aspect

### development (11)

- der Wandel (`wandel`) — change
- das Wachstum (`wachstum`) — growth
- der Rückgang (`rueckgang`) — decline
- der Anstieg (`anstieg`) — rise
- der Übergang (`uebergang`) — transition
- die Fortsetzung (`fortsetzung`) — continuation
- der Umbruch (`umbruch`) — upheaval
- die Verbesserung (`verbesserung`) — improvement
- die Verschlechterung (`verschlechterung`) — deterioration
- sich verändern (`sich-veraendern`) — to change
- die Stagnation (`stagnation`) — stagnation

### cause-effect (11)

- die Folge (`folge`) — consequence
- der Anlass (`anlass`) — occasion
- die Bedingung (`bedingung`) — condition
- das Risiko (`risiko`) — risk
- der Zweck (`zweck`) — purpose
- das Motiv (`motiv`) — motive
- verursachen (`verursachen`) — to cause
- auslösen (`ausloesen`) — to trigger
- bewirken (`bewirken`) — to bring about
- hervorrufen (`hervorrufen`) — to provoke
- sich ergeben (`sich-ergeben`) — to result

### comparison (11)

- der Vergleich (`vergleich`) — comparison
- das Verhältnis (`verhaeltnis`) — ratio
- der Anteil (`anteil`) — share
- das Maß (`mass`) — measure
- sich unterscheiden (`sich-unterscheiden`) — to differ
- überwiegen (`ueberwiegen`) — to predominate
- entsprechen (`entsprechen`) — to correspond to
- der Gegenpol (`gegenpol`) — opposite pole
- die Gemeinsamkeit (`gemeinsamkeit`) — commonality
- der Maßstab (`massstab`) — yardstick
- die Abweichung (`abweichung`) — deviation

### time-sequence (11)

- der Augenblick (`augenblick`) — moment
- der Zeitpunkt (`zeitpunkt`) — point in time
- die Reihenfolge (`reihenfolge`) — order (sequence)
- der Abschnitt (`abschnitt`) — section
- verschieben (`verschieben`) — to postpone
- vorverlegen (`vorverlegen`) — to bring forward
- andauern (`andauern`) — to last
- sich verzögern (`sich-verzoegern`) — to be delayed
- die Laufzeit (`laufzeit`) — duration (term)
- der Rhythmus (`rhythmus`) — rhythm
- vorangehen (`vorangehen`) — to precede

### attitudes (11)

- die Einstellung (`einstellung`) — attitude
- die Überzeugung (`ueberzeugung`) — conviction
- das Misstrauen (`misstrauen`) — distrust
- die Begeisterung (`begeisterung`) — enthusiasm
- die Enttäuschung (`enttaeuschung`) — disappointment
- der Zweifel (`zweifel`) — doubt
- die Zufriedenheit (`zufriedenheit`) — satisfaction
- der Neid (`neid`) — envy
- die Dankbarkeit (`dankbarkeit`) — gratitude
- die Gelassenheit (`gelassenheit`) — composure
- bedauern (`bedauern`) — to regret

### behaviour (11)

- das Benehmen (`benehmen`) — conduct
- die Rücksicht (`ruecksicht`) — consideration
- die Höflichkeit (`hoeflichkeit`) — politeness
- der Respekt (`respekt`) — respect
- die Ehrlichkeit (`ehrlichkeit`) — honesty
- die Zuverlässigkeit (`zuverlaessigkeit`) — reliability
- die Disziplin (`disziplin`) — discipline
- sich benehmen (`sich-benehmen`) — to behave oneself
- sich anpassen (`sich-anpassen`) — to adapt
- sich beherrschen (`sich-beherrschen`) — to control oneself
- nachgeben (`nachgeben`) — to give in

### communication (11)

- die Verständigung (`verstaendigung`) — communication
- das Missverständnis (`missverstaendnis`) — misunderstanding
- die Aussage (`aussage`) — statement
- der Einwand (`einwand`) — objection
- die Ansicht (`ansicht`) — view
- der Ausdruck (`ausdruck`) — expression
- die Auskunft (`auskunft`) — information
- das Gespräch (`gespraech`) — conversation
- erwähnen (`erwaehnen`) — to mention
- betonen (`betonen`) — to stress
- einwenden (`einwenden`) — to object

### verbs-prepositions-b2 (11)

- beruhen auf (`beruhen-auf`) — to be based on
- verzichten auf (`verzichten-auf`) — to do without
- abhängen von (`abhaengen-von`) — to depend on
- bestehen auf (`bestehen-auf`) — to insist on
- hinweisen auf (`hinweisen-auf`) — to point out
- sich beziehen auf (`sich-beziehen-auf`) — to refer to
- sich handeln um (`sich-handeln-um`) — to be about
- führen zu (`fuehren-zu`) — to lead to
- leiden unter (`leiden-unter`) — to suffer from
- sich ergeben aus (`sich-ergeben-aus`) — to result from
- zweifeln an (`zweifeln-an`) — to doubt

### nouns-prepositions (11)

- die Lust (`lust`) — desire (for)
- das Interesse (`interesse`) — interest (in)
- der Hinweis (`hinweis`) — hint (about)
- die Abhängigkeit (`abhaengigkeit`) — dependence (on)
- die Zustimmung (`zustimmung`) — approval (of)
- die Beteiligung (`beteiligung`) — participation (in)
- der Wunsch (`wunsch`) — wish (for)
- die Sehnsucht (`sehnsucht`) — longing (for)
- die Neigung (`neigung`) — inclination (towards)
- die Bereitschaft (`bereitschaft`) — willingness (to)
- die Fähigkeit (`faehigkeit`) — ability (to)

### verbs-formal (11)

- beantragen (`beantragen`) — to apply for
- genehmigen (`genehmigen`) — to approve
- gewähren (`gewaehren`) — to grant
- veranlassen (`veranlassen`) — to arrange
- erfordern (`erfordern`) — to require
- berücksichtigen (`beruecksichtigen`) — to take into account
- voraussetzen (`voraussetzen`) — to presuppose
- beanstanden (`beanstanden`) — to complain about
- erledigen (`erledigen`) — to deal with
- einreichen (`einreichen`) — to submit
- verlängern (`verlaengern`) — to extend

### verbs-prefix (11)

- anerkennen (`anerkennen`) — to recognise
- überprüfen (`ueberpruefen`) — to check
- durchsetzen (`durchsetzen`) — to enforce
- umsetzen (`umsetzen`) — to implement
- widerlegen (`widerlegen`) — to refute
- unterlassen (`unterlassen`) — to refrain from
- übernehmen (`uebernehmen`) — to take over
- vorsehen (`vorsehen`) — to provide for
- aufbauen (`aufbauen`) — to build up
- ableiten (`ableiten`) — to derive
- anstreben (`anstreben`) — to strive for

### adjectives-formal (11)

- erheblich (`erheblich`) — considerable
- unerlässlich (`unerlaesslich`) — indispensable
- bedenklich (`bedenklich`) — questionable
- umstritten (`umstritten`) — controversial
- vergleichbar (`vergleichbar`) — comparable
- ausreichend (`ausreichend`) — sufficient
- offensichtlich (`offensichtlich`) — obvious
- zulässig (`zulaessig`) — permissible
- vorläufig (`vorlaeufig`) — provisional
- grundsätzlich (`grundsaetzlich`) — fundamental / in principle
- angemessen (`angemessen`) — appropriate

### adjectives-participles (11)

- ausgebildet (`ausgebildet`) — trained
- begabt (`begabt`) — gifted
- entschlossen (`entschlossen`) — determined
- überzeugt (`ueberzeugt`) — convinced
- verpflichtet (`verpflichtet`) — obliged
- betroffen (`betroffen`) — affected
- angespannt (`angespannt`) — tense
- begrenzt (`begrenzt`) — limited
- verbreitet (`verbreitet`) — widespread
- gefragt (`gefragt`) — in demand
- bestürzt (`bestuerzt`) — dismayed

### connectors-adverbs (11)

- demnach (`demnach`) — accordingly
- folglich (`folglich`) — consequently
- dagegen (`dagegen`) — on the other hand
- ohnehin (`ohnehin`) — anyway
- somit (`somit`) — thus
- keineswegs (`keineswegs`) — in no way [alt: keinesfalls]
- ausgerechnet (`ausgerechnet`) — of all things
- beispielsweise (`beispielsweise`) — for example
- insbesondere (`insbesondere`) — in particular
- zudem (`zudem`) — moreover
- zunächst (`zunaechst`) — first of all

### fixed-phrases (11)

- eine Entscheidung treffen (`eine-entscheidung-treffen`) — to make a decision [alt: Entscheidung treffen]
- einen Beitrag leisten (`einen-beitrag-leisten`) — to make a contribution [alt: Beitrag leisten]
- zur Verfügung stehen (`zur-verfuegung-stehen`) — to be available
- in Erwägung ziehen (`in-erwaegung-ziehen`) — to consider
- eine Rolle spielen (`eine-rolle-spielen`) — to play a role
- in Kraft treten (`in-kraft-treten`) — to come into force
- zur Sprache bringen (`zur-sprache-bringen`) — to bring up
- Bescheid geben (`bescheid-geben`) — to let someone know [alt: Bescheid sagen]
- in Frage stellen (`in-frage-stellen`) — to question [alt: infrage stellen]
- Verantwortung übernehmen (`verantwortung-uebernehmen`) — to take responsibility
- einen Fehler begehen (`einen-fehler-begehen`) — to make a mistake [alt: einen Fehler machen / Fehler begehen]

Total: 439 words in 40 decks.

## Tests touched by user-visible text

- `src/lib/content/seed.test.ts`: the order, paragraph-length and gap-first-capital tests run on B2 as it grows; the cue-echo test is widened in cycle 1; `DETERMINER_ITEMS` B2 is bumped per point commit.
- No test pins B2 words, decks or points. `report.test.ts` and `cli.test.ts` use fixtures or print one line per level; e2e uses `e2e/content` (A1 only).

## Deviations

- Drafting: `culture` has 10 words, so the total is 439. Deck examples were written by Sonnet sub-agents; the points were drafted by me, `relative-with-preposition` was reworked, and the `aber` item changed from typed to choice. The echo script misses near-echoes. Extra fix commits after the language review: `bdf21f9`, `bc9d48c`, `f9cb7ea`, `c7954ca`, `0620ae8`. Plan 37 (`docs/plans/37-b2-review-fixes.md`) then resolved the second review.
- Four glosses differ from the Word lists as first committed: `oeffentlichkeit` ("the public", `f639c0a`), `besatzung` ("occupation (military)", `d43ec75`), `lust` and `hinweis` (`72e3987`). They disambiguate; no reason was given in the commit bodies.
- The language review (cycle 11) and its fixes went in bundled commits, not one fix commit per theme: `0620ae8` adds the review and fixes batches G to I together, and the calibration commits `bdf21f9` and `f9cb7ea` do the same.
- The `wo(r)-` relatives moved from `relative-with-preposition` (decision 2, batch H) to `relative-was-wo` in the `0620ae8` rework: the explanation covers `worüber` and the item uses `woran`. The choice options of `relative-with-preposition` are bare pronouns, not whole phrases (decision 7); the review's `worüber` item suggestion for that point was not applied.
- User review: batches A to I reviewed with no changes; one flip commit per batch ("Mark plan 36 batch X reviewed"), `3195c4b` to `57cbe66`.
- Final results: B2 released. `npm run content-report`: B2 439/439 words reviewed, 20 points, 100/100 items reviewed, released. Gate: lint, check (0 errors), `npm test`, `validate-content` and 238 e2e tests pass. `npm run build` on the real `content/` includes B2, and `sirv build --single 200.html` served `/flashcards/b2-politics` and `/grammar/konjunktiv2-past` with 200. The browser smoke test of a deck, a study session and a point is left to you.

