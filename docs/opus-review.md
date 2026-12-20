# German content review (A1–B2)

Full read of `content/` at commit `af5df6a`: 1,716 words and 81 grammar points across A1, A2, B1 and B2. It covers the language only: German, English, glosses, answer keys, explanations and fit for level. No content has been changed.

> **Status:** resolved by plan 38 (`docs/plans/38-content-review-fixes.md`). Every row of sections 1–5 is applied except Taste (section 6), the `abgeordnete`/`vorgesetzte` feminine forms, the `wie viele` card and the Lust/Wunsch moves (see the plan's Decisions).

## Verdict

The content is good and mostly at the right level. I found **no wrong article, plural or verb form** in any level. What needs attention, in order:

1. **A small set of errors**, the worst being a wrong comma rule in B1 `infinitive-zu`.
2. **Correct answers marked wrong.** Many cards reject a common synonym. This is the most frequent problem a learner will meet.
3. **Gaps in the basics.** Accusative pronouns (_ihn_, _mich_), word order and accusative prepositions have no grammar point at A1 or A2, and a few very common words (_Name_, _leben_, _öffnen_) are in no deck.

Classes: **certain** is an error, **likely** is a clear improvement, **taste** is optional.

**Basis:** these are my own language judgements; nothing was looked up in Duden or an official word list. Level claims are therefore judgement too. Missing words and the main table of alternatives were checked by script. Suggestions that the plan 37 deviations record as deliberately not applied are not repeated.

## 1. Certain

| Level | File | Id | Problem | Suggested fix |
| --- | --- | --- | --- | --- |
| B1 | `grammar/infinitive-zu.json` | point | The explanation says a comma is required "before one that opens the sentence". When the infinitive group opens the sentence, the comma comes **after** it: _Deutsch zu lernen, macht Spaß._ The paragraph is also too dense for B1. | Replace the paragraph with: "Put a comma between the infinitive group and the rest of the sentence: Er versucht, Deutsch zu lernen. With a bare zu + infinitive it is optional. Use none with sein, haben, brauchen, scheinen or pflegen: Er scheint zu schlafen." |
| A1 | `words/questions.json` | `wie-viel` | The gloss includes "how many", which is _wie viele_. | Gloss "how much". |
| A1 | `words/clock.json` | `mittag` | _Zu Mittag essen_ means "to have lunch", not "to eat at midday". | Am Mittag esse ich Suppe. |
| A2 | `words/doctor.json` | `grippe` | Tenses clash: _ist geblieben, weil er die Grippe hat_. | Er ist zu Hause geblieben, weil er die Grippe hatte. / He stayed at home because he had the flu. |
| A2 | `words/small-words.json` | `mehr` | The gloss is "more" but the example shows _nicht mehr_ ("no longer"). | Ich brauche mehr Zeit. / I need more time. |
| A2 | `words/phrases.json` | `wie-geht-es-ihnen`, `koennten-sie-mir-bitte-helfen`, `koennen-sie-das-bitte-wiederholen` | The gloss ends in "?" but the German does not, and marking does not ignore punctuation. A learner who correctly types the question mark is marked wrong. | Add the form with "?" as an alternative. |
| A2 | `grammar/modals-past.json` | `modals-past-sollen` | _Früher_ here means "in the past", not "earlier". | In the past, he was supposed to practise the piano every day. |
| A2 | `grammar/imperative.json` | `imperative-zumachen` | Only `mach` is accepted; _Mache_ is also correct. | Accept `mach` and `mache`. |
| B2 | `words/nouns-prepositions.json` | `hinweis` | "The indication of the danger" is not natural English. | The warning about the danger unfortunately came too late. Gloss "hint / warning (about)". |

## 2. Likely: accept common synonyms

An en-de card shows only the English, so a learner who knows another correct word is marked wrong. Each row below can go in `alternatives`. By script, each target exists, does not have the alternative yet, and does not clash with another lemma in its deck.

**†** marks words the site itself teaches at another level. Do these first: the learner is marked wrong for something the site taught them.

### A1

| Card | Add |
| --- | --- |
| `hundert` | einhundert |
| `bezahlen` | zahlen |
| `geschaeft` | der Laden |
| `bad` | das Badezimmer |
| `gern` | gerne |
| `reisepass` | der Pass |
| `nie` | niemals |
| `fahrrad` | das Rad |
| `medikament` | die Medizin |
| `stift` | der Kugelschreiber |
| `sofa` | die Couch |
| `landkarte`, `speisekarte` | die Karte |
| `tschuess` | Tschüs |

### A2

| Card | Add |
| --- | --- |
| `anfangen` | beginnen † (the B1 card for _beginnen_ already accepts _anfangen_) |
| `dort` | da |
| `nah` | nahe |
| `bibliothek` | die Bücherei |
| `ausweis` | der Personalausweis |
| `fest` | die Feier |
| `es-tut-mir-leid` | Tut mir leid |
| `ich-haette-gern` | Ich hätte gerne |
| `etage`, `stock` | das Stockwerk |

### B1

| Card | Add |
| --- | --- |
| `preisnachlass` | der Rabatt † |
| `tatsaechlich` | wirklich † |
| `vorstellung` | die Aufführung † |
| `universitaet` | die Uni |
| `referat` | der Vortrag, die Präsentation |
| `stadtteil` | das Stadtviertel, das Viertel |
| `verschieden` | unterschiedlich |
| `experiment` | der Versuch |
| `weltraum` | das Weltall, das All |
| `zeitschrift` | das Magazin |
| `mutig` | tapfer |
| `passieren` | geschehen |
| `anzahl` | die Zahl |
| `frieden` | der Friede |
| `zuverlaessig` | verlässlich |

### B2

| Card | Add |
| --- | --- |
| `auffuehrung` | die Vorstellung † |
| `insbesondere` | besonders †, vor allem |
| `zudem` | außerdem †, darüber hinaus |
| `zunaechst` | zuerst † |
| `anwalt` | der Rechtsanwalt, die Rechtsanwältin |
| `haushalt` | das Budget, der Etat |
| `herstellen` | produzieren |
| `schlussfolgern` | folgern |
| `einwanderung` | die Zuwanderung, die Immigration |
| `staatsbuergerschaft` | die Staatsangehörigkeit |
| `selbstbewusstsein` | das Selbstvertrauen |
| `atomkraft` | die Kernkraft, die Kernenergie, die Atomenergie |
| `windkraft` | die Windenergie |
| `erdoel` | das Rohöl |
| `landwirt` | der Bauer, die Bäuerin |
| `duerre` | die Trockenheit |
| `artenvielfalt` | die Biodiversität |
| `abholzung` | die Entwaldung |
| `brauch` | die Sitte |
| `epoche` | das Zeitalter |
| `hochsaison` | die Hauptsaison |
| `spitzensport` | der Leistungssport |
| `wandel` | die Veränderung |
| `sich-veraendern` | sich ändern |
| `anstieg` | die Zunahme |
| `rueckgang` | die Abnahme |
| `auswirkung` | die Wirkung, der Effekt |
| `folge` | die Konsequenz |
| `grundlage` | die Basis |
| `gegensatz` | der Kontrast |
| `augenblick` | der Moment |
| `gespraech` | die Unterhaltung |
| `ueberpruefen` | prüfen, kontrollieren |
| `erheblich` | beträchtlich |
| `begabt` | talentiert |
| `dagegen` | hingegen |
| `ohnehin` | sowieso |
| `folglich` | infolgedessen |
| `in-erwaegung-ziehen` | in Betracht ziehen, erwägen |

**Regional or looser synonyms** (not script-checked; check for clashes before adding): `samstag` / der Sonnabend, `fruehling` / das Frühjahr, `strassenbahn` / die Tram, `pullover` / der Pulli, `meer` / die See, `krankenhaus` / die Klinik, `danach` / nachher, `muell` / der Abfall, `quittung` / der Beleg.

**Feminine forms** are uneven. `schueler` and `kellner` (A1) do not accept _die Schülerin_ and _die Kellnerin_. At A2, _Patient_, _Spieler_, _Teilnehmer_, _Zahnarzt_, _Vermieter_ and _Fußgänger_ are also handled inconsistently. Pick one rule: accept the feminine form where the gloss is neutral, and write "(male)" in the gloss where it is not accepted.

## 3. Likely: gaps in coverage

These are the largest content recommendations. The first three matter most.

### Grammar

| Level | Missing | Recommendation |
| --- | --- | --- |
| A1 | Accusative personal pronouns (_mich, dich, ihn, sie, es_). The nominative appears in the verb points, the dative in A2 `dative-verbs`, and _mich / dich_ only as reflexives; the object pronoun _ihn_ is taught nowhere. | One A1 point: _Ich sehe ihn. Er ruft mich an._ |
| A1 | Word order: verb second (_Heute gehe ich …_) and yes/no questions (_Kommst du?_). | One point for each. |
| A2 | Accusative prepositions: _für, ohne, gegen, durch, um_. | One A2 point. |
| A2 | _dieser_, _welcher_, _jeder_ and _man_. | One point on _dieser / welcher / jeder_; _man_ as a word card. |
| A2/B1 | Adjective endings after _der/ein-_ are incomplete: feminine and neuter accusative _-e_ after _der_-words, and the genitive, are taught nowhere. A2 says "Other cases are not covered here", and B1 adds only endings without an article. | Add the accusative to A2 `adjective-endings`, with a neuter _das_ item (_das neue Haus_). Add the genitive at B1. |
| B1 | _nicht nur … sondern auch_: not taught, though a B2 `ethics` example uses it. | Add to `two-part-connectors`. Consider _einerseits … andererseits_ too. |
| B1 | _nicht brauchen … zu_. | An item in `infinitive-zu` (_Du brauchst nicht zu kommen._). |
| B2 | _als ob_ + Konjunktiv II. | A B2 point. It is the clearest gap at this level. |
| B2 | Passive with Konjunktiv II (_Das müsste geprüft werden_; _wäre gebaut worden_). | Extend a passive point or add one. |
| B2 | Noun–verb phrases (_eine Entscheidung treffen_) appear only as vocabulary. | Optional point. |

### Vocabulary

**In no deck at any level:** _der Name_, _das Telefon_, _die Telefonnummer_ / _die Nummer_, _das Mittagessen_, _das Abendessen_, _leben_, _öffnen_. All are A1 words. Add them.

**Taught later than they should be:**

| Now | Belongs at | Words |
| --- | --- | --- |
| A2 | A1 | Zeit, Hunger, Durst, Junge, Mädchen, Freundin, hier, links, rechts, Adresse, Geburtstag, Frühstück, Brötchen |
| A2 | A1 | können, möchten, in, an, auf, anrufen, aufstehen, einkaufen. A1 grammar already drills these, but the cards come at A2. |
| B1 | A1–A2 | einfach, beginnen, schließen, Student, Nudel, Zwiebel, Freizeit, frisch, trocken, Temperatur |
| B2 | B1 or lower | Angebot, Baustelle, Gespräch, Kultur, Religion, König, Bauernhof, Märchen, übersetzen, Tunnel, Wunsch, Lust, verlängern, verschieben, erledigen |

Each word has one owning deck, so this means moving it, not adding it twice. Keep its id so that learner progress is kept. If you move only one group, move the words A1 grammar already uses.

## 4. Likely: words

| Level | File | Id | Problem | Suggested fix |
| --- | --- | --- | --- | --- |
| A1 | `school.json` | `hausaufgabe` | The singular is unusual in this sentence. | Ich mache meine Hausaufgaben. |
| A2 | `everyday-nouns.json` | `vormittag` | "Late morning" is too narrow. | Gloss "morning (before noon)"; example "In the morning I have lessons." |
| A2 | `communication.json` | `bitten` | The card does not show that the verb needs _um_. | Gloss "to ask (for something, um + acc.)". |
| A2 | `modals.json` | `moechten` | The gloss "would like to" does not fit the example "would like a coffee". | Gloss "would like (to)". |
| B1 | `economy.json`, `home-life.json`, `science.json` | `schulden`, `nebenkosten`, `kenntnisse` | Plural-only nouns without an article, while _die Eltern_, _die Leute_, _die Möbel_, _die Ferien_ and _die Daten_ have one. | Treat them all the same way. |
| B1 | `reflexive.json` | `sich-konzentrieren` | "(oneself)" is odd English here. | Gloss "to concentrate". |
| B1 | `verbs.json` | `erreichen` | The example means "catch", which the gloss does not cover. | Gloss "to reach / to achieve / to catch (a train)". |
| B2 | `verbs-prepositions-b2.json` | all | The case is not shown, although B1 `verbs-prepositions` does show it. | Add it to each gloss; see the list below. |
| B2 | `verbs-prepositions-b2.json` | `sich-handeln-um` | Only used with _es_, and the card does not say so. | Gloss "to be a matter of (only with es, + acc.)". |
| B2 | `nouns-prepositions.json` | all | The deck exists to teach the German preposition, but the card shows only the English one. | Put it in each gloss; see the list below. |
| B2 | `politics.json` | `abgeordnete` | An adjectival noun: _der Abgeordnete_ but _ein Abgeordneter_. The card shows only the first form. `vorgesetzte` already shows both, through _Mein Vorgesetzter_. | Use an example with _ein_: _Ein Abgeordneter der Opposition stellte eine Frage._ |
| B2 | `development.json` | `fortsetzung` | The gloss says "continuation", the example "sequel". | Gloss "continuation / sequel". |
| B2 | `infrastructure.json` | `baustelle` | The gloss says "building site", the example "roadworks". | Gloss "building site / roadworks". |
| B2 | `infrastructure.json` | `leitung` | _Das Wasser fiel aus_ is not idiomatic. | … und die Wasserversorgung fiel aus. |
| B2 | `finance.json` | `zins` | The plural is usual for loans. | Bei diesem Kredit sind die Zinsen in den ersten fünf Jahren fest. |

**Verbs (case to show):** _beruhen auf_, _bestehen auf_, _abhängen von_, _führen zu_, _leiden unter_, _sich ergeben aus_, _zweifeln an_ take the dative. _verzichten auf_, _hinweisen auf_, _sich beziehen auf_, _sich handeln um_ take the accusative.

**Nouns (preposition to show):** Lust **auf** + acc., Interesse **an** + dat., Hinweis **auf** + acc., Abhängigkeit **von** + dat., Zustimmung **zu** + dat., Beteiligung **an** + dat., Wunsch **nach** + dat., Sehnsucht **nach** + dat., Neigung **zu** + dat., Bereitschaft **zu** + dat., Fähigkeit **zu** + dat.

## 5. Likely: grammar points

| Level | File | Id | Problem | Suggested fix |
| --- | --- | --- | --- | --- |
| A1 | `separable-verbs.json` | items | Every item gaps the stem, never the prefix, so the learner never has to place the prefix. | Gap the prefix in at least one: _Ich stehe um sieben Uhr ___. (aufstehen)_ → _auf_. |
| A1 | `possessives.json` | point | Lists _euer_ but not its irregular form: the second _e_ drops before an ending (_eure_, _euren_). No item covers _euer_. | Add "euer loses an e: eure Schwester" and one item. |
| A2 | `dative-articles.json` | `dative-articles-einem` | "I give a man the book" is an unnatural sentence. | _Ich gebe ___ Freund das Buch. (mein)_ → _meinem_; distractors _meinen, meiner, mein_; change `noun` to _Freund_. |
| A2 | `dative-articles.json` | `dative-articles-mit` | The explanation's example _mit dem Bus_ gives the answer away. | Use another example there, such as _mit dem Zug_. |
| A2 | `prepositions-direction.json` | point | Covers only _in, an, auf_. | Add: "über, unter, vor, hinter, neben and zwischen work the same way." |
| A2 | `modals-past.json` | `modals-past-muessen` | "Had to work for a long time" is stiff English. | Yesterday I had to work late. |
| B1 | `wo-compounds.json` | `wo-compounds-mit` | "What do you go to work with? With the bike." is not natural English. | How do you get to work? By bike. |
| B1 | `n-declension.json` | point | The last sentence ("The noun carries the case ending, so the article rules do not change") is unclear. _Name_ (_den Namen, des Namens_) is missing. | Replace it with: "The article changes as usual. A few, such as der Name, add -ns in the genitive: des Namens." |
| B2 | `relative-with-preposition.json` | items | One possessive item (_dessen_) and none for _deren_, though the explanation teaches both. | Add a _deren_ item, or use it to replace one of the two _über_ items: _Die Autorin, für ___ Roman sich alle interessieren, kommt aus Wien._ |
| B2 | `lassen-causative.json` | point | _Ich lasse den Mechaniker kommen_ does not show work being done. | Ich lasse den Mechaniker das Auto reparieren. |

Replace items with new ids; never reuse an old one. Check new explanation text against the 300-character limit, and the determiner count if an item with `noun` is added or removed.

## 6. Taste

- **A1** `regnen` uses _soll_ in its example; _Es regnet heute_ is simpler. _Die Kartoffel ist rund_ is an odd thing to say.
- **A1** _Hallo_ is neutral, not strictly informal.
- **A1** Several examples recur across decks (_Der Apfel ist rot_, _Ich bin müde_, _Ich weiß es nicht_, _Ich lerne Deutsch_, _Obst ist gesund_). Varying them gives more exposure for free.
- **A1** `prepositions-place` could mention _zwischen_ and _über_.
- **A2** `gerade`: "just now / at the moment" fits _Er telefoniert gerade_ better than "just now".
- **B2** `fluechtling`: many speakers and institutions now prefer _Geflüchtete_; worth an alternative gloss note. _Erstaunlich gut Deutsch_ in the example can read as patronising; drop _erstaunlich_.
- **B2** `lebensraum`: the animal is the European hamster (_Feldhamster_), not simply "hamster".

## Suggested order of work

1. Section 1 (nine rows, quick).
2. The † synonyms, then the rest of section 2. Content only, with no effect on progress.
3. The seven missing A1 words, then the accusative-pronoun, word-order and accusative-preposition points.
4. Sections 4 and 5.
5. Moving words between levels, and the B1 and B2 grammar additions.
