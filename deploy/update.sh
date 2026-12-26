#!/usr/bin/env bash
# Deploy a ref: ./deploy/update.sh [branch, tag or commit], default main.
# Run it only in a clone kept for deployment: it checks the ref out, which detaches HEAD.
set -euo pipefail
cd "$(dirname "$0")"

revision_label='{{ index .Config.Labels "org.opencontainers.image.revision" }}'

running_commit() {
	local id
	id=$(docker compose ps -aq web)
	if [ -z "$id" ]; then
		echo none
		return
	fi
	docker inspect -f "$revision_label" "$id"
}

# Every container: a web server can be healthy beside a sync service that is not.
all_healthy() {
	local id
	for id in $(docker compose ps -aq); do
		[ "$(docker inspect -f '{{ .State.Health.Status }}' "$id")" = healthy ] || return 1
	done
}

# The previous image needs the compose.yaml of its own commit, so restoring checks that out too.
restore_hint() {
	local commit root
	if ! commit=$(docker image inspect -f "$revision_label" german-web:previous 2>/dev/null); then
		echo "There is no previous image to restore." >&2
		return
	fi
	root=$(git rev-parse --show-toplevel)
	echo "To restore the previous one, in $root:" >&2
	echo "  git checkout --detach $commit && docker tag german-web:previous german-web && docker compose -f deploy/compose.yaml up -d --force-recreate --wait --remove-orphans" >&2
}

# In a function so that bash has read all of it before the checkout replaces this file.
main() {
	local ref=${1:-main} changes commit id keep=

	changes=$(git status --porcelain)
	if [ -n "$changes" ]; then
		echo "Uncommitted changes would be built into the image:" >&2
		echo "$changes" >&2
		exit 1
	fi

	echo "Running: $(running_commit)"

	git fetch --prune origin
	commit=$(git rev-parse --verify --quiet "origin/$ref^{commit}" ||
		git rev-parse --verify --quiet "$ref^{commit}") || {
		echo "Unknown ref: $ref" >&2
		exit 1
	}
	if ! git cat-file -e "$commit:deploy/update.sh" 2>/dev/null; then
		echo "$ref has no deploy/update.sh, so it cannot be deployed from here." >&2
		exit 1
	fi
	git checkout --quiet --detach "$commit"
	export COMMIT=$commit

	# Keep the image to fall back to, but never one that is not working. It becomes "previous" only
	# once another commit has been built, so a rerun or a failed build leaves "previous" alone. The
	# temporary tag holds on to the image while the build takes "latest" away from it.
	id=$(docker compose ps -q web)
	if [ -n "$id" ] && all_healthy &&
		[ "$(running_commit)" != "$commit" ] &&
		docker tag "$(docker inspect -f '{{ .Image }}' "$id")" german-web:candidate; then
		keep=yes
	fi

	docker compose build --pull

	if [ -n "$keep" ]; then
		docker tag german-web:candidate german-web:previous
		docker rmi german-web:candidate >/dev/null
	fi

	# Always a new container: a rebuild of the same commit moves "latest" without compose noticing,
	# and the image the old container runs is then lost. Orphans are removed so that going back to a
	# commit with fewer services stops the others; volumes are kept.
	if ! docker compose up -d --force-recreate --wait --remove-orphans; then
		echo "The new container did not start or is not healthy." >&2
		restore_hint
		exit 1
	fi

	docker image prune -f --filter label=org.infernus.german
	echo "Deployed: $(running_commit)"
}

main "$@"; exit
