# B2 glossary web check

Check of every entry in `content/b2/glossary.json` against the English and German Wiktionary, with web search where they were silent, on 2026-12-23. Eleven reviewers, each with a sheet of entries, their sentences at all levels and the fetched pages. No content has been changed.

## Counts

- Entries checked: 951.
- Sources: both Wiktionaries only 879, English only 4, German only 37, with a web page besides or instead 31.
- Findings to apply: 26. Not applied: 3. Unresolved: 4.
- Entries with recorded search queries: 17, with further dictionary pages opened directly (DWDS, Duden, Wiktionary).
- Planted errors: 5 of 5 caught (wrong article, wrong lemma, two false senses, one missing sense).

## Findings

Each row gives the whole entry. A source `en:x` or `de:x` is the page x on that Wiktionary.

| Form | Problem | Entry | Sources |
| --- | --- | --- | --- |
| `unter` | The common sense of being in the middle of a group is missing, although both Wiktionaries list it without a label and learners meet it often (unter Freunden, unter anderem). | `"base": "+ accusative or dative", "meaning": "under, below; among; from (suffering)"` | `en:unter`, <https://de.wiktionary.org/wiki/unter>, <https://de.wiktionary.org/wiki/leiden> |
| `belastet` | The sense of charging an account or person, shown for the infinitive belasten, is missing from this form. | `"base": "belasten, er and ihr form; also past participle", "meaning": "burdens, strains, pollutes; charges; burdened, strained, polluted; charged"` | `en:belasten`, `de:belasten`, `en:belastet`, `de:belastet` |
| `belegt` | As the er form it shows only the proving sense; occupying (a place or rank), taking a course and covering, all shown for the infinitive belegen, are missing. | `"base": "belegen, er and ihr form; also past participle", "meaning": "proves, shows; occupies; takes (a course); tops, covers; occupied, taken; proven; topped, filled"` | `en:belegen`, `de:belegen`, `en:belegt`, `de:belegt` |
| `beziehe` | The covering sense, shown for the infinitive beziehen and listed in both Wiktionaries, is missing from the ich form. | `"base": "beziehen, ich form", "meaning": "refer; move into; obtain, receive; cover"` | `en:beziehen`, `de:beziehen` |
| `dabei` | The sentence uses the separable verb dabeihaben (habe ... dabei); its sense is shown but base does not name the verb. | `"base": "dabei; also part of verbs such as dabeihaben", "meaning": "with one, along; there, present; in doing so, at the same time; yet"` | `en:dabei`, <https://de.wiktionary.org/wiki/dabeihaben>, `de:dabei` |
| `entscheidet` | The sibling form entscheiden also shows the sense of settling an outcome (determine), which both Wiktionaries list, but this form leaves it out. | `"base": "entscheiden, er and ihr form", "meaning": "decides, determines; decide, determine"` | `en:entscheiden`, `de:entscheiden` |
| `fasste` | "Summed up" belongs to the separable verb zusammenfassen, which no sentence uses and base does not name, while the common sense of catching a criminal, in both Wiktionaries, is missing. | `"base": "fassen, past, ich and er form", "meaning": "made, reached (a decision); grasped, took hold of; caught, captured"` | <https://www.dwds.de/wb/fassen>, `en:fassen`, `de:fassen` |
| `halten` | The common sense of judging someone or something to be a certain way (with für) is missing, though both Wiktionaries list it without a restricting label. | `"meaning": "to hold; to keep, maintain; to stop; to consider, regard as"` | `en:halten`, `de:halten` |
| `hitziger` | The form is also the comparative, as both Wiktionaries show, but the entry omits it, unlike the parallel entries kleiner and komplizierter. | `"base": "hitzig, with an ending; also comparative", "meaning": "heated, fiery, hot-tempered; more heated"` | `en:hitzig`, `de:hitzig` |
| `los` | The everyday sense in 'etwas los sein' or 'loswerden' is missing, though both Wiktionaries list it without a restricting label. | `"base": "also das Los; also part of verbs such as losfahren", "meaning": "off, away; rid of; wrong, going on; let's go; loose; lot, raffle ticket"` | `en:los`, `de:los`, <https://www.dwds.de/wb/los>, `en:Los`, `de:Los` |
| `löst` | The ticket-buying sense is missing, though both Wiktionaries list it and the sibling form gelöst shows it. | `"base": "lösen, er and ihr form", "meaning": "solves; loosens, releases; dissolves; buys (a ticket)"` | `en:lösen`, `de:lösen` |
| `merkte` | The memory sense of 'sich etwas merken' is missing, though both Wiktionaries list it and it is everyday German. | `"base": "merken, past, er form", "meaning": "noticed, realised; remembered, memorised"` | `en:merken`, `de:merken` |
| `regel` | The sense of what is usual, as in the everyday phrase 'in der Regel', is missing although both Wiktionaries list it, while the colloquial sense 'period' is shown. | `"base": "Regel", "article": "die", "meaning": "rule; norm; period"` | `en:Regel`, `de:Regel` |
| `schuld` | The form is also the adjective in 'schuld sein', which the sense 'to blame' translates, so it is not solely a noun and should have no article field, with base naming both words. | `"base": "schuld; also die Schuld", "meaning": "guilt; fault, blame; to blame; debt"` | `en:Schuld`, `de:Schuld`, `en:schuld`, `de:schuld` |
| `schweigend` | The form is the present participle of schweigen in both Wiktionaries, but the entry has no base note naming the verb. | `"base": "schweigen, present participle", "meaning": "silent; silently, in silence"` | `en:schweigen`, `de:schweigen` |
| `schweißen` | The sentence uses the separable verb zusammenschweißen, which base names, but its sense of welding things together is not shown. | `"base": "schweißen; also part of zusammenschweißen", "meaning": "to weld; weld; weld together"` | `en:schweißen`, `de:schweißen`, `en:zusammenschweißen`, `de:zusammenschweißen` |
| `sehnte` | The sentence ends in zurück and uses the separable verb sich zurücksehnen, which base does not name and whose sense is missing; the verb is also reflexive. | `"base": "sich sehnen, past, er form; also part of sich zurücksehnen", "meaning": "longed, yearned; longed to be back"` | `en:sehnen`, `de:sehnen`, <https://de.wiktionary.org/wiki/zurücksehnen> |
| `setzt` | The everyday reflexive sense of sitting down (sich setzen) is missing, though both Wiktionaries list it without a restricting label and B2 learners meet it constantly. | `"base": "setzen, er and ihr form; also part of voraussetzen", "meaning": "puts, places, sets; sits down; relies, counts; assumes, requires"` | `en:setzen`, `de:setzen`, <https://www.dwds.de/wb/setzen>, `en:voraussetzen`, `de:voraussetzen` |
| `sprangen` | The form is plural only, but 'sie form' can be read as the she form (which is sprang); the other plural past entries say 'they form'. | `"base": "springen, past, they form", "meaning": "jumped, leapt"` | `en:springen`, `de:springen` |
| `überlastet` | The form is also the present-tense er form of the verb, whose sense is not shown. | `"base": "überlasten, past participle and er form; also as an adjective", "meaning": "overloaded, overworked, overstretched; overloads, overstretches"` | `en:überlasten`, `de:überlasten` |
| `unbekannte` | The form is also a common noun for a person nobody knows, listed without a label in both Wiktionaries, and that sense is not shown. | `"base": "unbekannt, with an ending; also die Unbekannte, der Unbekannte", "meaning": "unknown, unfamiliar; stranger, unknown person"` | `en:unbekannt`, `de:unbekannt`, `en:Unbekannte`, `de:Unbekannte`, `de:Unbekannter` |
| `verließ` | The reflexive sense (sich verlassen auf) is missing, although the sibling form verlassen shows it and both Wiktionaries list it without a restricting label. | `"base": "verlassen, past, er form", "meaning": "left, abandoned; relied"` | `en:verlassen`, `de:verlassen` |
| `verließen` | The reflexive sense (sich verlassen auf) is missing, although the sibling form verlassen shows it and both Wiktionaries list it without a restricting label. | `"base": "verlassen, past, sie form", "meaning": "left, abandoned; relied"` | `en:verlassen`, `de:verlassen` |
| `verlegen` | The everyday sense used for pipes, cables, carpet and flooring is missing; both Wiktionaries and DWDS list it without a restricting label. | `"meaning": "to move, to relocate; to postpone; to mislay; to lay; to publish; embarrassed"` | `en:verlegen`, `de:verlegen`, <https://www.dwds.de/wb/verlegen> |
| `verschmutzt` | The form is also the er form of the present tense, which neither base nor meaning shows, unlike comparable participle entries. | `"base": "verschmutzen, past participle; also er form; also as an adjective", "meaning": "polluted, dirtied; pollutes, dirties; dirty"` | `en:verschmutzen`, `de:verschmutzen`, `de:verschmutzt` |
| `vorbereitet` | The form is also the er form used in subordinate clauses, which neither base nor meaning shows, unlike the parallel entry vorverlegt. | `"base": "vorbereiten, past participle; also er form; also as an adjective", "meaning": "prepared; prepares"` | `en:vorbereiten`, `de:vorbereiten` |

