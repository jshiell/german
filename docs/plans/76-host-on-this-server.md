# Plan 76: Host on funnyitworkedlasttime

Status: approved 2026-12-26. The reverse proxy is in `/var/nginx` on
`funnyitworkedlasttime.local.infernus.org`, not on the development machine. Its config has not been
read; what is below comes from one example server block and the certificate it serves.

## Goal

Serve the site from `funnyitworkedlasttime` behind the existing nginx reverse proxy, with Docker
Compose. The deployment is kept apart from the project, and updating it is one command, run when
wanted.

## What the site needs

From `docs/deploy.md` and `src/lib/offline/cache.ts`:

- Static files only. No server code, database or volume. **Replaced by plan 78**, which adds a
  sync service and its volume.
- A path that is not a file gets `/200.html` with status 200. No trailing-slash redirects.
- A missing build file must be a 404, not the app page.
- HTTPS with a trusted certificate, or the service worker does not run.
- The root of its own host name. No base path is configured, so a subpath would need a project change.

No source changes are needed. A fresh clone builds with `npm ci && npm run build` (checked
2026-12-26).

## Deployment directory

**Replaced by plan 77:** the files are in `deploy/` in this repository.

On the server, beside the other services, as its own local git repository:

```
german/
  compose.yaml      one service, `web`
  Dockerfile        node:26 builds, nginx:alpine serves
  nginx.conf        the container's server block
  update.sh         fetch, build, swap
  .dockerignore     src/.git, src/node_modules, src/build, src/.svelte-kit
  .gitignore        excludes src/
  src/              full clone of the project, made once by hand, then owned by update.sh
```

### Compose and image

- `restart: unless-stopped`, published as `172.17.0.1:<port>:80`, fixed image name `german-web`.
- Healthcheck: `["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1/"]`, interval 5s,
  timeout 3s, 3 retries. Not `localhost`: in `nginx:alpine` it tries IPv6 first and fails.
- Build context is the deployment directory, so the Dockerfile can copy both `src/` and `nginx.conf`.
- Build stage (`node:26`, Debian): copy `src/package.json` and `src/package-lock.json`, `npm ci`,
  copy `src/`, `npm run build`. Neither `NODE_ENV=production` (every dependency is a dev
  dependency) nor `CONTENT_DIR` is set.
- Serve stage (`nginx:alpine`): copy `build/` to `/srv/german` and `nginx.conf` to
  `/etc/nginx/conf.d/default.conf`, run `nginx -t`, then set the commit label from a build argument
  (last, so layer caching is unaffected).

### Container rules

```nginx
server {
    listen 80;
    root /srv/german;

    gzip on;
    gzip_types application/javascript text/javascript text/css application/json
               application/manifest+json image/svg+xml;

    location /_app/immutable/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }
    location = /manifest.webmanifest {
        types { }
        default_type application/manifest+json;
        add_header Cache-Control "no-cache";
    }
    location / {
        add_header Cache-Control "no-cache";
        try_files $uri /200.html;
    }
}
```

`add_header` has no `always`, so 404s are not cached for a year.

### Updating

`./update.sh [ref]`, default `main`, stopping at the first error:

1. Print the running commit from the container's label, or "none" if there is no container.
2. In `src/`, `git fetch --prune origin`.
3. Resolve `origin/<ref>`, else `<ref>`, to a commit, and check it out detached. (Checking out the
   local `main` would rebuild the old commit every time.)
4. If the running container is healthy and runs a different commit, keep its image, and tag it
   `german-web:previous` once step 5 succeeds. So a rerun, a failed build or a second failed deploy
   leaves the good previous copy alone.
5. `docker compose build --pull`. A failure leaves the old site running.
6. `docker compose up -d --wait`. This replaces the old container before checking the new one, so a
   failure here can leave the site down. Print the restore command and exit with an error:
   `docker tag german-web:previous german-web && docker compose up -d --wait`
7. Remove dangling images carrying this project's label. No global prune, which would affect other
   services. Build cache is cleared by hand if it grows.
8. Print the deployed commit from the container's label.

The restore command also goes back one version. For anything older, `./update.sh <commit>` rebuilds
it. Browsers switch to a new version once every tab and app window has been closed.

## Proxy, name and certificate

- `german.local.infernus.org` resolves to the same address as the other services (checked
  2026-12-26).
