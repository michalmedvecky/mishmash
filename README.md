# MishMash – Létající dílna

Otevři index.html v prohlížeči. Hra funguje offline bez instalace, externích služeb a měření návštěvnosti. Pro ukládání deníku, aktuální výzvy, režimu a polohy jablka ve volném letu používá localStorage, pokud je dostupné. Na souborových URL závisí trvalost úložiště na prohlížeči.

Vyber až tři díly, spusť let a sleduj tečkovanou stopu. Ve čtvrté výzvě musí Mimo nést kámen. V nabídce ? lze kdykoli přepnout do volného letu. Deník obnoví vybavení klepnutím na pokus.

## Ověření

Spusť `node check.cjs` s Node 20+. Test prověří všech 42 výběrů v každé výzvě, první neúspěch a průchod až do volného letu pomocí náhradního DOM. Kontroluje i přetažení dílů, obnovení volného letu a načtení staršího deníku. Nenahrazuje test na dotykovém zařízení.

## První zkouška s dětmi

Začni [plánem pilotu, mapou dovedností a katalogem deseti her](pilot/README.md). [Úloha A](http://127.0.0.1:8197/?pilot=A) a [úloha B](http://127.0.0.1:8197/?pilot=B) jsou samostatné varianty bez deníku a rad k řešení. [Pozorovací list](pilot/list.html) je určený k vytištění. Server spustíš příkazem níže.

## Hosting

Soubory pro statický hosting jsou uvedené níže. Volitelný Dockerfile používá neprivilegovaný nginx na portu 8080. Nevyžaduje serverové úložiště.

## 3D ukázka

V kořeni projektu spusť `python3 -m http.server 8197 --bind 127.0.0.1` a otevři [Nebeskou dílnu](http://127.0.0.1:8197/demo/). Vyžaduje WebGL 2 a HTTP kvůli modulům. Kamera se dá přepnout i během letu. Vybavení měníš klepnutím. Let zůstává v jedné rovině, vyhodnocení zásahu a všech šest výzev sdílí obě verze v `workshop.js`. Deník a volný režim jsou zatím pouze v původní dílně. Pro statický hosting zkopíruj `index.html`, `workshop.js` a adresář `demo/`. Three.js 0.169.0 je přibalený s licencí v `demo/vendor/`.

Volitelný test `node check-3d.cjs` potřebuje běžící server, Playwright a jeho Chromium. Pro systémový Chrome nastav `CHROME_CHANNEL=chrome`. Jako argument můžeš předat jinou URL ukázky. Test přepíná kameru, ověří neúspěšný pokus, všech šest úspěchů a návrat do původní hry.

[Zlatý průsmyk](http://127.0.0.1:8197/demo/svit/) je samostatná malovaná scéna s nastavitelnou silou odrazu. Má vlastní krátký let a nemění deník.

## Mimo na rampě

[Prohlídka 360°](http://127.0.0.1:8197/demo/rampa.html) používá stejné modely jako 3D dílna. Kameru otočíš tahem a přiblížíš kolečkem, dvěma prsty nebo tlačítky. Tlačítko Křídla přepíná jejich rozevření. Obloha a vzdálené ostrovy v prohlídce tvoří panoramatické pozadí. Postava, výstroj a rampa mají vlastní geometrii.
