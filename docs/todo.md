# Architecture review

Findings from an architecture read of the code, corrected after an independent review. Nothing here was run or measured. Items are in priority order.

## Worth changing

Nothing open.

## Leave alone

- `ProgressStore` as one interface: one implementation, and no test or caller needs a narrower type (plan 52)
- `Clock` injection and `day.ts` as the only owner of day arithmetic
- The `store.contract.ts` shared contract tests
- `virtual:content` with build-time reviewed filtering
- The e2e fixture content tree
- The single global stylesheet
- `docs/plans/`: the plan lookup and numbering rule, the `## Deviations` sections the audit reads, and the roadmap link in AGENTS.md all depend on the current layout
