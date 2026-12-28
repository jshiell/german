# Plan 84: Correct the content and accept correct synonyms

## Problem

To-do items 25 to 29 (`docs/todo.md:53-96`): explanations that are wrong or too absolute, prompts that mislead, wrong or ambiguous glosses, unnatural English, and en-de cards that reject a correct synonym. The tables in the cycles give each change against the current text.

Found while checking the text:

- An en-de card shows the gloss and accepts the lemma, its article form and `alternatives` (`src/lib/flashcards/typed.ts:45-53`). So a synonym is one entry in `alternatives`, content only (`docs/agents/content.md:7`).
- Three of item 29's answers cannot be written today. The schema compares alternatives without their article (`src/lib/content/schema.ts:78-92`), so "die Vorgesetzte" repeats the lemma of der Vorgesetzte, the same for Abgeordnete, and "die Angestellte" repeats "der Angestellte". "die Vorgesetzte" is rejected as an answer now.
- "die Kellnerin" is an accepted answer for "waiter" (`content/a1/words/restaurant.json:33`), and no card teaches it.
- Every level is released (`content/levels.json`), so a changed or new word must ship with `reviewed: true`.
- No test pins any English or explanation text changed here. The e2e tests use `e2e/content/`. A trial run of this wording passed `validate-content` (the schema and lint rules) and the `src/lib` unit tests, except `agents-doc.test.ts`, which could not run in the copy without git. The trial left out the three answers above, which need cycle 1.

## Decisions

Recommendations, open to the user's override at approval.

- **Who reviews the new wording?** The user, by approving this plan. Changed entries keep their `reviewed` flag (reviewed stays `true`, draft stays `false`). The new Kellnerin card ships as `reviewed: true`.
  - Not taken: marking changed entries unreviewed, which a released level does not allow for words.
- **Sharper gloss or more answers (item 29)?** Accept every listed pair, the "less certain" ones too. Where item 27 also sharpens the gloss (Besprechung), do both.
  - Not taken: narrowing the gloss for the less certain pairs; each still has a learner who is right and marked wrong.
- **der/die pairs of one noun.** A repeated bare form is allowed only when one of the two is der and the other die, for nouns naming a man or a woman (the validator cannot check that part). `das Team` beside `der Team` stays rejected, as its test requires (`src/lib/content/validate.test.ts:541`).
  - Not taken: leaving the three answers out, which leaves item 29 part done.
- **Dictation with the other article.** Dictation says "der Vorgesetzte", so typing "die Vorgesetzte" there is wrong. The bare word stays right, as now.
  - Not taken: accepting it, which needs no code but marks an unheard article right.
- **Words that share a meaning.** nachweisen and beweisen, and Gebiet and Gegend, accept each other. Arbeitsplatz and Stelle are in one deck, where the schema forbids that, so the glosses separate them.
- **Freundin.** Also change it, to "friend (female) / girlfriend", to match Freund.
- **n-declension-nachbar and time-clauses-kochen (drafts).** Replace each with a new sentence under a new id. Both are unreviewed, and a new noun or verb changes the id's last word anyway.
  - Not taken: accepting "Nachbar", which would accept copying the cue.
- **Glosses in B2 that are too vague.** Add a short bracketed hint or a narrower English word. None contains the German answer.
- **Glossary "of the …" meanings.** Fix only the two drafts item 27 names (fehlers, gebäudes). About twenty reviewed entries also start "of the"; they are left, and listed in a new to-do item.
  - Not taken: fixing all of them here, which widens the plan into a glossary pass.
- **"würde gebaut".** Lead with it and keep "würde gebaut werden" as also met.

## Cycles (one commit each, suite green at every commit)

Content-only cycles with no new test are guards: `validate-content` and `src/lib/content/seed.test.ts` cover the rules, and a test repeating the new English would prove nothing. `npm run verify` before each commit.

