# Manual checks

Checks only a person can do. Never mark one verified without evidence.

## Unverified

### Deck and grammar lists (plan 99)

- **Check:** the lists are easy to scan, and the deck titles read well.
- **Steps:** on a phone, at a level with some decks and points started, due and learned, open Flashcards and Grammar. Read down both lists, in light and dark schemes. Look through the titles of each level.
- **Expected:** started, due and finished tiles are quick to pick out; no title is wrong or misleading; the filled “Practise due and new points” link reads as the main action.

### The grade buttons on a phone (plan 100)

- **Check:** the colours and hints read well, and a screen reader says each grade clearly. Tests check the colour values, contrast and names, not how they look or sound.
- **Steps:** on a phone, reveal a card in light and dark schemes and look over the four grades. With VoiceOver or TalkBack on, move across them.
- **Expected:** Again, Hard, Good and Easy are easy to tell apart, and each is read as its label, its hint and the card back.

### A double tap on Suspend on a phone (plan 80)

- **Check:** a double tap suspends one card. Tests can only check a double click in desktop Chromium.
- **Steps:** on a phone, start a study session and double-tap Suspend quickly. Open the deck page.
- **Expected:** one card is listed as suspended.
- **Also (plan 100):** in Review, double-tap Suspend on a card that is followed by a choice gap, and note whether a choice is answered, which is an accepted risk (plan 100, decision 8).

### The hosted site on real devices (plan 76)

- **Check:** the site served from `german.local.infernus.org` is trusted, works offline, updates and survives a reboot.
- **Steps:** on a phone, trust the Infernus CA (on iPhone, install the profile and enable full trust) and open the site. Install it and use it with no network. After running `./deploy/update.sh` with a new commit, close every tab and app window and open it again. Reboot the server.
- **Expected:** no certificate warning; the installed app works offline; the new version shows after the windows are closed; the site comes back after the reboot.

### Home page speed on a phone (plan 55)

- **Check:** the home page stays quick with a large review log, including the count of what is due at every level (plan 64), of the weak spots from the whole log (plan 72) and of the forecast, which counts every level a second time (plan 75). Plan 55's part has been timed only in Node; the all-level count has not been timed.
- **Steps:** on a phone, import a backup with a few hundred started cards and a few thousand reviews, finish the day's session, then open the home page.
- **Expected:** the progress counts, streak and forecast appear without a noticeable wait.

### The forecast on a phone (plan 75)

- **Check:** the home page with the table of coming reviews reads well.
- **Steps:** on a phone, study a few cards, then open the home page and scroll below the links. Look in both light and dark schemes.
- **Expected:** each date sits clearly beside its count, and the table does not crowd the links above it. The heading stands apart from the rows, and the days with reviews stand out from the muted empty ones (plan 97).

### Weak spots and search results on a phone (plan 98)

- **Check:** the weak spot word tiles read well, and a search result shows its triangle and no bullet. Tests run only in desktop Chromium.
- **Steps:** on a phone, miss a word twice and another three times, open the weak spots page, tap a word, then tap the result. Look in both light and dark schemes.
- **Expected:** each tile keeps the spaces around its arrow and wraps cleanly; only the word missed three times shows a count; the tap opens search with that word listed, marked by a triangle alone.

### Choosing the same file again after a failed import (plan 56)

- **Check:** a real file dialog imports the same file a second time. Tests can only check that the file box is emptied.
- **Steps:** on Settings, import a file that is not JSON. Correct it on disk, then pick the same file again.
- **Expected:** it imports, and "Progress imported" shows.

### Storage cleared under an open page (plan 58)

- **Check:** a real browser reports the closed connection, so open pages recover without a reload. That clearing site data closes it is an unverified assumption.
- **Steps:** (a) open grammar practice, clear site data in the browser's devtools without reloading, then answer the item correctly (a wrong typed answer is not saved until Next). (b) Open Settings, clear site data, then choose a level.
- **Expected:** (a) feedback appears with no error. If “Not saved” shows, press again. If an error replaces the exercise, go to the home page and back without reloading: it loads, and asks for a level because the data is gone. (b) "Level saved" shows. If the first try fails, a second works.

### Typing on a phone (plan 65)

- **Check:** the answer box neither corrects nor capitalises, and a letter button leaves the on-screen keyboard open. Neither is verified on any phone, nor is it that phones altered German answers before.
- **Steps:** on a phone (Android and iPhone if both are to hand), open a typed gap or card. Type a lower-case German word such as "bin" or "uber", then a space. Tap "ü".
- **Expected:** nothing is capitalised or replaced, "ü" appears at the cursor, and the keyboard stays open.

