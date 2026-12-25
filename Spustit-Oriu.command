#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
node scripts/probuzeni.mjs
# Chrome may not have blanket access to Documents. Open a self-contained copy.
dir="$HOME/Library/Application Support/MishMash/Oria"
mkdir -p "$dir"
cp Oria.html "$dir/Oria.html"
open "$dir/Oria.html"
