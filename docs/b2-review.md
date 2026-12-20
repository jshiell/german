# B2 content review

**Status:** the current review was resolved by plan 37 (`docs/plans/37-b2-review-fixes.md`); the taste rows it did not apply are listed in that plan's Deviations.

This document has two parts. **Current review** lists what to change now. **Earlier batch reviews** is the record of the first pass, most of which has been applied.

# Current review

Full review of `content/b2/` at commit `0620ae8`: 439 words in 40 decks and 100 items in 20 points. It covers correctness (German, English, glosses, answer keys) and fit for B2. No content has been changed.

**Verdict:** good quality and at the right level overall, but fix the certain rows before release. No wrong article, plural or verb form was found. Three of the six certain rows are translations that were not updated when their sentences changed in the first-pass fixes.

Classes: **certain** is an error, **likely** is a clear improvement, **taste** is optional. The judgements come from language knowledge; nothing was looked up in Duden for this pass. Glosses, missing lemmas, the typed/choice mix and most suggested German sentences were checked by script against A1 to B2. The suggested glosses, alternatives and lemma swap pass `validate-content` on a scratch copy. Run the clash and echo scripts again on the final wording.

## Certain

| File | Id | Problem | Suggested fix |
| --- | --- | --- | --- |
| `sodass-indem-falls.json` | `sodass-indem-falls-zeit` | The sentence ends _können wir zusammen kochen_, but the translation still says "call me". | If you have time tomorrow, we can cook together. |
| `modal-verbs-subjective.json` | `modal-verbs-subjective-minister` | The sentence says _von dem Skandal gewusst haben_, but the translation says "is said to be resigning". | According to the newspaper, the minister is said to have known about the scandal. |
| `modal-verbs-subjective.json` | `modal-verbs-subjective-zeuge` | The translation covers neither _der Zeuge_, _genau_ nor _aber niemand glaubt ihm_. | The witness claims to have seen the culprit clearly, but nobody believes him. |
| `passive-substitutes.json` | `passive-substitutes-fenster` | The cue `(lassen)` sets no tense, so _Das Fenster ließ sich nicht mehr öffnen_ is also correct but is marked wrong. | Cue `(lassen, present)`. |
| `lassen-causative.json` | `lassen-causative-mutter` | Same problem: _Meine Mutter ließ ihr Auto jedes Jahr reparieren_ is correct. | Cue `(lassen, present)`. This also matches `lassen-causative-arzt`, which says `(lassen, past)`. |
| `history.json` | `koenig` | The alternative _die Königin_ means "queen", so the card for "king" accepts a wrong answer. This differs from neutral glosses such as "voter". | Remove the alternative. |

## Likely: grammar points

| File | Id | Problem | Suggested fix |
| --- | --- | --- | --- |
| `concessive-connectors.json` | point | Only one typed item is left since `aber` became a choice item. Plan 36, decision 7, asks for at least two. | Make `pruefung` typed: Sie hat die Prüfung bestanden, wenngleich sie kaum gelernt ___. (haben, past), answer `hatte`. |
| `nominalisation.json` | `nominalisation-wegen`, `nominalisation-waehrend` | Both test B1 `genitive-prepositions`, not nominalisation. Only the cue was fixed in the first pass. | Gap the noun in at least one: Wegen der ___ des Zuges begann das Treffen später. (sich verspäten), answer `Verspätung`. / Because of the train's delay the meeting started later. |
| `nominalisation.json` | explanation | _Nach dem Wachstum der Firma_ is not how anyone would say _nachdem die Firma gewachsen war_. It is a poor model sentence. | Nachdem der Zug angekommen war becomes nach der Ankunft des Zuges. |
| `nouns-with-prepositions.json` | explanation | "die Freude an, but sich freuen über" misleads: _Freude über_ and _sich freuen an_ both exist, so it does not show a difference. | The related verb may take no preposition at all: die Kritik an, but etwas kritisieren. |

## Likely: decks

| File | Id | Problem | Suggested fix |
| --- | --- | --- | --- |
| `research.json` | `wissenschaftler` | The example shows only the feminine alternative, not the lemma. The same fault was fixed for `anwalt`. | Der Wissenschaftler präsentierte seine Ergebnisse … / The scientist presented his results … |
| `agriculture.json` | `getreide` | Since the first-pass fix, the example contains only _Getreidearten_, never the word _Getreide_. | Auf diesen Feldern wird vor allem Getreide angebaut, zum Beispiel Weizen und Roggen. / These fields are mainly used to grow grain, for example wheat and rye. |
| `agriculture.json` | `landwirtschaft` | _immer weniger … als früher_ mixes two patterns: _immer weniger_ and _weniger als früher_. | Die Landwirtschaft beschäftigt in dieser Region immer weniger Menschen. / Agriculture employs fewer and fewer people in this region. |
| `agriculture.json` | `bio-landwirtschaft` | The closed spelling _Biolandwirtschaft_ is standard, but is marked wrong when typed. | Add `"alternatives": ["die Biolandwirtschaft"]`. |
| `energy.json` | `kohle` | _Bis 2038 soll … kein Strom mehr_ can be read as "no electricity until 2038". | Deutschland will bis spätestens 2038 aus der Kohle aussteigen. / Germany wants to phase out coal by 2038 at the latest. |
| `press.json` | `zensur` | Censorship does not _stattfinden_. The usual verb is _herrschen_. | In manchen Ländern herrscht strenge Zensur, und kritische Artikel verschwinden. / In some countries there is strict censorship, and critical articles disappear. |
| `abstract-nouns.json` | `umstand` | _den Termin halten_ is the wrong collocation. | Unter diesen Umständen können wir den Termin nicht einhalten. (en unchanged) |
| `cause-effect.json` | `bedingung` | _unter der Bedingung, flexibel zu arbeiten_ makes flexible work her obligation. The English says "could work flexibly". | Sie nahm das Angebot unter der Bedingung an, flexibel arbeiten zu können. (en unchanged) |
| `history.json` | `mittelalter` | _aus der Heimat hinaus reisen_ is clumsy. | Im Mittelalter verließen die meisten Menschen ihr Leben lang kaum ihre Heimat. (en unchanged) |
| `history.json` | `herrschaft` | Bare "rule" suggests _Regel_. | gloss `rule (reign)` |
| `literature.json` | `erzaehler` | _berichtet die Ereignisse_ is stiff: _berichten_ normally takes _von_ or _über_. | Der Erzähler schildert die Ereignisse aus der Sicht eines kleinen Jungen. / The narrator describes the events … |
| `ethics.json` | `ethik` | "what makes good action" is a calque of _was gutes Handeln ausmacht_. | Ethics asks what constitutes right action and how it can be justified. |
| `lifestyle.json` | `verzicht` | "renunciation" is archaic, and the example's English uses "going without". | gloss `going without (abstinence)` |
| `medicine.json` | `eingriff` | Bare "procedure" suggests _Verfahren_. | gloss `(surgical) procedure` |
| `comparison.json` | `mass` | The new gloss "degree" is identical to the B1 gloss of _Abschluss_. | gloss `measure / degree (extent)` |
| `time-sequence.json` | `andauern` | "to last" suggests A2 _dauern_ ("to last (take time)"). The example's English says "have been going on". | gloss `to go on (continue)` |
| `communication.json` | `verstaendigung` | Bare "communication" suggests _Kommunikation_, which is marked wrong. | gloss `communication (making oneself understood)` |
| `communication.json` | `auskunft` | Bare "information" suggests _Information_, which is marked wrong. | gloss `information (given on request)` |
| `communication.json` | `ansicht` | Bare "view" suggests _Aussicht_ or _Blick_. | gloss `view (way of seeing it)` |
| `connectors-adverbs.json` | `beispielsweise` | "for example" is the everyday _zum Beispiel_, which is correct but marked wrong. | Add `"alternatives": ["zum Beispiel"]`. |
| `fixed-phrases.json` | `eine-entscheidung-treffen` | _eine Entscheidung fällen_ is equally correct but marked wrong. | Add the alternatives `eine Entscheidung fällen` and `Entscheidung fällen`. |
| `fixed-phrases.json` | `verantwortung-uebernehmen` | _die Verantwortung übernehmen_ is equally correct but marked wrong. The validator rejects it as an alternative, because a phrase may not have one that starts with an article. | Swap the forms: lemma `die Verantwortung übernehmen`, alternative `Verantwortung übernehmen`. Example: … für schwierige Entscheidungen die Verantwortung übernehmen. (en unchanged) |
| `fixed-phrases.json` | `zur-sprache-bringen` | "to bring up" also means raising children. | gloss `to bring up (a topic)` |