1. **Allow der/die pairs.** Red: in `src/lib/content/validate.test.ts`, a word "der Vorgesetzte" with alternative "die Vorgesetzte" validates, and so does a word with alternatives "der Angestellte" and "die Angestellte". The existing rejections stay; new guard rows show that the same form twice, and das beside der or die, are still rejected. Change: the duplicate check in `src/lib/content/schema.ts:78-92`.
2. **Dictation keeps its article.** Red: in `src/lib/flashcards/typed.test.ts`, `markHeard` rejects "die Vorgesetzte" for der Vorgesetzte and still accepts "Vorgesetzte" and "der Vorgesetzte". Change: `markHeard` (`src/lib/flashcards/typed.ts:32-38`) drops an alternative that is the lemma under another article.
3. **Waiter and waitress.** Red: in `src/lib/content/seed.test.ts`, on the real A1 restaurant deck, the waiter en-de card rejects "die Kellnerin" and a waitress card accepts it. Change `content/a1/words/restaurant.json:27-36`: gloss "waiter (male)", no `alternatives`; add after it `kellnerin`, die Kellnerin, plural Kellnerinnen, "waitress", "Die Kellnerin bringt das Essen." / "The waitress brings the food.", reviewed.
4. **A1 synonyms.** Red: a table in `seed.test.ts` of level, deck, word id and answer, each marked correct by `markTyped`, starting with the A1 rows.

| Card | Add to `alternatives` | At |
|---|---|---|
| welcher | welche, welches | `content/a1/words/questions.json:70` |
| die Hausaufgabe | die Hausaufgaben | `content/a1/words/school.json:84` |

5. **A2 synonyms.** Red: add the A2 rows to the table.

| Card | Add to `alternatives` | At |
|---|---|---|
| Ich hätte gern | Ich möchte | `content/a2/words/phrases.json:54` |
| Das stimmt | Das ist richtig, Stimmt | `content/a2/words/phrases.json:46` |
| Das macht nichts | Macht nichts | `content/a2/words/phrases.json:27` |
| Herzlichen Glückwunsch | Glückwunsch, Herzliche Glückwünsche | `content/a2/words/phrases.json:112` |
| die Besprechung | die Sitzung, das Treffen | `content/a2/words/office.json:32` |
| die Firma | das Unternehmen | `content/a2/words/office.json:89` |
| der Ofen | der Backofen | `content/a2/words/kitchen.json:92` |
| schicken | senden | `content/a2/words/mail.json:71` |
| bekommen | erhalten, kriegen | `content/a2/words/irregular.json:175` |
| allein | alleine | `content/a2/words/adverbs.json:78` |
| wieder | noch einmal | `content/a2/words/adverbs.json:54` |
| zuerst | erst | `content/a2/words/connectors.json:76` |
| das Hähnchen | das Huhn | `content/a2/words/food.json:38` |
| die Leute | die Menschen | `content/a2/words/people.json:39` |
| putzen | sauber machen, reinigen | `content/a2/words/everyday-verbs.json:95` |
| lustig | witzig | `content/a2/words/character.json:22` |
| die Quittung | der Bon | `content/a2/words/money.json:72` |

6. **B1 synonyms.** Red: add the B1 rows.

| Card | Add to `alternatives` | At |
|---|---|---|
| das Gebiet | die Gegend | `content/b1/words/geography.json:97` |
| die Gegend | das Gebiet | `content/b1/words/home-life.json:137` |
| gerecht | fair | `content/b1/words/qualities.json:18` |
| diskutieren | besprechen | `content/b1/words/discussion.json:31` |
| nachdenken | überlegen | `content/b1/words/separable-verbs.json:152` |
| vorhaben | planen | `content/b1/words/separable-verbs.json:62` |
| leihen | ausleihen | `content/b1/words/verbs-life.json:6` |
| ändern | verändern | `content/b1/words/verbs.json:126` |
| bedeuten | heißen | `content/b1/words/verbs.json:64` |
| besonders | vor allem | `content/b1/words/adverbs.json:17` |
| sogar | selbst | `content/b1/words/adverbs.json:130` |
| plötzlich | auf einmal | `content/b1/words/adverbs.json:51` |
| der Geschirrspüler | die Geschirrspülmaschine | `content/b1/words/appliances.json:19` |
| der Arbeitnehmer | der Angestellte, die Angestellte | `content/b1/words/work.json:20` |
| herunterladen | downloaden | `content/b1/words/internet.json:60` |
| die Webseite | die Internetseite | `content/b1/words/internet.json:6` |
| sich entscheiden | beschließen | `content/b1/words/reflexive.json:102` |
| sich bedanken | danken | `content/b1/words/reflexive.json:164` |
| die Ware | die Waren | `content/b1/words/shopping.json:99` |
| die Überschwemmung | das Hochwasser | `content/b1/words/environment.json:134` |
| die Verschmutzung | die Umweltverschmutzung | `content/b1/words/environment.json:44` |
| die Innenstadt | das Zentrum | `content/b1/words/city.json:6` |
| das Reiseziel | das Ziel | `content/b1/words/travel.json:6` |
| der Fahrkartenautomat | der Ticketautomat | `content/b1/words/public-transport.json:97` |
| das Gehirn | das Hirn | `content/b1/words/body.json:84` |

