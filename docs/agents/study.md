# Study

## Flashcards and scheduling

- A deck’s new cards come in deck order: all the meaning cards (German to English, then English to German), then the verb forms cards. Due cards come before new ones, by due time.
- The stored schedule schema ignores unknown keys, so a `ts-fsrs` upgrade can add fields without a version bump. A schedule that cannot be read counts as new and the next grade overwrites it, so the learner is never locked out.
- A wrong typed or word-order answer is saved on Next or “I was right”, not on Check, so it can still be overridden; leaving first saves nothing, and the review is timed at that press. Every other graded answer is saved as it is given.
- A new card needs two Goods or one Easy to leave a session (or “I know this”, which grades nothing), and a new point two Goods. Repeats show immediately, with no timer.
- “Listen” (`listen`, held by the study pages like `typed`, never stored) is dictation on an English to German card: it shows the answer box whether or not Typed is ticked, and `markHeard` in `flashcards/typed.ts` takes only the word that was said, so an alternative counts only as another spelling of it. It needs a German voice; without one the box, the “Hear word” button and that marking all go together.
- “I know this” (`markKnown` in `flashcards/review.ts`) schedules a card as an Easy with no log entry; nothing else writes a schedule without one. So the new-item limit does not count a key whose `schedule.reps` is higher than its number of log entries. When both directions of a word are marked, the second is due from the start of the next day. Known limit: if the learner returns after both are due and nothing else is due between them, they still show back to back. A verb forms card tests something else: marking a meaning card leaves it alone, and marking it leaves the meaning cards alone.
- The review session (`src/routes/review/`) takes due cards and points from every level, and nothing new, so it has no allowance and no "more".
- Known limit: the review session mixes all decks and shows no topic, so near-synonym English prompts can be confused when typing. A topic line was rejected, as it can hint at the answer.
- The daily limits on new cards and new points are settings, one for all decks and levels; a change applies the next time a queue is built. Lowering one below today’s count can leave no “more” button for the rest of the day.
- Extra allowance from "Study more" feeds the queues and `studyCounts` alike, so the home counts include it.
- `flashcards/+error.svelte` and `grammar/+error.svelte` re-render the root error page so the section layout, with its "Back to home" link, also wraps an unknown deck or point: Kit picks the nearest error page strictly above the failing `[deck]/+layout.ts` or `[point]/+layout.ts`. Paths that match no route still get the plain root error page.
- On a choice gap or word-order item, Tab after Next goes to the exercise (the words of the sentence and then the options; the first word to build with), not to the link: the focused Next button is removed and Chromium continues from where it was.
- The word details sit outside `#card-back` and the `role="status"` div: the grade buttons describe only the card back, and `flashcards.spec.ts` pins the status text.
- Study and practice screens save only through the study session’s `grade()`, `suspend()` and `markKnown()`, which ignore repeats until `advance()`. The deck page still unsuspends directly.
- A deck slug is passed raw: Kit encodes and decodes it. The deck routes do not consult the `released` list.
