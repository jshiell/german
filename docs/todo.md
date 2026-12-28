# To do

Proposals from a technical, language, UX and feature review at `021fedb` on 2026-12-28, added to what was left from the review of 2026-12-23. None of these is planned or approved yet.

**How it was checked.** The code and content were read, part of the unit suite was run, and the built app was driven in Chromium with screenshots at phone and desktop width. "Reproduced" means seen happening; the rest comes from reading the source. Not run: `npm run verify`, the full e2e suite, the Docker image, a real phone, or a screen reader. Judgements about CEFR level come from general knowledge of the Goethe lists, not from checking a list.

## Suggested order

1. Item 13 (Suspend hits two cards) and item 14 (right answers marked wrong): they affect daily study now.
2. Item 16 (option position) before releasing more draft grammar, and item 20 (validator) before reviewing the 129 verb-form sets.
3. Items 15, 17, 18 and 19: small fixes.
4. Items 25 to 29: wrong or misleading content, then missing accepted answers.
5. Items 37 to 40: `lang="de"`, the new-point introduction, feedback and home.
6. Item 32 (core vocabulary): the largest gain for a learner, and the most writing.

## Technical review

### Bugs

13. **A double click on Suspend suspends two cards.** Reproduced; Enter does the same. The button stays in place and focused when the next card appears (`src/lib/flashcards/CardExercise.svelte`). Move focus to the next card's own control, and ignore a second press for a moment or offer Undo.
14. **Extra spaces and final punctuation make a right answer wrong.** "der  Hund" with two spaces, "Guten Morgen!" and "Viel Spaß!" are all marked wrong. `normaliseAnswer` in `src/lib/marking/mark.ts` only trims the ends. Three A2 phrases list a "?" alternative to work around it. Collapse spaces, and drop a final `.`, `!` or `?` in the caller, since `docs/agents/progress-and-marking.md` makes punctuation the caller's concern.
15. **Holding Enter on a wrong typed answer skips the feedback and saves Again.** Reproduced with simulated key repeat. Ignore `event.repeat` on Next.
16. **Some choice questions always show the right option in the same place.** The item and the option order both come from the review count (`itemFor` in `src/lib/grammar/points.ts`, `choiceOptions` in `src/lib/grammar/options.ts`), so they move in step when the number of items is a multiple of the number of options. Today this affects 16 of 225 reviewed choice items, in 8 points. With every draft released it would be 292 of 317, in 82 points. Shift by `reps + Math.floor(reps / itemCount)` instead, and test over a whole point.
17. **Home goes stale if left open overnight.** Reproduced. It loads only on opening and after a sync, so the due counts and streak stay on yesterday. Reload when the page becomes visible again.
18. **One failed save ends the session.** Reproduced. Any save error replaces the exercise with "Progress storage is unavailable". Show the error above the card and keep the card, so the answer can be tried again; keep the full replacement for a failure to load.
19. **A failed "Stop syncing" says nothing.** Reproduced. `stop()` in `syncer.svelte.ts` does not catch the error, which breaks the rule in `docs/agents/progress-and-marking.md`. The "Not synced:" prefix in `Sync.svelte` will not suit this message.
20. **The validator accepts content nobody can answer.** Examples: a stray space in an accepted answer, a verb form with its pronoun ("er geht"), an article inside a noun's lemma or plural, or a distractor "ist " beside the accepted "ist". No current content does this. Use one shared text rule in `src/lib/content/schema.ts` (trimmed, single spaces, NFC), plus no-pronoun and no-article rules.
21. **Focus and wording at the end of a session.** Unsuspend drops focus to the page body. The finished screen focuses nothing when there is no "more" button or nothing was reviewed. After suspending every card it says "Nothing to study", as if there had been no session.
22. **Smaller fixes.**
    - Importing a file that is not JSON shows a double full stop. Importing a newer backup shows "schemaVersion: Invalid input: expected 3"; sync already has a clear message for this.
    - The export file name uses the UTC date, so it can be a day out. Use `dayKey`.
    - Searching "man" lists "der Mann" above "man": its meaning is "man", so they tie, and the tie goes to the lower level. Prefer a match on the German word.
    - A double click on a word-order tile also adds its neighbour.
    - The Rollback section of `docs/deploy.md` should warn that rolling back past an IndexedDB version bump makes progress unavailable until the newer version is back. This is reasoned from how IndexedDB works, not tested, and cannot happen with today's versions.

