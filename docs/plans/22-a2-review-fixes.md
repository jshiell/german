# Plan 22: A2 review fixes

Resolves `docs/a2-review.md` (a language review of `content/a2/` at commit `3829aa5`): corrects the 30 decks and 15 points of plan 21, adds alternative accepted answers for typed cards, rewrites about two examples per deck, drops 10 poor-value words and adds the review's priority vocabulary (139 words in 13 new decks, plus 9 words added to existing decks). Implement on branch `21-a2-content`, after plan 21 cycle 9 and before its review (cycle 10), so you review the corrected content once.

## Problem

- The review finds wrong or unidiomatic words and items (`a2-review.md` section 1), vague glosses (section 2), thin grammar explanations and eleven items that repeat their explanation's sentence (section 5), A1-level examples (section 3) and thin coverage: A2 has 44 verbs among 312 words, and the review's priority lemmas have no card. Counts from the Goethe list are the review's own and unverified. I checked every new lemma and id below against `content/a1` and `content/a2` with a script (cycle 0 reruns it): none exists. `müssen` and `mögen` are already in A1 `verbs.json`, so the `modals` deck omits them.
- Typed en-de cards accept one lemma, or `article lemma` whenever the word has an `article` (`src/lib/flashcards/typed.ts:10-13`, `markTyped`). A learner who types `Team` for "team" (A2 `mannschaft`) is marked wrong. The review lists six such glosses.
- `WordSchema` (`src/lib/content/schema.ts:12-27`) is strict, so an extra key is an error; there is no field for further answers. Its tests are in `src/lib/content/validate.test.ts`. The export and progress store hold no content, so a word-schema change needs neither an IndexedDB nor a `schemaVersion` bump (AGENTS.md "Progress").
- A2 is not released and nothing is reviewed (`content/levels.json`: `released: ["A1"]`), so ids in `content/a2/` have never shipped: removing one is allowed.
- Gloss uniqueness is checked per deck only (`schema.ts:34-49`). Across decks a clash is allowed but confusing on an en-de card.
- Pins: `seed.test.ts` requires every deck and point in `order.<LEVEL>`, `validate-content` checks the tree, `virtual-content.test.ts` reads `sein-present` and `food` (`toContain`, so an A2 `food` deck is fine). A grep of `src`, `e2e` and `scripts` for `Postamt|Gleis|Kochbuch|Euro|Schiedsrichter|Mannschaft|Aufzug` finds only unrelated hits (`day.test.ts`, `streak.test.ts`, `home.spec.ts`): no test pins an A2 sentence. e2e builds only `e2e/content`, whose `a1-food` deck `e2e/flashcards.spec.ts` pins closely (card counts, order, "6 cards left"), so cycle 6 adds no word there.
- The daily new-item allowance stays shared across levels (plan 21 decision 14).

## Decisions