### “I know this” on a phone (plan 66)

- **Check:** the button, below the grade buttons, is not pressed by accident. There is no undo. Its tap-target size is already tested; its placement is judged only by hand.
- **Steps:** on a phone, study a deck with new cards. Reveal and grade several one-handed, and use "I know this" on a few.
- **Expected:** no press lands on "I know this" or Suspend when a grade was meant.

### Word order on a phone (plan 68)

- **Check:** the word tiles are easy to hit, and the page does not jump as words move between the two groups. Tap-target size is tested; the feel is judged only by hand.
- **Steps:** on a phone, open the practice of "weil clauses" or "two-part connectors" until a sentence to build appears. Build a long one with one thumb, take a few words back and correct it.
- **Expected:** no tap lands on the wrong word, Check and the words stay where you expect them, and no distracting focus ring or scroll jump follows a tap.

### Word order with a screen reader (plan 68)

- **Check:** what a screen reader says while a sentence is built. No live region was added, so it is an unverified assumption that the focus moves and Check's description say enough.
- **Steps:** with VoiceOver, TalkBack or NVDA, build a sentence word by word, take one back, then move to Check.
- **Expected:** each added word is followed by the name of the next word to choose, and Check is announced with the sentence built.

### Verb forms (plan 69)

- **Check:** the German forms of 129 verbs are right. They were written by Claude and are all `reviewed: false`, so no build shows them.
- **Steps:** run `npm run content-report` to see what is left. Read the `forms` of each level's verbs in `content/<level>/words/` and set `reviewed` inside `forms` to `true` for the ones that are right.
- **Expected:** each form is correct, including the auxiliary (`hat` or `ist`) and the separable or reflexive parts.

### Verb forms on a phone (plan 69)

- **Check:** the three boxes and the letter buttons work with an on-screen keyboard.
- **Steps:** after reviewing some forms, on a phone open a verb forms card and type all three, using a letter button in at least two boxes.
- **Expected:** each letter goes into the box in use, the keyboard stays open, and the Enter key moves to the next box.

### A1 grammar sentences (plan 70)

- **Check:** the German of 45 new A1 items is right. They were drafted by Claude, checked only by another model (the replacements that check proposed were not checked again), and are all `reviewed: false`, so no build shows them.
- **Steps:** search `content/a1/grammar/` and `content/a1/glossary.json` for `"reviewed": false`. Read each sentence, translation, answer and distractor. Correct or replace a bad draft, but do not delete it, or the eight-item test fails. Set `reviewed` to `true` for a whole point together with the glossary entries its sentences use.
- **Expected:** one defensible answer per item, natural German, and every word of a reviewed sentence still opens a definition in a build.

### A2 grammar sentences (plan 70)

- **Check:** the German of 46 new A2 items is right. They were drafted by Claude, checked only by another model (the replacements that check proposed were not checked again), and are all `reviewed: false`, so no build shows them.
- **Steps:** search `content/a2/grammar/` and `content/a2/glossary.json` for `"reviewed": false`. Read each sentence, translation, answer and distractor. Correct or replace a bad draft, but do not delete it, or the eight-item test fails. Set `reviewed` to `true` for a whole point together with the glossary entries its sentences use.
- **Expected:** one defensible answer per item, natural German, and every word of a reviewed sentence still opens a definition in a build.

### B1 grammar sentences (plan 70)

- **Check:** the German of 67 new B1 items is right. They were drafted by Claude, checked only by another model (the replacements that check proposed were not checked again), and are all `reviewed: false`, so no build shows them.
- **Steps:** search `content/b1/grammar/` and `content/b1/glossary.json` for `"reviewed": false`. Read each sentence, translation, answer and distractor. Correct or replace a bad draft, but do not delete it, or the eight-item test fails. Set `reviewed` to `true` for a whole point together with the glossary entries its sentences use.
- **Expected:** one defensible answer per item, natural German, and every word of a reviewed sentence still opens a definition in a build.

### B2 grammar sentences (plan 70)

- **Check:** the German of 66 new B2 items is right. They were drafted by Claude, checked only by another model (the replacements that check proposed were not checked again), and are all `reviewed: false`, so no build shows them.
- **Steps:** search `content/b2/grammar/` and `content/b2/glossary.json` for `"reviewed": false`. Read each sentence, translation, answer and distractor. Correct or replace a bad draft, but do not delete it, or the eight-item test fails. Set `reviewed` to `true` for a whole point together with the glossary entries its sentences use.
- **Expected:** one defensible answer per item, natural German, and every word of a reviewed sentence still opens a definition in a build.