### Architecture

Sound; no restructuring is needed. Merging, sync, day arithmetic across clock changes, the service worker and scheduling were all checked and held up.

23. **Share the card-or-gap exercise.** `src/routes/review/+page.svelte` and `src/routes/weak-spots/+page.svelte` repeat the same switch between card and grammar exercises, and `GrammarPractice.svelte` repeats part of it. One shared component would mean items 13 and 18 are fixed once.
24. **Move `src/lib/agents-doc.ts` out of the app library.** Only its test uses it. Low value.

### Leave alone

- `ProgressStore` as one interface: one implementation, and no test or caller needs a narrower type (plan 52)
- `Clock` injection and `day.ts` as the only owner of day arithmetic
- The `store.contract.ts` shared contract tests
- `virtual:content` with build-time reviewed filtering
- The e2e fixture content tree
- The single global stylesheet
- `docs/plans/`: the plan lookup and numbering rule, the `## Deviations` sections the audit reads, and the roadmap link in AGENTS.md all depend on the current layout
- The gap between reading a record and saving its review in `src/lib/scheduling/review.ts`: two tabs would have to grade the same item within milliseconds

## Language review

The German is very good. No wrong article, plural or verb form was found, and no choice question has a distractor that is also correct. The weaknesses are English to German cards that reject a correct synonym, everyday words with no card, a few explanations that are too absolute, and some examples above their level.

The 224 draft grammar items and 129 draft verb-form sets still need your own review (`docs/manual-checks.md`). Problems found in drafts are marked "(draft)".

### Corrections

25. **Explanations that are wrong or too absolute.**
    - A1 accusative: "never the noun" is false for weak nouns (den Herrn, den Jungen).
    - A1 `prepositions-place`: "When it answers wo? they" should be "When they answer wo?, they".
    - A1 regular verbs: could mention the extra e in öffnet and regnet. Stem changes: laufen, nehmen and schlafen are missing, though a draft tests läufst.
    - A1 `sein-present`: "Sie sind Herr Müller; Sie sind Anna und Peter" hides the difference between Sie and sie.
    - A2 `adjective-endings`: the plural ending is -en only after an article.
    - A2 `dass-clauses` and `weil-clauses`: a comma does not "always" come before the word (Dass er kommt, …).
    - A2 `praeteritum-sein-haben`: ihr wart, ihr hattet and the sie/Sie forms are missing.
    - A2 `perfekt-haben`: the prefix list leaves out ge-, ent-, emp- and zer-.
    - A2 `superlative`: leaves out am höchsten and am nächsten.
    - B1 `nachdem-bevor`: "Bevor takes the same tense" is too absolute, and `plusquamperfekt` contradicts it.
    - B1 `praeteritum-verbs`: "-te: arbeiten, arbeitete" illustrates the rule with its exception.
    - B1 `wo-compounds`: saying the answer often uses a da-compound is misleading.
    - B1 `genitive-articles`: should mention weak nouns.
    - B2 `passive-konjunktiv2`: gives only "würde gebaut werden"; the usual "würde gebaut" is missing.
26. **Exercises whose prompt misleads.**
    - A2 `modal-wollen-sollen-sollst`: "You should drink more water" suggests solltest, but only sollst is accepted. Use "You are supposed to…".
    - A2 `modal-wollen-sollen-ihr`: "morgen früh" is "tomorrow morning".
    - A2 phrases with Können Sie and Könnten Sie need "(formal)" in the gloss.
    - B1 relative pronouns: six typed items cue "(relative pronoun)" but reject welcher, welche and welches. Use the drafts' cue, "(a form of der, die or das)".
    - B1 `genitive-prepositions-wegen-kaelte`: aufgrund probably also fits.
    - B1 `n-declension-nachbar` (draft): uninflected "Nachbar" is defensible.
    - B1 `time-clauses-kochen` (draft): repeats an example sentence from the linking deck.
