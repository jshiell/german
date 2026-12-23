# A1 glossary web check

Check of every entry in `content/a1/glossary.json` against the English and German Wiktionary, with web search where they were silent, on 2026-12-23. Three reviewers, each with a sheet of entries, their sentences at all levels and the fetched pages. No content has been changed.

## Counts

- Entries checked: 215.
- Sources: both Wiktionaries only 204, English only 1, German only 0, with a web page besides or instead 10.
- Findings to apply: 18. Not applied: 1. Unresolved: 0.
- Entries with recorded search queries: 4, with further dictionary pages opened directly (vorhaben, leidtun, zurückkommen, wiedersehen, mitkommen).
- Planted errors: 5 of 5 caught (wrong article, wrong lemma, two false senses, one missing sense). The `weber` catch was not blind: that reviewer had seen the real entry in the repository.

## Findings

Each row gives the whole entry. A source `en:x` or `de:x` is the page x on that Wiktionary.

| Form | Problem | Entry | Sources |
| --- | --- | --- | --- |
| `wiedersehen` | The ordinary verb is missing: both Wiktionaries give it without a label, and a B1 exercise uses it as its cue. | `"base": "wiedersehen; also auf Wiedersehen and das Wiedersehen", "meaning": "goodbye; reunion; to see again, to meet again"` | `en:auf Wiedersehen`, `en:Wiedersehen`, `de:Wiedersehen`, `en:wiedersehen`, `de:wiedersehen` |
| `besuche` | The common sense of going regularly to a school or course is missing, though both Wiktionaries list it without a label. | `"base": "besuchen, ich form; also der Besuch, plural", "meaning": "visit; attend; visits"` | `en:besuchen`, `de:besuchen`, `en:Besuch`, `de:Besuch` |
| `besucht` | The common sense of going regularly to a school or course is missing, though both Wiktionaries list it without a label. | `"base": "besuchen, er and ihr form; also past participle", "meaning": "visits, attends; visit, attend; visited, attended"` | `en:besuchen`, `de:besuchen` |
| `bringt` | The verb also covers taking someone or something somewhere, which both Wiktionaries include without a label. | `"base": "bringen, er and ihr form", "meaning": "brings, takes; bring, take"` | `en:bringen`, `de:bringen` |
| `hast` | The B1 sentence 'Was hast du am Wochenende vor?' uses the separable verb vorhaben, whose sense and name are missing. | `"base": "haben, du form; also vorhaben, separated part", "meaning": "have; plan, intend"` | `en:haben`, `de:haben`, <https://en.wiktionary.org/wiki/vorhaben>, <https://de.wiktionary.org/wiki/vorhaben> |
| `komme` | The sentence 'Ich komme morgen zurück' uses the separable verb zurückkommen, which the entry neither names nor explains. | `"base": "kommen, ich form; also zurückkommen, separated part", "meaning": "come; come back"` | `en:kommen`, `de:kommen`, <https://en.wiktionary.org/wiki/zurückkommen> |
| `kommst` | Two sentences use the separable verb mitkommen ('Entweder kommst du mit', 'Du kommst heute Abend mit'), which base does not name although the kommt entry does. | `"base": "kommen, du form; also mitkommen, separated part", "meaning": "come"` | `en:kommen`, `de:kommen`, `en:mitkommen` |
| `meine` | The form is also the ich form of the common verb meinen, which both Wiktionaries list without a restricting label and a B2 learner will often meet. | `"base": "mein; also meinen, ich form", "meaning": "my; mine; think, mean"` | `en:mein`, `de:mein`, `en:meiner`, `en:meinen`, `de:meinen` |
| `rufst` | The only sentence uses the separable verb anrufen, but the entry neither names it nor shows the telephone sense, unlike the rufe entry. | `"base": "rufen, du form; also anrufen, separated part", "meaning": "call, shout; phone"` | `en:rufen`, `de:rufen`, `en:anrufen`, `de:anrufen` |
| `ruft` | Two sentences use the separable verb anrufen, but the entry neither names it nor shows the telephone sense, unlike the rufe entry. | `"base": "rufen, er and ihr form; also anrufen, separated part", "meaning": "calls, shouts; call, shout; phones"` | `en:rufen`, `de:rufen`, `en:anrufen`, `de:anrufen` |
| `sehe` | Sentences use the separable verbs fernsehen ('Am Abend sehe ich fern') and wiedersehen ('Ich sehe ihn morgen wieder'), which base does not name. | `"base": "sehen, ich form; also fernsehen and wiedersehen, separated part", "meaning": "see; watch"` | `en:sehen`, `de:sehen`, <https://en.wiktionary.org/wiki/wiedersehen>, `en:fernsehen`, `de:fernsehen` |
| `seid` | The helper-verb sense used to form the perfect is missing, although both Wiktionaries list it and the entries for bin, bist, ist, sind and war all show it. | `"base": "sein, ihr form; also a command", "meaning": "are; have; be!"` | `en:sein`, `de:sein` |
| `spaß` | The everyday second sense, a joke, is missing; both Wiktionaries list it without a restricting label and a B2 learner will likely meet it. | `"base": "Spaß", "article": "der", "meaning": "fun; joke"` | `en:Spaß`, `de:Spaß` |
| `steht` | The common sense used of clothes and colours (Die Jacke steht dir) is missing, though both Wiktionaries list it without a restricting label. | `"base": "stehen, er and ihr form; also aufstehen, separated part", "meaning": "stands; stand; is (in a place, or of a score); says (in writing); suits (of clothes); gets up"` | `en:stehen`, `de:stehen`, `en:aufstehen`, `de:aufstehen` |
| `tut` | Three sentences use the separable verb leidtun (es tut mir leid), but neither its sense nor the verb is shown. | `"base": "tun, er and ihr form; also part of wehtun and leidtun", "meaning": "does; do; hurts, hurt; be sorry; acts, pretends"` | `en:tun`, `de:tun`, `en:wehtun`, `de:wehtun`, <https://en.wiktionary.org/wiki/leidtun>, <https://de.wiktionary.org/wiki/leidtun> |
| `versteht` | The everyday reflexive sense (Sie versteht sich gut mit ihm) is missing, though both Wiktionaries list it with no label beyond reflexive. | `"base": "verstehen, er and ihr form", "meaning": "understands; understand; gets along, get along (with someone)"` | `en:verstehen`, `de:verstehen` |
| `weh` | Every sentence uses the separable verb wehtun, but base does not name it and its sense is not shown. | `"base": "weh; also wehtun, separated part", "meaning": "sore, painful; hurt"` | `en:weh`, `de:weh`, `en:wehtun`, `de:wehtun` |
| `zurück` | The meaning is right, but the sentences use separable verbs (zurückkommen, zurückkehren) and base names none, unlike the entries for ab, an, auf and zu. | `"base": "zurück; also part of verbs such as zurückkommen", "meaning": "back"` | `en:zurück`, `de:zurück`, <https://en.wiktionary.org/wiki/zurückkommen> |

## Not applied

- `bequem`: "easy-going, lazy". No sentence uses it, and it is a sense a B2 learner is unlikely to meet.

## Unresolved

None.
