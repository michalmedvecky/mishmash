#!/bin/bash
# Finder spouští .command z domovského adresáře.
cd "$(dirname "$0")" || exit 1
url=http://127.0.0.1:8197/
ready() {
  curl --noproxy '*' -fsS --max-time 1 "$url" 2>/dev/null | cmp -s - index.html
}
if ready; then
  open "$url"
  exit $?
fi
python3 -m http.server 8197 --bind 127.0.0.1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
trap 'exit 0' INT TERM HUP
for ((i=0; i<50; i++)); do
  kill -0 "$server" 2>/dev/null || break
  if ready; then
    echo "MishMash běží na $url. Okno nech otevřené. Server ukončíš pomocí Ctrl+C."
    open "$url"
    wait "$server"
    exit $?
  fi
  sleep 0.1
done
echo "MishMash se nepodařilo spustit. Zkontroluj Python 3 a dostupnost portu 8197." >&2
exit 1
