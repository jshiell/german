# Plan 77: Keep the deployment files in this repository

Builds on plan 76, on branch `plan-76-hosting`.

## Problem

Everything needed to create the Docker container should be in this repository. Plan 76 put the
files outside it, reading "isolated from the project" as a separate place for them. The meaning was
that the deployment runs apart from the development working directory; a container meets that.

What exists:

- `Dockerfile`, `compose.yaml`, `nginx.conf`, `update.sh`, `.dockerignore` and `.gitignore` are in
  no repository. They are only in a session scratch directory.
- They assume their own directory with a clone of the project in `src/`, which the Dockerfile copies
  from and `update.sh` checks out in.
- `docs/deploy.md:34` says “No host-specific file is committed.”

A spike (2026-12-26, Compose 5.8.1, Buildx 0.39.1) built from the repository root with the
Dockerfile in `deploy/`. `deploy/Dockerfile.dockerignore` was honoured: a marker in the host's
`node_modules` and a host `build/` did not reach the image.

## Decisions

Answered by the user:

- **Where do the files go?** A `deploy/` folder.
- **How is the site updated?** `update.sh` stays, reworked for one clone.
- **Are the proxy's server blocks committed?** No. They stay in `/var/nginx` only.

Settled by me (override at approval):

- **Server layout:** one clone of the repository, separate from any development checkout. No
  `src/`, and no second repository.
- **Build context:** the repository root. The ignore file is a list of exclusions, so a new build
  input needs no change to it.
- **Compose project name:** `name: german`, or it would be `deploy`. It matches the plan 76
  directory, so a deployment made from those files is replaced, not duplicated.
- **Bind address:** `${GERMAN_BIND:-172.17.0.1}`, so the files can be run on a machine without that
  address. The port stays 8060, which the proxy block names.
- **A commit without `deploy/update.sh`** is refused before anything is checked out. That file is
  added last, so it implies the others. Rollback reaches back to the commit that adds it.
- **Uncommitted changes**, untracked files included, stop `update.sh`: the build copies the whole
  directory, so either would make the image differ from its label. `GERMAN_BIND` therefore comes
  from the shell, not a `deploy/.env`.
- **`update.sh` and `compose.yaml` belong to the checked-out commit.** A change to `update.sh` takes
  effect on the run after the one that fetches it, and a rollback brings back the older script. Its
  work is in a function called as `main "$@"; exit`, so it is read whole before the checkout
  replaces the file.
- **Restore** checks out the commit `german-web:previous` was built from (its image label), then
  retags and starts it, so the image runs with its own `compose.yaml`. With no previous image the
  script says there is nothing to restore. Printed to run from the repository root:
  `git checkout --detach <commit> && docker tag german-web:previous german-web && docker compose -f deploy/compose.yaml up -d --wait`
- **Development checkouts:** the script detaches HEAD, so its header and the docs say to run it only
  in a clone kept for deployment. It does not try to detect this.
- **Tests:** no unit tests. The files are Docker, nginx and shell, outside `npm test`; each cycle is
  checked by running it on the sandbox's Docker.

## Cycles (one commit each, suite green at every commit)

No cycle is red: see “Tests” above. Each names its check.

1. **Define the container.** Add `deploy/compose.yaml` (context `..`, dockerfile
   `deploy/Dockerfile`, `name: german`, the `GERMAN_BIND` address, otherwise as in plan 76,
   formatted with Prettier), `deploy/Dockerfile` (copying
   `package.json`, `package-lock.json`, then `.`, and `deploy/nginx.conf`),
   `deploy/Dockerfile.dockerignore` (`**/node_modules`, `build`, `.svelte-kit`, `test-results`,
   `playwright-report`, `.git`, `**/.env*`) and `deploy/nginx.conf` (unchanged). Check: with
   `GERMAN_BIND=127.0.0.1`, `docker compose up -d --build --wait` in `deploy/` is healthy and the
   responses match plan 76's table; `npm run lint` passes.
2. **Update from one clone.** Add `deploy/update.sh`, executable: plan 76's script, run against its
   own repository, with the refusals and restore command above. In bash, declare a `local` before
   assigning a command's output to it, and do not call `main` in a condition, or `set -e` is lost.
   Check, in a scratch clone with a scratch remote: first deploy; an unhealthy first deploy (no
   restore offered); a new commit; the same commit again; an unknown ref; a commit without
   `deploy/`; cycle 1's commit (refused); a modified tracked file; an untracked file; a failed
   build; two unhealthy deploys, then the restore command; an unhealthy deploy caused by
   `compose.yaml`, then the restore command; rollback and return to `main`; a commit that changes
   `update.sh`. `bash -n` passes.
3. **Docs.** In `docs/deploy.md`, replace line 34 with a “With Docker” section: what `deploy/`
   holds, the first deploy (a clone kept for this, then `./deploy/update.sh`), updating, rollback,
   restore, setting `GERMAN_BIND` for every command where `172.17.0.1` does not exist, and that a
   reverse proxy must provide HTTPS. No host names. Say that the nginx rule has been run in this
   container. In `docs/manual-checks.md`, name `./deploy/update.sh`. In plan 76, mark as replaced:
   “Deployment directory” with its subsections, the decision on where the files live, and steps 1,
   3, 5 and 7. Check: follow the section's commands in a scratch clone; `npm run verify` passes.

## Rollout (you, on the server)

Nothing from plan 76 has been deployed, so there is nothing to migrate.

1. Merge to `main` (ask me) and push. Until then a clone has no `deploy/`.
2. Clone the repository into a directory used only for deployment. Check that port 8060 is free
   (`ss -ltn`, and the other Compose files).
3. Run `./deploy/update.sh`, then plan 76's step 4 table against `http://172.17.0.1:8060`.
4. Make plan 76's proxy change (step 6) and repeat the table over HTTPS.

## Tests touched by user-visible text

None. No app text changes. `src/readme.test.ts:111` expects the README to link `docs/deploy.md`,
which is unchanged.

## Deviations

- The branch was made from `plan-76-hosting`, not `main`, because this plan builds on it. Merging
  brings plan 76's commits to `main` too.
- `57780b0`: the script and the printed restore command run `up` with `--force-recreate`. Without it,
  a rerun of the same commit moved `german-web` to a new image and left the old container running on
  an image that no longer existed, so the next deploy failed at `docker tag`.
- `57780b0`: if the running image cannot be tagged, the script carries on and keeps the older
  `previous` (found by an interrupted run).
