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

Texty a volby jsou v [games/content/lighthouse.json](../games/content/lighthouse.json), češtině a angličtině. Soubor nese jen data: pět fází, dvě trasy, pomoc, výsledky aktivit a text pro návrat do každé fáze. Volba uvádí záměr a další fázi. Co se skutečně stane, rozhoduje stavový automat. Integrace záměry výslovně převede na jeho události, například choose-route na chooseRoute, switch-route na switchRoute, start-activity na startRun a place-lens na insertLens. Odklad u mola nic nespotřebuje, odejít lze z každé fáze.

Cíl fáze stojí na ikoně a jedné krátké větě, aby ho hráč pochopil bez zvuku. Postavy mluví o světě, ne o úrovních či dovednostech. [games/story/content.js](../games/story/content.js) odmítne neznámou aktivitu či variantu, chybějící překlad, neznámou fázi, postavu nebo trasu fázi bez odchodu a neprůchozí kapitolu, tedy chybějící nebo špatně vedenou povinnou volbu (přijetí signálu, výběr a změna trasy, pomoc, zasazení čočky) či nedosažitelnou fázi. Rozhodnutí: aktivity zná validátor, ne obsah, aby obsah nemohl spustit nic mimo kontrakt. Ověření `node check-content.mjs`.

## Zobrazení domova (issue #6)

[games/home/home.js](../games/home/home.js) vykreslí detail u mola z kapitoly a stavu: `homeView(root, {chapter, state, locale, onIntent})`. Scéna je SVG bez WebGL, takže jeden kód slouží oběma režimům. Pohyb plyne jen z CSS a při omezení pohybu se vypne. Pohled jen předává záměry z lighthouse.json (`onIntent`), nic neukládá a neuděluje. Převod na události reduceru a zapojení do mapy zůstává na integraci. Volba „odejít“ či „odložit“ je v každé fázi, Escape ji spustí. Výsledek poslední aktivity a přerušení předá integrace v `update(state, {result, interrupted})`. Rozhodnutí: společné dokončení zde jen hlásí záměr `ask-help` s `help: 'together'`, příznak `assisted` nastaví až `complete`.

## První expedice ve v0.3 · Ostrovy, které si odpovídají

**Mimo, nakreslil jsem jeden ostrov dvakrát?** Pip rozloží mapu z konce Tří záblesků. Maják vyšle tři záblesky. Na mapě se postupně zvednou dva papírové praporky se stejnou značkou. Pip začne jeden gumovat. Než ho smaže, z mlhy se znovu ozve odpověď. Hráč si může prohlédnout obě místa a vybrat, které prověří první. Bez pohybu i zvuku zůstanou na mapě dva praporky a otisk gumy.

[Český a anglický katalog](../games/content/expedition.json) je podkladem pro #14. Vstupem je Pipova mapa po rozsvícení majáku. Původní ozdoba, volná plavba a Karty zůstávají dostupné. Katalog má vlastní formát, protože každá cesta má různý počet úseků a k druhému cíli lze vyplout i po dokončení první cesty.

### Nejdřív si to vyzkoušej u mola

Na stole jsou čtyři předměty, na voru dvě místa. Každý předmět existuje jednou. Klepnutí přidá nebo vrátí kus. Při plném voru hráč vybere, co vymění. Obsazení se nikdy nezmění samo. Přetažení je volitelné.

1. Klepnutí na čáru v mapě ukáže předpověď. V mlze mizí příď, za útesy vlaje potrhaná látka. Dítě může kdykoli přepnout trasu a náklad zůstane.
2. **Vyzkoušet u mola** dovolí experiment bez odplutí. Prázdná lampa cvakne a otočí se jamkou vzhůru. Výstupek na článku má stejný tvar. Po spojení se pod molem ukážou tři zářezy. U plachty měch odhalí dírku ve tvaru hvězdy. Záplata stejného tvaru ji uzavře a plachta se napne. Stačí klepnout, mikrofon není potřeba.
3. Smíšená dvojice ukáže obě jednotlivé reakce z `alone`. Kombinace, která funguje pro druhou trasu, předvede svůj pokus a ukáže odpovídající čáru na mapě. Rozhodnutí přepnout zůstane hráči. Pip na požádání ukáže konkrétní dvojici.
4. Než hráč vypluje, uvidí oba kusy, počet úseků jako uzly na provázku, náhled objevu a tlačítko bezplatného návratu. Při neúplné výbavě ukáže pokus, co ještě nefunguje. Přebalení nic nestojí a pokus není povinný.

