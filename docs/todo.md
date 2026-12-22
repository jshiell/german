# Architecture review

Findings from an architecture read of the code, corrected after an independent review. Nothing here was run or measured. Items are in priority order.

## Worth changing

7. **`ProgressStore` is wide.** `store.ts` has 15 methods plus `close`. A type-level split would let the study pages take a narrower type. Corrected split: device state is only `lastExportAt` and `allowance` (not exported, survive an import). `level` is exported and replaced on import. `exportData` and `replaceAll` span all object stores in one transaction, so one implementation still backs the whole interface. Small payoff; do it only if something else makes the narrower type useful.

## Leave alone

- `Clock` injection and `day.ts` as the only owner of day arithmetic
- The `store.contract.ts` shared contract tests
- `virtual:content` with build-time reviewed filtering
- The e2e fixture content tree
- The single global stylesheet
- `docs/plans/`: the plan lookup and numbering rule, the `## Deviations` sections the audit reads, and the roadmap link in AGENTS.md all depend on the current layout
