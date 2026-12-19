# Plan 33: B1 content

Content for level B1: about 400 words in about 36 decks and 20 grammar points of 5 items, drafted by me, reviewed by the user in batches, then released. Same shape as plans 21 to 24. Content only; no app code changes. Implement on a new branch `33-b1-content` from main.

## Problem

- `content/` holds A1 (368 words, 15 points, 76 items) and A2 (441 words in 43 decks, 22 points, 129 items), all reviewed and released (`content/levels.json` has `released: ["A1","A2"]`). `npm run content-report` prints B1 as 0 words, 0 points, not released.
- Plan 1 decision 19 sets about 300 words and 15 points per level as a guide, never a gate; A2 ended larger (plans 21 to 24). The user chose A2-sized B1 with the standard B1 grammar set. Plan 1 (line 38) lists passive as a B2 example; the user has put Passiv at B1, which overrides that example (Decision 13).
- B1 starts unreleased, so as in plan 21 there is no un-release step: `validate.ts:40-42` checks only released levels, `build` drops unreviewed content, `serve` shows it. A learner who picks B1 sees an empty list until release; routes filter by the stored level, so no code changes (as plan 21 verified for A2).
- What pins the real tree: `seed.test.ts` tests that already loop over `LEVELS` (order `:17`, explanation length `:28`, gap-first capital `:37`), and the determiner guard `DETERMINER_ITEMS` (`seed.test.ts:71-76`, B1 pinned at 0). The guard counts every item whose `accepted` answer, lowercased, is in `DETERMINERS` (`seed.test.ts:56-63`: articles, ein-/kein-, possessives, `zur`/`im`-style contractions). Such an item needs `noun` unless its id is in `EXEMPT_FROM_NOUN`, and the B1 count is bumped in the same commit. That includes the relative pronouns `der die das dem den` and the dative `ihr`. `cli.test.ts`, `report.test.ts`, `virtual-content.test.ts` and `validate-content` should stay green at every commit (not re-read by the reviewer; cycle 1 runs `npm run verify`). e2e builds `e2e/content`, so B1 content does not reach it.
- `genderNote` (`src/lib/grammar/gender-note.ts:13-17`) prints `<word> is <gender> (der <word>)`, and `noun.word` must be a whole word of the sentence (`schema.ts:101-105`). On an inflected noun (`des Mannes`, `den Kollegen`) the note would be false German. Decisions 6 and 7 keep `noun` off inflected forms.
- A1/A2 rules carry over: ids unique across words, points and items and never reused, ASCII; one `___` per sentence; distractors do not repeat; glosses unique within a deck (case-insensitive); a bracket cue on every gap; typed en-de cards accept only the lemma plus declared `alternatives`; a noun has an article and where natural a plural; `reviewed` on every word, point and item; every gap is a whole word (A2 `adjective-endings` gaps `kleinen`, not `en`).
- A2 points B1 must not repeat or echo: weil, dass, ob (`ob-clauses`: "Ob and indirect questions", already drills w-word indirect questions), wenn, deshalb-trotzdem, comparative, superlative, modals-past, polite-requests (already drills `Könnten`, `hätte`, `Würden`), adjective-endings (already covers the plural after an article), imperative, reflexive-verbs, dative-verbs, prepositions-direction, time-prepositions, perfekt-haben, perfekt-sein, participles-irregular, praeteritum-sein-haben, dative-articles, modal-muessen-duerfen, modal-wollen-sollen.
- Many B1 themes collide with A2 deck topics (technology, office, course, feelings, character, doctor, housing, traffic, connectors, adverbs, separable, adjectives, verbs-dative). Filenames are per level so they do not clash, but most words will already exist, so the lists are drafted against the whole tree.
- Known, out of scope: the daily new-item allowance is shared across levels (`scheduling/queue.ts:21-35`).
- Unverified: the German and English in my drafts is mine, checked only by the user's review. I assume no B1 id has shipped. Whether plan 21's overlap script survives as a file is unverified, so cycle 0 writes its own in the scratchpad (not committed). The grammar scope is my list, not a CEFR syllabus check.