### Tikova dílna u mola (issue #19)

Hráč půjčí Tikovi jednu ze čtyř věcí v Expedici. Tik bere pokyn doslova a nakreslí přesně jeden nákres. Do konce herního dne věc chybí na molu, takže trasa, která ji potřebuje, nejde vyplout. Druhá trasa zůstává volná.

| Situace | Co se stane |
|---|---|
| Půjčení | Věc přejde k Tikovi, i kdyby byla na voru. Karta trasy řekne, co chybí. |
| Náprava | **Vzít zpátky** vrátí věc hned a zdarma. Nákres nevznikne, práci lze zadat znovu. |
| Konec herního dne | Dokončený úsek expedice nebo vyřešená úloha v kterékoli z deseti her. Neúspěch, návrat k molu ani volná plavba den nekončí. |
| Odměna | Nákres na šňůře. Klepnutí ukáže nápovědu, k čemu věc pasuje. Každá věc má jediný nákres. |

Rozhodnutí: herní den nemá hodiny. Návrat za minutu i za týden najde stejnou dílnu. Příběh Tika nepotřebuje a bez něj se nic nezamkne. Pravidla ověřuje `node check-tik.mjs`, hru v prohlížeči `node check-tik.cjs` při běžícím serveru.

### Cena a průchodnost

Cena je počet herních úseků, které hráč projede. Jeden uzel odpovídá jednomu cíli v `legs`. Neúspěšný pokus nepřidá úsek. Neplatí se měnou, nečeká se na doplnění zásob. Pomlčka znamená, že daná cesta není s tímto nákladem připravená. Návrat i z rozjeté plavby stojí vždy 0 a na molu jsou opět všechny čtyři předměty.

| Náklad | Mlha | Objížďka | Možný další krok |
|---|---|---|---|
| Prázdný vor | — | — | Prohlédnout si předpovědi |
| Lampa | — | — | Vložit článek |
| Článek | — | — | Přidat lampu |
| Plachta | — | — | Přidat sadu |
| Opravná sada | — | — | Přidat plachtu |
| Lampa + článek | 1 | — | Otisk, pak pro stánek s plachtou a sadou |
| Lampa + plachta | — | — | Plachtu za článek nebo lampu za sadu |
| Lampa + sada | — | — | Sadu za článek nebo lampu za plachtu |
| Článek + plachta | — | — | Plachtu za lampu nebo článek za sadu |
| Článek + sada | — | — | Sadu za lampu nebo článek za plachtu |
| Plachta + sada | — | 2 | Stánek, pak pro otisk s lampou a článkem |

### Co hráč skutečně udělá

**Mlha → Ozvěna.** Na kameni jsou zářezy, ale při čelním světle vypadají jako tečky. Hráč zkouší lampu ze tří poloh. Z boku vrhnou všechny tři rýhy dlouhý stín a odkryjí znak. Pip přes něj přiloží papír a sejme otisk. U majáku otisk přesně sedí na páku. Hráč nyní může zatáhnout a vyslat odpověď. Ze Špulky se zvedne vlajka.

**Objížďka → Špulka.** Stužky na stěžni ukazují směr větru. Hráč natočí plachtu do jedné ze tří poloh. Náhled dráhy ukazuje, zda projede bránou. Při špatném natočení se vor opře o bójku a lze zkusit jiný směr. Za průlivem větev roztrhne jiný kus plachty. Hráč po čtvrtotáčkách přikládá záplatu k nesouměrné trhlině, dokud není celý otvor zakrytý. Na Špulce potká obchodnici, která stejným znakem označuje přístaviště. Doma přibude její stánek s vlajkou. Hráč roztočí korouhev a ta se zastaví směrem k Ozvěně.

### Co si svět pamatuje

