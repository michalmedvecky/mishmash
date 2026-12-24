#!/bin/bash
# Samostatný port oddělí testovací postup od běžného místního hřiště.
cd "$(dirname "$0")" || exit 1
base='http://127.0.0.1:8270'
url="$base/?pristav=1#expedition"
ready() {
  curl --noproxy '*' -fsS --max-time 1 "$base/games/story/harbor.js" 2>/dev/null | cmp -s - games/story/harbor.js
}
preview() {
  echo "Přístav je připravený na $url"
  if [[ "$1" != --no-open ]]; then open "$url"; fi
}
if ready; then
  preview "$@"
  exit $?
fi
python3 -m http.server 8270 --bind 127.0.0.1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
trap 'exit 0' INT TERM HUP
for ((i=0; i<50; i++)); do
  kill -0 "$server" 2>/dev/null || break
  if ready; then
    echo "Okno nech během hraní otevřené. Ctrl+C ukončí náhled."
    preview "$@"
    wait "$server"
    exit $?
  fi
  sleep 0.1
done
echo "Přístav se nespustil. Zkontroluj Python 3 a dostupnost portu 8270." >&2
exit 1
