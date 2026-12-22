# Architektura a hranice změn

## Co dnes běží

Statický web bez sestavovacího kroku. index.html spouští games/play.js. games/world.js a games/sea-routes.js řídí rozcestník a cesty. games/metrics.js ukládá pilot, games/parents.js ho zobrazuje. games/engagement.js zpracovává zájem. Původní dílna a demo mají vlastní vstupy. Podrobnosti viz [README](../README.md) a [k3s](../deploy/README.md).

## Přírůstky v0.2

| Oblast | Navržené vlastnictví | Hranice |
|---|---|---|
| Obsah | games/content/ | Verze, text, ID postav, volby a odkazy. Bez spustitelného kódu. |
| Svět | games/story/state.js | Čistá funkce reduce(state, event) vrací nový stav nebo beze změny původní stav. |
| Trvalost | games/story/store.js | load(batch), save(batch, state), clearAll(). Nezapisuje do pilotních metrik. |
| Aktivity | games/story/activities/ | Převod request/result dle [kontraktu](ACTIVITY_SDK.md). |
| Zobrazení | games/home/ | Stejný stav pro oba režimy. Předává záměry, nerozděluje odměny. |
| Integrace | games/play.js a games/world.js | Jediné místo, kde se nové části připojí ke stávající aplikaci. |

Modul majáku a JSON kapitoly načítej až po otevření příběhu. Oba soubory mají název lighthouse, protože původní názvy odpovídaly pravidlu filtru EasyPrivacy. Při chybě načtení nabídni návrat na mapu nebo do Karet. Odkaz #beacon, ID kapitoly i uložené série zůstávají stejné.

Volba **Domov** vede z mapy i z Karet na `#beacon`. Tím zůstává domov dostupný i bez WebGL 2 a počet mol a tras pro pilotní hry se nemusí měnit. `games/story/view.js` překládá volby hráče a řídí zobrazení domova a obou aktivit. `games/story/lighthouse.js` ověří žádost a výsledek, předá událost reduceru a uloží novou revizi do aktivní série. Adaptéry pracují přímo s ovládáním her a jejich pokusy nevstupují do pilotních statistik ani exportu.

Každý pokus o doručení čočky má vlastní identifikátor běhu až do opuštění nebo přepnutí trasy. Nový pokus v rozpracované trase po obnově vytvoří nové ID. Při výmazu nebo změně série z jiné karty se zastaví aktivita a rozhraní načte příslušný domov. Konflikt revizí uchová místní postup v otevřené kartě s možností načíst uloženou verzi. Jednotlivé příběhové soubory pod `games/` se kopírují do obrazu stávajícím Dockerfile.

## Pozdější platforma

Od v0.4 samostatné rozhraní pro rodiče a jeden modulární backend s databází. Doporučený výchozí návrh je PostgreSQL. Konkrétní stack potvrď rozhodnutím v issue. Odděl ověřování rodin, synchronizaci, agregace a doporučení. Použij verzované požadavky a testy oddělení rodin. Služba nemá vyžadovat síť pro každý tah.

Od v0.5 výběr variant čte stav světa, dostupné mechaniky, doložené výsledky a preference. Neuděluje odměny. Při nedostupnosti doporučení použij bezpečnou místní variantu. Před větším přesunem do apps/ a packages/ ověř potřebu v samostatné issue včetně dopadu na cesty a nasazení.
