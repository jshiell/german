# Plan 38: content review fixes (A1–B2)

Resolve sections 1–5 of `docs/opus-review.md`. Content, plus pinned counts in `seed.test.ts`. No app code. Branch `38-content-review`.

## Problem

- The review (`docs/opus-review.md`, commit `af5df6a`, untracked) lists 9 errors (`:21-29`), synonym and feminine alternatives (`:35-135`), grammar and vocabulary gaps (`:143-169`), word fixes (`:175-193`) and grammar fixes (`:199-208`).
- All four levels are released (`content/levels.json`), so any unreviewed word, point or item fails validation (`validate.ts`, `unreviewedIn`). Ids have shipped: never reuse one.
- Progress is keyed `card:<id>:<direction>` (`src/lib/progress/schema.ts:14`), with no deck or level in the key, so a word moved to another deck keeps its progress. Level totals and new-card order change.
- What pins the content: `seed.test.ts` (order lists; paragraphs at most 300 characters; capitalised options on a sentence-initial gap; typed-cue guard for B1 and B2; `DETERMINER_ITEMS` A1 24, A2 14, B1 17, B2 4, counted only for answers in the `DETERMINERS` set at `seed.test.ts:87-94`, which has no `dieser`, `welcher` or `jeder` forms) and `schema.ts` (one `___`, distinct distractors, unique glosses per deck, alternative rules).
- Checked by script: no planned move collides on gloss or alternative in its target deck (re-run after the new words, cycle 10); `Name`, `Telefon`, `Telefonnummer`, `Nummer`, `Mittagessen`, `Abendessen`, `leben`, `öffnen`, `man` are no lemma anywhere.
- **Comma rule** (`:21`): the review's replacement text follows the 2024 official rules (§73): a comma is compulsory for a full infinitive group, optional for a bare `zu` + infinitive, and absent with `sein`, `haben`, `brauchen`, `scheinen`, `pflegen`. An earlier draft of this plan "corrected" it with the pre-2024 §75 and was wrong. Evidence: the [IDS copy of the 2024 rules](https://grammis.ids-mannheim.de/rechtschreibung/6199) lists "Er war froh, im Bett liegen bleiben zu können." among the compulsory subordinate-clause commas (§73); the old rule made that comma optional. Unverified: the full §73 wording and the `brauchen`/`scheinen` exception, which I took from the review and the reviewer.
- All new German is Claude's and unverified until the user reads the branch diff.

## Decisions

