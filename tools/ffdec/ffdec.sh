#!/usr/bin/env bash
# Runs the FFDec CLI in Docker: original/ is mounted read-only at /in, extracted/ at /out.
#   tools/ffdec/ffdec.sh -swf2xml /in/tboi.swf /out/tboi.xml
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
mkdir -p "$root/extracted"
exec docker run --rm \
  -v "$root/original:/in:ro" -v "$root/extracted:/out" \
  --entrypoint java tboi-ffdec \
  "-Xmx${FFDEC_MEM:-4g}" -Djava.awt.headless=true -jar /opt/ffdec/ffdec.jar "$@"
