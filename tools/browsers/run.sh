#!/bin/sh
# Runs tools/browsers/test.mjs in Docker for each engine: run.sh [chromium|firefox|webkit ...], firefox-mute has no sound device
# QUICK=1 leaves out the long walks of the bot
set -e
cd "$(dirname "$0")/../.."
npx tsc --noEmit
npx vite build --mode smoke --logLevel warn
mkdir -p extracted/browsers
status=0
pids=""
for b in ${@:-chromium firefox firefox-mute webkit}; do
    docker run --rm --init --ipc=host -e QUICK \
        -v "$PWD/tools/browsers/test.mjs:/test/test.mjs:ro" -v "$PWD/tools/browsers/serve.mjs:/test/serve.mjs:ro" -v "$PWD/extracted/smoke:/app:ro" -v "$PWD/public/assets:/app-assets:ro" \
        -v "$PWD/original:/original:ro" -v "$PWD/extracted/browsers:/out" \
        tboi-browsers sh -c 'case $0 in *-mute) ;; *) pulseaudio -D --exit-idle-time=-1 --system=false -n -L module-null-sink -L module-native-protocol-unix 2> /dev/null;; esac
            exec xvfb-run -a -s "-screen 0 800x600x24" sh -c "openbox 2> /dev/null & exec node test.mjs $0"' "$b" &
    pids="$pids $!"
done
for p in $pids; do wait "$p" || status=1; done
exit $status