1. **Scope** (user): sections 1–5, including the unchecked regional synonyms. Section 6 (taste) is not applied.
2. **Level moves** (user): every row of the move table except `lust` and `wunsch` (decision 13). Moved words keep their id and example, and are appended at the end of the target deck, so they come after the deck's existing words as new cards.
3. **Target level** (user): the "A1–A2" group goes to A2, the "B1 or lower" group to B1.
4. **Review flag** (user): new and changed content is `reviewed: true` on the branch; the user checks the German in the diff before merging.
5. **Feminine forms** (user): accept the feminine wherever the gloss is neutral, across all person nouns. `check38.py` lists every noun with a masculine person lemma; each is added unless its gloss says "(male)". Known: `kellner`, `schueler`, `patient`, `spieler`, `teilnehmer`, `zahnarzt`, `vermieter`, `fussgaenger`, `anwalt` (`die Anwältin` plus the review's two), `landwirt` (`die Landwirtin` plus `die Bäuerin`), `student` (`die Studentin`, after its move). Glosses already marked "(male)" stay strict.
6. **Optional grammar** (user): add `einerseits … andererseits`; no noun-verb-phrase point.
7. **`abgeordnete`, `vorgesetzte`**: `die Abgeordnete` cannot be an alternative (`schema.ts` rejects one that equals the lemma without its article). Left as is: it needs a schema change.
8. **Comma text** (the review's, see Problem): the `infinitive-zu` comma paragraph becomes "Put a comma between the infinitive group and the rest of the sentence: Er versucht, Deutsch zu lernen. With a bare zu + infinitive it is optional. Use none with sein, haben, brauchen, scheinen or pflegen: Er scheint zu schlafen." The `brauchen` item in cycle 8 depends on that last sentence.
9. **Plural-only nouns**: `schulden`, `nebenkosten`, `kenntnisse` get `"article": "die"` and stay `pos: "other"`, like `leute`, so the gender drill skips them. Any bare alternative on them gets the article too.
10. **Grammar placement**: passive with Konjunktiv II is a new point, `passive-konjunktiv2`; the genitive adjective ending goes into `genitive-articles`; `dieser`/`welcher`/`jeder` is one point and `man` a word card in A2 `small-words`.
11. **Replaced items** get new ids. Items edited only in wording or `accepted` keep theirs.
12. **One plan, commits by theme**, in the review's order.
13. **Lust and Wunsch stay** in B2 `nouns-prepositions` (user): the deck teaches their preposition, and a B1 move would drop it from the gloss.
14. **Rejected review finding, a card for `wie viele`**: `wie-viel` becomes "how much", leaving "how many" untaught. Adding a card goes beyond the source review, so it is not done.
15. **Not applied**: "Mittags" as an alternative for `mittag` (taste, section 6).
16. **All new German is written in this plan** (user), so the wording is approved before anything is built.

## Cycles (one commit each, suite green at every commit)

Content cycles have no new failing test: `validate-content` and `seed.test.ts` are the guard. Edit JSON with a load–edit–dump script, then `npm run format`. Typed alternatives follow `AGENTS.md`: a word with an article writes each alternative with its article.

0. **Prerequisites (no commit).** Create the branch. Write `check38.py` in the scratchpad: (a) exact gloss and alternative-vs-lemma collisions within a level and across levels, (b) example sentences and filled items that contain one another, (c) person nouns with a masculine lemma, for decision 5, (d) every deck keeps at least one word and every moved word's target deck exists. Record the baseline; after each cycle no new pair involves a changed row.

1. **Certain errors** (guard). Commit `docs/opus-review.md` and this plan with it.
   - `infinitive-zu` explanation per decision 8, as its own paragraph (at most 300 characters).
   - `wie-viel` gloss "how much". `mittag` example "Am Mittag esse ich Suppe." / "At midday I eat soup." `grippe` "Er ist zu Hause geblieben, weil er die Grippe hatte." / "He stayed at home because he had the flu." `mehr` "Ich brauche mehr Zeit." / "I need more time."
   - The three `phrases` cards get the form with "?" as an alternative: `Wie geht es Ihnen?`, `Könnten Sie mir bitte helfen?`, `Können Sie das bitte wiederholen?` (each as the stored lemma plus "?"). `mark` leaves punctuation to the caller (`AGENTS.md`); cycle 1 checks in `typed.ts` that the caller does not strip "?" and adds the alternatives only if it does not.
   - `modals-past-sollen` translation "In the past, he was supposed to practise the piano every day."
   - `imperative-zumachen` accepts `mach`, `mache`.
   - `hinweis` gloss "hint / warning (about, auf + acc.)", example English "The warning about the danger unfortunately came too late."

2. **Synonyms and feminine forms** (guard). Every row of the † and level tables and the regional list (`opus-review.md:41-133`), and decision 5. † rows that cross levels are added in both directions where the other card exists (`anfangen` ↔ `beginnen`, `öffnen` ↔ `aufmachen`, `schließen` ↔ `zumachen`, once cycle 5 and 10 land: those two pairs are completed in cycle 10). Where `check38.py` or the validator reports a clash, drop that alternative and record it in Deviations.

3. **Word fixes** (guard), section 4:
   - `hausaufgabe` "Ich mache meine Hausaufgaben." / "I am doing my homework."
   - `vormittag` gloss "morning (before noon)", English "In the morning I have lessons."
   - `bitten` "to ask (for something, um + acc.)". `moechten` "would like (to)". `sich-konzentrieren` "to concentrate". `erreichen` "to reach / to achieve / to catch (a train)".
   - Decision 9.
   - `verbs-prepositions-b2`: append the case to each gloss. Dative: beruhen auf, bestehen auf, abhängen von, führen zu, leiden unter, sich ergeben aus, zweifeln an. Accusative: verzichten auf, hinweisen auf, sich beziehen auf. `sich-handeln-um` "to be a matter of (only with es, + acc.)".
   - `nouns-prepositions`: add the preposition to each gloss, keeping the English hint, e.g. "interest (in, an + dat.)": Lust "desire / feeling like (doing) (auf + acc.)", Interesse an + dat., Abhängigkeit von + dat., Zustimmung zu + dat., Beteiligung an + dat., Wunsch "wish (for, nach + dat.)", Sehnsucht nach + dat., Neigung zu + dat., Bereitschaft zu + dat., Fähigkeit zu + dat. (Hinweis is done in cycle 1.)
   - `abgeordnete` example "Ein Abgeordneter der Opposition stellte eine Frage." / "An opposition member of parliament asked a question."
   - `fortsetzung` "continuation / sequel". `baustelle` "building site / roadworks". `leitung` "…, und die Wasserversorgung fiel aus." `zins` "Bei diesem Kredit sind die Zinsen in den ersten fünf Jahren fest." / "With this loan, the interest rate is fixed for the first five years."

4. **Grammar point fixes** (section 5; `seed.test.ts` counts change here).
   - `separable-verbs`: add typed `-anfangen` "Der Film fängt um neun Uhr ___. (anfangen)" → `an`, "The film starts at nine o'clock."
   - `possessives`: title lists euer if it does not; explanation adds "Euer drops an e before an ending: eure Schwester, eure Kinder."; add typed `-eure` "Wo ist ___ Katze? (ihr)" → `eure`, noun Katze (feminine), "Where is your cat?". `DETERMINER_ITEMS` A1 25.
   - `dative-articles-einem`: "Ich gebe ___ Freund das Buch. (mein)" → `meinem`; distractors `meinen`, `meiner`, `mein`; noun Freund; "I give my friend the book." `-mit` explanation example `mit dem Zug`.
   - `prepositions-direction`: add "Über, unter, vor, hinter, neben and zwischen work the same way."
   - `modals-past-muessen` "Yesterday I had to work late."
   - `wo-compounds-mit` "___ fährst du zur Arbeit? Mit dem Fahrrad." translation "How do you get to work? By bike."
   - `n-declension`: last sentence becomes "The article changes as usual. A few, such as der Name, add -ns in the genitive: des Namens. Accusative and dative: den Namen, dem Namen."
   - `relative-with-preposition`: replace `-bruecke`, in its position in the list, with choice `-autorin` "Die Autorin, für ___ Roman sich alle interessieren, kommt aus Wien." → `deren`; distractors `dessen`, `die`, `der`; "The author whose novel everyone is interested in comes from Vienna." `DETERMINER_ITEMS` B2 3 (the old item's `die` counted).
   - `lassen-causative` example "Ich lasse den Mechaniker das Auto reparieren."
   - Files: the matching point files, `seed.test.ts`.

5. **Missing words** (guard). `reviewed: true`, appended to the deck; plural fields are bare:
   - A1 `basics`: `name` der Name, plural Namen, "name", "Mein Name ist Anna." / "My name is Anna."; `telefon` das Telefon, Telefone, "telephone / phone", "Das Telefon liegt auf dem Tisch." / "The phone is on the table."; `telefonnummer` die Telefonnummer, Telefonnummern, "phone number", "Wie ist deine Telefonnummer?" / "What is your phone number?"; `nummer` die Nummer, Nummern, "number (house, room)", "Mein Zimmer hat die Nummer fünf." / "My room is number five."
   - A1 `food`: `mittagessen` das Mittagessen, "lunch", "Das Mittagessen ist um zwölf Uhr." / "Lunch is at twelve o'clock."; `abendessen` das Abendessen, "dinner / evening meal", "Wir kochen das Abendessen zusammen." / "We are cooking dinner together."
   - A1 `verbs`: `leben` "to live (be alive)", "Meine Großeltern leben noch." / "My grandparents are still alive."; `oeffnen` öffnen, "to open", alternative `aufmachen` if no clash, "Der Laden öffnet um neun Uhr." / "The shop opens at nine o'clock."
   - A2 `small-words`: `man` pos `other`, "one / you (in general)", "Hier darf man nicht rauchen." / "You are not allowed to smoke here."

6. **A1 grammar** (guard). Three points, listed in `levels.json`: `accusative-pronouns` after `accusative`, `verb-second` after `regular-verbs-present`, `yes-no-questions` after `w-questions`. Each item has a translation; `reviewed: true`.
   - `accusative-pronouns`, title "Accusative pronouns". Explanation: "The direct object takes the accusative pronoun: ich → mich, du → dich, er → ihn, sie → sie, es → es, wir → uns, ihr → euch, sie/Sie → sie/Sie. Only ich, du, er, wir and ihr change: Ich sehe ihn. Er ruft mich an." / "A thing takes the pronoun of its gender: Der Tisch ist neu. Ich kaufe ihn." Items: typed "Ich sehe ___ jeden Tag. (er)" `ihn`, "I see him every day."; typed "Er ruft ___ heute Abend an. (ich)" `mich`, "He is calling me this evening."; choice "Wir besuchen ___ am Sonntag. (du)" `dich` / du, dir, dein, "We are visiting you on Sunday."; choice "Der Kaffee ist gut. Ich trinke ___ gern." `ihn` / er, es, ihm, "The coffee is good. I like drinking it."; typed "Die Lehrerin fragt ___. (wir)" `uns`, "The teacher asks us."
   - `verb-second`, title "Verb in second position". Explanation: "In a statement the verb is the second element. The first element can be the subject or something else, such as a time: Ich gehe heute ins Kino. Heute gehe ich ins Kino." / "When something other than the subject comes first, the subject follows the verb: Am Samstag bleibt sie zu Hause." Items: choice "Heute ___ nach Berlin." `fahre ich` / ich fahre, ich fahren, "Today I am going to Berlin."; choice "Am Montag ___ Fußball." `spielt er` / er spielt, er spielen, "On Monday he plays football."; choice "Jetzt ___ Deutsch." `lernen wir` / wir lernen, wir lernt, "Now we are learning German."; typed "Am Abend ___ er ein Buch. (lesen)" `liest`, "In the evening he reads a book."; typed "Morgen ___ er seine Oma. (besuchen)" `besucht`, "Tomorrow he is visiting his grandmother."
   - `yes-no-questions`, title "Yes/no questions". Explanation: "A question without a question word starts with the verb, then the subject: Trinkst du Tee? Answer with ja or nein." / "A separable prefix still goes to the end: Stehst du früh auf?" Items: typed "___ du aus Spanien? (kommen)" `Kommst`, "Do you come from Spain?"; choice "___ Sie Englisch?" `Sprechen` / Sprichst, Spricht, "Do you speak English?"; typed "___ er einen Bruder? (haben)" `Hat`, "Has he got a brother?"; choice "___ ihr heute Zeit?" `Habt` / Haben, Hast, "Have you got time today?"; typed "___ du gern Tennis? (spielen)" `Spielst`, "Do you like playing tennis?"; typed "Rufst du mich morgen ___? (anrufen)" `an`, "Will you call me tomorrow?"

7. **A2 grammar** (`DETERMINER_ITEMS` A2 17: only the three items answered `meinen`, `den`, `einen` count).
   - New `accusative-prepositions` after `dative-verbs`, title "Accusative prepositions". Explanation: "Für, ohne, gegen, durch and um always take the accusative: für den Mann, ohne die Frau, gegen das Auto. Only the masculine changes (der → den, ein → einen)." / "With a pronoun: für mich, ohne ihn." Items: typed "Das Geschenk ist für ___ Vater. (mein)" `meinen`, noun Vater, "The present is for my father."; choice "Wir gehen durch ___ Park. (the)" `den` / der, dem, das, noun Park, "We are walking through the park."; typed "Er fährt gegen ___ Baum. (ein)" `einen`, noun Baum, "He drives into a tree."; typed "Ich komme nicht ___ dich. (without)" `ohne`, "I am not coming without you."; choice "Wir sitzen ___ den Tisch." `um` / mit, bei, aus, "We sit around the table."
   - New `dieser-welcher-jeder` after `adjective-endings`, title "dieser, welcher, jeder". Explanation: "Dieser (this), welcher (which) and jeder (every) take the same endings as der/die/das: dieser Rock, diese Jacke, dieses Hemd; accusative diesen Rock. Dative: diesem Mann, dieser Frau, diesem Kind, diesen Leuten." / "Jeder is singular: jeder Tag, jede Woche, jedes Jahr. For the plural use alle." Items, each with `noun`: typed "___ Rock ist zu kurz. (this)" `Dieser`, masculine, "This skirt is too short."; choice "___ Bus nimmst du?" `Welchen` / Welcher, Welches, Welchem, masculine, "Which bus do you take?"; typed "Ich lerne ___ Tag Deutsch. (every)" `jeden`, masculine, "I learn German every day."; choice "___ Kind bekommt ein Eis." `Jedes` / Jeder, Jede, Jeden, neuter, "Every child gets an ice cream."; typed "In ___ Stadt wohne ich seit einem Jahr. (this)" `dieser`, feminine, "I have lived in this city for a year."
   - `adjective-endings`: after der/die/das, -e also in the feminine and neuter accusative (die kleine Katze, das neue Haus); drop "Other cases are not covered here"; split so each paragraph is at most 300. Add typed `-das` "Wir kaufen das ___ Haus. (alt)" `alte`, "We are buying the old house."

8. **B1 grammar** (guard).
   - `two-part-connectors`: two new paragraphs. "Nicht nur … sondern auch (not only … but also): Er ist nicht nur klug, sondern auch fleißig. Sondern does not change the verb order." / "Einerseits … andererseits (on the one hand … on the other): Einerseits möchte ich reisen, andererseits habe ich wenig Geld. Andererseits stands in first position, so the verb follows it." Items: choice "Er ist nicht nur klug, ___ auch fleißig." `sondern` / als, oder, und, "He is not only clever but also hard-working."; typed "Einerseits möchte ich reisen, ___ habe ich wenig Geld. (on the other hand)" `andererseits`, alternatives `anderseits`, `andrerseits`, "On the one hand I would like to travel; on the other hand I have little money."
   - `infinitive-zu`: add "Nicht brauchen takes zu: Du brauchst nicht zu kommen."; typed item "Du ___ morgen nicht zu kommen. (brauchen)" `brauchst`, "You do not need to come tomorrow."
   - `genitive-articles`: paragraph "After a genitive article the adjective ends in -en: das Auto des neuen Lehrers, die Farbe der alten Tür."; typed item "Das ist das Büro des ___ Chefs. (neu)" `neuen`, "That is the new boss's office."

9. **B2 grammar** (guard). Two points, five items each, listed in `levels.json`: `als-ob` after `konjunktiv2-past`, `passive-konjunktiv2` after `passive-perfekt`.
   - `als-ob`, title "als ob + Konjunktiv II". Explanation: "Als ob (as if) introduces a comparison that is not true or not certain. The verb is in Konjunktiv II and goes to the end: Er redet, als ob er alles könnte." / "For something earlier use hätte or wäre + Partizip II. Without ob, the verb follows als: Sie lächelt, als wäre nichts passiert." / "Konjunktiv I (sei, wisse, habe) is also correct here, but Konjunktiv II is more common." Items: typed "Er tut so, als ob er reich ___. (sein)" `wäre`, `sei`, "He acts as if he were rich."; typed "Sie redet, als ob sie alles ___. (wissen)" `wüsste`, `wisse`, "She talks as if she knew everything."; choice "Es sieht aus, als ob es bald regnen ___." `würde` / wäre, hätte, "It looks as if it will rain soon."; choice "Er sieht aus, als ob er die ganze Nacht gearbeitet ___." `hätte` / wäre, würde, wurde, "He looks as if he had worked all night."; typed "Sie tat so, als ___ sie nichts gehört. (haben)" `hätte`, `habe`, "She acted as if she had heard nothing."
   - `passive-konjunktiv2`, title "Passive with Konjunktiv II". Explanation: "The passive with Konjunktiv II says what would be done. Use würde + Partizip II + werden: Das Haus würde gebaut werden. With a modal, only the modal changes: Das Haus könnte gebaut werden." / "For the past use wäre + Partizip II + worden: Das Haus wäre früher gebaut worden. With a modal use hätte + Partizip II + werden + modal: Es hätte früher gebaut werden können." Items: typed "Der Vertrag ___ eigentlich noch einmal geprüft werden. (müssen, Konjunktiv II)" `müsste`, "The contract really ought to be checked once more."; typed "Ohne den Streik wäre das Paket gestern geliefert ___. (werden)" `worden`, "Without the strike the parcel would have been delivered yesterday."; choice "Bei besserem Wetter ___ das Konzert nicht abgesagt worden." `wäre` / hätte, würde, wurde, "In better weather the concert would not have been cancelled."; choice "Der Fehler hätte früher bemerkt werden ___." `müssen` / gemusst, musste, müsste, "The mistake should have been noticed earlier."; typed "Mit mehr Geld ___ die Schule schon längst renoviert worden. (sein)" `wäre`, "With more money the school would have been renovated long ago."

10. **Level moves** (guard). First re-run `check38.py` with all new words and alternatives, and fix clashes (gloss, alternative, empty source deck). Then move each word object unchanged from its current deck to the end of:
    - A1: `time` zeit; `food` hunger, durst, fruehstueck, broetchen; `family` junge, maedchen, freundin; `basics` hier, adresse, in, an, auf; `town` links, rechts; `months` geburtstag; `verbs` koennen, moechten, anrufen, aufstehen, einkaufen.
    - A2: `adjectives` einfach, frisch, trocken; `everyday-verbs` beginnen, schliessen; `people` student (add `die Studentin`); `food` nudel, zwiebel; `everyday-nouns` freizeit; `nature` temperatur.
    - B1: `shopping` angebot; `city` baustelle, tunnel; `relationships` gespraech; `society` kultur, religion, koenig; `environment` bauernhof; `arts` maerchen; `education` uebersetzen; `offices` verlaengern; `work` verschieben, erledigen.
    - Add the cross-level pairs from cycle 2: `öffnen`/`aufmachen`, `schließen`/`zumachen` (each way where no clash).
    - Where an example is clearly above its new level, keep it and list the word for the user.

11. **Final check.** `npm run verify` exits 0; `npm run content-report` counts match the adds and moves; `check38.py` shows nothing new; add a note at the top of `docs/opus-review.md` naming this plan and that every section 1–5 row is applied except Taste, the `abgeordnete`/`vorgesetzte` feminine and the `wie viele` card, and the Lust/Wunsch moves.

## Tests touched by user-visible text

- `src/lib/content/seed.test.ts`: `DETERMINER_ITEMS` (cycles 4 and 7), the 300-character paragraph check and the order lists (cycles 6–9).
- No other test reads `content/` text: e2e builds from `e2e/content`.

## Deviations

- Cycle 4 (`6212f2e`): the `possessives` title became "Possessives (mein, dein, sein, ihr, unser, euer)"; the new `relative-with-preposition-autorin` item carries `noun` Autorin (feminine), as the item it replaced did.
- Cycle 7 (`2364701`): the `adjective-endings` explanation is now three paragraphs (split so none exceeds 300 characters).
- Cycle 10 (`21845be`): no cards exist for `aufmachen` or `zumachen`, so `öffnen`/`aufmachen` and `schließen`/`zumachen` are one-way alternatives (`zumachen` was already on `schliessen` on main; `aufmachen` was added in cycle 5). `student` already had `die Studentin`.
- Cycle 10 (`21845be`): moved words whose example is above the new level, kept as written: A1 `junge`, `geburtstag`, `links`; B1 `maerchen`, `baustelle`, `tunnel`, `kultur`, `religion`, `koenig`, `bauernhof`, `angebot`.
- Follow-up: `absender` accepts `die Absenderin`, missed in cycle 2; the two new `two-part-connectors` paragraphs use `...` like the rest. Final `content-report`: A1 397, A2 431, B1 471, B2 426 words; 18/24/24/22 points.
