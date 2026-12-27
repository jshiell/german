# Plan 79: Show pending study on the home page

Line numbers are from `eda4a3f`.

## Problem

On home, the streak, the flashcards line and the grammar line look the same, so it is not clear
whether there is anything to study, and the streak reads as one more thing to do.

What exists:

- All three are plain paragraphs in one `.progress` panel (`src/routes/+page.svelte:107-127`,
  `src/app.css:188-196`).
- The links that start pending study (“Review N due”, “Study N cards”, “Practise N points”) use the
  same `.actions` style as the Flashcards, Grammar, Search and Settings links
  (`+page.svelte:129`, `:137`, `:146`, `:161-164`; `app.css:79-89`). Each renders only when there
  is something to do (`+page.svelte:128`, `:136`, `:145`).
- `counts.cards` and `counts.points` are what the stored level's queues hold today
  (`src/lib/stats/due.ts`, `StudyCounts`). The Study link tests `counts.firstDeck` instead, which
  applies the same allowance deck by deck, so a line and its link agree. `reviewDue` counts what is
  due at every level.

## Decisions

- **What counts as pending?** A count above 0: cards to study, points to study, or reviews due,
  including new items still allowed today. This is what the three links already mean. A new learner
  therefore sees both lines highlighted. “Review N due” covers every level, so it can be highlighted
  while neither line is, or with no panel at all.
- **How is it shown?** Both the status line and its link: the line gets an accent left edge and bold
  text, and the link is filled with the accent colour, like a button. Bold text means colour is not
  the only signal; the accent edge echoes `.feedback`. (The edge alone is no signal: “Nothing to
  study” has a grey one.) Not taken: lines only (the link you tap still looks like Settings); links
  only (the lines stay undifferentiated).
- **Do weak spots count as pending?** No. They are optional practice that saves nothing
  (`docs/agents/study.md:12`), so the link stays plain.
- **How is the streak differentiated?** (User's answer.) Muted text above the panel, outside it. The
  panel then holds only study status, and is absent with no level chosen. This replaces plan 30,
  decision 1 (streak and progress in one panel, the streak alone in it with no level). Not taken:
  muted inside the panel (a smaller difference); below the home links (changes DOM order).
- **Lines with nothing to study** stay as they are now. Muting them too would blur them with the
  streak.
- **No wording changes,** and no storage change.
- **Review:** all findings accepted.

## Cycles (one commit each, suite green at every commit)

0. **Refactor, no behaviour change.** In `e2e/layout.spec.ts`, `mutedColour` (`:544`) becomes
   `tokenColour(page, name)` and moves up beside `styleOf` (`:473`). Both call sites (`:559`,
   `:568`) become `tokenColour(page, '--muted')`, assertions unchanged. Files: `layout.spec.ts`.

1. **The streak stands apart.** Red, in `layout.spec.ts`: rewrite the two tests at `:507-530`. With
   A1 chosen, the panel still holds both progress lines and no link, holds no `streak`, and the
   streak's colour is `--muted`. With no level, once the streak shows, `.progress` has count 0 and
   the streak is muted. Change: the streak paragraph moves out of `.progress` and gets
   `class="muted"`; the panel is wrapped in `{#if summary}`. Rewrite the second Dashboard bullet of
   `docs/agents/ui.md`: “The streak sits muted above the panel, which holds only the two progress
   lines and is absent with no level stored; the links sit outside it. The review link follows the
   panel, and the weak spots link, which counts every level, follows the review link; with no level
   stored both sit between the streak and the status sentence, which is not a second Settings link.”
   Files: `src/routes/+page.svelte`, `layout.spec.ts`, `docs/agents/ui.md`.

2. **A pending grammar line is highlighted.** Red, in the “status messages” describe of
   `layout.spec.ts` (`:541`, which runs in UTC): after
   `useUpAllowance(page, { kind: 'card', count: 10 })` (0 cards, 2 points to study), and once
   `grammar-progress` shows, it has an `--accent` left edge of at least 3px and weight of at least
   600, and the flashcards line has no left edge and weight 400. Change:
   `class:pending={summary.counts.points > 0}`, and in `src/app.css` a `.progress .pending` rule:
   bold, `border-left: 4px solid var(--accent)`, `padding-left: var(--space-2)`,
   `margin-left: calc(-4px - var(--space-2))`, so the edge sits in the panel's padding and the text
   of all lines stays aligned. Files: `+page.svelte`, `app.css`, `layout.spec.ts`.

3. **A pending flashcards line is highlighted.** Red: with A1 chosen and nothing used, the
   flashcards line has the edge and the bold weight. Change:
   `class:pending={summary.counts.cards > 0}`. Files: `+page.svelte`, `layout.spec.ts`.

4. **Pending study links are filled.** Red: with A1 chosen, the “Study 6 cards” and
   “Practise 2 points” links have the `--accent` background and Settings does not. Change: add
   `pending` to the two `.actions` paragraphs (`+page.svelte:137`, `:146`), and a
   `.actions.pending a` rule: accent background and border, `--on-accent` text, bold. Guard:
   `e2e/a11y.spec.ts:254-263` already scans home with a level in both colour schemes. Files:
   `+page.svelte`, `app.css`, `layout.spec.ts`.

5. **A pending review link is filled.** Red: after `makeCardsDue` (to be imported from
   `e2e/seed.ts`), “Review 4 due” has the `--accent` background. Change: add `pending` to
   `+page.svelte:129`. Files: `+page.svelte`, `layout.spec.ts`.

6. **Docs** (no test). `docs/agents/ui.md` Dashboard: pending lines and links are highlighted.
   `README.md:38`: the same for the learner, and that the streak is for information.
   `docs/manual-checks.md`: on a phone, in light and dark, it is obvious which study is pending and
   that the streak is not a task, and three filled links at once are not too much.

## Tests touched by user-visible text

None: no string changes. The layout changes do touch these:

- `e2e/layout.spec.ts:507-521` expects the streak inside the panel, and `:523-530` expects a panel
  with no level. Both are rewritten in cycle 1.
- `e2e/layout.spec.ts:559` and `:568` call the helper renamed in cycle 0.
- `e2e/layout.spec.ts:554-562` (“Nothing to study” is muted, the flashcards line is not) still holds.
- `e2e/home.spec.ts`, `e2e/offline.spec.ts:68` and `e2e/sync.spec.ts:239` read the same lines by
  test id or text, which do not change.

## Deviations
