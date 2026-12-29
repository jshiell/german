# Plan 86: Add the missing core words

## Problem

To-do item 32 (`docs/todo.md:63-74`) lists core words with no card at any level. A script over `content/*/words/*.json` confirms it for all 183 words but one: "offen" exists at B1 as "frank / open-minded" (`content/b1/words/personality.json`), not as "open".

Found while checking the content rules:

- A released level may hold no unreviewed word (`src/lib/content/validate.ts:163-176`), and all four levels are released (`content/levels.json`). Unreviewed grammar items, verb forms and glossary entries may already wait there.
- The build drops unreviewed words, and a deck left with none (`src/lib/content/reviewed.ts:12-17`). The dev server shows them.
- Every clickable word needs a definition (`src/lib/content/lint.ts:63`), so new examples need glossary entries.
- A glossary entry wins over a word list for the same form (`docs/agents/content.md`). Some listed words already have one (for example euro, viel, tun, farbe).
- An alternative may not be the lemma of another word in the same deck (`src/lib/content/schema.ts`, `WordFileSchema`).
- Some listed words are already accepted answers on another card: der Pass (Reisepass), planen (vorhaben), überlegen (nachdenken), besprechen (diskutieren), ausleihen (leihen), das Unternehmen (Firma), andererseits (dagegen).
- `seed.test.ts` pins which verbs have forms (`VERBS_WITH_FORMS`).

## Decisions

1. **How drafts are reviewed.** *Recommended:* let unreviewed words wait in a released level, as items and forms do. New words are written `reviewed: false`, merged, and hidden from the built site until the user marks them. Rationale: the plan can be merged without waiting for 183 words to be read, and nothing unread reaches a learner. **The learner sees no new word until the user reviews it.** Accepted risk: a live word marked `reviewed: false` by mistake drops out of the build and `npm run verify` still passes, as is already true of items and forms.
   - Not taken: (b) un-release the four levels while drafting (as plan 17 did): the branch stays open until the last word is read. (c) ship as `reviewed: true` on approval of this plan: unread German reaches learners.
2. **Scope.** *Recommended:* all 183 words. Not taken: A1 only (73), leaving the rest of item 32 open.
3. **Where the words go.** *Recommended:* into existing decks by topic, at the end of the file; two new A1 decks, `personal` and `amounts`, listed directly after `numbers`, so a beginner meets them early (a learner past that point is sent back to them). Rationale: the topics already exist. A learner who finished an early deck will find new cards there once they are reviewed. Not taken: new "extra" decks per level, which keeps finished decks finished but groups unrelated words.
4. **Verb forms.** *Recommended:* draft forms (`forms.reviewed: false`) for the 13 new irregular verbs, as `VERBS_WITH_FORMS` covers the irregular verbs. Not taken: no forms, and a new to-do item.
5. **Words that share a meaning.** *Recommended:* as the table "Shared meanings" below. Each new `alternatives` entry gets a row in `SYNONYMS` (`src/lib/content/seed.test.ts:46`), red in its cycle. A word cannot accept the lemma of its own deck, so those pairs are told apart by gloss. Existing alternatives stay.
6. **Existing glossary entries.** *Recommended:* leave them. All but `wandern` and `studieren` (`content/b1/glossary.json`) are reviewed; those two go in the manual checks. Removing an entry would leave the word undefined on the built site until the new card is reviewed.
7. **Word forms.** Ids are ASCII and unique; "offen" (open) is `offen-geoeffnet`. Plural-only nouns (Großeltern, USA) are `pos: "other"` with `article: "die"`, as Eltern is. Großbritannien and Europa are `pos: "other"`; die Türkei is a noun. Jugendliche and Erwachsene list the other article in `alternatives`. Alternatives: jeder takes `jede`, `jedes`; kein takes `keine`; alle takes none (`alles` and `keiner` are other words). "(sich) anmelden" is `sich anmelden`.

   - "bisschen" is the lemma `ein bisschen`, alternative `bisschen`.
   - Jugendliche and Erwachsene are nouns with `article: "der"`, a plural in -n and the `die` form in `alternatives`, as Vorgesetzte is (`content/b2/words/careers.json`). Rentner takes `die Rentnerin`.
   - tausend takes `eintausend`; duschen takes `sich duschen`; kennenlernen takes `kennen lernen`.
   - Lebensmittel is `das`, plural `Lebensmittel`. Liter and Meter are `der`, plural unchanged. Kilo, Gramm, Grad, Euro and Cent have no plural.
   - schaffen is glossed only as "to manage" (the regular verb). Anzeige is glossed as "advertisement".
8. **Preisnachlass and Rabatt** (item 30) stay. Ermäßigung is added here; removing a word belongs to item 30.