## Decisions

1. **Scope:** about 36 decks (about 400 words) and 20 points of 5 items (100 items). Totals are reported at the end, not asserted. (User's answer: A2-sized, words and points.)
2. **Grammar set** (user's answer: standard B1 set; reviewer findings folded: Konjunktiv II merged to two points, `indirect-questions` replaced because A2 `ob-clauses` covers it, `praeteritum-verbs` fills the freed slot per the user's answer), in cycle order:
   - F: `konjunktiv2-unreal` (wäre, hätte, würde + infinitive in unreal wenn-clauses and wishes), `konjunktiv2-advice` (sollte, könnte, müsste for advice and possibility), `obwohl-clauses`, `damit-um-zu`, `als-wenn` (als for one past event, wenn for repeated or future).
   - G: `relative-nominative`, `relative-accusative`, `relative-dative`, `praeteritum-verbs` (regular and irregular), `futur-i`.
   - H: `genitive-articles`, `genitive-prepositions` (wegen, trotz, während), `n-declension`, `verbs-with-prepositions`, `da-compounds`.
   - I: `plusquamperfekt`, `passive-present`, `adjective-endings-no-article`, `nachdem-bevor`, `infinitive-zu`.
   - Each explanation names the A2 point it builds on (polite-requests, ob-clauses, deshalb-trotzdem, adjective-endings) and does not re-drill it.
3. **Decks:** single-word topics in the A2 manner, about 11 words each, core themes first so the home study link starts with them. Cycle 0 drafts the full lists into this plan (names, sizes, batch split A to E, glosses, homograph allocation) before any deck is written. The shape: work and education, media and technology, society and politics, environment, health and body (words A1/A2 lack), travel and transport, housing and city, emotions and opinions, abstract nouns, connectors and adverbs, separable and prefix verbs, verbs with prepositions, adjectives and participles.
4. **Release flow, same as A2** (user's answer): B1 is not released while drafting. Drafts are `reviewed: false`. The user reviews in batches; I flip `reviewed` only on the user's message, one flip commit per batch. B1 is released in the last commit. A rejected deck or point is removed together with its `order.B1` entry in one commit.
5. **Order:** each deck or point commit appends its id to `order.B1.decks` or `order.B1.points` in `content/levels.json` (the first creates `order.B1`), in the same commit as the file.
6. **Determiner guard and `noun`** (reviewer findings 1 and 2):
   - Every item whose `accepted` answer is in `DETERMINERS` carries `noun`, and the commit bumps `DETERMINER_ITEMS` B1 by the number of such items. Each point commit states its expected count in the commit message body and runs `npm test` before committing.
   - Relative-pronoun items carry `noun` = the antecedent (a whole word in the main clause, nominative), so the note reads `Mann is masculine (der Mann)`, which is right because the pronoun takes its gender from the antecedent. Watch a capitalised `Der` at sentence start and `ihr`.
   - A genitive article gap uses only a feminine or plural noun (no `-s` ending, so the note is correct). A masculine or neuter genitive is a choice item whose options are whole phrases (`des Mannes` / `dem Mann` / `den Mann`); a two-word answer is not in `DETERMINERS`, so it does not count.
   - `n-declension` gaps the whole inflected noun (`Ich frage den ___. (Kollege)` gives `Kollegen`), never the article.
   - An id may be added to `EXEMPT_FROM_NOUN` only for a stated reason (the usual error there is not gender) and recorded in Deviations.
7. **Item style** carries over from plans 17 and 21: bracket cue on every gap; whole-word gaps only (no mid-word ending gaps); at least two typed and two choice items per point; a distractor is never correct for the sentence and cue; a gap may start the sentence only when every accepted variant and distractor is capitalised (seed test); no `Sie`/`sie` gap subject; item ids `<point>-<tag>`. A script checks that no item sentence or answer repeats an A2 item (no-echo check, containment both ways). Per-point patterns:
   - `konjunktiv2-*`: cue the infinitive and the person; no `gern`+noun polite requests and no `Würden/Könnten Sie ...?` requests (A2 `polite-requests` has them).
   - `obwohl-clauses`: contrast with A2 `trotzdem` in the explanation and distractors; no item repeats a `deshalb-trotzdem` sentence.
   - `damit-um-zu`, `nachdem-bevor`, `als-wenn`: conjunction gaps are choice items; typed items gap the verb-final verb; no item tests word order.
   - `infinitive-zu`: excludes `um ... zu` (that is `damit-um-zu`); covers `zu` after verbs and adjectives, including separable verbs (`anzurufen`).
   - `relative-*`: the gap is the relative pronoun (choice; distractors are other cases and genders) or a verb in the clause; the cue names the noun it refers to.
   - `adjective-endings-no-article`: endings with no article only (A2 covers after an article, plural included).
   - `passive-present`: gap `werden` or the participle; no agent (`von`) items.
   - `futur-i`: gap `werden`; the infinitive is in the sentence; `würde` is a distractor only where the cue rules it out, so each item has one answer.
8. **Gloss, overlap and homograph rules** as plan 21 decisions 12 and 13, widened: a scratchpad script checks every B1 lemma, id, gloss and `alternatives` (bare form) case-insensitively against all A1 and A2 content and across B1 decks, before each deck commit; an existing word is dropped, never re-added; homographs get one owning deck and distinct ids.
9. **Verbs with prepositions:** fixed in cycle 0 (lemma form such as `warten auf`, its id, gloss and whether the typed answer includes the preposition), checked against A2 `sich-freuen` and similar. B1 synonyms that need `alternatives` are listed there too.
10. **Examples:** a verb's example shows the changed form for stem-changing verbs and the Perfekt for irregular verbs where that is the point; nouns carry article and `plural` where one exists; plural-only nouns are `pos: "other"` with their article.
11. **Review batches:** deck batches A to E (sized in cycle 0), point batches F to I (decision 2). Each: the user reads it in dev (restart after adding files), sends corrections, I commit "Fix batch X after review" (skipped if none), then "Mark batch X reviewed" on the user's message.
12. **Guard commands for every content cycle:** `npm run format`, `lint`, `check`, `test`, `validate-content`; `npm run verify` after the first deck, the last commit and each flip.
13. **Roadmap note:** plan 1's "B2 passive" example is overridden: Passiv Präsens is B1 here, so a later B2 plan covers only passive beyond the present (Perfekt, with modals). **Out of scope:** UI, new exercise types, word-order items, B2 grammar (Konjunktiv I, Partizipialsätze), any change to A1 or A2.

## Word lists

37 decks, 407 words (11 each). Lemmas are final; ids are the lemma lower-cased, with ae/oe/ue/ss for umlauts and ß and spaces as hyphens. The scratchpad script checks lemma, alternatives and id against all 809 A1 and A2 words and within B1: 0 clashes. Homographs swapped out: Kosten (A1 kosten) became Vermögen; Wissen (A1 wissen) became Kenntnisse. Second review (cycle 0) swaps: entscheiden and vorbereiten dropped from verbs (they are in reflexive); sich freuen auf dropped (A2 sich-freuen); A1/A2-level words replaced in separable-verbs, participles, body, media, adverbs and others; Verwandte and Bekannte replaced (adjectival nouns); Erlaubnis, Enttäuschung, Meinung, Hobbyraum, Land and Angebot dropped; four more A2 clashes (vorschlagen, Rabatt, überrascht, Verein) replaced.

Conventions, recorded as decisions:

- **Preposition:** a verb with a fixed preposition has it in the lemma (warten auf, id warten-auf) and a typed answer includes it. A2 instead keeps it in the gloss (sich interessieren, to be interested (in: für)); B1 differs on purpose, and only the verbs-prepositions deck uses it. A reflexive verb with a usual preposition (sich bewerben, sich beschweren) sits in reflexive without it; the rule is: the preposition is in the lemma only in the verbs-prepositions deck.
- **Reflexive:** sich stays in the lemma; a reflexive verb may not also appear plain in B1.
- **Person nouns** (Student, Journalist, Bürger, Nutzer, Mieter, Künstler, Schauspieler, Sänger, Autor, Fahrgast, Gastgeber, Arbeitgeber, Arbeitnehmer, Einwohner, Hausmeister, Partner): the masculine form is the lemma; a common feminine form goes in alternatives with its own article (die Studentin).
- **Alternatives named now:** selbstständig/selbständig, Webseite/Website, Soße/Sauce, Geschirrspüler/Spülmaschine, Kassenbon/Kassenzettel, Fitnessstudio/Fitness-Studio; others are added in the deck commit where natural.
- **Plural-only and plural lemmas** (Schulden, Nebenkosten, Kenntnisse, Nudel) use pos other and no article, per decision 10.
- **Glosses** are written in each deck commit and checked tree-wide for clashes, not listed here (see Deviations). Senses are pinned in the gloss for sich vorstellen, ziehen, halten, Vorstellung, damit, sicher, Steuer and Note. Clash-prone pairs are told apart in the gloss: Stelle (job, position) and Arbeitsplatz (workplace); Gesetz (a law) and Recht (the law, right); Wut (rage) and Ärger (annoyance); Bezirk (administrative district) and Stadtteil (part of town); Akku (rechargeable battery) and Batterie (battery); Hochwasser (high water) and Überschwemmung (flood); Gegend (area, region) and Gebiet (territory); während is one card (while, during).
- **Stem collisions:** one card per stem where the cards would clash: verletzt left out of participles; sich verletzen, Verletzung and the like are kept apart by gloss.
- **Overlap with grammar points** in linking (obwohl, damit, bevor, nachdem, trotz, wegen) is intended: the deck teaches the word, the point teaches the structure.
- **Deck order:** order.B1.decks puts the core themes first so the home study link starts with them: work, health, travel, public-transport, home-life, shopping, relationships, emotions; the rest follow. Each deck commit inserts its entry at that position.

### Batch A (7 decks)

- linking: obwohl, damit, während, bevor, nachdem, falls, sobald, solange, trotz, wegen, indem
- adverbs: eigentlich, besonders, ungefähr, allerdings, plötzlich, normalerweise, jedenfalls, tatsächlich, mindestens, hoffentlich, übrigens
- verbs-prepositions: warten auf, sich gewöhnen an, sich ärgern über, sich kümmern um, denken an, teilnehmen an, träumen von, hoffen auf, bestehen aus, sich verlieben in, achten auf
- verbs: vermeiden, versuchen, empfehlen, passieren, bedeuten, benutzen, erreichen, erlauben, verbieten, ändern, folgen
- strong-verbs: beginnen, beschreiben, vergleichen, verbinden, erfinden, ziehen, schließen, entstehen, anbieten, halten, steigen
- separable-verbs: abschließen, durchführen, festlegen, aufgeben, vorhaben, stattfinden, ausgeben, ausfüllen, zurückgeben, auspacken, nachdenken
- reflexive: sich vorbereiten, sich bewerben, sich verabreden, sich unterhalten, sich streiten, sich verletzen, sich verspäten, sich entscheiden, sich beschweren, sich vorstellen, sich erkälten
### Batch B (7 decks)

- work: Arbeitgeber, Arbeitnehmer, Stelle, Erfahrung, Praktikum, Kündigung, Zeugnis, Abteilung, Überstunde, Teilzeit, Arbeitsplatz
- education: Universität, Studium, Student, Abschluss, Ausbildung, Fach, Note, Stipendium, Vorlesung, Seminar, Referat
- media: Nachricht, Zeitschrift, Zuschauer, Sendung, Werbung, Artikel, Schlagzeile, Journalist, Interview, Kritik, Bericht
- internet: Webseite, App, Nutzer, Netzwerk, herunterladen, speichern, Suchmaschine, Anmeldung, Software, Akku, Verbindung
- society: Gesellschaft, Gesetz, Regierung, Wahl, Politik, Staat, Bürger, Recht, Freiheit, Demonstration, Verantwortung
- economy: Wirtschaft, Industrie, Steuer, Einkommen, Schulden, Versicherung, Vermögen, Gewinn, Nachfrage, Kredit, Arbeitslosigkeit
- environment: Umwelt, Klima, Energie, Verschmutzung, Abfall, Treibhauseffekt, Erde, Ressource, Pflanze, Katastrophe, Überschwemmung
### Batch C (8 decks)

- health: Gesundheit, Krankheit, Verletzung, Operation, Behandlung, Notfall, Krankenwagen, Ernährung, Vitamin, Übergewicht, Stress
- body: Gelenk, Lunge, Nerv, Haut, Knochen, Muskel, Gehirn, Blut, Organ, Wirbelsäule, Atmung
- travel: Reiseziel, Reisebüro, Zoll, Grenze, Visum, Ausland, Unterkunft, Jugendherberge, Mietwagen, Pauschalreise, Kreuzfahrt
- public-transport: Verkehrsmittel, Umleitung, Streik, Monatskarte, Fahrgast, Linie, Rolltreppe, Fahrkartenautomat, Kontrolle, Sperrung, Fußgängerzone
- home-life: Nebenkosten, Kaution, Mietvertrag, Hausmeister, Mieter, Umzug, Nachbarschaft, Renovierung, Heizung, Dach, Gegend
- city: Innenstadt, Vorort, Einwohner, Stadtplan, Denkmal, Hochhaus, Bürgersteig, Gebäude, Kreisverkehr, Bezirk, Stadtteil
- appliances: Staubsauger, Geschirrspüler, Mikrowelle, Steckdose, Kabel, Batterie, Glühbirne, Reparatur, Werkzeug, Hammer, Leiter
- shopping: Preisnachlass, Umtausch, Garantie, Kundendienst, Verpackung, Sonderangebot, Kassenbon, Ware, Einkaufszentrum, Schaufenster, Bestellung
### Batch D (9 decks)

- emotions: Gefühl, Sorge, Hoffnung, Erleichterung, Vertrauen, Mut, Stimmung, Wut, Ärger, Langeweile, Heimweh
- personality: selbstständig, geduldig, ungeduldig, neugierig, schüchtern, mutig, eifersüchtig, großzügig, sparsam, offen, vorsichtig
- relationships: Beziehung, Ehe, Scheidung, Familienmitglied, Partner, Streit, Freundschaft, Verlobung, Trennung, Einladung, Gastgeber
- opinions: Argument, Vorteil, Nachteil, Grund, Ergebnis, Unterschied, Ähnlichkeit, Vorschlag, Entscheidung, Einfluss, Möglichkeit
- abstract: Erfolg, Gefahr, Sicherheit, Wahrheit, Lüge, Ziel, Zufall, Mühe, Absicht, Geheimnis, Fortschritt
- quantity-time: Menge, Anzahl, Hälfte, Prozent, Durchschnitt, Zeitraum, Dauer, Mehrheit, Minderheit, Zukunft, Vergangenheit
- adjectives: wahrscheinlich, möglich, unmöglich, notwendig, nützlich, ähnlich, verschieden, bekannt, berühmt, bereit, sicher
- descriptive: breit, eng, tief, steil, weich, hart, scharf, trocken, frisch, rund, glatt
- participles: begeistert, enttäuscht, erschöpft, beliebt, gelungen, gespannt, entspannt, gestresst, erfahren, angestellt, gebildet
### Batch E (6 decks)

- leisure: Freizeit, Veranstaltung, Eintrittskarte, Mitglied, Wettbewerb, Ausrüstung, Fitnessstudio, Spaziergang, Radtour, Camping, Ehrenamt
- arts: Literatur, Künstler, Schauspieler, Bühne, Autor, Orchester, Oper, Publikum, Vorstellung, Kunstwerk, Sänger
- cooking: Zutat, Portion, Gewürz, Soße, Nudel, Zwiebel, Knoblauch, braten, backen, schneiden, würzen
- geography: Landschaft, Hauptstadt, Kontinent, Krieg, Frieden, Jahrhundert, Mauer, Gebiet, Küste, Gebirge, Bevölkerung
- science: Wissenschaft, Forschung, Experiment, Erfindung, Technik, Maschine, Strom, Weltraum, Entdeckung, Kenntnisse, Beweis
- weather: Temperatur, Hitze, Kälte, Nebel, Sturm, Blitz, Donner, Frost, Glatteis, Hochwasser, Vorhersage

## Cycles (one commit each, suite green at every commit)

Files are under `content/` unless noted. Content cycles are guards, not red tests: the validator and seed tests can already fail.

- **Plan commit.** Commit this plan on branch `33-b1-content` ("Add plan 33: B1 content") once approved.
0. **Word lists (no commit; plan edit, a second `/review-plan`, then your approval).** Add a `## Word lists` section: lemma, id and gloss for every deck, deck sizes and the batch split (A to E), the homograph allocation, the verb-with-preposition convention (decision 9) and `alternatives`. The scratchpad script (decision 8) runs over A1, A2 and B1. Then review the lists, then you approve or amend before cycle 1; deviations go in Deviations.
1. **Batch A decks, one commit each.** `b1/words/<topic>.json`, `"reviewed": false`, plus the `order.B1.decks` entry (the first commit creates `order.B1`). Run `npm run verify` after the first.
2. **Batch B decks.**
3. **Batch C decks.**
4. **Batch D decks.**
5. **Batch E decks.**
6. **Batch F points, one commit each:** `b1/grammar/<point>.json` (explanation, 5 items, paragraphs at most 300 characters) plus the `order.B1.points` entry; `noun` and the `DETERMINER_ITEMS` bump per decision 6, with the expected count in the commit body. Order: konjunktiv2-unreal, konjunktiv2-advice, obwohl-clauses, damit-um-zu, als-wenn.
7. **Batch G points.** Order: relative-nominative, relative-accusative, relative-dative, praeteritum-verbs, futur-i.
8. **Batch H points.** Order: genitive-articles, genitive-prepositions, n-declension, verbs-with-prepositions, da-compounds.
9. **Batch I points.** Order: plusquamperfekt, passive-present, adjective-endings-no-article, nachdem-bevor, infinitive-zu.
10. **User review, batches A to I** (decision 11).
11. **Release B1 and final check (guard).** `levels.json`: `released` to `["A1","A2","B1"]`, `order` kept. `npm run verify` exits 0; `npm run content-report` shows B1 all reviewed with its points and released; `npm run build` on the real `content/` is served (`npx sirv build --single 200.html`) for the user's smoke test of a B1 deck, a study session and a point. Record totals under "Final results" in Deviations.

## Tests touched by user-visible text

None change in meaning. `seed.test.ts` `DETERMINER_ITEMS` B1 count is bumped in each commit that adds determiner items (relative points, genitive-articles, and any other point with such an item). The other seed tests already loop over `LEVELS` and need no edit. No test pins B1 German text or counts.

## Deviations

- Cycle 0: the lists name lemmas only (as plan 21 did); glosses are written and checked for in-deck uniqueness in each deck commit, not listed here. Kosten and Wissen replaced (homographs of A1 verbs); the second review changed about 35 words (see Word lists).
- Cycles 1 to 4: three gloss-fix commits followed deck commits where `glossclash` found a gloss shared with an A1/A2 word: `207eabe` (Verbindung), `556a01c` (Preisnachlass, Kassenbon), `0db29c3` (geduldig, Hälfte).
- Cycles 6 to 9: the point commit bodies do not state the expected determiner count (decision 6). A script counts the B1 determiner items and sets the pin; it ended at 18 (relative-nominative 5, relative-accusative 5, relative-dative 4, genitive-articles 3, genitive-prepositions 1). `denen` is not in `DETERMINERS`, so that item carries `noun` without being counted.
- Cycles 10 and 11: the review batches A to I were not flipped one commit per batch. After the plan 34 review fixes, one commit (`2c1213d`, "Release B1") set `reviewed` on all B1 content (58 files) and set `released` to `["A1","A2","B1"]`. Final totals were not recorded under "Final results"; plan 35 records the B1 totals after its additions.