## Taste

| File | Id | Problem | Suggested fix |
| --- | --- | --- | --- |
| `sodass-indem-falls.json` | `sodass-indem-falls-schnee` | With the distractor `Obwohl` the sentence is grammatical and just about makes sense, and there is no cue. | Replace `Obwohl` with `Damit`. |
| `genitive-prepositions-b2.json` | explanation | It never says what _dank_ means, though an item tests it. | Add: Dank gives a welcome cause. |
| `relative-was-wo.json` | explanation | _das, was_ is missing, though plan 36, decision 2, lists it and it is very common. | Add _das_ to the list after _nichts_. |
| `nominalisation.json` | `nominalisation-wegen` | "Because of his lateness" is stiff. Ignore this if the item is replaced. | Because he was late, he had to eat alone. |
| `verbs-with-prepositions-b2.json` | `verbs-with-prepositions-b2-alkohol` | "has done without alcohol" is unusual. | He has gone without alcohol for years. |
| `research.json` | `nachweisen` | The example's English says "demonstrate", the gloss says "establish (prove)". | The researchers were able to clearly establish the connection … |
| `careers.json` | `betrieb` | The example's English says "firm", the gloss says "business (workplace)". | The business has been making tools … |
| `press.json` | `berichten` | "report in detail today" should be continuous. | Several newspapers are reporting in detail today on … |
| `agriculture.json` | `boden` | _Auf einem fruchtbaren Boden_ is better without the article. | Auf fruchtbarem Boden wachsen … (en unchanged) |
| `ecology.json` | `artenvielfalt` | "distinguished by an incredible biodiversity" is unidiomatic. | The rainforest is notable for its incredible biodiversity. |
| `urban-planning.json` | `bebauungsplan` | _keine Gebäude höher als fünf Stockwerke_ is clumsy. | … dürfen in diesem Viertel nur Gebäude mit höchstens fünf Stockwerken entstehen. / … only buildings of up to five storeys may be built in this district. |
| `comparison.json` | `gemeinsamkeit` | "commonality" is stiff. | gloss `common feature` |
| `verbs-formal.json` | `veranlassen` | _veranlasste …, dass … geprüft werden_ mixes past and present. | … dass alle Rechnungen sofort geprüft wurden. (en unchanged) |
| `adjectives-participles.json` | `ausgebildet` | _Krankenschwester_ is still common, but is dated as a job title. | Sie ist eine gut ausgebildete Pflegefachkraft mit … (en unchanged) |
| `connectors-adverbs.json` | `ausgerechnet` | "Of all days, the power went out … on the day of the exam" is awkward. | On the day of the exam, of all days, the power went out in the whole building. |

## Level and appropriateness

- **Themes and tone:** suitable for adult learners. The sensitive decks (`migration`, `social-issues`, `law`, `medicine`) are neutral, with no stereotypes. The one sentence to reconsider is `migrant` (below), because it is vague about a sensitive subject.
- **Easy cards:** _Gespräch, König, Märchen, Kultur, Wunsch, Lust_ and similar are A2 to B1 words. They are missing from the lower levels, so keeping them does no harm. Move them when a lower level is next extended.
- **Easy points:** `partizip-attributes` drills only single participles. The B2 skill is the extended attribute, so change one item: Die seit Jahren ___ Preise machen vielen Sorgen. (steigen, Partizip I), answer `steigenden`.
- **Thin coverage:** `modal-verbs-subjective` explains _dürfte_ and _könnte_ but tests neither. `double-infinitive` explains _hätten … gehen sollen_ but has no item for it. Both are core B2 and worth one item each.

## Optional rows still open from the first pass

I read these again and still recommend the first group. The details are in the batch tables below.

- **Worth applying:** `amtszeit`, `aktie`, `zins`, `migrant`, `aufenthaltserlaubnis`, `epoche`, `dilemma`, `verdichtung`, `verhaeltnis`, `ohnehin`, `zustimmung`, `erledigen`, `erinnerung`, `veroeffentlichen`, the `plural` of `abhaengigkeit`, the glosses of `vorgesetzte`, `hinweis` and `massstab`, and the items `passive-perfekt-gebaeude`, `sodass-indem-falls-loesen`, `double-infinitive-haare` and `lassen-causative-arzt`.
- **Fine as they are:** the other unapplied taste rows.

## Summary

- Certain: 6
- Likely: 27 (grammar 4, decks 23)
- Taste: 15

Suggested order: the certain rows, then the typed cards and glosses that reject or mislead correct learners, then the example sentences.

# Earlier batch reviews

The first pass, kept as the record. Most rows have been applied, and the current values it quotes are from the commits it names.

## Batch A (decks)

Language review of batch A word decks in `content/b2/words/` (politics, law, finance, business, careers, research, social-issues, migration; 88 words) at commit `43d6c58`. It checks articles, plurals, glosses, examples and their translations, and alternatives against the house rules in `docs/plans/36-b2-content.md`. No content has been changed.

Confidence: **certain** is an error, **likely** is a clear improvement, **taste** is optional polish. Before applying a suggestion, run the gloss clash and echo checks. A new gloss must not clash with any A1 to B1 gloss, for example `company` (A2 `Firma`) or `election`.

No wrong articles, plurals or verb forms were found. All 88 examples contain the lemma or an inflected form, except `anwalt`. All alternatives are valid.

## politics