## Not applied

- `bund`: "bunch" (das Bund). A rare noun sense, left out as elsewhere; adding it would also drop the article of der Bund.
- `leiden`: "to like, stand". It means that only in "nicht leiden können", which a meaning cannot say without a usage note.
- `spielplatzes`: "of the playground". The plain noun is not wrong, and many other genitive entries show it.

## Unresolved

| Form | Problem | Entry | Sources |
| --- | --- | --- | --- |
| `allgäu` | The meaning is right, but the form is solely a neuter noun that takes an article, so by the house rule it seems to need base and article; they may have been left out on purpose for place names. | `"base": "Allgäu", "article": "das", "meaning": "the Allgäu, a region in southern Germany"` | `en:Allgäu`, `de:Allgäu`, <https://www.duden.de/rechtschreibung/Allgaeu> |
| `fc` | Both Wiktionaries give FC as a masculine noun (der FC), but the entry has no article or base; this may be deliberate for abbreviations. | `"base": "FC", "article": "der", "meaning": "FC, football club"` | `en:FC`, `de:FC` |
| `folge` | The form is also the ich form of the common verb folgen, so by the convention it is not solely a noun and should have no article; it is unclear whether that sense is left out on purpose, as no sentence uses it. | `"base": "die Folge; also folgen, ich form", "meaning": "consequence, result; row, series, succession; episode; follow"` | `en:Folge`, `de:Folge` |
| `geschriebenes` | The past participle is geschrieben; both Wiktionaries treat geschriebenes only as that participle with an adjective ending, which the base note does not say. | `"base": "schreiben, past participle with an ending", "meaning": "written"` | `en:schreiben`, `de:geschrieben` |

## Added after the audit

- `stiegen`, `verließen`, `versuchten`: "sie form" in `base` is now "they form", as for `sprangen`.