Po první výpravě stačí jeden samostatný objev. Pip připne důkaz k příslušnému praporku. Druhý zůstane na mapě i po pauze. Text `reward.next` patří jen k prvnímu objevu. Po získání obou hráč přiloží otisk k vlajce. Zářezy do sebe zapadnou a na dvou různých místech mapy se objeví stejný znak. Pip si ho všimne i na Mimově amuletu. Původ amuletu zůstává otevřený.

Pro #14 rozlišit odchod ze hry a vědomý návrat k molu. Po přerušení obnovit náklad, trasu a rozpracovaný úsek. Návrat odloží rozpracovanou plavbu, připíše 0 nákladů a zachová objevy. Při novém vyplutí se začíná prvním úsekem. Dokončení posledního úseku uloží jedním krokem odměnu a první dokončenou trasu, pokud dosud chybí. Pomoc, opakování i návrat po výpadku mají stejný výsledek. Každý objev existuje jednou a první dokončená cesta se nikdy nepřepíše.

`node check-expedition.mjs` ověřuje katalog proti tabulce, obě pořadí nákladu, cenu obou pořadí výprav (1 + 0 + 2 + 0 i 2 + 0 + 1 + 0), různé odměny a překlady. V #14 ověřit ve hře navíc návrat ze všech úseků, obnovení před i po zisku odměny, opakované doručení výsledku a oba směry přepnutí trasy. Při pilotu se zeptat „Co bys vzal, kdybys chtěl plout jinudy?“ a „Co se doma změnilo kvůli tvojí cestě?“

## Ověření

Projdi obě větve od prázdného i rozehraného profilu. Obnov stránku po každém kroku. Opakované předání výsledku nesmí vytvořit druhou čočku. Ověř změnu trasy po chybě, společné dokončení, návrat z Karet a konec bez další výzvy. V pilotu sleduj, zda hráč popíše, komu pomohl a co se změnilo.

### Úvod jako prožitá scéna (#55)

Ve fázích `sleeping` a `signal` vyplní kapitola plochu pod záhlavím. Přístav je malovaná scéna
se skutečně zřetelným Mimovým amuletem, zhasnutým majákem a vrstvou mlhy. Nové původní ilustrace
jsou lokální WebP (pozadí přístavu a dvojice dopravních prostředků). Při výpadku obrázků zůstane
původní SVG a velké piktogramy. Klepnutí na amulet nebo maják odešle stejný záměr `accept`;
odhalí se Pipův obrys, mlha zeslábne a na molu se objeví letadlo a vor s čočkou. Klepnutí na
dopravní prostředek vybere dosavadní trasu, bez nového stavu nebo změny odměn. Pohyb je čistě
vizuální, při omezeném pohybu je scéna statická. Všechna rozhodnutí zůstávají dostupná klávesnicí.

Rozhodnutí: ve dvou úvodních fázích nepoužíváme panel se zadáním, připomínkou a seznamem míst.
Pipovy repliky jsou slyšet; volitelné titulky a automatická náhrada chybějící či vypnuté nahrávky
zůstávají. Přístupná jména ovladačů jsou zachována. Další fáze příběhu a zkoušky letu/voru zatím
používají své stávající obrazovky. Hratelné ověření: `node check-intro.cjs` s běžícím serverem.
Při pilotu neříkat hráči, kam klepnout; sledujeme, zda objeví signál, pochopí problém a sám
vybere prostředek. Plynulé pokračování po zisku čočky a přílet Pipa jsou samostatná další iterace.

### Vyražení z mola (#57)

Fáze `route` zůstává v přístavu. Zvolený prostředek stojí připravený a dotyk na něj spustí
skutečnou aktivitu. Druhý prostředek v rohu vrací k volbě obou cest (dosavadní `switch-route`).
Pip v druhém rohu nabídne radu, spolupráci nebo odmítnutí až na požádání. Nic nevyplouvá samo.

Rozhodnutí: dotyk a myš ovladače dosáhnou až 0,8 s po jejich zobrazení (`data-pointer-locked`),
aby dvojí ťuknutí při volbě prostředku nespustilo cestu. Další ťuknutí tuto dobu neprodlužují.
Připravenost ukazuje rozsvícený rám a tlačítko přehrání. Klávesnice nečeká, ale opakovaný Enter
se ignoruje a po volbě má focus Pip, ne vyražení. Ověření: `node check-route-stage.cjs` s běžícím serverem.