| Word id      | Field      | Current value                                                                | Suggested value                                                                                                                 | Confidence | Reason                                                                                                                                         |
| ------------ | ---------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `waehler`    | example    | Viele Wähler waren mit dem Wahlprogramm der Regierung nicht zufrieden.       | Viele Wähler waren mit der Politik der Regierung nicht zufrieden. / Many voters were not satisfied with the government's policies. | likely     | A party has a _Wahlprogramm_; a government does not.                                                                                           |
| `abstimmung` | gloss      | vote                                                                         | vote (on a motion)                                                                                                              | taste      | Bare "vote" also suggests _Stimme_ or B1 _Wahl_. The typed en-de card accepts only _Abstimmung_.                                               |
| `beschluss`  | gloss      | resolution                                                                   | resolution (decision)                                                                                                           | taste      | Separates it from a personal resolution (_Vorsatz_).                                                                                           |
| `amtszeit`   | example    | Während ihrer Amtszeit baute die Bürgermeisterin zahlreiche neue Radwege.    | Während ihrer Amtszeit ließ die Bürgermeisterin zahlreiche neue Radwege bauen. / During her term of office, the mayor had numerous new cycle paths built. | taste      | A mayor does not build the paths herself. _lassen_ is more precise and still B2.                                                               |

## law

| Word id       | Field   | Current value                                                                  | Suggested value                                                                                              | Confidence | Reason                                                                                                                                              |
| ------------- | ------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `anwalt`      | example | Meine Anwältin rät mir, den Vertrag nicht ohne Prüfung zu unterschreiben.      | Mein Anwalt rät mir, den Vertrag nicht ohne Prüfung zu unterschreiben. (en unchanged)                         | likely     | The example has only the feminine alternative, not the lemma or an inflected form. No A1 to B1 noun example does this.                              |
| `klage`       | example | Die Mieter reichten gegen die erhebliche Mieterhöhung eine Klage ein.          | Die Mieter reichten Klage gegen die erhebliche Mieterhöhung ein.                                              | taste      | _Klage einreichen_ usually has no article, and _Klage gegen_ is the usual order. The current sentence is correct.                                   |
| `verurteilen` | gloss   | to convict                                                                     | to convict / to sentence                                                                                     | taste      | The example uses the _zu drei Jahren Haft_ sense ("sentence"), and the English needs two verbs for it. Check that `to sentence` does not clash.     |

## finance

| Word id     | Field      | Current value                                                         | Suggested value                                                                                                                   | Confidence | Reason                                                                                      |
| ----------- | ---------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------- |
| `inflation` | example    | Die Inflation hat im letzten Jahr die Lebensmittelpreise stark erhöht. | Wegen der hohen Inflation sind die Lebensmittelpreise im letzten Jahr stark gestiegen. / Because of high inflation, food prices rose sharply last year. | likely     | Inflation is the rise in prices. It does not cause the rise.                                 |
| `rente`     | example.en | My grandmother lives on a small pension and a little savings.         | My grandmother lives on a small pension and some savings.                                                                         | likely     | "a little savings" is not idiomatic English.                                                |
| `defizit`   | example.en | …despite all the savings measures.                                    | …despite all the cost-cutting measures.                                                                                           | likely     | _Sparmaßnahmen_ is "cost-cutting (or austerity) measures" in English.                        |
| `aktie`     | example    | Er hat vor Jahren eine Aktie des Energiekonzerns geerbt.              | Er hat vor Jahren Aktien des Energiekonzerns geerbt. / Years ago he inherited shares in the energy corporation.                    | taste      | Inheriting a single share is odd. The plural is still an inflected form of the lemma.        |
| `zins`      | example    | Bei diesem Kredit liegt der Zins im ersten Jahr deutlich niedriger.   | Bei diesem Kredit ist der Zins in den ersten fünf Jahren fest. / With this loan, the interest rate is fixed for the first five years. | taste      | "niedriger" has no point of comparison. The sentence is correct but reads unfinished.        |

## business

| Word id   | Field   | Current value                                                       | Suggested value                                                                                                          | Confidence | Reason                                                                                         |
| --------- | ------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------- |
| `angebot` | example | Das Angebot des Händlers war günstiger als alle anderen Preise.     | Das Angebot des Händlers war günstiger als alle anderen. / The dealer's offer was cheaper than all the others.             | likely     | It compares an offer with prices. It should compare offers. The English has the same mismatch. |
| `filiale` | gloss   | branch                                                              | branch (of a bank or shop)                                                                                               | likely     | Bare "branch" also means _Ast_ or _Zweig_. The en-de card shows only the gloss.                |
| `angebot` | gloss   | offer                                                               | offer / supply                                                                                                           | taste      | In a business deck, _Angebot und Nachfrage_ (supply) is the core sense. Check that `supply` does not clash. |

## careers

| Word id              | Field   | Current value                                                                                 | Suggested value                                                                                                                                       | Confidence | Reason                                                                                                                       |
| -------------------- | ------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `arbeitsverhaeltnis` | example | Das Arbeitsverhältnis endet nach Ablauf der Probezeit automatisch, falls niemand verlängert. | Das befristete Arbeitsverhältnis endet automatisch nach zwei Jahren, wenn es nicht verlängert wird. / The fixed-term employment relationship ends automatically after two years unless it is extended. | likely     | _verlängern_ is transitive, so "falls niemand verlängert" lacks an object. A probation period also does not end the employment by itself. |
| `betrieb`            | gloss   | firm                                                                                          | business (workplace)                                                                                                                                  | likely     | "firm" prompts A2 _Firma_ (glossed "company"), and the typed card accepts only _Betrieb_.                                     |
| `entlassen`          | example | Der Chef musste wegen der schlechten Auftragslage mehrere Angestellte entlassen.              | Wegen der schlechten Auftragslage entlässt der Chef mehrere Angestellte. / Because of the poor order situation, the boss is dismissing several employees. | likely     | Decision 10 asks for the changed form of a stem-changing verb (_entlässt_, _entließ_). The example has only the infinitive. |
| `entlassen`          | gloss   | to dismiss                                                                                    | to dismiss (from a job)                                                                                                                               | taste      | "dismiss" also means rejecting an idea.                                                                                     |
| `vorgesetzte`        | gloss   | superior                                                                                      | superior (at work)                                                                                                                                    | taste      | Bare "superior" reads as the adjective.                                                                                    |
| `aufstieg`           | gloss   | advancement                                                                                   | (career) advancement / rise                                                                                                                           | taste      | Bare "advancement" is vague. Check that `rise` does not clash.                                                              |

## research

| Word id          | Field   | Current value                                                                        | Suggested value                                                               | Confidence | Reason                                                                                                        |
| ---------------- | ------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------- |
| `nachweisen`     | gloss   | to demonstrate                                                                       | to establish (prove)                                                          | likely     | "demonstrate" suggests _demonstrieren_ or _zeigen_. _nachweisen_ is to prove or detect by evidence. Law already has `to prove` (`beweisen`), so this one needs its own wording. |
| `schlussfolgern` | example | …schlussfolgerte der Ingenieur, dass die Brücke repariert werden muss.               | …schlussfolgerte der Ingenieur, dass die Brücke repariert werden musste.      | taste      | Both are correct. With a past main verb the past is more usual unless the repair is still pending.            |

## social-issues