### Shared meanings

Gloss only (the other word is in the same deck):

| New word | Told apart from |
|---|---|
| Bleistift "pencil" | Stift |
| Ermäßigung "reduced rate (students, children)" | Preisnachlass, Rabatt |
| Produkt "product" | Ware "goods" |
| schaffen "to manage (to do)" | gelingen |
| Gegenteil "opposite" | Gegensatz "contrast" |
| Unternehmen "company, enterprise" | Konzern "corporation" |
| Umweltschutz "environmental protection" | Naturschutz "nature conservation" |

Accepts the existing word (a `SYNONYMS` row each):

| New word | Also accepts |
|---|---|
| überlegen | nachdenken |
| planen | vorhaben |
| ausleihen | leihen |
| andererseits | dagegen |
| dennoch | trotzdem |
| Unternehmen | die Firma |
| Pass | der Reisepass |
| besprechen | diskutieren |

Gloss only (different decks, not interchangeable): günstig "good value, inexpensive" (billig); kostenlos "free of charge" (frei); Licht "light (lamp, daylight)" (hell, leicht); Maßnahme "measure (step taken)" (Maß); Standpunkt "point of view" (Einstellung).

`SYNONYMS` also gets rows for jeder, kein, ein bisschen, tausend, duschen, kennenlernen, Rentner, Jugendliche and Erwachsene.

## Cycles (one commit each, suite green at every commit)

Run `npm run verify` before each commit. Each word has `gloss`, `example` (using only senses its definitions cover), a noun's `plural` where it has one, and `reviewed: false`. Glosses are unique within a deck. New glossary entries are `reviewed: false`. Prefer example words that are already reviewed. Cycles 2 to 9 also add their `SYNONYMS` rows.

1. **Let unreviewed words wait.** Red: in `src/lib/content/validate.test.ts`, replace "rejects an unreviewed word in a released level" (`:121-126`) with two tests: an unreviewed word alone in its deck is accepted (red), and one beside a reviewed word is accepted (guard, same path). Guard: the point tests stay as they are. Change: `unreviewedIn` in `validate.ts` returns nothing for a word file. Update the rule in `docs/agents/content.md` and `README.md:70`. Update the comment at `validate.ts:164-165`, which says only glossary entries and items may wait. This changes a passing test because the rule it pins changes (decision 1).

2. **A1, personal details and quantities (25).** Red: add this cycle's lemmas to the table in `seed.test.ts`. Change: the decks below, and the glossary entries `validate-content` asks for. Draft forms for unterschreiben, and add their ids to `VERBS_WITH_FORMS`. New decks `personal.json` and `amounts.json`, listed after `numbers` in `content/levels.json`.

    | Deck | Words |
    |---|---|
    | personal (new) | Vorname, Nachname, Alter, Hausnummer, Postleitzahl, Geburtsort, verheiratet, ledig, geschieden, unterschreiben |
    | amounts (new) | Kilo, Gramm, Liter, Meter, Grad, viel, wenig, alle, jeder, kein, ein bisschen |
    | numbers | tausend, Million |
    | shopping | Euro, Cent |

3. **A1, things and people (28).** Red: add this cycle's lemmas to the table in `seed.test.ts`. Change: the decks below, and the glossary entries `validate-content` asks for.

    | Deck | Words |
    |---|---|
    | colours | Farbe |
    | clothes | Größe, Bluse, T-Shirt, Anzug |
    | school | Wort, Text, Papier, Bleistift, Kindergarten, studieren |
    | countries | Land, Großbritannien, Türkei, USA, Europa |
    | greetings | Herr, Dame |
    | time | Anfang, Ende |
    | basics | Anruf, Radio, natürlich, genau |
    | transport | S-Bahn, U-Bahn |
    | family | Baby, Großeltern |

4. **A1, food, body, verbs (20).** Red: add this cycle's lemmas to the table in `seed.test.ts`. Change: the decks below, and the glossary entries `validate-content` asks for. Draft forms for fernsehen, aussehen, tun, and add their ids to `VERBS_WITH_FORMS`.

    | Deck | Words |
    |---|---|
    | food | Wurst, Schinken, Birne, Banane, Eis, Öl, Pizza, Schokolade |
    | body | Zahn, Hals, Knie, Gesicht |
    | hobbies | fernsehen |
    | verbs | aussehen, kennenlernen, holen, tun, rauchen |
    | adjectives | frei, fertig |

