# Stav, soukromí a synchronizace

## Místní stav v0.2

Zachovej mishmash.play.v1 a sbírku pokladů. Batch je série, nikoli ověřená identita dítěte. Nový klíč mishmash.story.v1.<batch> obsahuje verzi, revizi, stav a údaje nutné k jednorázovému přechodu.

```json
{"version":1,"revision":3,"quest":"beacon","phase":"route","route":"raft","activeRun":"r17","lens":0,"lastApplied":null,"assisted":false}
```

Fáze a přechody popisuje [kapitola](GAME_DESIGN.md). lens má hodnotu 0 nebo 1. Stav home znamená rozsvícený maják, přítomného Pipa a spotřebovanou čočku. Ozdoba plyne z trasy. Změnu ukládej jako jeden nový stav včetně zpracovaného runId. Nepřehrávej odměny při načtení. Po přerušení rozpracované aktivity nabídni nový pokus.

Čistý reducer je v games/story/state.js (reduce, initialState, ornament). Trasy jsou flight a raft, ozdoby windsock a mooring (shodně s beacon.json). Události: accept, chooseRoute, switchRoute (route → signal, vyčistí route i activeRun), startRun, cancel, interrupt, complete, insertLens. Čočku dodá jen complete s runId shodným s activeRun. Duplicitní, staré či zrušené ID vrátí původní stav beze změny revize. Změna trasy zneplatní rozpracovaný běh. Příznak assisted značí společné dokončení. Test: `node check-story-state.mjs`.

Nová série otevře nový domov. Úplné smazání odstraní všechny místní příběhové série i rozpracované akce. Jiná karta musí reagovat na změnu série či výmaz. Při blokaci úložiště pokračuj v paměti s upozorněním. Neznámou novější verzi ani poškozený záznam nepřepisuj automaticky.

## Server od v0.4

| Objekt | Rozsah a pravidla |
|---|---|
| Rodina a členství | Přístup kontroluje server u každého objektu. Rodič spravuje členy, zařízení a výmaz. |
| Profil | Náhodné ID, avatar a přezdívka. Bez povinného data narození či dětského e-mailu. |
| Zařízení | Párování jednorázovým kódem s omezenou platností a odvoláním. Dětská relace nesmí zpřístupnit správu. |
| Svět | Profil, verze formátu, revize, snímek a poslední přijaté operace. |
| Pozorování | ID události, profil, varianta, verze pravidla, oblast, náročnost, výsledek, pomoc. Bez textu dialogů a historie každého dotyku. |
| Preference | Profil, oblast, váha nabídky, revize. Nezmění stará pozorování. |

Rodič při importu výslovně přiřadí místní sérii k profilu. Nepřenášej automaticky historii z prohlížeče. Klient pošle ID operace a očekávanou revizi. Opakování vrátí stejný výsledek. Při konfliktu uchovej obě varianty a nabídni rozhodnutí bez tichého přepsání. Po výmazu profilu odmítni starou offline frontu.

Před ostrým sběrem schval v issue dobu uchování včetně záloh, obsah exportu, postup výmazu a obnovy i srozumitelné vysvětlení pro rodinu. Testuj jen se syntetickými profily.