7. **B2 synonyms.** Red: add the B2 rows.

| Card | Add to `alternatives` | At |
|---|---|---|
| nachweisen | beweisen | `content/b2/words/research.json:122` |
| beweisen | nachweisen | `content/b2/words/law.json:138` |
| leiden unter | leiden an | `content/b2/words/verbs-prepositions-b2.json:112` |
| beruhen auf | basieren auf | `content/b2/words/verbs-prepositions-b2.json:6` |
| sich ergeben aus | resultieren aus | `content/b2/words/verbs-prepositions-b2.json:129` |
| die Beteiligung | die Teilnahme | `content/b2/words/nouns-prepositions.json:69` |
| das Vorstellungsgespräch | das Bewerbungsgespräch | `content/b2/words/careers.json:6` |
| der Vorgesetzte | die Vorgesetzte | `content/b2/words/careers.json:32` |
| dagegen | andererseits | `content/b2/words/connectors-adverbs.json:29` |
| bedauern | bereuen | `content/b2/words/attitudes.json:130` |
| die Einstellung | die Haltung | `content/b2/words/attitudes.json:6` |
| die Begeisterung | der Enthusiasmus | `content/b2/words/attitudes.json:44` |
| die Heimat | das Heimatland | `content/b2/words/migration.json:44` |
| die Aufenthaltserlaubnis | die Aufenthaltsgenehmigung | `content/b2/words/migration.json:96` |
| die Herkunft | der Ursprung | `content/b2/words/migration.json:123` |
| der Verbrauch | der Konsum | `content/b2/words/energy.json:71` |
| einsparen | sparen | `content/b2/words/energy.json:120` |
| der Ausstoß | die Emission | `content/b2/words/energy.json:131` |
| die Produktion | die Herstellung | `content/b2/words/business.json:58` |
| die Branche | der Sektor | `content/b2/words/business.json:45` |
| das Benehmen | das Verhalten | `content/b2/words/behaviour.json:6` |
| der Zins | die Zinsen | `content/b2/words/finance.json:19` |
| das Bündnis | die Allianz | `content/b2/words/politics.json:98` |
| der Abgeordnete | die Abgeordnete | `content/b2/words/politics.json:19` |
| das Gleichgewicht | die Balance | `content/b2/words/lifestyle.json:6` |
| hervorrufen | provozieren | `content/b2/words/cause-effect.json:118` |
| vorangehen | vorausgehen | `content/b2/words/time-sequence.json:118` |
| der Urlaubsort | der Ferienort | `content/b2/words/tourism.json:105` |
| die Anreise | die Hinreise | `content/b2/words/tourism.json:118` |
| ausbauen | erweitern | `content/b2/words/infrastructure.json:70` |
| der Wandel | die Änderung | `content/b2/words/development.json:6` |
| unerlässlich | unverzichtbar | `content/b2/words/adjectives-formal.json:18` |
| ausreichend | genügend | `content/b2/words/adjectives-formal.json:62` |
| vorläufig | provisorisch | `content/b2/words/adjectives-formal.json:95` |
| umstritten | kontrovers | `content/b2/words/adjectives-formal.json:40` |
| grundsätzlich | prinzipiell | `content/b2/words/adjectives-formal.json:106` |
| begrenzt | beschränkt | `content/b2/words/adjectives-participles.json:84` |
| die Wohnungsnot | der Wohnungsmangel | `content/b2/words/urban-planning.json:18` |

8. **Relative pronoun cue.** Red: in `seed.test.ts`, no typed item is cued "(relative pronoun)". Change: the six items in `content/b1/grammar/relative-{nominative,accusative,dative}.json` take "(a form of der, die or das)".
9. **aufgrund.** Red: in `seed.test.ts`, `genitive-prepositions-wegen-kaelte` accepts "aufgrund" and "auf Grund". Change: add both to `accepted` in `content/b1/grammar/genitive-prepositions.json:39`.
10. **Other misleading prompts (guard).**