| Word id           | Field   | Current value                                                                        | Suggested value                                                             | Confidence | Reason                                                                                             |
| ----------------- | ------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| `konflikt`        | example | Der Konflikt zwischen Nachbarn eskalierte, als der Baum gefällt wurde.               | Der Konflikt zwischen den Nachbarn eskalierte, als der Baum gefällt wurde. | likely     | A definite _Der Konflikt_ needs definite _den Nachbarn_. The English already says "the neighbours". |
| `diskriminierung` | example | Die Diskriminierung bei der Wohnungssuche ist leider noch immer weit verbreitet.      | Diskriminierung bei der Wohnungssuche ist leider noch immer weit verbreitet. | taste      | A general statement reads better without the article, as the English has it.                       |

## migration

| Word id                | Field   | Current value                                                                       | Suggested value                                                                                                     | Confidence | Reason                                                                                 |
| ---------------------- | ------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------- |
| `migrant`              | example | Viele Migranten arbeiten in Berufen, die in der Statistik kaum auffallen.           | Viele Migranten arbeiten in der Pflege, auf dem Bau oder in der Gastronomie. / Many migrants work in care, construction or catering. | taste      | The current sentence is grammatical, but its meaning is vague.                          |
| `integration`          | example | …der wichtigste Schlüssel zur Integration neuer Nachbarn.                           | …der wichtigste Schlüssel zur Integration von Zugewanderten. / …to the integration of immigrants.                   | taste      | _neuer Nachbarn_ is an unusual object for _Integration_.                                |
| `aufenthaltserlaubnis` | example | …deshalb muss er sie verlängern.                                                    | …deshalb muss er sie verlängern lassen.                                                                             | taste      | The authority extends the permit. The holder has it extended.                           |

## Summary

- Certain: 0
- Likely: 12 (`waehler`, `anwalt`, `inflation`, `rente`, `defizit`, `angebot` example, `filiale`, `arbeitsverhaeltnis`, `betrieb`, `entlassen` example, `nachweisen`, `konflikt`)
- Taste: 16

Articles, plurals (including n-declension `Lieferant`/`Migrant`, `Zins`/`Zinsen`, adjectival `Abgeordneten`/`Vorgesetzten`), verb forms (`schlussfolgerte` is the regular Präteritum) and all alternatives are correct.

## Batch F (points)

Language review of `content/b2/grammar/` (konjunktiv2-past, konjunktiv1-indirect, passive-perfekt, zustandspassiv, passive-substitutes; 25 items) at commit `71f11ca`, against decisions 6 and 7 of plan 36. The translation is shown only after the answer (`GrammarPractice.svelte`), so it cannot rule out a distractor. Run the echo and cue scripts on every suggested sentence before applying it.

| Point / item id | Field | Current | Suggested | Confidence | Reason |
| --- | --- | --- | --- | --- | --- |
| `konjunktiv1-indirect-hoeren` | sentence | Die Nachbarn sagten, sie ___ den Lärm nicht gehört. | Die Nachbarn sagten, die Kinder ___ den Lärm nicht gehört. / The neighbours said the children had not heard the noise. | certain | `sie` is the subject of the gapped verb (decision 7 forbids this), and with `sie` = "she" the distractor `hätte` is also correct. A plural noun subject rules out `hätte`. |
| `konjunktiv2-past` | explanation | Verbs of movement or change take wäre; most others take hätte. | Use wäre where the Perfekt uses ist (movement, change, sein, bleiben); otherwise use hätte. | likely | The `krank` item uses `gewesen wäre`, but `sein` is neither movement nor change. Pointing to the Perfekt auxiliary covers it. |
| `konjunktiv2-past` | explanation | There is no würde form for the past. | Do not use würde for the past. Use hätte or wäre. | likely | `würde` + perfect infinitive (`ich würde gekommen sein`) exists, though it is rare and clumsy. The current sentence is false as written. |
| `konjunktiv1-indirect` | explanation | It uses the stem + -e: er habe, sie komme, er sei. | It uses the stem + -e: er habe, sie komme. Sein is irregular: er sei. | likely | `sei` has no `-e`, so it is a poor example of the rule it follows. |
| `konjunktiv1-indirect` | explanation | …use Konjunktiv II: Die Gäste sagten, sie gingen früh. | …use Konjunktiv II: Die Gäste sagten, sie kämen später. | likely | `gingen` is also the indicative Präteritum, so the example does not show a distinct form. With a weak or ambiguous Konjunktiv II, grammars use `würden gehen`. `kämen` is unambiguous. |
| `konjunktiv1-indirect` | explanation | (nothing on the past) | Add: For the past use habe or sei + Partizip II (hätten where habe would look like the indicative): Er sagt, er habe sie nicht gesehen. | likely | The `hoeren` item tests a past form (`hätten … gehört`), but the explanation teaches only present forms. Keep the paragraph at 300 characters or fewer. |
| `konjunktiv1-indirect-suchen` | cue | (suchen) | (suchen, Konjunktiv I) | likely | The indicative `sucht`, which the explanation calls common, and the Konjunktiv II `suchte` are also correct here. The B1 `konjunktiv2-advice` items name the mood in the cue the same way. |
| `konjunktiv1-indirect-arbeiten` | cue | (arbeiten) | (arbeiten, Konjunktiv I) | likely | Same issue: `arbeitet` is also correct and would be marked wrong. |
| `passive-perfekt-essen` | distractors | ist | hatte | likely | After `bevor` the order of events is already clear, so the Perfekt `ist … vorbereitet worden` is acceptable, and it is common in speech. `hatte` is a real learner error, because the passive takes sein. |
| `passive-substitutes` | explanation | Sich lassen + infinitive means it can be done: Das Problem lässt sich lösen. | …: Der Fehler lässt sich beheben. | likely | Near-echo of the item `problem` (`Das Problem lässt sich leicht lösen`), which gives away its answer. The echo script misses it because of `leicht`. |
| `passive-substitutes` | explanation | A word with -bar means it can be done: Das Wasser ist trinkbar. | …: Die Schrift ist kaum lesbar. | likely | Near-echo of the item `brunnen` (`Das Wasser aus dem Brunnen ist nicht mehr trinkbar`), same noun and same answer. |
| `passive-substitutes-problem` | distractors | lasse | lass | likely | `lasse` is Konjunktiv I and correct in reported speech (`Das Problem lasse sich leicht lösen, so die Ministerin`). This batch teaches that form. |
| `passive-perfekt-vertrag` | sentence | Der Vertrag ist gestern unterschrieben ___. (werden) | Der Vertrag war schon vor der Sitzung unterschrieben ___. (werden) / The contract had already been signed before the meeting. | taste | It tests the same thing as `fenster` (`ist … ___` → `worden`). A Plusquamperfekt frame adds variety. |
| `passive-perfekt-gebaeude` | sentence | Das Gebäude war schon vor dem Krieg ___ worden. (zerstören) | Das Gebäude war schon vor dem Krieg ___ worden. (abreißen), answer `abgerissen` / …had already been demolished before the war. | taste | Buildings are usually destroyed in a war, not before it, so `zerstört` reads oddly with `vor dem Krieg`. |
| `passive-substitutes` | explanation | A word with -bar | An adjective in -bar | taste | More precise. |
| `passive-substitutes-problem` | sentence | Das Problem ___ sich leicht lösen. (lässt; lassen, lasst, lasse) | Die Probleme ___ sich leicht lösen. (lassen; lässt, lasst, lass) / The problems can easily be solved. | taste | `fenster` (typed) and `problem` both test `lässt`. A plural tests `lassen`, which must be a choice item because it equals the cue verb. It also removes the explanation echo. |

