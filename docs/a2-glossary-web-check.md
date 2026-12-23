# A2 glossary web check

Check of every entry in `content/a2/glossary.json` against the English and German Wiktionary, with web search where they were silent, on 2026-12-23. Four reviewers, each with a sheet of entries, their sentences at all levels and the fetched pages. No content has been changed.

## Counts

- Entries checked: 314.
- Sources: both Wiktionaries only 288, English only 1, German only 0, with a web page besides or instead 25.
- Findings to apply: 18. Not applied: 1. Unresolved: 1.
- Entries with recorded search queries: 6, with further dictionary pages opened directly (English Wiktionary verb pages, DWDS).
- Planted errors: 5 of 5 caught (wrong article, wrong lemma, two false senses, one missing sense).

## Findings

Each row gives the whole entry. A source `en:x` or `de:x` is the page x on that Wiktionary.

| Form | Problem | Entry | Sources |
| --- | --- | --- | --- |
| `biegen` | The only sentence (Am Park biegen Sie links ab) uses the separable verb abbiegen, which base does not name. | `"base": "biegen; also abbiegen, separated part", "meaning": "to turn; to bend"` | `en:biegen`, `en:abbiegen`, `de:abbiegen`, `de:biegen` |
| `bitte` | The everyday reply to thanks is missing; both Wiktionaries list it without a restricting label and every learner meets it. | `"base": "bitte; also bitten, ich form", "meaning": "please; you're welcome; ask"` | `en:bitte`, `de:bitte`, `en:bitten`, `de:bitten` |
| `bringe` | The sentence Ich bringe den Müll raus uses the separable verb rausbringen, which base does not name and whose sense is not shown. | `"base": "bringen, ich form; also mitbringen and rausbringen, separated part", "meaning": "bring, take; take out"` | `en:bringen`, `en:mitbringen`, `de:bringen`, <https://en.wiktionary.org/wiki/rausbringen> |
| `fällt` | Two sentences use schwerfallen (fällt es schwer, fällt vielen schwer); its sense is shown but base does not name the verb. | `"base": "fallen, er form; also schwerfallen, separated part", "meaning": "falls, drops; is hard or easy for"` | `en:fallen`, `de:fallen`, <https://en.wiktionary.org/wiki/schwerfallen>, <https://en.wiktionary.org/wiki/leichtfallen> |
| `gerade` | The common adjective sense (not bent) is missing, though both Wiktionaries list it without a restricting label. | `"meaning": "right now, at the moment; just, only just; straight"` | `en:gerade`, `de:gerade` |
| `hebe` | The sentence uses abheben (hebe ... ab) and its sense is shown, but base does not name the verb; heben alone does not mean withdraw. | `"base": "heben, ich form; also abheben, separated part", "meaning": "lift, raise; withdraw"` | `en:heben`, `de:heben`, <https://en.wiktionary.org/wiki/abheben> |
| `hole` | The sentence uses abholen (hole ... ab) and its sense is shown, but base does not name the verb. | `"base": "holen, ich form; also abholen, separated part", "meaning": "get, fetch; pick up, collect"` | `en:holen`, `de:holen`, <https://en.wiktionary.org/wiki/abholen> |
| `laut` | One sentence uses the word as an adverb (Die Zuschauer klatschen laut), and the entry gives only the adjective where similar entries also show the adverb. | `"meaning": "loud, loudly; according to"` | `en:laut`, `de:laut` |
| `leid` | Every sentence uses leidtun (tut mir leid), but base does not name the verb. | `"base": "leid; also part of leidtun, and das Leid", "meaning": "sorry; suffering, sorrow"` | <https://en.wiktionary.org/wiki/leidtun>, `en:Leid`, `de:Leid` |
| `nach` | Two sentences use nachgeben and nachlassen; base does not name nachlassen. The verbs' senses are not added to the particle, as for other particle entries. | `"base": "nach, + dative; also part of nachgeben and nachlassen", "meaning": "to (a place or direction); after, past; for (a wish or demand); according to, in (an opinion)"` | `en:nach`, `de:nach` |
| `raus` | The only sentence uses the separable verb rausbringen, which the entry does not name; the meaning itself is right. | `"base": "raus; also part of rausbringen", "meaning": "out"` | `en:raus`, `de:raus`, <https://en.wiktionary.org/wiki/rausbringen> |
| `stehen` | Both Wiktionaries list, without a label, the everyday sense of clothes or colours looking good on someone, and the entry leaves it out. | `"base": "stehen; also part of aufstehen", "meaning": "to stand; to be written; to suit (look good on); to get up"` | `en:stehen`, `de:stehen`, `en:aufstehen`, `de:aufstehen` |
| `stellt` | The entry for stellen shows the sense of asking a question, but this form of the same verb leaves it out. | `"base": "stellen, er and ihr form; also herstellen and ausstellen, separated part", "meaning": "puts, places; asks (a question); produces; exhibits"` | `en:stellen`, `de:stellen`, `en:herstellen`, `de:herstellen`, `en:ausstellen`, `de:ausstellen` |
| `getroffen` | The common use with a decision (eine Entscheidung getroffen) is missing, though both Wiktionaries have it and the entry for treffen shows it. | `"base": "treffen, past participle", "meaning": "met; hit; made (a decision)"` | `en:getroffen`, `en:treffen`, `de:treffen` |
| `treffen` | The basic sense of hitting a target is missing, though both Wiktionaries list it and the entries for getroffen and trifft show it. | `"base": "treffen; also das Treffen", "meaning": "to meet; to hit; to make (a decision); meeting"` | `en:treffen`, `de:treffen`, `en:getroffen`, `en:Treffen`, `de:Treffen` |
| `trifft` | The common use with a decision (er trifft eine Entscheidung) is missing, though both Wiktionaries have it and the entry for treffen shows it. | `"base": "treffen, er form", "meaning": "meets; hits; makes (a decision)"` | `en:treffen`, `de:treffen`, `en:getroffen` |
| `weit` | The common adjective sense wide is missing, though both Wiktionaries list it without a label. | `"meaning": "far, a long way; wide; widely"` | `en:weit`, `de:weit`, <https://en.langenscheidt.com/german-english/weit>, <https://www.dict.cc/german-english/weit+verbreitet.html> |
| `gewohnt` | Our sentence is about a two-week visit, which is the sense stayed; both Wiktionaries list it separately and the entry lacks it. | `"base": "wohnen, past participle; also as an adjective", "meaning": "lived, stayed; used to, usual"` | `en:wohnen`, `de:wohnen`, `en:gewohnt`, `de:gewohnt` |

## Not applied

- `sprich`: "that is, in other words". No sentence uses it, and it is a sense a B2 learner is unlikely to need.

## Unresolved

| Form | Problem | Entry | Sources |
| --- | --- | --- | --- |
| `schneide` | One sentence has 'Schneide ... klein': klein schneiden may also be written as one separable verb, kleinschneiden, which the entry does not name; the plain verb already covers most of the sense. | `"base": "schneiden, command form; also ich form, and separated part of kleinschneiden", "meaning": "cut, slice; chop up"` | `en:schneiden`, `de:schneiden` |

## Added after the audit

- `gefunden`: `"base": "finden, past participle", "meaning": "found; thought"`. The reviewer of the planted copy also found the opinion sense missing, as `finde` shows it. Sources: `en:finden`, `de:finden`.