27. **Glosses that are wrong, or that point to a different word.**
    - A1: Kellner accepts "die Kellnerin" for "waiter" (use "waiter (male)" and add a Kellnerin card); Freund "friend (male) / boyfriend"; Stadt "town / city"; Uhr add "watch"; Teppich "rug / carpet"; use Ms throughout for Frau.
    - A2: Stock shows its own answer ("im ersten Stock"); Besprechung "meeting (at work)"; aufhören "to stop (doing something)"; Ferien "(school) holidays"; Krankenkasse "health insurance company"; oben "upstairs / at the top"; unten "downstairs / at the bottom"; Post "post / post office".
    - B1: wahrscheinlich add "probably"; Gebiet "area / territory"; Glück add "happiness"; wählen add "choose"; sich vorstellen add "imagine"; Zeugnis add "school report"; Arbeitsplatz add "job".
    - B2, too vague to answer: Anteil, Anbindung, Laufzeit, Bedingung, Abstimmung, anerkennen, beantragen, veranlassen, beanstanden, nachweisen, Figur, Genuss, Brennstoff, Überzeugung, Rücksicht, Aufführung, Anlass, Auflage, Beschluss, sich verändern.
    - Glossary (draft): lasse add "leave"; gefreut add "looked forward"; darum add "about it"; fehlers and gebäudes start with "of the", which breaks the rule in `docs/agents/content.md`; ticket lacks its article note.
28. **English that is wrong or unnatural.**
    - A1: `separable-verbs-einkaufen` ("We are shopping … today"); Guten Tag as "good day" is dated.
    - A2: the bei example ("lived" should be "stayed"), `deshalb-trotzdem-test`, `weil-clauses-ankommen`, `dieser-welcher-jeder-welchen`.
    - B1: erledigen translates Behördengänge as "important paperwork"; Erfolg ("every success"); `time-clauses-seit`; `time-clauses-ankommen`.
    - B2: `sodass-indem-falls-sparen` (draft, "saves money by cooking herself"); sich handeln um ("turned out to be"); Vorsorge ("stop" should be "prevent"); `als-ob-gearbeitet`; and the drafts `als-ob-geschlafen`, `passive-perfekt-bruecke` and `zustandspassiv-zimmer`.
    - British usage: "per cent" (Rabatt, Anteil, Beteiligung), Kraftwerk ("power station"), Bebauungsplan (not "zoning plan"), -ise in the glossary (erkannte, erkennt, genehmigt). Also Gemeinsamkeit ("commonality") and einen Fehler begehen ("commit an error").

### Missing accepted answers

29. **Accept correct synonyms, or narrow the gloss so only one word fits.** "I was right" rescues the learner, but only if they already know they were right. Each pair is card, then answer to accept. A few of these may be better solved by a sharper gloss.
    - **A1:** welcher/welche, welches; Hausaufgabe/die Hausaufgaben.
    - **A2:** Ich hätte gern/Ich möchte; Das stimmt/Das ist richtig, Stimmt; Das macht nichts/Macht nichts; Herzlichen Glückwunsch/Glückwunsch, Herzliche Glückwünsche; Besprechung/Sitzung, Treffen; Ofen/Backofen; schicken/senden; bekommen/erhalten, kriegen; allein/alleine; wieder/noch einmal; zuerst/erst; Hähnchen/Huhn; Firma/Unternehmen; Leute/Menschen; putzen/sauber machen, reinigen; lustig/witzig; Quittung/Bon.
    - **B1:** gerecht/fair; diskutieren/besprechen; nachdenken/überlegen; leihen/ausleihen; ändern/verändern; bedeuten/heißen; besonders/vor allem; Geschirrspüler/Geschirrspülmaschine; Arbeitnehmer/Angestellte; herunterladen/downloaden; sich entscheiden/beschließen; sich bedanken/danken; vorhaben/planen. Less certain: Ware/Waren; Überschwemmung/Hochwasser; Verschmutzung/Umweltverschmutzung; sogar/selbst; plötzlich/auf einmal; Innenstadt/Zentrum; Webseite/Internetseite; Reiseziel/Ziel; Fahrkartenautomat/Ticketautomat; Gehirn/Hirn.
    - **B2:** leiden unter/leiden an; Beteiligung/Teilnahme; beruhen auf/basieren auf; Vorstellungsgespräch/Bewerbungsgespräch; dagegen/andererseits; bedauern/bereuen; Heimat/Heimatland; Verbrauch/Konsum; einsparen/sparen; Ausstoß/Emission; Produktion/Herstellung; Benehmen/Verhalten; Zins/Zinsen; Aufenthaltserlaubnis/Aufenthaltsgenehmigung; Bündnis/Allianz; Einstellung/Haltung; Begeisterung/Enthusiasmus; Gleichgewicht/Balance; hervorrufen/provozieren; vorangehen/vorausgehen; Urlaubsort/Ferienort; Anreise/Hinreise; sich ergeben aus/resultieren aus; ausbauen/erweitern; Branche/Sektor; Wandel/Änderung; unerlässlich/unverzichtbar; ausreichend/genügend; vorläufig/provisorisch; umstritten/kontrovers; grundsätzlich/prinzipiell; begrenzt/beschränkt; Herkunft/Ursprung; Wohnungsnot/Wohnungsmangel; and the feminine of Vorgesetzte and Abgeordnete.
    - Do not add: Besatzung/Besetzung, Reich/Imperium, beziehen auf/verweisen auf. They are not close enough.

