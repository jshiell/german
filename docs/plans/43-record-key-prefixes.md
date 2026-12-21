# Plan 43: Derive the queue key prefixes from `recordKey`'s source

Item 6 of `docs/todo.md`. Branch `43-record-key-prefixes`.

## Problem

`recordKey` builds `card:<id>:<direction>` and `point:<id>` from literals (`src/lib/progress/schema.ts:13-15`). The queues separately pass the same prefixes as literals: `keyPrefix: 'card:'` (`src/lib/flashcards/queue.ts:23`) and `keyPrefix: 'point:'` (`src/lib/grammar/queue.ts:31`), which `buildKeyedQueue` uses with `startsWith` to count today's new items (`src/lib/scheduling/queue.ts:29`). If one side changes, the allowance silently counts nothing. The todo names `buildQueue` and `buildPointQueue`; they reach the literal through `buildKeyedQueue`'s `keyPrefix` input, which stays.

Nothing else in `src` or `e2e` builds or tests these prefixes with `startsWith`. Tests that spell keys such as `'card:w0:de-en'` are fixtures and stay as they are.

Behaviour does not change, so no user-visible string is touched.

## Verified before planning

- `grep -rn "keyPrefix\|startsWith" src` (non-test): only `scheduling/queue.ts`, the two queue callers above and `content/lint.ts:33` (unrelated).
- `grep -rnE "['\"\`](card|point):" src e2e` (non-test, outside `schema.ts`): only the two queue literals and doc comments mentioning `card:` / `point:` log keys.
- There is no `src/lib/progress/schema.test.ts` yet.
- `recordKey` callers: `flashcards/cards.ts:22`, `grammar/points.ts:23`, `store.contract.ts:16`, `schema.ts:35`. None change.

## Decisions

- One exported constant next to `recordKey` in `progress/schema.ts`: `KEY_PREFIX = { card: 'card:', point: 'point:' } as const`. `recordKey` builds its keys from it. Rationale: the todo asks for one constant; a full item-kind descriptor would churn call sites and tests (the todo says so).
- `buildKeyedQueue`'s `keyPrefix` input and the queue wrapper signatures stay; only the two literals become `KEY_PREFIX.card` / `KEY_PREFIX.point`. Rationale: smallest change, no test churn.
- Test: a new `src/lib/progress/schema.test.ts` asserting literals, so it is not tautological once `recordKey` is built from the constant: `recordKey` gives `card:w1:de-en` and `point:p1`, and `KEY_PREFIX` equals `{ card: 'card:', point: 'point:' }`; it also checks each key starts with `KEY_PREFIX[kind]`. Rationale: pins the key format the queue guards rely on.
- Rejected review findings: narrowing `buildKeyedQueue`'s `keyPrefix` to the constant's value type, and tying the `kind` union and the `ProgressRecordSchema` enum to `KEY_PREFIX`'s keys. Both widen the change past the todo item (a signature change in `scheduling/queue.ts`); out of scope.
- Fixture keys in existing tests stay literal: they act as independent pins of the key format.
- Two commits: the constant with its test, then the queues switch to it (guard, not red: the counting tests `flashcards/queue.test.ts:106-109` and `grammar/queue.test.ts:72-76` use literal fixture keys, so a drifted prefix fails them).

## Cycles (one commit each, suite green at every commit)

1. **`KEY_PREFIX` (red first).** New `src/lib/progress/schema.test.ts` with the `recordKey`/`KEY_PREFIX` test above; it fails (no export; the red stays uncommitted, since a test importing a missing export would fail `svelte-check`). Export `KEY_PREFIX` and build `recordKey`'s two keys from it. Files: `src/lib/progress/schema.ts`, `src/lib/progress/schema.test.ts`.
2. **Queues use it (guard, not red).** `flashcards/queue.ts` passes `KEY_PREFIX.card`, `grammar/queue.ts` passes `KEY_PREFIX.point`; add the import in each. The existing queue tests are the guard. Remove item 6 from `docs/todo.md` (items 4, 5, 7, 8 keep their numbers). Files: the two queue files, `docs/todo.md`.

Each commit ends with `npm run verify` green. AGENTS.md needs no change (it names the `card:` / `point:` log keys, not where the prefix lives).

## Tests touched by user-visible text

None.

## Deviations