| Item | Now | New | At |
|---|---|---|---|
| modal-wollen-sollen-sollst | You should drink more water. | You are supposed to drink more water. | `content/a2/grammar/modal-wollen-sollen.json:17` |
| modal-wollen-sollen-ihr | You (all) are supposed to come early tomorrow. | You (all) are supposed to come tomorrow morning. | `content/a2/grammar/modal-wollen-sollen.json:51` |

The two phrase glosses with Sie are in the first gloss table (cycle 11). The two drafts, both `reviewed: false`: time-clauses-arbeiten is a choice item, accepted "Während", distractors "Bis", "Ob", "Dass"; n-declension-tourist is a typed item.


| Draft now | Becomes | At |
|---|---|---|
| time-clauses-kochen: ___ ich koche, hört er Musik. (while) / While I cook, he listens to music. | time-clauses-arbeiten: ___ sie arbeitet, spielt ihr Sohn im Garten. (while) / While she works, her son plays in the garden. | `content/b1/grammar/time-clauses.json:61` |
| n-declension-nachbar: Ich helfe dem ___ im Garten. (der Nachbar) / I am helping the neighbour in the garden. | n-declension-tourist: Sie zeigt dem ___ den Weg. (der Tourist) / She shows the tourist the way. Accepted: Touristen. | `content/b1/grammar/n-declension.json:59` |

11. **Glosses, A1 to B1 (guard).**

| Word | Now | New | At |
|---|---|---|---|
| der Freund | friend | friend (male) / boyfriend | `content/a1/words/family.json:129` |
| die Freundin | friend (female) | friend (female) / girlfriend | `content/a1/words/family.json:171` |
| die Stadt | city | town / city | `content/a1/words/town.json:6` |
| die Uhr | clock / o'clock | clock / watch / o'clock | `content/a1/words/clock.json:6` |
| der Teppich | rug | rug / carpet | `content/a1/words/furniture.json:77` |
| der Stock | storey (im ersten Stock) | storey / floor of a building | `content/a2/words/housing.json:56` |
| die Krankenkasse | health insurance | health insurance company | `content/a2/words/housing.json:99` |
| die Besprechung | meeting | meeting (at work) | `content/a2/words/office.json:32` |
| aufhören | to stop | to stop (doing something) | `content/a2/words/separable.json:24` |
| die Ferien | holidays | (school) holidays | `content/a2/words/holiday.json:118` |
| oben | up / above | upstairs / at the top | `content/a2/words/small-words.json:128` |
| unten | down / below | downstairs / at the bottom | `content/a2/words/small-words.json:136` |
| die Post | post office / mail | post / post office | `content/a2/words/mail.json:6` |
| Könnten Sie mir bitte helfen | Could you help me, please? | Could you help me, please? (formal) | `content/a2/words/phrases.json:66` |
| Können Sie das bitte wiederholen | Can you repeat that, please? | Can you repeat that, please? (formal) | `content/a2/words/phrases.json:78` |
| wahrscheinlich | probable | probable / probably | `content/b1/words/adjectives.json:6` |
| das Gebiet | territory | area / territory | `content/b1/words/geography.json:97` |
| das Glück | luck | luck / happiness | `content/b1/words/qualities.json:40` |
| wählen | to vote / to elect | to choose / to vote / to elect | `content/b1/words/offices.json:84` |
| sich vorstellen | to introduce oneself | to introduce oneself / to imagine | `content/b1/words/reflexive.json:130` |
| das Zeugnis | reference / certificate | reference / certificate / school report | `content/b1/words/work.json:87` |
| der Arbeitsplatz | workplace | workplace / job (position held) | `content/b1/words/work.json:138` |

12. **Glosses, B2, and the glossary (guard).**

