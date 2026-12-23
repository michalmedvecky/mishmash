# Stav, soukromí a synchronizace

## Místní stav v0.2

Zachovej mishmash.play.v1 a sbírku pokladů. Batch je série, nikoli ověřená identita dítěte. Nový klíč mishmash.story.v1.<batch> obsahuje verzi, revizi, stav a údaje nutné k jednorázovému přechodu.

```json
{"version":1,"revision":3,"quest":"beacon","phase":"route","route":"raft","activeRun":"r17","lens":0,"lastApplied":null,"assisted":false}
```

Fáze a přechody popisuje [kapitola](GAME_DESIGN.md). lens má hodnotu 0 nebo 1. Stav home znamená rozsvícený maják, přítomného Pipa a spotřebovanou čočku. Ozdoba plyne z trasy. Změnu ukládej jako jeden nový stav včetně zpracovaného runId. Nepřehrávej odměny při načtení. Po přerušení rozpracované aktivity nabídni nový pokus.

Čistý reducer je v games/story/state.js (reduce, initialState, ornament). Trasy jsou flight a raft, ozdoby windsock a mooring (shodně s lighthouse.json). Události: accept, chooseRoute, switchRoute (route → signal, vyčistí route i activeRun), startRun, cancel, interrupt, complete, insertLens. Čočku dodá jen complete s runId shodným s activeRun. Duplicitní, staré či zrušené ID vrátí původní stav beze změny revize. Změna trasy zneplatní rozpracovaný běh. Příznak assisted značí společné dokončení. Test: `node check-story-state.mjs`.

Nová série otevře nový domov. Úplné smazání odstraní všechny místní příběhové série i rozpracované akce. Jiná karta musí reagovat na změnu série či výmaz. Při blokaci úložiště pokračuj v paměti s upozorněním. Neznámou novější verzi ani poškozený záznam nepřepisuj automaticky.