No other problems. Every other sentence is grammatical and natural, every other translation matches, and every other distractor is wrong for its sentence and cue. The Zustand cues (`state: …`, `action: …`) settle the `gerade gesperrt` and `verkauft` items. All typed answers are the only correct form for their cue.

### Batch F summary

- Certain: 1 (`konjunktiv1-indirect-hoeren`)
- Likely: 11 (`konjunktiv2-past` explanation ×2, `konjunktiv1-indirect` explanation ×3, `suchen` and `arbeiten` cues, `passive-perfekt-essen`, `passive-substitutes` explanation ×2, `passive-substitutes-problem` distractor)
- Taste: 4

## Batches B to E (decks) and G to I (points)

Language review of the remaining B2 content at commit `c7954ca`: deck batches B to E (32 decks, 351 words) and point batches G, H and I (15 points, 75 items). Same classes as above. Rows that cite a decision refer to plan 36. Run the clash, echo and cue scripts on every suggested sentence or gloss before applying it.

### Batch B (press, technology-b2, medicine, psychology, lifestyle, energy, agriculture, ecology)

| File | Id | Problem | Suggested fix | Class |
| --- | --- | --- | --- | --- |
| `press.json` | `berichterstattung` | _Leser_ is "readers", but a _Sender_ has viewers, and the English says "viewers". | Viele Zuschauer waren mit der einseitigen Berichterstattung des Senders unzufrieden. (en unchanged) | likely |
| `press.json` | `veroeffentlichen` | "wants to publish the report online only tomorrow morning" is not idiomatic English. | The editorial team does not want to publish the report online until tomorrow morning. | taste |
| `technology-b2.json` | `entwicklung` | No `plural`, but _Entwicklungen_ is common. Decision 10 says nouns carry a plural where one exists. | Add `"plural": "Entwicklungen"`. | likely |
| `medicine.json` | `vorsorge` | The gloss "prevention" suggests _Prävention_ or _Vorbeugung_. _Vorsorge_ is preventive care or check-ups, and the example's English already says "preventive care". | gloss `preventive care` | likely |
| `medicine.json` | `eingriff` | "carried out as an outpatient": the procedure is not the outpatient. | …is carried out on an outpatient basis under local anaesthetic. | likely |
| `psychology.json` | `erinnerung` | _An meine erste Schulzeit_ reads oddly. | An meine ersten Schuljahre habe ich nur noch wenige Erinnerungen. (en unchanged) | taste |
| `psychology.json` | `selbstbewusstsein` | _ein gutes Selbstbewusstsein_ is less usual than _ein gesundes Selbstbewusstsein_. | Ein gesundes Selbstbewusstsein hilft dir, … / Healthy self-confidence helps you… | taste |
| `energy.json` | `ausstoss` | The gloss "emissions" is plural for a singular mass noun, and the English example has "The emission of", which is unidiomatic. | gloss `output (of emissions)`; en: Carbon dioxide emissions must fall significantly in the coming years. | likely |
| `agriculture.json` | `getreide` | _die wichtigsten Getreide_ uses a rare plural. _Getreidearten_ is what people say. | Weizen und Roggen sind die wichtigsten Getreidearten, die hier angebaut werden. (en unchanged) | likely |
| `agriculture.json` | `bio-landwirtschaft` | The typed card accepts only the hyphenated spelling. The closed compound _Biolandwirtschaft_ is also standard and likely to be typed. | Add `"alternatives": ["die Biolandwirtschaft"]`. | taste |
| `ecology.json` | `nachhaltigkeit` | "advertise with sustainability" is a calque. | Many companies use sustainability in their advertising today without really changing anything. | likely |
| `ecology.json` | `lebensraum` | _Feldhamster_ is translated only as "the hamster". | …the European hamster is losing… | taste |

### Batch C (culture, literature, history, ethics, tourism, urban-planning, infrastructure, sport)

| File | Id | Problem | Suggested fix | Class |
| --- | --- | --- | --- | --- |
| `literature.json` | `zitieren` | You _cite_ sources and do not quote them all. German also uses _Quellen angeben_ here, so the example does not show _zitieren_ in its core sense. | In ihrer Rede zitierte die Ministerin einen bekannten Satz von Kant. / In her speech the minister quoted a well-known sentence by Kant. | likely |
| `literature.json` | `erzaehler` | _berichtet die Ereignisse_ is stiff. _erzählt_ or _berichtet von_ is usual. | Der Erzähler erzählt die Ereignisse aus der Sicht eines kleinen Jungen. / The narrator tells the events… | taste |
| `history.json` | `zeitzeuge` | "eyewitness of the time" is not an English term. The standard translation is "contemporary witness". | gloss `contemporary witness`; en: A contemporary witness told the pupils… | likely |
| `history.json` | `epoche` | "the thinking of many European countries": countries do not think. | …prägte das Denken in vielen europäischen Ländern. / …shaped thinking in many European countries. | taste |
| `history.json` | `mittelalter` | _reisten … aus der Heimat hinaus_ is clumsy. | Im Mittelalter kamen die meisten Menschen ihr Leben lang kaum aus ihrem Dorf heraus. (en: …hardly ever left their village…) | taste |
| `ethics.json` | `toleranz` | The subject _Zusammenleben_ needs its article. | Das Zusammenleben in einer vielfältigen Gesellschaft braucht… | likely |
| `ethics.json` | `dilemma` | Before the choice is made, the options' consequences are hypothetical, so _hatten_ is off. | …denn beide Entscheidungen hätten schlimme Folgen gehabt. / …because either decision would have had terrible consequences. | taste |
| `tourism.json` | `anreise` | The journey is by train, but the English says "roadworks". | …because of the engineering works. | likely |
| `urban-planning.json` | `abreissen` | The example has only the infinitive. _abreißen_ is irregular (_riss ab_, _abgerissen_), and decision 10 asks for the Perfekt where that is the point. | Man hat die leerstehende Fabrik abgerissen und dort neue Wohnungen gebaut. / They demolished the empty factory and built new flats there. | taste |
| `urban-planning.json` | `verdichtung` | "Densification is meant to use up less land" makes densification the subject of the consuming. | Densification is meant to ensure that less land is used up for new flats. | taste |
| `infrastructure.json` | `baustelle` | "the building site on the main road" is unidiomatic. On a road it is roadworks. Keep the gloss. | en: Because of the roadworks on the main road, drivers have to take a detour. | likely |
| `infrastructure.json` | `gueterverkehr` | "from the road to the rail" is unidiomatic. | …to shift more freight transport from road to rail. | likely |
| `sport.json` | `schiedsrichter` | The card is spelt with a capital in the fixed term: _die Rote Karte_ (Duden). | …die Rote Karte. | likely |
| `sport.json` | `antreten` | Stem-changing (_tritt an_), but the example has only the infinitive (decision 10). | Am Samstag tritt unsere Mannschaft gegen den Tabellenführer an. / On Saturday our team competes against the league leaders. | likely |