| Word | Now | New | At |
|---|---|---|---|
| der Anteil | share | share (proportion of a whole) | `content/b2/words/comparison.json:32` |
| die Anbindung | connection (transport) | link to the transport network | `content/b2/words/infrastructure.json:111` |
| die Laufzeit | duration (term) | term (how long a contract runs) | `content/b2/words/time-sequence.json:92` |
| die Bedingung | condition | condition (requirement to be met) | `content/b2/words/cause-effect.json:33` |
| der Anlass | occasion | occasion (what prompts an event) | `content/b2/words/cause-effect.json:20` |
| die Abstimmung | vote | vote (a ballot on a question) | `content/b2/words/politics.json:124` |
| der Beschluss | resolution | resolution (formal decision of a body) | `content/b2/words/politics.json:111` |
| anerkennen | to recognise | to recognise (accept as valid) | `content/b2/words/verbs-prefix.json:6` |
| beantragen | to apply for | to apply for (a visa or permit) | `content/b2/words/verbs-formal.json:6` |
| veranlassen | to arrange | to arrange for (something to be done) | `content/b2/words/verbs-formal.json:39` |
| beanstanden | to complain about | to find fault with (formal) | `content/b2/words/verbs-formal.json:83` |
| nachweisen | to establish (prove) | to prove (with evidence) | `content/b2/words/research.json:122` |
| die Figur | character | character (in a story) | `content/b2/words/literature.json:19` |
| der Genuss | pleasure | pleasure (from savouring something) | `content/b2/words/lifestyle.json:66` |
| der Brennstoff | fuel | fuel (burned for heat) | `content/b2/words/energy.json:58` |
| die Überzeugung | conviction | conviction (firm belief) | `content/b2/words/attitudes.json:19` |
| die Rücksicht | consideration | consideration (for other people) | `content/b2/words/behaviour.json:18` |
| die Aufführung | performance | performance (on stage) | `content/b2/words/culture.json:18` |
| die Auflage | circulation | circulation / print run | `content/b2/words/press.json:93` |
| sich verändern | to change | to change (become different) | `content/b2/words/development.json:124` |

| Form | Field | Now | New | At |
|---|---|---|---|---|
| ticket (draft) | article |  | das | `content/a2/glossary.json:1894` |
| lasse (draft) | meaning | let, have (something done) | let, have (something done); leave | `content/b2/glossary.json:5978` |
| gefreut (draft) | meaning | pleased | pleased; looked forward | `content/b2/glossary.json:5918` |
| darum (draft) | meaning | for it; therefore | for it; about it; therefore | `content/b2/glossary.json:5900` |
| fehlers (draft) | meaning | of the mistake, fault | mistake's, fault's | `content/b2/glossary.json:5888` |
| gebäudes (draft) | meaning | of the building | building's | `content/b2/glossary.json:5894` |
| erkannte | meaning | recognized; realized | recognised; realised | `content/b1/glossary.json:608` |
| erkennt | meaning | recognizes, realizes, sees; acknowledges, accepts officially | recognises, realises, sees; acknowledges, accepts officially | `content/b2/glossary.json:1470` |
| genehmigt | meaning | approved, authorized; approves; approve | approved, authorised; approves; approve | `content/b2/glossary.json:1973` |

13. **Unnatural English (guard).** Item 28, the examples that follow the new glosses, and "Ms" throughout (item 27).

| Item | Now | New | At |
|---|---|---|---|
| separable-verbs-einkaufen | We shop at the supermarket today. | We are doing our shopping at the supermarket today. | `content/a1/grammar/separable-verbs.json:47` |
| deshalb-trotzdem-test | The test is hard, but she is not afraid anyway. | The test is hard, but she is still not afraid. | `content/a2/grammar/deshalb-trotzdem.json:17` |
| weil-clauses-ankommen | We are waiting because the train arrives later. | We are waiting because the train is getting in later. | `content/a2/grammar/weil-clauses.json:77` |
| dieser-welcher-jeder-welchen | Which bus do you take? | Which bus are you taking? | `content/a2/grammar/dieser-welcher-jeder.json:18` |
| time-clauses-seit | Since he has lived here, he knows many people. | Since he has been living here, he has got to know a lot of people. | `content/b1/grammar/time-clauses.json:36` |
| time-clauses-ankommen | Until the train arrives, we have a coffee. | Until the train arrives, we'll have a coffee. | `content/b1/grammar/time-clauses.json:44` |
| sodass-indem-falls-sparen (draft) | She saves money by cooking herself. | She saves money by doing her own cooking. | `content/b2/grammar/sodass-indem-falls.json:52` |
| als-ob-gearbeitet | He looks as if he had worked all night. | He looks as if he has been working all night. | `content/b2/grammar/als-ob.json:34` |
| als-ob-geschlafen (draft) | You look as if you had slept badly. | You look as if you slept badly. | `content/b2/grammar/als-ob.json:59` |
| passive-perfekt-bruecke (draft) | The bridge was renewed last year. | The bridge was renovated last year. | `content/b2/grammar/passive-perfekt.json:52` |
| zustandspassiv-zimmer (draft) | When we arrived, the room was already cleaned. | When we arrived, the room had already been cleaned. | `content/b2/grammar/zustandspassiv.json:61` |
| dative-verbs-ihnen | Can I help you, Mrs Schmidt? | Can I help you, Ms Schmidt? | `content/a2/grammar/dative-verbs.json:51` |