- The shared certificate has been reissued with `german.local.infernus.org` added and every
  earlier name kept; the proxy serves it (checked 2026-12-26, valid 825 days, to 2029-03-30).
  It has the serverAuth extended key usage
  [Apple requires](https://support.apple.com/en-us/103769).
- First check that the proxy container can reach the site: from `/var/nginx`,
  `docker compose exec <service> wget -qO- http://172.17.0.1:<port>/` (or `curl`, whichever the
  image has).
- Back up the proxy config, then add two server blocks copied from an existing service: port 80
  redirects to 443, which uses the shared certificate and passes to `http://172.17.0.1:<port>`.
  `client_max_body_size` is not needed. **Replaced by plan 78:** it is, at `32m`.
- Test in a one-off container, as the running one may still see an old copy of the file:
  `docker compose run --rm --no-deps <service> nginx -T | grep -F german.local.infernus.org`. It
  must report no error and print the name.
- `docker compose restart` (brief downtime is acceptable), then load this site and one other. If
  the test or either site fails, restore the backup and restart again.
- Devices must trust the Infernus CA.

## Decisions

Recommended answers; override any at approval.

- **Which machine runs it?** `funnyitworkedlasttime` (confirmed).
- **Replaced by plan 77.** **Where do the deployment files live?** On the server, outside this repository.
- **Where is the source taken from?** `git@github.com:jshiell/german.git`, so only pushed commits are
  deployed. The server's SSH key has access (confirmed); the user holding it runs `update.sh` and
  needs Docker permission.
- **Where is it built?** In the image, so the server needs only Docker and git.
- **Rollback?** Keep one previous image; rebuild anything older. An image per commit would need a
  longer script and pruning.
- **Certificate?** The shared one, reissued (done).
- **Does `update.sh` run `npm run verify` first?** No. Run it in the checkout before pushing. The
  image build still validates the content it includes.
- **Automatic updates, CI, registry?** None.
- **Host name?** `german.local.infernus.org`. Progress is stored per origin, so changing it later
  means exporting and importing progress.
- **Access control?** None added. No user data is held on the server. **Replaced by plan
  78:** the progress of anyone who syncs is.
- **Who works on the server?** You run the server commands; the files and commands are handed over.

## Still unknown

Needed before step 6: where the proxy's server blocks are, whether they are mounted as a file or a
directory, and the proxy's Compose service name.

## Steps

No source changes, so no TDD cycles. The image is first built on the server.

1. **Replaced by plan 77.** Write the deployment files and hand them over.
2. Commit the user-only checks to `docs/manual-checks.md`, not yet pushed: on a phone, trust the CA
   (on iPhone, install the profile and enable full trust) and open the site with no warning; install
   the app and use it offline; after an update, close every window and see the new version; the site
   comes back after a server reboot.
3. **Replaced by plan 77.** On the server: create the directory, `git init`, clone `src/`, pick a free port (`ss -ltn`, and
   check the other Compose files, as stopped services do not show), run `./update.sh`.
4. Check with `curl` against `http://172.17.0.1:<port>`:

   | Path | Status | Cache-Control | Type |
   | --- | --- | --- | --- |
   | `/`, `/settings`, `/200.html` | 200, no redirect | `no-cache` | HTML |
   | `/service-worker.js` | 200 | `no-cache` | JavaScript |
   | `/_app/version.json` | 200 | `no-cache` | JSON |
   | `/manifest.webmanifest` | 200 | `no-cache` | `application/manifest+json` |
   | a real `/_app/immutable/` script, asking for gzip | 200, gzipped | one year, `immutable` | JavaScript |
   | `/_app/immutable/x.js` | 404 | none | any |

5. **Replaced by plan 77.** Check updating: push step 2's commit (you), run `./update.sh`, and see the printed hash equal
   `origin/main`; a bad ref and a failed build (temporary `RUN false`) each leave the site up; the
   restore command and `./update.sh <older commit>` work. Finish on `main`.
6. Make the proxy change, then repeat step 4 over HTTPS.
7. **Replaced by plan 77.** Update `docs/deploy.md`: the nginx rule is verified, and where the site is hosted.

## Deviations

- The deployment files were also rehearsed on the development machine's rootless Docker before
  handover, publishing on 127.0.0.1 as it cannot bind 172.17.0.1. Port 8060 is the default written
  into `compose.yaml` and the proxy blocks.
- Step 4 of "Updating" changed after the audit of e675c34 (this commit): tagging before the build
  made `previous` the running version after a rerun or a failed build.