### Návrat Pipa domů (#59)

Fáze `home` se po skutečném přechodu z `lens` jednou přehraje v malovaném přístavu (`games/home/return-stage.js`).
Stav je v té chvíli už uložený, scéna nic nezapisuje ani neuděluje. Pořadí: ticho a tma, tři pomalé záblesky
(každý 1,5 s, mlha se s každým rozestoupí a Pipův stín je zřetelnější), „Vidím světlo!“, let po paprsku k Mimovi,
chvíle ticha a teprve potom mapa s poděkováním. Amulet na záblesky odpovídá, aby bylo znát, komu světlo patří.

Rozhodnutí:
- Tři stávající repliky zazní jednotlivě ve své chvíli. Otázka na značku čeká, až hráč mapu sám otevře.
- Na mapě je pět ostrovů, dva mají ptáčka z amuletu. Mapa pár předem nezvýrazní. Jiný ostrov jen zakývá značkou,
  bez chyby a bez počítání pokusů. Nalezení se neukládá a nic nepodmiňuje, odplout lze kdykoli.
- Přeskočení vede rovnou k poděkování a mapě. Skrytá stránka scénu pozastaví. Odchod a obnovení ji ukončí.
- Každá další návštěva ukáže zabydlený přístav: Pip mává u domku a zůstala stopa trasy, letadlo s větrným rukávem,
  nebo vor na úvazu. Zazní jen pozdrav „Vidím světlo! Mimo, už tě vidím!“.
- Při omezeném pohybu je hned konečný obraz bez animací. Bez zvuku jsou repliky napsané a mají čas na přečtení.

Ověření: `node check-return-stage.cjs` s běžícím serverem. V pilotu sledujeme, zda dítě řekne, kdo Pipa přivedl,
a zda pár značek najde bez pomoci.

### Samostatný prolog Oria · Mimovo probuzení (#72)

Tato zkouška zkracuje převoz čočky na přímé spojení mušle a majáku. Nezapisuje postup, nenahrazuje kapitolu Tři záblesky a nepřiděluje odměny. Ověřujeme, zda dítě bez čtení objeví první interakci a pochopí, komu pomáhá. Zkoušejte bez rady dospělého. Poznamenejte první dotyk, co dítě očekávalo po otevření mušle a podle čeho poznalo, že je Pip v bezpečí.

- Na Macu otevřete `Spustit-Oriu.command` s dostupným Node.js. Pro přenositelný soubor spusťte `node scripts/probuzeni.mjs` a otevřete `Oria.html` v prohlížeči. Přes běžný vývojový server stačí `/probuzeni.html`.
- Po vytvoření Oria.html lze spustit `node scripts/preview-dawn.cjs` a otevřít `qa72.html`. Šest vložených scén kontroluje střed každého cíle a vyvolá 28 kliknutí včetně kontroly překryvů na hladině, opakovaného otevření mapy a volby značky, polovina vynutí omezení pohybu. Tato kontrola nesimuluje dotykový ovladač zařízení.
- `node check-dawn.cjs` s Playwrightem testuje klepnutí, přetažení, mapu a opakování. Nastavením SHOTS na složku lze uložit snímky. Před začleněním ověřit na skutečném telefonu a tabletu včetně hlasu a prvního dotyku dítěte.

Po prvním pozorování hráče má Pip během volání vlastní podobiznu. Velryba a loď mají základnu odvozenou od hladiny, nikoli od středu obrazovky. Po návratu Pipa dítě na třech ostrovech porovnává symbol s amuletem. Správný výběr rozsvítí značku na krabově ulitě. Dotyk kraba otevře zátoku.

V zátoce dítě otáčí kameny a sleduje, kam od hvězdy dosáhne světlo. První rovná cesta učí vztah mezi otočením a průchodem světla, druhá přidává zatáčky. Po spojení přejde krábě k rodiči. Šipka zpět vede na molo a při nové návštěvě začínají obě cesty znovu. Rozložení na výšku zaměňuje osy, takže se zachová již složená část i při otočení telefonu. Při omezení pohybu je spící Mimo statický a krábata přejdou rovnou k rodiči.