| Word | Now | New | At |
|---|---|---|---|
| Guten Tag | good day (formal greeting) | hello (formal greeting) | `content/a1/words/greetings.json:22` |
| das Kraftwerk | power plant | power station | `content/b2/words/energy.json:6` |
| der Bebauungsplan | zoning plan | local development plan | `content/b2/words/urban-planning.json:43` |
| die Gemeinsamkeit | commonality | thing in common | `content/b2/words/comparison.json:122` |
| einen Fehler begehen | to commit an error | to make a mistake (formal) | `content/b2/words/fixed-phrases.json:122` |

| Word | Now | New | At |
|---|---|---|---|
| Wie geht es Ihnen | Hello, Mrs Weber! How are you? | Hello, Ms Weber! How are you? | `content/a2/words/phrases.json:6` |
| die Post | The mail comes at ten o'clock. | The post comes at ten o'clock. | `content/a2/words/mail.json:6` |
| die Krankenkasse | My health insurance pays for the doctor. | My health insurance company pays for the doctor. | `content/a2/words/housing.json:99` |
| Guten Tag | Good day, Mr Müller. | Hello, Mr Müller. | `content/a1/words/greetings.json:22` |
| Guten Abend | Good evening, Mrs Weber. | Good evening, Ms Weber. | `content/a1/words/greetings.json:30` |
| Auf Wiedersehen | Goodbye, Mrs Weber. | Goodbye, Ms Weber. | `content/a1/words/greetings.json:55` |
| bei | I lived at my aunt's for two weeks. | I stayed at my aunt's for two weeks. | `content/a2/words/prepositions.json:25` |
| erledigen | I still have to sort out some important paperwork at the council offices today. | I still have some important official errands to run today. | `content/b1/words/work.json:168` |
| der Erfolg | We wish you a lot of success! | We wish you every success! | `content/b1/words/abstract.json:6` |
| sich handeln um | The caller turned out to be an old school friend. | The caller was an old school friend. | `content/b2/words/verbs-prepositions-b2.json:90` |
| die Vorsorge | Regular preventive care at the family doctor's can stop many serious illnesses. | Regular preventive care at the family doctor's can prevent many serious illnesses. | `content/b2/words/medicine.json:70` |
| der Rabatt | There is a ten percent discount. | There is a ten per cent discount. | `content/a2/words/money.json:62` |
| der Anteil | The share of women on the board is forty percent. | The share of women on the board is forty per cent. | `content/b2/words/comparison.json:32` |
| die Beteiligung | Participation in the election was seventy percent this time. | Participation in the election was seventy per cent this time. | `content/b2/words/nouns-prepositions.json:69` |
| das Kraftwerk | The old power plant on the river still supplies half the city with electricity. | The old power station on the river still supplies half the city with electricity. | `content/b2/words/energy.json:6` |
| der Bebauungsplan | According to the zoning plan, no buildings taller than five storeys may be built in this district. | Under the local development plan, no building in this district may be taller than five storeys. | `content/b2/words/urban-planning.json:43` |

14. **Explanations (guard).** Item 25. ¶ is a paragraph break (`\n\n`); each paragraph stays within 300 characters.

`content/a1/grammar/accusative.json:5`

- Now: “Only the masculine articles change, never the noun:”
  New: “Only the masculine articles change:”
- Now: “die Frau, das Buch, eine Lampe.”
  New: “die Frau, das Buch, eine Lampe. ¶ The noun itself rarely changes. A few masculine nouns add -n or -en: den Jungen, den Herrn.”

`content/a1/grammar/prepositions-place.json:5`

- Now: “When it answers wo? they take the dative”
  New: “When they answer wo?, they take the dative”

