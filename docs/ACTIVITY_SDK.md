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

V obou adaptérech `together()` přednastaví ověřené řešení a zaznamená pomoc `together`. Hráč sám stiskne **Vzlétnout** nebo **Pusť vor**. Samotné přednastavení nevyvolá výsledek ani nezvýší počet pokusů. Odchod před startem vrátí `cancelled` s dosavadním počtem pokusů. Přepnutí trasy odpojí běh. Jen pozdější `solved` může přidat jednu čočku a označit příběh jako asistovaný. Formát požadavku ani výsledku se nemění.

Adaptéry zobrazí čočku jako náklad v 2D i 3D a maják použije stejnou ikonu. Ve voru má čočka hmotnost původního košíku. V letu je čočka součástí kresby letadla. Pravidla vyhodnocení, údaje a export pilotu jsou společné s dosavadními hrami.

## Validátor v1

Kontrakt implementuje [games/story/activities/contract.js](../games/story/activities/contract.js) bez DOM a úložiště. validateRequest a validateResult vracejí `{ok, value}` se zmrazenou kopií, nebo `{ok:false, errors}` s kódy chyb. acceptResult(result, active, applied) navíc ověří runId a hru aktivního spuštění a odmítne už zpracované runId. Třetí argument může být pole, Set, nebo samotné runId či null, tedy přímo lastApplied ze stavu světa. advances volej jen na výsledek, který acceptResult přijal. Po přepnutí nebo návratu předej `active` jako null. advances(result) vrací true jen pro solved, bez ohledu na pomoc.

Zprávy nesmějí mít jiné klíče než v příkladu. Tím se do výsledku nedostanou osobní údaje. Identifikátory mají 1–64 znaků z písmen, číslic, - a _. Obtížnost je plochý objekt s čísly, řetězci nebo pravdivostními hodnotami. Validátor nezapisuje do pilotních metrik. Ověření spustíš příkazem `node check-activity-contract.mjs`.

## Adaptér raft lens-1

[games/story/activities/raft.js](../games/story/activities/raft.js) obaluje pilotní hru games/raft.js beze změny pilotních úrovní a metrik. Varianta lens-1 odpovídá úloze „kámen nalevo, vyvaž přesně“ (pilotní úroveň s indexem 1). `mountRaftLens({stage, controls, request, onResult, signal})` vrací Promise s `{dispose, cancel, hint, together}`. Stage musí ležet uvnitř prvku `.game[data-game="raft"]`, protože 3D scéna z něj čte kameru. Jinou ověřenou úlohu lze zadat jako `difficulty.level` (1, 2 nebo 6, bez hodnoty 2). Neúspěšný pokus pošle `retry` a úloha zůstane otevřená. Správné rozložení pošle `solved`. Tlačítko Odejít pošle `cancelled`. Nepodporovaná hra či varianta, neplatné zadání nebo chyba při spuštění pošle `unavailable` a nabídne alternativu. Nápověda nastaví pomoc na `hint`, Udělejme to spolu na `together`. Po konci běhu i po `signal.abort()` adaptér uklidí právě jednou, odpojí všechny posluchače včetně toho na vnějším signálu a smaže scénu bez dalšího výsledku. Po předání výsledku už do stage a controls nezapisuje, takže obsah vykreslený hostitelem v `onResult` přežije pozdní abort i opakované `dispose`. Při `unavailable` se alternativa zobrazí před předáním řízení a hostitel ji může nahradit. Test: `node check-raft-lens.cjs`.

## Adaptér Létající dílny (lens-1)

Adaptér je v [games/story/activities/flight.js](../games/story/activities/flight.js) a obaluje stávající hru. O úspěchu rozhoduje stejné pravidlo průletu kruhy. Při omezení pohybu hra rovnou ukáže vyhodnocenou stopu. Adaptér nezapisuje pilotní metriky ani sérii.

- Varianta lens-1 odpovídá druhé úloze hry (protivítr, tři kruhy, dvě ověřená řešení). Jinou ověřenou úlohu lze zadat jako `difficulty.level` (1–15).
- `startFlight({request, stage, controls, signal, onResult, applied})` ověří vstup, hru a variantu. Vrací `{ok:false, errors}`, pokud jde o duplicitní runId (`applied`, nebo už skončené v této stránce), jinou hru či neplatnou úroveň. Jinak vrací ovladač.
- Po neúspěšném pokusu pošle `retry` (počet pokusů se sčítá). Po zdařeném `solved`. Konečný výsledek odejde právě jednou, další volání po něm nic nepošlou.
- `hint()` nastaví pomoc `hint`. `together()` nastaví ověřené hodnoty a vrátí `true`, pokud bylo možné řešení připravit. `leave()` pošle `cancelled` bez jakéhokoli resetu. Selhání načtení hry pošle `unavailable`, aby hostitel nabídl náhradu.
- Po zrušení `signal` adaptér nic neposílá a neměnící volání jsou bez účinku.
- Hostitel musí kolem stage dát prvek `.game[data-game="flight"]`, jak to dělá index.html. Bez něj se 3D kamera nevytvoří a hra se hlásí jako nedostupná.
- Ověření: `node check-flight-story.mjs` (čistá logika, bez DOM), `node check-flight-story.cjs` (adaptér v prohlížeči) a `node check-story.cjs --vse` (obě trasy v aplikaci, včetně odchodu a spuštění po pomoci na mobilu a tabletu s WebGL 2 i bez něj).