1. **Scope** (user's answer): review sections 1, 2 and 5; the fixable parts of section 3; the section 4 priority words and the phrase deck. Not in this plan: extra grammar points (`wenn`-clauses, polite requests, superlative, `ob`, `deshalb` word order, time prepositions, modals in the simple past): a later plan.
2. **Alternative answers by schema** (user's answer). `WordSchema` gets an optional `alternatives: string[]`: other answers a typed en-de card accepts, each as typed. Rules, keyed on `article` being present, as `markTyped` is:
   - A word with an `article` writes each alternative with `der `, `die ` or `das ` (case-sensitive prefix), and the article may differ from the lemma's (`die Mannschaft`, alternative `das Team`). `markTyped` accepts the alternative as written and its bare form, as for the lemma.
   - A word without an `article` writes alternatives bare; one that starts with `der `, `die ` or `das ` is an error.
   - No alternative is empty. Comparing bare forms (trimmed, NFC, article removed), no alternative repeats another or equals the lemma.
   - No alternative equals the lemma of another word in the same deck (a deck-level check).
   - The card back, feedback and de-en cards do not show alternatives. No version bump. Allowed on A1 words; none is added there.
3. **Alternatives added:** `mannschaft` (`das Team`), `fahrkarte` (`das Ticket`), `aufzug` (`der Lift`, `der Fahrstuhl`), `besprechung` (`das Meeting`), `klug` (`schlau`, `intelligent`), `deshalb` (`deswegen`, `darum`), `etage` (`der Stock`) and the new `stock` (`die Etage`; glosses differ, see decision 8). `besprechung` stays; the verb `besprechen` is dropped (decision 6).
4. **Example rewrites** (user's answer): about two per deck, in A2 grammar (Perfekt, a modal, `weil`, `dass`), where the sentence also shows the meaning. The review's four are fixed (`drucker`, `bargeld`, `paket`, `baeckerei`). In `irregular` each stem-changing verb keeps its Perfekt example and gains the present form (`Er hilft mir oft. Gestern hat er mir auch geholfen.`). Verb examples keep ich/du/er/sie. A rewrite never reverts a cycle 7 or 8 fix (`sich-freuen`, `sich-waschen`, `gleis` and the rest) and does not copy a sentence from a grammar explanation.
5. **Weak nouns:** one accusative or dative example for `nachbar`, `mensch`, `junge`, `kollege`, `kunde` and `patient` (`Ich kenne den Jungen.`).
6. **Dropped words (10):** `euro`, `cent` (money), `das-postamt` (places), `abteil` (railway), `kochbuch` (kitchen), `umschlag` (mail), `schiedsrichter`, `wettkampf` (sports), `glatze` (appearance), `besprechen` (communication). Decks end at 8 to 11 words (money and sports at 8). If a removed id is used in a grammar item or another example, the same commit fixes that text. `die-post` gets the gloss "post office / mail".
7. **Added to existing decks:** `neunte` to `ordinals`; `kollegin`, `chefin`, `nachbarin`, `freundin` to `people`; `kundin` to `office` (beside `kunde`); `flughafen`, `flug` to `holiday`; `abbiegen` to `directions`. This overrides plan 21 decision 7 (feminine forms only where distinct): the review asks for them.
8. **Glosses, new and old.** Feminine pairs follow A1's "(male)"/"(female)" (`jobs.json`): `kollege` "colleague (male)", `chef` "boss (male)", `nachbar` "neighbour (male)", `kunde` "customer (male)", and the feminine "(female)"; `freundin` is "friend (female)". A new gloss may not equal any existing A1 or A2 gloss; where two words share a natural English gloss they get a distinguishing parenthesis or an alternative (`etage` "floor (storey)", alternative `der Stock`; `stock` "storey (im ersten Stock)", alternative `die Etage`). Cycle 0's script reports every cross-deck clash, new or old, and I settle each in the commit that touches it. All rows of the review's section 2 gloss tables are applied, including a case on every `prepositions` gloss and `wenn` "if / when(ever)". `wuetend` becomes "furious"; `dick` "thick / fat (blunt for a person)"; `gleis` "track / platform (number)".
9. **New decks** (ids are the lemma transliterated, as plan 21 decision 7; lists below).
10. **Phrase cards** (`pos: "phrase"`, no article): the lemma is the learner's typed answer, so it carries no final punctuation (`mark` does not strip punctuation, AGENTS.md; A1 `greetings` does the same) and no ellipsis. The 12 phrases are named below; "Mir geht es gut" is left out as the answer to the first.
11. **Section 5 grammar changes:**
    - Explanation additions, new or changed items and the eleven explanation/item repeats are applied per review batch (F, G, H), in the same commit as that batch's section 1 fixes. Cycle 0 lists the eleven repeats so each is checkable.
    - A point may grow past 5 items; it keeps at least two typed and two choice items. New item ids are `<point>-<tag>`, unique across the tree. A changed sentence keeps its id.
    - Gap-first options stay capitalised (seed test).
    - Plural `sie` ("they") items use a noun subject (`Meine Eltern ___ nicht kommen. (dürfen)`); formal `Sie` appears only in explanations, as plan 21 decision 6 bans a `Sie`/`sie` gap subject.
    - The `nicht müssen` against `nicht dürfen` item is a typed item that cues the verb (`Du ___ nicht kommen, es ist freiwillig. (müssen)`), so it is not ambiguous.
12. **Review flow:** every new or changed text is `reviewed: false`, as plan 21 decision 3; I never flip. Plan 21 cycle 10 reviews batches A to H and the new batches I to K of this plan (decision 9). The word lists are approved with this plan, so cycles 20 to 22 need no pause.
13. **Out of scope:** UI changes, new exercise types, a B1 word list and the review's Goethe percentages.
14. **TDD:** content cycles are guards (the validator and seed tests can already fail), as plan 21 decision 11; cycles 1 to 5 are red then green. `npm run verify` runs after cycles 6 and 24, and the cycle 6 e2e is rerun 10 times.

## Word lists (for your approval)

Ids are the lemma lowercased and transliterated (ä ae, ö oe, ü ue, ß ss, spaces to hyphens); a clash gets a distinct id in cycle 0. Glosses as drafted; examples come at commit time. Nouns take article and plural at commit time; plural-only `Geschwister` and `Möbel` are `pos: "other"` with article `die`. Verbs list the infinitive. A script found no id, lemma or gloss clash with the tree.

- **separable (10):** anrufen "to call (by phone)", anfangen "to begin", aufhören "to stop", aufstehen "to get up", abholen "to pick up", einkaufen "to do the shopping", aufräumen "to tidy up", einsteigen "to get on / get in", aussteigen "to get off / get out", umziehen "to move (house)".
- **everyday-verbs (16):** vergessen "to forget", verlieren "to lose", suchen "to look for", warten "to wait", besuchen "to visit (a person)", bestellen "to order", kochen "to cook", putzen "to clean", zeigen "to show", glauben "to believe", dauern "to last (take time)", feiern "to celebrate", verkaufen "to sell", verdienen "to earn", mieten "to rent", reservieren "to reserve".
- **verbs-dative (6):** gefallen "to please (I like it)", gehören "to belong to", danken "to thank", schmecken "to taste (good)", passen "to fit / suit", wehtun "to hurt (be painful)".
- **positions (6):** stehen "to stand (be upright)", liegen "to lie (be lying)", sitzen "to sit (be seated)", hängen "to hang (be hanging)", stellen "to put (upright)", legen "to lay (flat)".
- **modals (6):** dürfen "to be allowed to", können "can / to be able to", wollen "to want to", sollen "should / to be supposed to", werden "to become / will", möchten "would like to".
- **two-way (9):** in "in / into", an "at / on (vertical)", auf "on (top of)", vor "in front of / before", hinter "behind", über "over / above", unter "under / below", neben "next to", zwischen "between"; each gloss ends "(+ acc. or dat.)".
- **small-words (17):** trotzdem "nevertheless", ob "whether (verb last)", als "than / when (once, past)", bis "until", etwas "something", nichts "nothing", jemand "someone", niemand "nobody", mehr "more", genug "enough", gleich "in a moment", gerade "just now", endlich "at last", hier "here", dort "there", oben "up / above", unten "down / below".
- **adjectives (12):** wichtig "important", interessant "interesting", langweilig "boring", schwierig "difficult (tricky)", kaputt "broken", nass "wet", sauber "clean", schmutzig "dirty", lecker "tasty", süß "sweet", pünktlich "punctual", gefährlich "dangerous".
- **everyday-nouns (14):** Frage "question", Antwort "answer", Problem "problem", Idee "idea", Zeit "time", Hunger "hunger", Durst "thirst", Hilfe "help", Beruf "profession", Pause "break", Vormittag "late morning", Nachmittag "afternoon", Wochenende "weekend", Datum "date (calendar)".
- **family (5):** Geschwister "siblings", Onkel "uncle", Tante "aunt", Oma "grandma", Opa "grandpa".
- **food (7):** Brötchen "bread roll", Butter "butter", Salat "salad", Tomate "tomato", Hähnchen "chicken", Zucker "sugar", Salz "salt".
- **housing (10):** Miete "rent", Vermieter "landlord", Möbel "furniture (pieces)", Treppe "stairs", Toilette "toilet", Stock "storey (im ersten Stock)", Eingang "entrance", Ausgang "exit", Formular "form (to fill in)", Krankenkasse "health insurance".
- **phrases (12):** Wie geht es Ihnen "How are you? (formal)", Es tut mir leid "I am sorry", Das macht nichts "It does not matter", Keine Ahnung "No idea", Das stimmt "That is right", Ich hätte gern "I would like", Könnten Sie mir bitte helfen "Could you help me, please?", Können Sie das bitte wiederholen "Can you repeat that, please?", Es gibt "there is / there are", Gute Besserung "Get well soon", Herzlichen Glückwunsch "Congratulations", Viel Spaß "Have fun".
- **Existing decks (9):** neunte "ninth" (ordinals); kollegin "colleague (female)", chefin "boss (female)", nachbarin "neighbour (female)", freundin "friend (female)" (people); kundin "customer (female)" (office); Flughafen "airport", Flug "flight" (holiday); abbiegen "to turn (off)" (directions).

Total 139 new words (130 in new decks, 9 added); with the 10 drops A2 holds 441 words.

## Cycles (one commit each, suite green at every commit)

Content files are under `content/` unless noted. Every content cycle runs `npm run format`, `npm run lint`, `npm run check`, `npm test` and `npm run validate-content`. A text-editing cycle first asserts, in a throwaway script, that each old string is present exactly once and each removed id exists.

0. **Check, and note the deviation.** Rerun the id, lemma and gloss script over the tree (report every cross-deck gloss clash, old and new; read A1 `freund`'s gloss); list the eleven section 5 repeats; confirm no removed word is used in a grammar item. Commit a plan-only edit adding to plan 21's `## Deviations` that plan 22 runs before its cycle 10 and that cycle 10 also reviews batches I to K.
1. **Red: the schema accepts `alternatives`.** `src/lib/content/validate.test.ts`: a word with `alternatives: ['das Team']` validates (a noun). Green: `schema.ts` adds the optional field to the strict `WordSchema`.
2. **Red: no empty or repeated alternative.** Cases: empty string; two alternatives equal after removing the article; an alternative equal to the lemma. Green: the checks in `schema.ts`.
3. **Red: the article rule.** Cases: a word with an `article` and an alternative without a `der/die/das ` prefix fails; a word without an `article` and a prefixed alternative fails (a plural-only `other` word with an article follows the first rule); a capitalised `Das ` prefix fails. Green: the check keyed on `article`.
4. **Red: no alternative equals another word's lemma in the deck.** Case: deck with `deshalb` (alternative `darum`) and a word with lemma `darum`. Green: deck-level check in `WordFileSchema`'s `superRefine`.
5. **Red: `markTyped` accepts alternatives.** `src/lib/flashcards/typed.test.ts`: `das Team` and `Team` are correct for lemma `Mannschaft` (article `die`) with alternative `das Team`; a bare alternative is accepted for a word with no article; an unrelated word is wrong and its `expected` is still `die Mannschaft`; a case-only difference from an alternative gives the `case` note with the alternative as expected. Green: `typed.ts` builds the list from `article lemma`, lemma, each alternative and, for an article word, each alternative's bare form. Update AGENTS.md ("Content" for the field and rules, "Flashcards" for typed answers).
6. **Guard e2e: a typed alternative is accepted.** Add `alternatives` to an existing reviewed `e2e/content` word that `e2e/flashcards.spec.ts` already types against (not a new word, so no counts move); the spec types the alternative and expects the correct feedback. Rerun the spec 10 times, then `npm run verify`.
7. **Section 1 words.** `gleis`, `rechts`, `kreuzung`, `sondern`, `sich-freuen`, `sich-waschen`, `fuenfte`, `rezept`, `sehenswuerdigkeit`, `die-post` gloss. Files `railway`, `directions`, `connectors`, `reflexive`, `ordinals`, `doctor`, `holiday`, `mail`.
8. **Removals and `neunte`** (decisions 6 and 7), with any text fixes. Files `money`, `places`, `railway`, `kitchen`, `mail`, `sports`, `appearance`, `communication`, `ordinals`.
9. **Glosses and small corrections** (decision 8 and the section 2 rows): all gloss rows, `dick`, `wuetend`, the `fruehstueck` plural, `nur` translation, the `offen` examples, and the other example corrections of that table. Files: the affected decks.
10. **Alternatives data** (decision 3, `etage` and `stock` pair added in cycle 22). `mannschaft`, `fahrkarte`, `aufzug`, `besprechung`, `klug`, `deshalb`; `npm run validate-content` green.
11. **Batch F fixes.** `perfekt-haben`, `perfekt-sein`, `dative-articles`, `participles-irregular`, `praeteritum-sein-haben` (section 1, section 5 and the repeats, decision 11). Files `a2/grammar/<point>.json`.
12. **Batch G fixes.** `prepositions-direction`, `modal-wollen-sollen`, `modal-muessen-duerfen`, `dative-verbs`, `reflexive-verbs`.
13. **Batch H fixes.** `dass-clauses`, `weil-clauses`, `imperative`, `comparative`, `adjective-endings`.
14. **Feminine forms and glosses** (decisions 7 and 8): the five feminine words, the four "(male)" gloss changes, `abbiegen`, `flughafen`, `flug`. Files `people`, `office`, `holiday`, `directions`.
15. **Examples, batch A decks** (with the `irregular` present forms).
16. **Examples, batch B decks** (with the weak nouns).
17. **Examples, batch C decks.**
18. **Examples, batch D decks** (with `kunde` and `patient`).
19. **Examples, batch E decks.**
20. **New decks, batch I, one commit each:** `separable`, `everyday-verbs`, `verbs-dative`, `positions`, `modals`. `reviewed: false`, plus the `order.A2.decks` entry, in the same commit; ids checked against the tree.
21. **New decks, batch J:** `two-way`, `small-words`, `adjectives`, `everyday-nouns`.
22. **New decks, batch K:** `family`, `food`, `housing`, `phrases`; with `stock` and `etage`'s alternative.
23. **Update AGENTS.md "Content"** if the content rules changed (phrase lemma has no final punctuation, gloss uniqueness across levels is a convention), else skip.
24. **Final check (guard).** `npm run verify` exits 0; `npm run content-report` shows the new A2 counts, all unreviewed; record them in Deviations.

Order notes: cycle 8 precedes cycles 11 to 13 so no fixed text references a removed id; cycles 15 to 19 follow cycle 7 so example rewrites keep the section 1 fixes.

## Tests touched by user-visible text

- `src/lib/content/validate.test.ts`: extended (cycles 1 to 4).
- `src/lib/flashcards/typed.test.ts`: extended (cycle 5); the lemma and article assertions stay.
- `e2e/flashcards.spec.ts`: one new test (cycle 6) on an existing fixture word.
- `seed.test.ts`, `cli.test.ts`, `report.test.ts`, `virtual-content.test.ts`: unchanged; seed requires each new deck in `order.A2.decks`.
- No test pins an A2 sentence or gloss (grep above).

## Deviations

- Cycle 0: the id, lemma and gloss script found no clash for the 139 new words. No gloss is shared across decks today; A1 `Freund` is "friend", so `freundin` "friend (female)" is distinct. The eleven section 5 repeats (items whose filled sentence appears in their explanation): `comparative-schnell`, `dass-clauses-weiss`, `dass-clauses-sagt`, `dative-verbs-hilft`, `modal-muessen-duerfen-muss`, `modal-muessen-duerfen-darfst`, `modal-wollen-sollen-will`, `modal-wollen-sollen-sollst`, `perfekt-sein-fahren`, `prepositions-direction-legen`, `prepositions-direction-liegen`. Cycles 11 to 13 clear them by changing the explanation example.
- Commit `012e772` is not in the plan: three translation fixes (fahrplan, sich-ausruhen, absender) found while checking.
- `participles-irregular` and `praeteritum-sein-haben` needed no change; the review lists none.
- Cycles 15 to 19 rewrote more than about two examples in decks with weak nouns or irregular present forms (batch A 15, B 17, C 13, D 14, E 12).
- Cycles 12 and 13 added items beyond the review's minimum (extra ihr and Ihnen items).
- Cycles 20 to 22 each commit one deck, not one commit per batch; cycle 22 also puts `stock` in `housing` with the `etage` alternative (commit `43d1eb1`).
- Cycle 23 skipped: no validator rule changed; the phrase-lemma and cross-deck gloss points are conventions only.
- Cycle 24: `npm run verify` exits 0 (379 unit, 191 e2e). `content-report`: A2 words 0/441 reviewed, points 15, items 0/94 reviewed, not released; A1 unchanged (368 words, 76 items, released).