### Speech by ear (plan 71)

- **Check:** real German voices speak; the test browser has none, so the tests use a stand-in.
- **Steps:** on a phone and on a desktop, press “Hear word” on a card, “Hear example” after revealing it and “Hear sentence” after a gap; try Listen mode. Repeat in flight mode. Try a device with no German voice. On iOS, press a button as the first thing after opening the app. In Firefox, press a button twice quickly.
- **Expected:** every button speaks German with a German voice. In flight mode it still speaks (note any voice that does not). With no German voice there are no buttons and no Listen box. iOS speaks on the first tap. In Firefox both presses, or at least the second, are heard.

### Gender pattern read aloud (plan 73)

- **Check:** a screen reader reads out both the verdict and the ending pattern.
- **Steps:** with a screen reader on, open a gender drill and answer a noun ending in -ung, -heit, -keit, -schaft, -ion, -tät, -chen or -ment.
- **Expected:** “Correct” or “Wrong. Expected …” is read, followed by “Nouns ending in … are usually …”.

### Search on a phone (plan 74)

- **Check:** the phone keyboard does not autocorrect the query, the list keeps up with typing and focus stays in the box. None of this is verified on a phone.
- **Steps:** on a phone, open Search and type a word with umlauts, then again without them (“müde”, “mude”). Keep typing quickly. Open a grammar result and go back.
- **Expected:** the text stays as typed, both spellings find the word, the box keeps focus while typing, and after going back the results show without the keyboard covering them.

### A save that fails twice (plan 83)

- **Check:** a screen reader announces "Not saved" again on a second failure. Tests can only check that the message is there.
- **Steps:** with a screen reader on, open a deck's study page. In the browser's devtools console run `IDBObjectStore.prototype.put = () => { throw new DOMException('Quota exceeded', 'QuotaExceededError') }`. Reveal the card and press Good twice.
- **Expected:** each press is announced with "Not saved, try again".

### Home the next day (plan 83)

- **Check:** a real phone tells the page it is back in view, so home shows the new day's counts.
- **Steps:** on a phone, open home, leave the browser in the background until the next day, then return to it without reloading.
- **Expected:** the due counts and streak are those of the new day.

### German read with a German voice by a screen reader (plan 85)

- **Check:** a screen reader reads German in a German voice and English in an English one. Tests only check the `lang` attributes.
- **Steps:** with a screen reader on, and a German voice installed, study a card in each direction, answer a typed and a choice grammar gap, and play one round of the gender drill.
- **Expected:** card faces, sentences, options, word tiles, typed letters and quoted answers sound German; the rest sounds English.

### The three result colours (plan 88)

- **Check:** right, slightly wrong and wrong feedback are easy to tell apart.
- **Steps:** on a phone and a laptop, on typed English to German cards, answer one right, one with a small typo (such as “Brod” for “Brot”) and one with another word, in both light and dark schemes.
- **Expected:** the green, amber and red boxes are clearly different at a glance, and their text is comfortable to read.

### Core words (plan 86)

- **Check:** the German and English of the 183 core words are right. Claude wrote them; Claude also reviewed them on 2026-12-29 and marked them `reviewed: true` with the user's approval, so builds show them. No German speaker has checked them.
- **Steps:** while studying, look out for a wrong article, plural, verb form or gloss, and for an example that sounds unnatural.
- **Expected:** natural German, and a gloss that fits one card only.

### Choosing the level on home (plan 89)

- **Check:** the level buttons on home look and feel right on a real phone.
- **Steps:** on a phone with no level stored, open home in light and then dark. Press a level, then another. With a few thousand reviews imported, press again. Scroll the page with a thumb starting on the buttons.
- **Expected:** the chosen level is easy to tell from the others; the line on how to start goes once a level is chosen; a press shows without a noticeable wait; scrolling chooses nothing; no storage prompt gets in the way.
- **Verified:** not yet.

### Focus at the end of a session (plan 91)

- **Check:** a screen reader says that a session has ended and where focus is, and the outline round the finished heading does not look like a fault.
- **Steps:** with a screen reader and a keyboard, finish a session that offers more cards and one that does not, and finish the gender drill. Then suspend two cards of a deck and unsuspend them from the deck page.
- **Expected:** “Session complete” is heard both times, with the count when the “more” button has focus; “Drill complete” is heard; each Unsuspend button is read with its card.
- **Verified:** not yet.

