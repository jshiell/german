# Sync

Optional syncing of progress between devices. The app's side is `src/lib/sync/`; the service is
`deploy/sync/`, which reads no app code and needs no `node_modules`. It runs from the site's image
on Alpine's Node, so it may use nothing newer than that. Why it works this way is in
`docs/plans/78-sync-between-devices.md`.

## Protocol

- One path, `/sync`, with the code in `Authorization: Bearer`, so that it stays out of access logs. The code is the only secret; the service names each file by its hash.
- `GET` with `Sync-Have` (the SHA-256 of the device's text) answers 204 if that is what is stored, else 200 and the document, or 404 with nothing stored.
- `PUT` with `Sync-Base` (the hash of the document it replaces, or `none`) answers 204, or 409 if another one is stored. The check and the write have no `await` between them.
- Every answer carries `Sync-Service: 1`. An answer without it is not from the service, except a proxy's 502 and 413.
- The document is `format`, `changedAt` (when the level and each limit were chosen) and `progress`, an export without `exportedAt`. `serialise` sorts keys and rows, so the same progress is the same text.
- `format` and the export's `schemaVersion` are compared before the strict check, so that a newer document is not taken for a damaged one. Older documents are brought up by the export's own migrations.

## Merging

The device merges, in `mergeDocument`, in one transaction; `changesFrom` decides what to write. Ties go to the server.

- A record's `schedule` comes from the side with the later `lastReviewAt`, and the rest, `suspended` included, from the side with the later `updatedAt`.
- The log keeps, for each entry, the larger of the two numbers of copies. Nothing is ever deleted.
- A setting comes from the side with the later time of change. Nothing stored loses to anything.
- A review saves the suspended state it found, so reviewing on a device that has not heard of a suspension lifts it. Accepted.
- What is sent is the document from the merge's own transaction, never a later read, so it holds all the server had even if an import replaces the store meanwhile.

## When

- `createSyncer` runs one sync at a time: on opening, on coming into or going out of view, on coming online, and 30 seconds after the last write.
- Syncing can be stopped during a sync, in this tab or another, so what a sync writes checks, in its own transaction, that the stored code is still the one it began with.
- A failure never interrupts studying; only Settings shows it.