### Level

30. **Simplify examples that are above their level.**
    - A1: Geburtstag (Perfekt and dative), Junge (weak noun), regnen ("Morgen soll es regnen"), links (a wenn clause; use "Gehen Sie nach links."). The examples for Obst, Stunde, Monat, Woche, Jahr, kurz and Friseur are stilted.
    - A2: beginnen and schließen use the simple past, taught at B1. The A2 verb-form drafts ask for past forms too, so decide whether that is intended.
    - B1: Kultur, König (causative lassen), erledigen, `n-declension-mensch`. The words sodass, indem and falls are B1 cards, but their grammar point is B2. Preisnachlass duplicates Rabatt; Ermäßigung would be more useful.
31. **Everyday words placed late.** Many A1 words are at A2: geben, finden, helfen, fragen, stehen, liegen, suchen, bleiben, wollen, mit, für, von, zu, nach, aus, bei, auch, nur, dann, noch, schon, Toilette, Fahrkarte, Post, Polizei. At B1 but easier: ausfüllen, Unterschrift, Einladung, breit, backen, Glück. Before moving any, check what happens to stored progress; ids must stay the same and never be reused.

### Coverage

32. **Add the core words that have no card at any level.** Checked against all 1725 words.
    - **A1, personal details:** Vorname, Nachname, Alter, Hausnummer, Postleitzahl, Geburtsort, verheiratet, ledig, geschieden, unterschreiben.
    - **A1, quantities:** Euro, Cent, Kilo, Gramm, Liter, Meter, Grad, tausend, Million, viel, wenig, alle, jeder, kein, bisschen.
    - **A1, things and people:** Farbe, Größe, Wort, Text, Land, Herr, Dame, Anfang, Ende, Anruf, Radio, Papier, Bleistift, S-Bahn, U-Bahn, Baby, Großeltern, Kindergarten, Großbritannien, Türkei, USA, Europa.
    - **A1, food, clothes and body:** Wurst, Schinken, Birne, Banane, Eis, Öl, Pizza, Schokolade, Bluse, T-Shirt, Anzug, Zahn, Hals, Knie, Gesicht.
    - **A1, verbs and others:** studieren, fernsehen, aussehen, kennenlernen, holen, tun, rauchen, frei, fertig, natürlich, genau.
    - **A2, nouns:** Tier, Seite, Beispiel, Kleidung, Licht, Gruppe, Information, Anzeige, Eintritt, Pass, Werkstatt.
    - **A2, verbs:** (sich) anmelden, mitbringen, mitnehmen, wechseln, reparieren, funktionieren, planen, wünschen, hoffen, duschen, wandern, lachen, untersuchen.
    - **A2, adjectives and adverbs:** offen (open), geschlossen, besetzt, günstig, hoch, stark, schwach, böse, toll, bequem, sympathisch, kostenlos, selten, meistens, sofort, draußen, zurück, früher, übermorgen, überall, sonst.
    - **B1, nouns:** Thema, Regel, Lebensmittel, Produkt, Projekt, Situation, Kontakt, Ereignis, Schaden, Panne, Überweisung, Bescheinigung, Beratung, Reklamation, Ermäßigung, Geburt, Tod, Jugendliche, Erwachsene, Rentner.
    - **B1, verbs and others:** überlegen, besprechen, versprechen, reagieren, überraschen, informieren, bestätigen, merken, verlassen, verpassen, lügen, schaffen, aufpassen, ausleihen, einverstanden, dringend, gemeinsam, verantwortlich, vernünftig, schlimm, schriftlich, mündlich, nämlich, kaum.
    - **B2:** Herausforderung, Maßnahme, Zusammenhang, Unternehmen, Kompromiss, Leistung, Gelegenheit, Zustand, Bildung, Gegenteil, Standpunkt, Umweltschutz, vermuten, erkennen, vereinbaren, sinken, dennoch, andererseits, nachhaltig, erneuerbar, effizient.
