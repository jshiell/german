# Progress and marking

## Progress

- A stored row that fails `ProgressRecordSchema` is treated as absent by reads and left out of the export, so a bad record does not stop a backup re-importing, and the row is lost. Review log entries that fail `ReviewLogEntrySchema` are likewise left out of reads and the export, without a note, so they are lost from a backup. `hasProgress` still counts raw rows, so a damaged row can trigger the export reminder.
- `idb` has no injectable factory, so store tests `import 'fake-indexeddb/auto'` and use a unique database name per test. The shared contract is `store.contract.ts`.
- A `gender:` log entry has no record (`logReview`): it counts for the streak and the export reminder, and for no due count or daily limit.
- The export file is the only backup path; the copy kept for syncing (`docs/agents/sync.md`) is not a backup. The level and the daily new-item limits are settings: exported, and replaced by an import. `lastExportAt` and `allowance` are device state: not exported, and they survive an import, so changing them needs no version bump.
- Every Settings action catches its own failure and shows it, and a new action must too. A failure after the action has succeeded (recording the export date, refreshing the reminder) must not report the action as failed.
- The store reopens a connection that closed, so callers may keep the store. In `idb-store.ts`, get the database from `connect()` for each call and never hold it.
- Dev databases can go stale after a structure change: delete the `german-progress` database in the browser's devtools.

## Marking and time

- `mark` applies its spelling and case rules to the accepted variant only, never to what the learner typed. Articles and punctuation are the caller's concern. A run of spaces counts as one, in the answer and in the accepted ones. Typed answers go through `markWritten`, which drops a final `.`, `!` or `?` from both sides.
- “I was right” grades a wrong typed or word-order answer Good. Marking itself is unchanged, and the log does not record that it was used.
- A near miss is a wrong answer one slip from `article lemma` or the bare lemma (`isNearMiss` in `near-miss.ts`): one word differs, by a letter missing, extra, replaced or swapped with its neighbour, or ß typed for ss, and the expected word has at least 4 letters. It stays `wrong`, so it grades Again, and carries `nearMiss`. Only vocabulary answers (`markTyped`, and so dictation) have it: in gaps and verb forms the ending is what is tested. Alternatives are not compared, and two real words one letter apart, such as Juni and Juli, count.
- A case-only difference is accepted with a note for every word, because `mark` does not know word class: a lower-case noun passes, and so would the wrong one of `Sie`/`sie` in a grammar gap.
- A wrong typed answer is diffed against the displayed first form only, so for a noun a bare miss also marks the article as missing, and a slip in an alternative shows extra red.
- Unit tests pass an explicit time zone to the day functions, so results do not depend on the machine. Tests of the default zone count the lookups or mock it instead.
- A calculation that reads many dates takes its zone as a `runtimeTimeZone` default and passes it down: the lookup is slow. Nothing keeps the zone between calls, because days follow the device when it travels.
- `nextDayKey(dayKey(at))` can differ from `dayKey(startOfNextDay(at))` when a zone skips a whole date (for example `Pacific/Apia`, 2011-12-30).
