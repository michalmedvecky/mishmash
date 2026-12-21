# První kapitola · Tři záblesky

Návrh pro v0.2. Využívá dnešní mapu, vor a hry. Nový domov lze zobrazit jako detail u mola bez přesouvání stávajících ostrovů.

| Stav | Co hráč uvidí a udělá | Změna |
|---|---|---|
| sleeping | U mola poblikává amulet. Přijme signál nebo odpluje. | Přijetí odhalí obrys Pipa v mlze. Odklad nic nespotřebuje. |
| signal | U zhasnutého majáku zvolí „Pošli čočku vzduchem“ nebo „Převez ji na voru“. | Vybraná trasa se zobrazí v dílně. |
| route | V Létající dílně upraví let, nebo ve Voru vyváží náklad. Může se vrátit a přepnout cestu. | Splněný příběhový pokus přidá jednu čočku do inventáře. |
| lens | Klepnutím zasadí čočku do majáku. | Čočka se spotřebuje jednou, rozsvítí se maják a Pip přistane. |
| home | Pip zabydlí přístřešek a ukáže fragment mapy. | U mola zůstane podle trasy větrný rukáv nebo úvaz. Po návratu lze prohlédnout další cíl. |

Maják, dílna a přístřešek tvoří tři místa domova. Při neúspěchu je vidět odchylka letu nebo náklon voru. Rada je dobrovolná. Požádá-li hráč o pomoc, Pip nabídne společné dokončení. Výsledek se označí jako asistovaný. Již dohrané pilotní hry nevyžadují reset. Příběhový pokus nemění pořadí ani statistiky pilotní série.

## Obsah kapitoly

Texty a volby jsou v [games/content/beacon.json](../games/content/beacon.json), češtině a angličtině. Soubor nese jen data: pět fází, dvě trasy, pomoc, výsledky aktivit a text pro návrat do každé fáze. Volba uvádí záměr a další fázi. Co se skutečně stane, rozhoduje stavový automat. Integrace záměry výslovně převede na jeho události, například choose-route na chooseRoute, switch-route na switchRoute, start-activity na startRun a place-lens na insertLens. Odklad u mola nic nespotřebuje, odejít lze z každé fáze.

Cíl fáze stojí na ikoně a jedné krátké větě, aby ho hráč pochopil bez zvuku. Postavy mluví o světě, ne o úrovních či dovednostech. [games/story/content.js](../games/story/content.js) odmítne neznámou aktivitu či variantu, chybějící překlad, neznámou fázi, postavu nebo trasu fázi bez odchodu a neprůchozí kapitolu, tedy chybějící nebo špatně vedenou povinnou volbu (přijetí signálu, výběr a změna trasy, pomoc, zasazení čočky) či nedosažitelnou fázi. Rozhodnutí: aktivity zná validátor, ne obsah, aby obsah nemohl spustit nic mimo kontrakt. Ověření `node check-content.mjs`.

## Zobrazení domova (issue #6)

[games/home/home.js](../games/home/home.js) vykreslí detail u mola z kapitoly a stavu: `homeView(root, {chapter, state, locale, onIntent})`. Scéna je SVG bez WebGL, takže jeden kód slouží oběma režimům. Pohyb plyne jen z CSS a při omezení pohybu se vypne. Pohled jen předává záměry z beacon.json (`onIntent`), nic neukládá a neuděluje. Převod na události reduceru a zapojení do mapy zůstává na integraci. Volba „odejít“ či „odložit“ je v každé fázi, Escape ji spustí. Výsledek poslední aktivity a přerušení předá integrace v `update(state, {result, interrupted})`. Rozhodnutí: společné dokončení zde jen hlásí záměr `ask-help` s `help: 'together'`, příznak `assisted` nastaví až `complete`.

## První expedice ve v0.3

Pip chce ověřit, zda se stejná značka nachází na dvou dalších ostrovech. Nabídni dvě místa v nákladu. Krátká cesta mlhou potřebuje lampu a článek. Delší plavba potřebuje plachtu a opravnou sadu. Před odjezdem zobraz cenu a dopad. V mlze se odhalí starý znak, na objížďce hráč potká obchodníka. Druhou odměnu lze získat později. Návrat do přístavu je vždy zdarma.

## Ověření

Projdi obě větve od prázdného i rozehraného profilu. Obnov stránku po každém kroku. Opakované předání výsledku nesmí vytvořit druhou čočku. Ověř změnu trasy po chybě, společné dokončení, návrat z Karet a konec bez další výzvy. V pilotu sleduj, zda hráč popíše, komu pomohl a co se změnilo.