33. **Add the missing grammar points.**
    - A1: um, am and im with times; the imperative; müssen (already an A1 word) and wollen. All are at A2 now.
    - A2 or B1: the superlative before a noun (der schnellste Zug), which no level teaches.
    - B2: reported questions and commands; conditions without wenn; dennoch, jedoch and allerdings; da and zumal; adjectives with fixed prepositions; the impersonal passive.
34. **Fill gaps inside existing points.** `prepositions-place` never tests in, an, im or am. The possessives never test formal Ihr, or ihr meaning "their". Nominalisation drills only -ung nouns. The verb bestehen auf has no verb forms.
35. **Add word-order items at B2.** There are none; A1 and A2 have 6 each and B1 has 3. B2 word order is where they would help most.

## UX review

The layout is clean and readable on a phone and on a desktop, in light and dark mode. The main problems are missing guidance and weak feedback.

36. **Make a level choice possible from home.** With no level set, home shows only "Choose a level to see your progress", with no link and no explanation of the app. The A1 to B2 row looks like a picker but is plain text. Make it the picker, and add a line on how to start.
37. **Mark German text as German for screen readers.** The page is `lang="en"`, and `lang="de"` is missing on card fronts and backs, gap sentences, choice options, word-order tiles, the answer box, answers in feedback, and the gender drill. An English voice would probably read them; not tried with a screen reader.
38. **Introduce a new grammar point before testing it.** "Practise N points" asks about a new point without naming it, and the explanation appears only after the answer. Show the title and explanation first the first time. Also show how many are left, as cards and review do.
39. **Make feedback clearer and shorter.**
    - Right and wrong answers use the same blue box. Give them different colours and a word or symbol, not colour alone.
    - A wrong choice does not show which option was picked.
    - The whole explanation appears after every answer, which pushes Next about 870px down on a phone. Fold it away after a correct answer.
40. **Make home's counts match its links.** Home can say "8 to study" while the link says "Study 2 cards", because the link covers only the first deck. Item 45 is the better fix; naming the deck in the link is the quick one.
41. **Make the deck and grammar lists easier to scan.** B1 has about 25 decks in one flat list with nothing to show which are started, due or finished. Topics appear as raw slugs ("public-transport", "Study greetings", "food" as a heading). Give them proper titles and a short progress note, and make "Practise due" look like the main action; its label should also say it includes new points.
42. **Tidy the card controls.** Suspend sits beside Reveal before the answer is shown, with no explanation. Move it away from the main action and say what it does. The four grade buttons look the same and do not hint at what they do; item 47 covers intervals and keys.
43. **Split up Settings.** Study options, sync, backup and import share one long page. Group them under headings, put the storage warning beside Export instead of under Sync, and explain what "Start syncing" does before it is pressed. The last-sync time uses the browser's date format, unlike the rest of the site.
44. **Small points.** Weak spots repeats "missed 2 times" on every row and its words are not links. Search results show both a bullet and a triangle.

## Feature suggestions

### Useful additions

12. **Short reading texts with questions.** Most useful at B1 and B2, with the existing clickable definitions. Needs a lot of writing and review.

Added on 2026-12-28, most useful first:

45. **Study a whole level in one session.** New and due cards from every deck of the level, within the daily limit. Today each deck is its own session, so a daily routine means opening several.
46. **Undo the last grade, Suspend or "I know this".** None can be undone in the session now. It would also soften item 13.
47. **Next interval and number keys on the grades.** Show when each grade brings the card back ("Good, 4 days") and accept keys 1 to 4.
48. **A word list for each deck.** Browse the words with meaning, example, audio and progress before studying or to revise. Today a deck's words are visible only one card at a time or through search.
49. **Listening practice with sentences.** Hear an example and type it. The sentences and speech exist; it needs a German voice and a marking rule for whole sentences.
50. **Mark a whole deck as known.** Someone starting at B1 would not have to dismiss easy words one by one. Worth less than the others, and it needs item 46 or a confirmation step.

### Not suggested for now

- Leagues, social features and accounts: a lot of work for little learning benefit.
- A placement test: choosing a level by hand is enough for a site this size, and item 50 covers known words.
- Remembering the Listen or Typed choice: they are deliberately not stored.