Tikova práce (issue #19) je součást záznamu expedice `mishmash.expedition.v1.<batch>` jako `tik: {job, drawings}`. `job` je půjčená věc nebo null, `drawings` hotové nákresy bez opakování. Společný záznam dovolí uložit dokončený úsek i nákres jedním zápisem a smaže se spolu s expedicí. Čas se neukládá. Události reduceru jsou delegate, recall a endDay, poslední vznikne po vyřešené úloze mimo expedici. Verze záznamu zůstává 1: starší záznam bez `tik` se načte s prázdnou dílnou. Starší vydání hry pole ignoruje a při dalším zápisu expedice ho zahodí, náklad a odměny zůstanou.

Trvalost řeší games/story/store.js (issue #5): `load(batch)` vrací `{state, status, stored?}`, `save(batch, state)` vrací `{saved, status}`, dále `resolve(batch, 'mine'|'stored')`, `clearAll()` a `watch(fn)`. Záznam je přímo stav reduceru. Stavy načtení: stored, new, memory (neuložený postup), conflict, corrupt, newer. Stavy zápisu: saved, unchanged, memory, conflict, protected, invalid.

- Zápis projde, jen když se uložená revize od posledního `load` nezměnila. Jiná karta, výmaz nebo zápis bez `load` vrátí conflict a nic nepřepíše.
- Neuložený postup (výpadek, plná kvóta, konflikt) store drží a `load` ho vrací místo staršího uloženého stavu. Platí to, dokud se ho nepodaří zapsat, dokud ho volající nevyřeší přes `resolve`, nebo do úplného výmazu. Mezitím `isPersistent()` vrací false, aby rozhraní mohlo upozornit. Při conflict `load` přidá i `stored` pro rozhodnutí. Postup drží jen otevřená karta, po zavření karty se ztratí.
- Poškozený nebo nekonzistentní záznam (např. home bez trasy) a vyšší verze se nepřepíší. Série pokračuje v paměti se stavem protected, dokud rodič nezvolí úplný výmaz. Ostatní série fungují dál.
- `watch` hlásí changed/removed pro sérii, cleared při `localStorage.clear()` a series při změně mishmash.play.v1. Smazání záznamu nebo pilotu v jiné kartě je výmaz a zruší i neuložený postup.
- Tlačítko „Smazat všechny série“ volá i `clearAll()` a při `{cleared: false}` rodiče upozorní. Kontrola revize a zápis nejsou atomické napříč kartami, okno je jen mezi `getItem` a `setItem`. Test: `node check-story-store.mjs`.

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

### Role a hranice přístupu (issue #13)

**Rodič** spravuje profily, párování, zařízení, export a výmaz ve své rodině. Příslušnost objektu a oprávnění ověřuje server při každé operaci. Cizí a neexistující objekt vrací stejnou chybovou odpověď, aby nešlo zjistit existenci cizích dat.

**Dětské zařízení** má po spárování přístup pouze k přiřazenému profilu a herním operacím. Nemůže procházet jiné profily rodiny, spravovat nastavení rodiny ani získat export. Profil má náhodné ID, přezdívku a avatar. Dítě nepotřebuje e-mail ani datum narození.

**Místní režim** funguje bez účtu. Číslo série neurčuje totožnost. Po spárování se nic ze starého zařízení automaticky neodešle — rodič později výslovně vybere sérii a cílový profil.

### Smlouva API (issue #13)

| Operace | Kdo | Výsledek |
|---|---|---|
| `POST /families` | nový rodič | založí rodinu a rodičovský účet |
| `POST /profiles` | rodič | založí profil ve své rodině (nickname, avatar; bez e-mailu dítěte) |
| `POST /profiles/{id}/pairings` | rodič | vrátí jednorázový kód a čas expirace (5 min) |
| `POST /pairings/redeem` | nové zařízení | atomicky spotřebuje kód a vrátí odvolatelnou relaci pro předem určený profil |
| `GET /me` | spárované zařízení | pouze vlastní přezdívka, avatar a ID profilu |
| `DELETE /devices/{id}` | rodič | odvolá relaci daného zařízení; profil zůstává |
| `GET /profiles/{id}/export` | rodič | verze formátu, profil, svět, pozorování a preference; bez přihlašovacích údajů, kódů a relací |
| `DELETE /profiles/{id}` | rodič | zneplatní párování i relace, zablokuje zápisy a zahájí výmaz; opakování je idempotentní |

**Bezpečnostní pravidla párování:** kód platí 5 minut; server odmítne kód od expiresAt (hranice včetně) a omezí počet pokusů (frekvence per kód — budoucí požadavek na produkční server, v syntetickém testu neověřeno). Kódy a relace se nevkládají do URL, logů ani exportu. Při ztrátě zařízení rodič odebere jen dané zařízení. Offline frontu odvolané nebo vymazané relace server odmítne při prvním připojení.

**Atomičnost:** ze dvou souběžných uplatnění stejného kódu vznikne nejvýše jedna relace. Server uplatní kód v jedné atomické operaci; další požadavek vrátí chybu 410. Skutečný souběh ve víc-vláknové databázi vyžaduje transakci nebo optimistické zamykání — syntetický mock je jednovláknový a souběžnost neověřuje.

**Jednotná odpověď pro nedostupný kód:** `POST /pairings/redeem` vždy vrátí HTTP 410 pro kód, který nelze uplatnit (použitý, expirovaný, zrušený po výmazu profilu, nebo neznámý). Klient nedokáže rozlišit stav kódu, čímž se brání sondování.

### Uchování a výmaz (issue #13)

Testovací úložiště zaniká po testu bez záloh. Před ostrým provozem je nutné v issue schválit:
- Retenční lhůty pro svět, pozorování, provozní logy i zálohy.
- Obsah exportu a postup jeho vydání rodině.
- Termín dokončení výmazu a postup obnovy bez návratu smazaných profilů.
- Srozumitelný popis pro rodiče i dítě.

Test: `node check-identity.mjs`. Omezení: klientské úložiště (localStorage) zůstává po spárování neověřeno do #15 — bez klientského adaptéru ověřujeme jen serverový export.