### Batch D (abstract-nouns, development, cause-effect, comparison, time-sequence, attitudes, behaviour, communication)

| File | Id | Problem | Suggested fix | Class |
| --- | --- | --- | --- | --- |
| `abstract-nouns.json` | `voraussetzung` | No `plural`, though _Voraussetzungen_ is very common (decision 10). | Add `"plural": "Voraussetzungen"`. | likely |
| `abstract-nouns.json` | `anspruch` | "has a claim to at least four weeks of leave" is unidiomatic. | Every employee is entitled to at least four weeks of leave. Consider the gloss `claim / entitlement` (check for clashes). | likely |
| `abstract-nouns.json` | `tendenz` | "have shown a rising tendency" is stiff. | Rents have been trending upwards for years. | taste |
| `development.json` | `fortsetzung` | The continuation of a novel that "appears" is a sequel. | en: The sequel to the novel will not appear until next spring. Or change the example to a non-book continuation (_Fortsetzung der Gespräche_) to match the gloss. | likely |
| `comparison.json` | `mass` | _das genaue Maß der Wand nehmen_ is odd (one _nimmt Maß_ or _misst die Wand aus_), and the English uses "measurement", not the gloss "measure". | Der Erfolg hängt in hohem Maß von der Vorbereitung ab. / Success depends to a large degree on preparation. Gloss `degree / measure`. | likely |
| `comparison.json` | `verhaeltnis` | "The ratio of price to performance is right" is a calque of _Preis-Leistungs-Verhältnis_. | en: This device offers good value for money (the ratio of price to performance is right). Or use a plain ratio: Das Verhältnis von Lehrern zu Schülern liegt bei eins zu zwanzig. | taste |
| `comparison.json` | `massstab` | The gloss is "yardstick" but the example's English says "standards". | gloss `standard (yardstick)` (check for clashes) | taste |
| `time-sequence.json` | `rhythmus` | "got into everyone's blood" is a literal calque. The English idiom means something else. | The rhythm of the song got everyone moving straight away. | likely |
| `behaviour.json` | `benehmen` | "bad conduct at the table" is unidiomatic. | His bad table manners embarrassed everyone. | likely |
| `behaviour.json` | `zuverlaessigkeit` | "convinces above all through its reliability" is a calque of _überzeugt durch_. | The courier service impresses above all with its reliability. | likely |
| `behaviour.json` | `nachgeben` | Stem-changing (_gibt nach_), but the example has only the infinitive (decision 10). | Im Streit um das Budget gibt keiner nach. / In the dispute over the budget, nobody gives in. | likely |
| `cause-effect.json` | `bewirken` | "bring about more than with pressure" is clumsy. | With kind words you can often achieve more than with pressure. | taste |
| several | `gespraech`, `auskunft`, `bedeutung`, `ursache`, `folge` (and E: `wunsch`, `interesse`, `lust`, `erledigen`; C: `kultur`, `festival`, `koenig`, `maerchen`, `kapitel`, `sieg`) | CEFR fit: these are A1 to A2 core words. They are absent from A1 to B1 content, so B2 fills a gap, but they make easy B2 cards. | Keep them, or move them to a later lower-level plan (out of scope here, decision 14). | taste |

### Batch E (verbs-prepositions-b2, nouns-prepositions, verbs-formal, verbs-prefix, adjectives-formal, adjectives-participles, connectors-adverbs, fixed-phrases)

| File | Id | Problem | Suggested fix | Class |
| --- | --- | --- | --- | --- |
| `verbs-prepositions-b2.json` | `sich-handeln-um` | _In dem Roman handelt es sich um eine Familie_ blends _Der Roman handelt von_ with _es handelt sich um_ ("it is a matter of"). This is a common learner error. The gloss "to be about" invites _handeln von_. | Bei dem Anrufer handelte es sich um einen alten Schulfreund. / The caller turned out to be an old school friend. Gloss `to be a matter of / to concern`. | likely |
| `verbs-prepositions-b2.json` | `sich-ergeben-aus` | The example nearly repeats `cause-effect` `sich-ergeben` (_Aus den Gesprächen ergaben sich mehrere neue Möglichkeiten_). The glosses "to result" and "to result from" also make the two en-de cards hard to tell apart. | Die hohen Kosten ergeben sich vor allem aus den teuren Materialien. / The high costs result mainly from the expensive materials. | likely |
| `nouns-prepositions.json` | `hinweis` | The gloss "hint / notice (of)" fits neither the example ("warning about") nor _Hinweis auf_ ("indication of"). | gloss `indication (of) / hint` (check for clashes) | taste |
| `nouns-prepositions.json` | `beteiligung` | "Participation in the election" is usually "turnout". | en: Turnout in the election was seventy percent this time. | taste |
| `nouns-prepositions.json` | `zustimmung` | "gave its approval of" is unidiomatic, and _zu dem neuen_ would contract. | Der Vorstand gab seine Zustimmung zum neuen Konzept. / The board gave its approval for the new concept. | taste |
| `nouns-prepositions.json` | `abhaengigkeit` | No `plural`. _Abhängigkeiten_ exists. | Add `"plural": "Abhängigkeiten"`. | taste |
| `verbs-formal.json` | `erledigen` | "take care of some important errands at the authorities" is clumsy. | I still have to sort out some important paperwork at the council offices today. | taste |
| `verbs-prefix.json` | `durchsetzen` | You do not "enforce" a demand. _eine Forderung durchsetzen_ is to push it through. | gloss `to push through / to enforce`; en: The union managed to push through its demand for higher wages. | likely |
| `verbs-prefix.json` | `unterlassen` | Stem-changing (_unterlässt_), but the example has only the imperative or infinitive (decision 10). | Er unterlässt es seit dem Streit, seine Nachbarin zu grüßen. / Since the argument he refrains from greeting his neighbour. | likely |
| `adjectives-formal.json` | `bedenklich` | For a bridge's condition, "questionable" is wrong in English. It means "worrying". | gloss `worrying (questionable)`; en: The condition of the old bridge is rather worrying. | likely |
| `adjectives-participles.json` | `gefragt` | Its example repeats _gut ausgebildete_, the `ausgebildet` card's lemma and collocation. | Erfahrene Elektriker sind auf dem Arbeitsmarkt derzeit sehr gefragt. / Experienced electricians… | taste |
| `connectors-adverbs.json` | `demnach` | The gloss "accordingly" fits _dementsprechend_. _demnach_ is "according to that / so", as the example's English shows. | gloss `according to that` (check for clashes) | likely |
| `connectors-adverbs.json` | `ohnehin` | _also sage ich gern ab_ is odd: why would one be glad to cancel? | Du musst mich nicht abholen, ich fahre ohnehin in die Stadt. / You don't have to pick me up, I'm going into town anyway. | taste |
| `fixed-phrases.json` | `einen-fehler-begehen` | `einen Fehler machen` and `Fehler begehen` are accepted, but bare `Fehler machen` is not, so the pattern is inconsistent. Teaching _begehen_ with the gloss "to make a mistake" also invites _machen_. | Gloss `to commit an error`, and keep or drop the `machen` alternatives consistently (add `Fehler machen` if they stay). | likely |
| `fixed-phrases.json` | `verantwortung-uebernehmen` | A learner may type _die Verantwortung übernehmen_, which is common and correct. | Add the alternative `die Verantwortung übernehmen`. | taste |

