# Architecture review

Findings from an architecture read of the code, corrected after an independent review. Nothing here was run or measured. Items are in priority order.

## Worth changing

5. **Content ships in one virtual module.** `vite-plugin.ts` inlines the whole `content/` tree with `JSON.stringify`, so every level is in the bundle though only the stored level is needed. The size is unmeasured: `content/` is 1.1 MB on disk as formatted JSON, so the minified and gzipped transfer will be much smaller. Measure the built chunk first. If it matters, per-level virtual modules loaded by dynamic `import()` would help, at the cost of making the stats and level screens async.

7. **`ProgressStore` is wide.** `store.ts` has 15 methods plus `close`. A type-level split would let the study pages take a narrower type. Corrected split: device state is only `lastExportAt` and `allowance` (not exported, survive an import). `level` is exported and replaced on import. `exportData` and `replaceAll` span all object stores in one transaction, so one implementation still backs the whole interface. Small payoff; do it only if item 1 makes the narrower type useful.

9. **The export does not check the review log.** `exportData` in `idb-store.ts` drops records that fail the schema but writes `reviewLog` as stored, and import validates it, so one damaged log entry would make a backup that cannot be imported.

## Leave alone

- `Clock` injection and `day.ts` as the only owner of day arithmetic
- The `store.contract.ts` shared contract tests
- `virtual:content` with build-time reviewed filtering
- The e2e fixture content tree
- The single global stylesheet
- `docs/plans/`: the plan lookup and numbering rule, the `## Deviations` sections the audit reads, and the roadmap link in AGENTS.md all depend on the current layout
