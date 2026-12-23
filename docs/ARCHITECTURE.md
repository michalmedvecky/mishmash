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

## Pipův hlas

Nahrávky vznikají předem v ElevenLabs. Hra jen stahuje vlastní soubory z `games/voice/`, za běhu nevolá žádnou řečovou službu a nenese klíč.

| Soubor | Úloha |
|---|---|
| games/content/lighthouse.json | Znění replik. Každá replika fáze má stálé `id`. |
| games/story/voice-lines.js | Seznam všeho, co Pip říká: ID repliky a text. Společný pro hru, kontrolu i přípravu. |
| games/voice/manifest.json | ID repliky, soubor, text, délka a otisk receptu. |
| games/story/voice.js | Přehrávač. Mluví vždy nejvýš jedna replika, nová scéna starou přeruší. |
| games/story/voice-bar.js | Tlačítka zopakovat či přeskočit, hlas a titulky. |
| games/sound.js | Společný zvukový výstup. Při řeči ztiší moře a efekty. Zvuk odemyká kterákoli část klepnutí a na iOS žádá o režim `playback`, aby hru neztlumil boční přepínač. |

Replika je napsaná, dokud její nahrávka opravdu nezačíná, nehraje nebo nedozněla. Text se proto ukáže při zapnutých titulcích, vypnutém hlasu, ztlumení, zákazu přehrávání, chybějícím nebo pomalém souboru (1,5 s), jazyku bez nahrávky i po přeskočení. Skrytý text zůstává v dokumentu pro čtečku. Nahrávka se starším zněním se nepoužije. Bez jediné nahrávky se tlačítka hlasu neukážou a příběh je psaný jako dřív. Volby hlasu a titulků jsou v `localStorage` pod `mishmash:voice`, mimo pilotní data i export.

Další místo, kde Pip mluví (například amulet na mapě, #45), použije stejný přehrávač, aby se dvě obrazovky nepřekřikovaly:

```js
import { pipVoice } from './story/voice.js'
import { pipLines } from './story/voice-lines.js'
await pipVoice.open(pipLines(chapter))   // jednou, ještě před dotykem
pipVoice.speak(['sleeping.call'])        // v obsluze dotyku
pipVoice.needsText('sleeping.call')      // true: ukaž text; změny hlásí pipVoice.watch(fn)
```

Příprava nahrávek: `node scripts/voice.mjs plan` vypíše jen nové a změněné repliky. Hotové soubory `ID.mp3` uloží `node scripts/voice.mjs import SLOŽKA` (potřebuje ffmpeg), který sjednotí hlasitost, zmenší je a zapíše manifest. Hlas, model, herecké pokyny (`direction`, `tags`), posun výšky (`filter`), oprávnění k užití a případný fonetický přepis jsou v `scripts/voice-pip.json`. ElevenLabs dostane pole `prompt` z výpisu, import pak posune hlas do klučičí polohy, takže do složky patří neupravené soubory. Změna hlasu znamená nahrát vše znovu.

## Přenos světa

| Soubor | Úloha |
|---|---|
| games/story/world-parts.js | Přenosný obsah majáku a expedice a jeho kontrola. Používá ho i testovací API. |
| games/story/world-link.js | Vazba série na profil a nepotvrzená operace. Jediná část načtená se hrou, kvůli úplnému výmazu. |
| games/story/world-transfer.js | Import, synchronizace a rozhodnutí o konfliktu. Zatím ho hra nevolá, obrazovku přidá #16. |
| testapi/server.mjs | Syntetické API pro testy. Není ve webu ani v obrazu. |

Pravidla jsou v [datovém modelu](DATA_MODEL.md#synchronizace-světa-issue-15). Volající dodá `api` s relací zařízení a časovým limitem požadavku.

## Pozdější platforma

Od v0.4 samostatné rozhraní pro rodiče a jeden modulární backend s databází. Doporučený výchozí návrh je PostgreSQL. Konkrétní stack potvrď rozhodnutím v issue. Odděl ověřování rodin, synchronizaci, agregace a doporučení. Použij verzované požadavky a testy oddělení rodin. Služba nemá vyžadovat síť pro každý tah.

Od v0.5 výběr variant čte stav světa, dostupné mechaniky, doložené výsledky a preference. Neuděluje odměny. Při nedostupnosti doporučení použij bezpečnou místní variantu. Před větším přesunem do apps/ a packages/ ověř potřebu v samostatné issue včetně dopadu na cesty a nasazení.
