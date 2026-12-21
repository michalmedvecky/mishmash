# Rozhraní příběhové aktivity v1

Návrh pro nové adaptéry. Stávající hry si ponechají své vykreslení a rozhodování o úspěchu. Vstup sestaví orchestrátor, vrácený výsledek ověří stavový automat. Žádné přímé úpravy inventáře uvnitř hry.

## Příklad zpráv

```json
{
  "request": {
    "version": 1, "runId": "r17", "questId": "beacon",
    "stepId": "route", "game": "raft", "variant": "lens-1",
    "mode": "story", "difficulty": {"cargoSlots": 2}, "seed": 41
  },
  "result": {
    "version": 1, "runId": "r17", "game": "raft",
    "status": "solved", "attempts": 2, "help": "hint"
  }
}
```

- Povolené výsledky jsou solved, retry, cancelled a unavailable. Pomoc má hodnoty none, hint a together. Počet pokusů je celé nezáporné číslo. Pro solved vyžaduj alespoň jeden pokus.
- Každé spuštění vytvoří nové runId. Výsledek patří právě aktivnímu spuštění a trase. Po přepnutí nebo návratu zruš staré posluchače. Neznámá verze, jiné ID či duplicitní výsledek nesmějí změnit svět.
- Jen solved může posunout route na lens. Společné řešení zpřístupní stejný příběh. Ostatní stavy dovolí opakovat, změnit cestu a bezpečně odejít.
- Stejný vstup má stejné pravidlo v 3D i 2D. Pokud nelze aktivitu spustit, vždy nabídni alternativu. Volná plavba negeneruje výsledek.
- Pro novou hru dolož nejméně jedno řešení každé varianty, příklad neúspěchu, zrušení, nápovědu a test odpojení. Nepřenášej do výsledku osobní údaje.

V první kapitole používej game flight nebo raft. Varianta lens-1 je identifikátor příběhové úlohy, ne pořadové číslo pilotní úrovně. Každý adaptér ji mapuje na vlastní ověřené zadání.