`content/a1/grammar/regular-verbs-present.json:5`

- Now: “du arbeitest, er arbeitet, ihr arbeitet.”
  New: “du arbeitest, er arbeitet, ihr arbeitet. So do öffnen and regnen: du öffnest, es regnet.”

`content/a1/grammar/stem-changing-verbs.json:5`

- Now: “fahren becomes du fährst, er fährt.”
  New: “fahren becomes du fährst, er fährt. ¶ Likewise laufen (du läufst, er läuft), nehmen (du nimmst, er nimmt) and schlafen (du schläfst, er schläft).”

`content/a1/grammar/sein-present.json:5`

- Now: “Formal Sie takes the same verb form as plural sie: Sie sind Herr Müller; Sie sind Anna und Peter.”
  New: “Formal Sie takes the same verb form as plural sie (they), so the capital shows the difference: Woher sind Sie? asks you; Woher sind sie? asks about them.”

`content/a2/grammar/adjective-endings.json:5`

- Now: “In the dative and in the plural the ending is -en:”
  New: “After an article, the ending is -en in the dative and in the plural:”

`content/a2/grammar/dass-clauses.json:5`

- Now: “A comma always comes before dass.”
  New: “A comma always separates the dass clause from the rest of the sentence.”

`content/a2/grammar/weil-clauses.json:5`

- Now: “The comma before weil is compulsory.”
  New: “A comma always separates the weil clause from the main clause.”

`content/a2/grammar/praeteritum-sein-haben.json:5`

- Now: “Sein: ich war, du warst, er war, wir waren. Haben: ich hatte, du hattest, er hatte, wir hatten.”
  New: “Sein: ich war, du warst, er war, wir waren, ihr wart, sie/Sie waren. Haben: ich hatte, du hattest, er hatte, wir hatten, ihr hattet, sie/Sie hatten.”

`content/a2/grammar/perfekt-haben.json:5`

- Now: “with the prefixes be-, er- and ver-, take no ge-”
  New: “with the prefixes be-, emp-, ent-, er-, ge-, ver- and zer-, add no extra ge-”
- Now: “erklären, erklärt;”
  New: “erklären, erklärt; gehören, gehört;”

`content/a2/grammar/superlative.json:5`

- Now: “am besten, am meisten, am liebsten.”
  New: “am besten, am meisten, am liebsten, am höchsten, am nächsten.”

`content/b1/grammar/nachdem-bevor.json:5`

- Now: “Bevor takes the same tense as the main clause:”
  New: “Bevor usually takes the same tense as the main clause:”
- Now: “Both clauses can be swapped:”
  New: “The past perfect can mark what was already over: Sie war gegangen, bevor wir kamen. Both clauses can be swapped:”

`content/b1/grammar/praeteritum-verbs.json:5`

- Now: “Regular verbs add -te: arbeiten, arbeitete.”
  New: “Regular verbs add -te: machen, machte. A stem in -t or -d adds -ete: arbeiten, arbeitete.”

`content/b1/grammar/wo-compounds.json:5`

- Now: “The answer often uses a da-compound (see Da-compounds).”
  New: “The answer names the thing with the preposition (Mit einem Stift) or, once it is known, uses a da-compound (see Da-compounds).”

`content/b1/grammar/genitive-articles.json:5`

- Now: “which also add -s or -es: das Büro des Chefs.”
  New: “which also add -s or -es: das Büro des Chefs. Nouns like der Student add -en instead: des Studenten.”

`content/b2/grammar/passive-konjunktiv2.json:5`

- Now: “Use würde + Partizip II + werden: Das Haus würde gebaut werden.”
  New: “Use würde + Partizip II: Das Haus würde gebaut. You will also meet würde gebaut werden.”

15. **Records.** Remove items 25 to 29 from `docs/todo.md` and its suggested order as earlier plans did, add a to-do item for the other glossary meanings of the form "of the X, X's" (only the first half goes), and add the der/die rule to `docs/agents/content.md`.

## Tests touched by user-visible text

None.

## Deviations

- "Close to-do items 25 to 29 and document der and die forms" wrote to-do item 53 as one fix for all its entries. A later commit, "Correct to-do item 53 and a stale sentence", says which entries need a different fix, and drops the sentence about "(draft)" marks, which no item uses now.
