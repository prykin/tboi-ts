#!/bin/sh
# Tries the repairs of the mistakes of the original in the running game, all versions at the same time and each in two halves: repairs.sh [part of a name]
# ALL=1 shows the good ones too, VERSIONS="wotl" takes only some of the versions
set -e
cd "$(dirname "$0")/../.."
LOOP_GUARD=1 npx vite build --mode smoke --outDir extracted/repairs --logLevel warn
status=0
pids=""
for v in ${VERSIONS:-original wotl eternal}; do for part in 1/2 2/2; do
    docker run --rm --init --ipc=host -e ALL -v "$PWD/tools/browsers/repairs.mjs:/test/repairs.mjs:ro" -v "$PWD/tools/browsers/serve.mjs:/test/serve.mjs:ro" \
        -v "$PWD/extracted/repairs:/app:ro" -v "$PWD/public/assets:/app-assets:ro" tboi-browsers node repairs.mjs "$v" "$part" "${1:-}" &
    pids="$pids $!"
done; done
for p in $pids; do wait "$p" || status=1; done
exit $status