### Double taps on word-order words (plan 92)

- **Check:** a double tap on a word moves only that word, and quick taps on different words all count.
- **Steps:** on an Android phone and an iPhone, open a word-order item. Double tap a word in “Words”, then double tap a word in “Your sentence”. Then tap two neighbouring words as fast as you can.
- **Expected:** each double tap moves one word; both quick taps move their words.
- **Verified:** not yet.

### Double taps on home's “Study more” (plan 93)

- **Check:** where the second tap of a double tap or double click on the button lands. Landing on a new link and opening it is accepted (decision 10).
- **Steps:** with a level chosen and nothing to study, practise or review, double tap “Study more” on a phone. Do the same with a mouse on a computer.
- **Expected:** the study and practise links appear. Note whether home stays open or a link opens, and which one.
- **Verified:** not yet.

## Verified

### Pending study on the home page (plan 79)

- **Check:** it is obvious at a glance what there is to study, and that the streak is not a task.
- **Steps:** on a phone, open home with cards, points and reviews all waiting, then with only some of them done, then with everything done. Look in both light and dark schemes.
- **Expected:** waiting study stands out and finished study does not; the streak reads as information; three filled links at once are not too much.
- **Verified:** 2026-12-28, reported by the user after deploying.

### Syncing on the real server and devices (plan 78)

- **Check:** two devices share progress through the hosted site. The service has only been rehearsed on a rootless Docker bound to `127.0.0.1`, without the HTTPS proxy.
- **Steps:** add `client_max_body_size 32m;` to the site's HTTPS block in `/var/nginx` and deploy. Without it, nginx's 1 MB default refuses the progress after, say, 1500 cards and 8000 reviews. Turn syncing on in Settings on a laptop and enter the code on a phone. Study on one, leave the app, and open the other. Then do the same with the phone in flight mode while studying, and back online.
- **Expected:** home on the other device shows the new numbers, both times.
- **Verified:** 2026-12-28, reported by the user after deploying.

### Speed while syncing (plan 78)

- **Check:** a sync does not hold up studying.
- **Steps:** on a phone with a few thousand reviews imported and syncing on, study for some minutes.
- **Expected:** no wait is noticeable when a sync runs.
- **Verified:** 2026-12-28, reported by the user after deploying.

### Deploying on the server (plan 77)

- **Check:** `deploy/update.sh` works with the server's Docker, which has only been rehearsed on a rootless one bound to `127.0.0.1`.
- **Steps:** after pushing `main`, clone into a directory used only for deployment and check port 8060 is free. Run `./deploy/update.sh` twice, then plan 76's step 4 table against `http://172.17.0.1:8060`. After the next pushed commit, run it again and check that `docker images german-web` lists `latest` and `previous`. Then make plan 76's proxy change and repeat the table over HTTPS.
- **Expected:** every run prints the deployed commit and the container stays healthy; the responses match the table over both addresses.
- **Verified:** 2026-12-28, reported by the user after deploying.

### Settings (plan 101)

- **Check:** the regrouped Settings page reads well, and the late storage status does not get in the way.
- **Steps:** on a phone, in the light and dark schemes, open Settings. With a screen reader, move to “Start syncing”. In Firefox, open Settings and answer the storage prompt, and note what moves when the storage status appears.
- **Expected:** “Study”, “Backup” and “Sync” are easy to find; the description of “Start syncing” is not tiresomely long; Export stays where it was.
- **Verified:** not yet.

### Gap hints (plan 102)

- **Check:** a screen reader reads the English of a gap hint with an English voice.
- **Steps:** on a phone with a screen reader, open a grammar gap whose hint mixes the languages, such as “(kommen, past)”. Read the sentence, answer, and read the filled sentence. Also note how the hint sounds when the answer box or options are announced.
- **Expected:** on the sentence and the filled sentence, German words are read in a German voice and English words in an English one. The announcement of the answer box or options is only noted: it may keep one voice.
- **Verified:** not yet.

### German marked (plan 103)

- **Check:** German is marked, and read with a German voice.
- **Steps:** read the marked explanations; with a phone screen reader, listen to an explanation, a clicked word’s definition, a gender note and the Suspended list.
- **Expected:** no German left unmarked and no English marked; each is read in its own language. The Start and Unsuspend button descriptions are flat text and do not count.
- **Verified:** not yet.