### Batch G (points)

| File | Id | Problem | Suggested fix | Class |
| --- | --- | --- | --- | --- |
| `nominalisation.json` | explanation | "the conjunction becomes a preposition with the genitive: nach, trotz, wegen, bei" is false: _nach_ and _bei_ take the dative. The second paragraph itself shows _Nach dem Wachstum_. | …becomes a preposition: wegen and trotz take the genitive, nach and bei the dative. | certain |
| `nominalisation.json` | `nominalisation-wegen` | The explanation example _wegen seiner Verspätung_ is the item with the answer filled in (an echo, decision 7; a case-sensitive check misses it). | Explanation: _Weil es stark regnete_ becomes _wegen des starken Regens_. | likely |
| `nominalisation.json` | `nominalisation-wegen`, `nominalisation-waehrend` | Both re-drill B1 `genitive-prepositions` (same cues "because of" and "during") and do not test nominalisation. The `waehrend` cue "(while)" is a conjunction gloss for a preposition. | Gap the noun instead, as in `einfuehrung`: Wegen der ___ des Zuges kamen wir zu spät. (verspäten), answer `Verspätung`; or at least cue `(during)`. | likely |
| `genitive-prepositions-b2.json` | explanation | _dank der Hilfe_ is the example of the genitive, but feminine _der_ is also the dative form, so it shows neither case. | dank seines Einsatzes (genitive), dank seinem Einsatz (dative). | likely |
| `genitive-prepositions-b2.json` | `genitive-prepositions-b2-innerhalb` | The typed cue "(within)" also fits _binnen_ (formal, B2), which would be marked wrong. The explanation contains _innerhalb einer Woche_, the item's filled phrase, and B1 `linking` `innerhalb` has the same phrase. | Accept `binnen`; change the item to _innerhalb eines Monats_ or the explanation to _innerhalb der Stadt_. | likely |
| `concessive-connectors.json` | explanation | _Obgleich es regnete, gingen wir spazieren_ nearly copies the B1 `linking` `obwohl` example (_Obwohl es regnet, gehen wir spazieren_). | Obgleich er müde war, arbeitete er weiter. | likely |
| `concessive-connectors.json` | `concessive-connectors-aber` | A typed conjunction gap. Decision 7 says conjunction gaps are choice items and typed items gap the verb or _zu_. | Make it a choice item (`aber`; distractors `denn`, `sondern`, `oder`), or gap a verb. If it stays typed, `jedoch` (coordinating, no inversion) is also correct, though rare. | likely |
| `concessive-connectors.json` | explanation | "Wenngleich is more literary than obgleich": Duden marks both as gehoben, so the contrast is shaky. "After zwar ... aber, the word order does not change" is vague (a front _zwar_ does invert). | Obgleich and wenngleich are formal. … Aber takes no position: the verb comes second after the subject, as in aber er hat. | taste |
| `sodass-indem-falls.json` | explanation | _Es regnete stark, sodass…_ and _Er sparte Geld, indem…_ nearly copy B1 `linking` (_Es regnete stark, sodass wir zu Hause blieben_; _Er spart Geld, indem er selbst kocht_). The plan lists these cards for the echo check. | Der Akku war leer, sodass das Handy ausging. / Sie lernte Vokabeln, indem sie Karten schrieb. | likely |
| `sodass-indem-falls.json` | `sodass-indem-falls-zeit` | _Falls du morgen Zeit ___, ruf mich an_ nearly copies B1 `linking` `falls` (_Falls du Hilfe brauchst, ruf mich an_). | Falls du morgen Zeit ___, können wir zusammen kochen. (haben) | taste |
| `sodass-indem-falls.json` | `sodass-indem-falls-loesen` | _indem_ expresses a simultaneous means. A Perfekt _indem er lange nachgedacht hat_ is less natural. | …, indem er lange nachdachte. | taste |
| `ohne-statt-zu.json` | `ohne-statt-zu-raum`, `ohne-statt-zu-fernsehen` | The distractor `um` is grammatical (_um ein Wort zu sagen_, _um für die Prüfung zu lernen_), and only the meaning is odd. Decision 7 requires that a distractor is never correct. | Replace `um` with `dass` in both. | likely |
| `ohne-statt-zu.json` | `ohne-statt-zu-gegangen`, `ohne-statt-zu-dieb` | Two items and the explanation all use _ohne dass jemand/die Nachbarn es …_. _jemand es_ is also less natural than _es jemand_. | Vary one: Er nahm das Geld, ohne dass seine Eltern davon ___. (wissen, past), answer `wussten`. Use _ohne dass es jemand…_. | taste |
| `ohne-statt-zu.json` | `ohne-statt-zu-fernsehen` | _Er schaut Fernsehen_ is regional. Standard is _sieht fern_. | Er sieht fern, ___ für die Prüfung zu lernen. | taste |

### Batch H (points)

| File | Id | Problem | Suggested fix | Class |
| --- | --- | --- | --- | --- |
| `relative-with-preposition.json` | point | Against decision 2 (H): three of five items (`kollege` _mit dem_, `haus` _in dem_, `kinder` _mit denen_) and the explanation's two examples are the dative after a preposition, which B1 `relative-dative` already drills. There are no _über die_ / _an das_, no _dessen_/_deren_ and no _wo(r)-_ items. `kollege` nearly copies B1 _Die Kollegin, mit ___ ich arbeite_, and the explanation's _Freunde, mit denen ich reise_ is B1's _Die Freunde, mit ___ ich reise_ with its answer. | Rework toward the plan: _Das Thema, über ___ wir sprachen_ (`das`), _Die Brücke, über ___ wir fahren_ (`die`), _Der Autor, ___ Roman ich lese_ (`dessen`, choice), _Das Problem, ___ wir sprachen_ (`worüber`, cue `wo(r)- + über`). Keep `frau` and `park`. Explanation examples without _mit_ + dative. | certain |
| `relative-was-wo.json` | explanation | "Use wo for a place or a time" states time-_wo_ plainly. Decision 2 says it is taught only as colloquial. | Use wo for a place: … (For a time, wo is colloquial; in writing use als or an dem.) | likely |
| `relative-was-wo.json` | explanation | _Use wor- before a vowel: woran, worauf, worüber_ copies B1 `wo-compounds` (_Before a vowel it becomes wor-: woran, worauf, worüber_). | As in wo-compounds (B1), use wor- before a vowel. | taste |
| `relative-was-wo.json` | `relative-was-wo-dorf` | The cue "(where, one word)" excludes _in dem_, but _worin_ is also one word and grammatical, though dated. | Cue `(where)` with accepted `wo` only, which still excludes _in dem_ as two words; or accept `worin`. | taste |
| `adjectives-as-nouns.json` | explanation | The examples _etwas Neues_ and _nichts Besonderes_ are the answers to `neues` (_etwas ___ gehört_) and `besonderes` (_nichts ___ für mich_). The explanation's _die Angestellten_ also answers `angestellte`. | Use _etwas Gutes_, _nichts Wichtiges_ and _der Deutsche_ / _die Deutschen_ in the explanation. | likely |
| `adjectives-as-nouns.json` | explanation | Listing _alles_ with _etwas Neues, nichts Besonderes_ implies a strong ending (_alles Neues_). After _alles_ the ending is weak: _alles Gute_. | …after etwas, nichts and viel: etwas Gutes; after alles the weak ending: alles Gute. | likely |
| `partizip-attributes.json` | point | All five items are bare single participles (_die lachenden Kinder_), which is B1-level. B2's core is the extended attribute (_die seit Jahren steigenden Preise_). | Extend one or two items, e.g. Die seit Jahren ___ Preise machen vielen Sorgen. (steigen, Partizip I) | taste |
| `double-infinitive.json` | `double-infinitive-party` | The distractor `kommen hat können` is the regional (Austrian and southern German) order, recognised by Duden as a variant, so it is not plainly wrong. | Replace it with `hat kommen gekonnt`. | likely |
| `double-infinitive.json` | point | Decision 2 says the point owns _hätte kommen sollen_ (_wir hätten kommen sollen_), but no item or explanation sentence has the Konjunktiv II form. | Add it to the explanation, or change one typed item: Wir hätten früher ___. (losfahren, sollen), answer `losfahren sollen`. | likely |
| `double-infinitive.json` | explanation | "Lassen, sehen and hören work the same way" overstates: with _sehen_ and _hören_ the participle (_kommen gehört_) is also standard. | …and usually with lassen, sehen and hören. | taste |
| `double-infinitive.json` | `double-infinitive-haare` | Same pattern and same distractors as `lassen-causative-dach` (Perfekt + `lassen`; `lässt`, `ließ`, `lasse`). `gelassen` is the real learner error. | Distractors `gelassen`, `lässt`, `ließ`. See also `lassen-causative-dach`. | taste |

