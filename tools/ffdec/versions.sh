#!/usr/bin/env bash
# Takes the releases of the game apart: extracted/<version>/tboi.xml and the bitmaps in extracted/<version>/media. Only the first SWF is needed,
# it is the one on Steam. A release without its SWF is left out.
set -euo pipefail
cd "$(dirname "$0")/../.."
for v in eternal:tboi.swf wotl:versions/tboi-wotl.swf original:versions/tboi-original.swf; do
    name="${v%%:*}" swf="${v#*:}"
    if [ ! -f "original/$swf" ]; then
        echo "original/$swf is not there"
        [ "$name" != eternal ] || exit 1
        continue
    fi
    tools/ffdec/ffdec.sh -swf2xml "/in/$swf" "/out/$name/tboi.xml"
    tools/ffdec/ffdec.sh -export image "/out/$name/media" "/in/$swf"
done