5. **A2, nouns and verbs (24).** Red: add this cycle's lemmas to the table in `seed.test.ts`. Change: the decks below, and the glossary entries `validate-content` asks for. Draft forms for mitbringen, mitnehmen, and add their ids to `VERBS_WITH_FORMS`.

    | Deck | Words |
    |---|---|
    | nature | Tier |
    | course | Seite, Beispiel, Gruppe |
    | everyday-nouns | Kleidung |
    | household | Licht |
    | communication | Information, Anzeige |
    | culture | Eintritt |
    | holiday | Pass |
    | traffic | Werkstatt |
    | everyday-verbs | mitbringen, mitnehmen, planen, wünschen, hoffen, duschen |
    | money | wechseln |
    | technology | reparieren, funktionieren |
    | sports | wandern |
    | feelings | lachen |
    | doctor | untersuchen |
    | reflexive | (sich) anmelden |

6. **A2, adjectives and adverbs (21).** Red: add this cycle's lemmas to the table in `seed.test.ts`. Change: the decks below, and the glossary entries `validate-content` asks for.

    | Deck | Words |
    |---|---|
    | places | offen (open), geschlossen, besetzt |
    | money | günstig, kostenlos |
    | adjectives | hoch, stark, schwach, toll, bequem |
    | character | böse, sympathisch |
    | adverbs | selten, meistens, sofort, früher, übermorgen, sonst |
    | directions | draußen, zurück, überall |

7. **B1, nouns (20).** Red: add this cycle's lemmas to the table in `seed.test.ts`. Change: the decks below, and the glossary entries `validate-content` asks for.

    | Deck | Words |
    |---|---|
    | abstract | Thema, Regel, Situation, Ereignis, Schaden |
    | shopping | Lebensmittel, Produkt, Reklamation, Ermäßigung |
    | work | Projekt, Kontakt |
    | travel | Panne |
    | offices | Überweisung, Bescheinigung, Beratung |
    | society | Geburt, Tod, Jugendliche, Erwachsene, Rentner |

8. **B1, verbs and others (24).** Red: add this cycle's lemmas to the table in `seed.test.ts`. Change: the decks below, and the glossary entries `validate-content` asks for. Draft forms for besprechen, versprechen, verlassen, lügen, ausleihen, and add their ids to `VERBS_WITH_FORMS`.

    | Deck | Words |
    |---|---|
    | opinions | überlegen, einverstanden |
    | work | besprechen |
    | discussion | versprechen, informieren, bestätigen |
    | emotions | reagieren, überraschen |
    | verbs-life | verlassen, schaffen, aufpassen, merken |
    | leisure | ausleihen |
    | public-transport | verpassen |
    | relationships | lügen, gemeinsam |
    | offices | dringend, schriftlich, mündlich |
    | qualities | verantwortlich, vernünftig |
    | descriptive | schlimm |
    | linking | nämlich |
    | adverbs | kaum |

9. **B2 (21).** Red: add this cycle's lemmas to the table in `seed.test.ts`. Change: the decks below, and the glossary entries `validate-content` asks for. Draft forms for erkennen, sinken, and add their ids to `VERBS_WITH_FORMS`.

    | Deck | Words |
    |---|---|
    | abstract-nouns | Herausforderung, Maßnahme, Zusammenhang, Gelegenheit, Zustand, Gegenteil |
    | business | Unternehmen, Leistung, vereinbaren |
    | politics | Kompromiss |
    | attitudes | Standpunkt |
    | social-issues | Bildung |
    | ecology | Umweltschutz, nachhaltig |
    | energy | erneuerbar, effizient |
    | verbs-formal | vermuten, erkennen |
    | development | sinken |
    | connectors-adverbs | dennoch |
    | comparison | andererseits |

10. **Close out** (docs, no test).
    - `docs/todo.md`: remove item 32 and the "Suggested order" section (`:7`), which holds only it; drop "everyday words with no card" from the language review summary (`:45`); at `:47`, 129 verb-form sets becomes 142 and the draft words are mentioned; at `:58` (item 30), reword "Ermäßigung would be more useful", as that card now exists.
    - `docs/manual-checks.md:69`: 129 verbs becomes 142.
    - `README.md:36`: say that newly reviewed words, like verb forms, raise totals and reopen finished decks.
    - Add a `docs/manual-checks.md` entry per level: read the new words, glosses, examples, forms and glossary entries in `npm run dev`; set `reviewed: true` on those that are right, together with the glossary entries and other new words their examples use. Name `wandern` and `studieren` in the B1 entry.

The new test in `seed.test.ts` (cycles 2 to 9) is a table of level and lemma, each expecting a word with that lemma in that level.

## Tests touched by user-visible text

None: the e2e tests use `e2e/content/`. `validate.test.ts:121-126` is replaced in cycle 1. `VERBS_WITH_FORMS` in `seed.test.ts` grows with cycles 2, 4, 5, 8 and 9.

## Deviations