### Batch I (points)

| File | Id | Problem | Suggested fix | Class |
| --- | --- | --- | --- | --- |
| `verbs-with-prepositions-b2.json` | `verbs-with-prepositions-b2-kunden` | _sich beschweren über_ takes the accusative. _über den langen Wartezeiten_ is dative and ungrammatical. _sich beschweren über_ is also a B1 `reflexive` card. | Die Kunden beschweren sich ___ die langen Wartezeiten. Better, use a B2-only verb: Die Ministerin ging in ihrer Rede nicht ___ die Kritik ein. (`auf`; distractors `über`, `an`, `für`). | certain |
| `nouns-with-prepositions.json` | `nouns-with-prepositions-geschichte` | _Interesse für_ is also standard (Duden: Interesse an, für), so a correct typed answer is marked wrong. | Accept `für` as well, or make it a choice item without `für`. | certain |
| `nouns-with-prepositions.json` | explanation | All five item pairs (_Angst vor_, _Interesse an_, _Verantwortung für_, _Hoffnung auf_, _Ärger über_) are listed in the explanation, which shows on the point page and in feedback, so it gives every answer. "Often the same as the related verb" is contradicted by its own example (_Interesse an_, but _sich interessieren für_). | Explanation pairs that are not drilled (_die Freude an_, _die Suche nach_, _der Zweifel an_), and note that the noun's preposition may differ from the verb's (_Interesse an_, _sich interessieren für_). | likely |
| `verbs-with-prepositions-b2.json` | explanation | Same issue: the five listed verbs are exactly the five items. The second paragraph re-teaches B1 `wo-compounds`. | List undrilled verbs (_bestehen auf, sich beziehen auf, leiden unter_), and refer to wo-compounds (B1) instead of re-explaining it. | likely |
| `modal-verbs-subjective.json` | `modal-verbs-subjective-zeuge` | _Er behauptet, er will … gesehen haben_ marks the claim twice and is unnatural. After _behauptet_ the clause would use Konjunktiv I (_wolle_) at most. | Der Zeuge ___ den Täter genau gesehen haben, aber niemand glaubt ihm. (the subject claims it); answer `will`, distractors unchanged. | likely |
| `modal-verbs-subjective.json` | `modal-verbs-subjective-minister` | Without a perfect infinitive, the objective `will` (_the minister wants to resign_) and `muss` are natural sentences. Only the cue rules them out. | Laut Zeitung ___ der Minister von dem Skandal gewusst haben. (others report it) | taste |
| `futur-ii.json` | `futur-ii-verpassen` | The explanation example _Er wird den Bus verpasst haben_ is the item (_Er wird wohl den Zug ___ haben_) with its answer: a near-echo, like the batch F `passive-substitutes` rows. | Explanation: Sie wird den Termin vergessen haben. | likely |
| `lassen-causative.json` | `lassen-causative-mutter`, `lassen-causative-handy` | The explanation's _Ich lasse mein Auto reparieren_ and _Ich habe das Auto reparieren lassen_ give away `handy` (_muss ich es ___ lassen_, answer `reparieren`) and nearly copy `mutter` (_ihr Auto … reparieren_). | Explanation: Ich lasse mir die Haare schneiden. Er lässt den Hund draußen laufen. Or change `mutter` to another object (_ihre Fenster putzen_). | likely |
| `lassen-causative.json` | `lassen-causative-dach` | Decision 2 says _hat … lassen_ (the double infinitive) belongs to `double-infinitive` only. `double-infinitive-haare` already tests the same pattern with the same distractors. | Replace it with a present-tense choice item: Wir ___ das Dach nächste Woche neu decken. (`lassen`; `lässt`, `lasst`, `lasse`). Drop the Perfekt sentence from this explanation. | likely |
| `lassen-causative.json` | explanation | "The person who does the work is not named, or is added with von or durch": with _lassen_ the doer is usually an accusative object (_Ich lasse den Mechaniker kommen_), as in the `arzt` item, and _durch_ is rare. | …is often not named. If named, it is an accusative object (Er ließ den Arzt kommen) or added with von. | likely |
| `lassen-causative.json` | `lassen-causative-arzt` | "had the doctor come" is understandable but stiff. | Yesterday he sent for the doctor. | taste |
| `nouns-with-prepositions.json` | `nouns-with-prepositions-kinder` | The id says _kinder_, but the sentence is about _die Klasse_. It has not shipped yet. | Rename the id to `nouns-with-prepositions-klasse`. | taste |
| `nouns-with-prepositions.json` | point | _Angst vor_ and _Interesse an_ are A2 to B1 collocations. | Swap one typed item for a B2 noun: _die Abhängigkeit von_, _die Bereitschaft zu_ (both in the B2 deck; check for echoes). | taste |

No other problems. All other articles, plurals, verb forms and alternatives are correct, and so are the n-declension plurals (_Zeitzeuge_, _Algorithmus_ → _Algorithmen_, _Rhythmus_ → _Rhythmen_), the _der Glaube_ lemma and the adjectival _Beamter_. Every other distractor is wrong for its sentence and cue, and every other typed answer is the only correct form for its cue.

### Batches B to E and G to I summary

- Certain: 4 (`nominalisation` explanation, `relative-with-preposition` point scope and echoes, `verbs-with-prepositions-b2-kunden`, `nouns-with-prepositions-geschichte`)
- Likely: 50 (decks 30, points 20)
- Taste: 38 (decks 24, points 14)
