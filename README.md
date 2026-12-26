# MishMash · Deset her na zkoušení

Na Macu můžeš dvakrát kliknout na `Spustit-MishMash.command`. Spouštěč otevře hřiště a podle potřeby spustí místní server. Pokud server běží v okně Terminálu, nech ho během hraní otevřené. Vyžaduje Python 3.

V kořeni projektu spusť `python3 -m http.server 8197 --bind 127.0.0.1` a otevři [rozcestník](http://127.0.0.1:8197/). Moduly potřebují HTTP. Hry fungují bez externích služeb a instalace balíčků. Vydání pro věk 9–10 let nabízí 150 výzev, volitelný odhad a nápovědu na vyžádání. Rozcestník ukazuje splněné výzvy v aktuální sérii. Starší série se zachovají odděleně. První zpětná vazba od dítěte vedla k opravě zobrazení barev a rozšíření Mostu.

## Oria · Mimův první den (#77)

Samostatný český prototyp navazuje na #72. Otevři [probuzeni.html](http://127.0.0.1:8197/probuzeni.html) na stejném místním serveru. Pro samostatný soubor použij `node scripts/probuzeni.mjs` a otevři `Oria.html`. Na Macu také funguje `Spustit-Oriu.command` s Node v cestě. Pro návrat používej stejné umístění a prohlížeč. U souborů otevřených přímo z disku se podpora místního uložení mezi prohlížeči liší.

Po mapě následuj Klepa. Klepnutí na břeh posune Mima, šipky dole i na klávesnici vedou k nejbližšímu místu. Interaktivní předměty lze vybrat přímo nebo klávesou Tab a potvrdit. Otazník pomůže. Otevři obálku, získej záplatu světlem zrcadla a chyť lano nad liánou. Zrcadlo a lano lze vyzkoušet v libovolném pořadí. Vzkaz lze nakreslit nebo vybrat obrázek. Let probíhá pouze ve hře. Kresba zůstává místní. Po návratu košíku lze znovu otevřít odpověď přes pírko. Obnovení začátku vyžaduje potvrzení.

Jeden místní postup na prohlížeč a adresu v klíči `oria.first-day.v1`. Režim pro jednu kartu. Serverové profily, souběžné ukládání a hodnocení dovedností sem zatím nepatří. Při blokaci úložiště zůstávají změny jen v paměti. Poškozený záznam se automaticky nepřepisuje. Nová část používá obrázky, hudební odezvu a dostupný místní český hlas prohlížeče. Pokud chybí, zobrazí se text. Stávající Pipovy repliky jsou v úvodu.

Po sestavení spusť `node check-day.cjs` s dostupným jsdom pro logiku včetně obnovení a `node check-dawn.cjs` s Playwrightem pro dotyk. Alternativní kontrola v Chromu vznikne příkazem `node scripts/preview-dawn.cjs`. Otevři `qa72.html`, nech kartu aktivní a očekávej šestkrát PASS. Tato varianta používá volání click a ověření zásahu středem prvku v šesti rámcích s oddělenými testovacími klíči. Fyzický dotyk je třeba vyzkoušet zvlášť.

## Plavba mezi ostrovy

Na 3D mapě klepni kamkoliv na vodu. Mimo vypluje k bójce a sám objede břehy a mola. Dalším klepnutím změníš kurz, tlačítkem **Zastavit** necháš vor na místě. Ikona loďky přiblíží Mima, takže ho můžeš sledovat zblízka. Po zastavení můžeš pokračovat v plavbě nebo zvolit **K nejbližšímu molu**. Volná plavba neotevírá úlohu a nepočítá se jako pokus. Při obnovení stránky se vor vrátí k poslednímu navštívenému molu.

Na moři plavou hejna barevných ryb a občas poblíž voru vyskočí delfín. Ve volné plavbě hledej zlaté odlesky. Když k nim připluješ, vynoří se truhla. Každý z pěti pokladů je jiný. Nálezy se ukládají jen v tomto prohlížeči pro aktuální sérii, mimo záznamy pokusů a export pro rodiče. Nová série začíná s prázdnou sbírkou. Při omezení pohybu můžeš poklady dál sbírat bez animací.

Klepni na **název hry** na ostrově. Mimo k němu dopluje, vystoupí přes molo a rovnou otevře první nesplněnou úlohu. Klepnutím na samotný ostrov si ho můžeš nejprve prohlédnout. Pak spustíš hru tlačítkem **Hrát**. Při zapnutém omezení pohybu se cesta přeskočí. Šipkami můžeš vybrat sousední ostrov. Po návratu i obnovení stránky zůstane Mimo na posledním ostrově v dané kartě prohlížeče a sérii. Volba **Karty** otevře původní nabídku. Samotné přesuny po mapě se do měření zájmu o hry nezapočítávají.

Tahem do stran otáčíš kamerou, tahem nahoru a dolů měníš sklon. Kolečkem nebo dvěma prsty měníš přiblížení. Dvěma prsty či pravým tlačítkem posuneš výhled. Tlačítko ⌖ obnoví celou mapu.

## Domov u majáku

Na mapě i v Kartách otevři **Pip volá!** nebo **Domov**. V kapitole **Tři záblesky** převez čočku letadlem nebo vorem a zasaď ji do majáku. Když zvolíš **Spolu**, Pip připraví řešení a ty spustíš let nebo plavbu, až budeš chtít. Kdykoli se můžeš vrátit na mapu. Příběh si v každé sérii pamatuje vlastní stav domova. Příběhové pokusy se nepočítají do statistik her.

## Kamera ve hrách

Ve všech deseti hrách můžeš otáčet a naklánět scénu stejně jako na mapě. Kolečkem nad broukem nebo roztažením dvou prstů přiblížíš detail. Dvěma prsty nebo pravým tlačítkem posuneš záběr. Ikona fotoaparátu otevře ovládání kamery, **Aa** skryje popisky a zlatý zaměřovač obnoví výchozí pohled i popisky. Kamera funguje i během pokusu. Nová úloha začíná s původním pohledem.

V Mostu zvol pod fotoaparátem ikonu brouka. Kamera se přiblíží a sleduje ho i při přechodu mostu. Sledování vypneš stejnou ikonou, ručním posunem nebo gestem přiblížení.

Most, Vor a Ostrov vynálezců můžeš obletět ze všech stran. U ostatních her je rozsah omezený kvůli orientaci na hrací ploše a viditelnosti dráhy. Při pohledu podél mostu se čísla dočasně skryjí, protože by se překrývala. Bez WebGL 2 se zobrazí ilustrovaná mapa a hry se přepnou na původní kreslené zobrazení. Pravidla, odemykání úloh a ukládání postupu jsou společné pro obě verze.

V [Mostu pro brouka](http://127.0.0.1:8197/#bridge) se po zatížení nad jednotlivými úseky ukážou součty hmotností. Přetížený úsek zčervená a prohne se. V Míchačce barev mají nádoby prostorové okraje, zatímco porovnávané plochy zobrazují přesnou barvu směsi bez vlivu osvětlení.

Ve všech hrách Mimo sleduje pokusy zleva. Při změně nastavení zpozorní, po chybě povzbudí mávnutím a výhru oslaví. Sám řešení neprozrazuje. Radu si dítě může otevřít tlačítkem **Nápověda**. Voda za herní plochou se pohybuje pomaleji než na mapě.

Zvukové efekty a šum moře se spouštějí po první interakci. Vypneš je reproduktorem nahoře. Volba zůstává uložená v prohlížeči. Tóny v Ozvěně se i potom dají přehrát na vyžádání. V příběhu ztlumí i Pipa a jeho repliky se hned ukážou jako text.

## Postup a výsledky

Záložka [Pro rodiče](http://127.0.0.1:8197/#stats) umožňuje začít novou sérii, porovnat výsledky, stáhnout JSON a smazat všechny série hřiště. Záznamy jsou místní v localStorage pod klíčem `mishmash.play.v1`, bez účtu či jména. Při blokovaném úložišti zůstanou v paměti do obnovení stránky. Mezi prohlížeči se nesynchronizují.

Každá hra má patnáct úrovní. Po prvních šesti přibývají ve třech krocích [nová pravidla](pilot/README.md#nová-pravidla) a závěrečná úloha je propojuje. Listuj šipkami mezi skupinami po pěti úlohách. Další se odemkne po úspěšném dokončení všech předchozích v dané sérii. Rozcestník otevře první nesplněnou úlohu. Ciferníky ovládáš klepnutím na stupnici, otáčením, tlačítky − a + nebo šipkami na klávesnici. V části Pro rodiče se po třech vyzkoušených úrovních objeví orientační hodnocení pro danou hru. Pro různé hráče vždy založ samostatnou sérii. Po prvním pokusu lze přes **Stáhnout pro AI** získat souhrn jedné série se zadáním pro doporučení v češtině. Soubor můžeš přiložit do vybraného chatu. Hra ho nikam neposílá.

[Mapa dovedností, katalog her a pravidla měření](pilot/README.md)

## Ověření hřiště

Při běžícím serveru spusť `node check-games.cjs`. Vyžaduje Playwright a jeho Chromium, pro systémový Chrome nastav `CHROME_CHANNEL=chrome`. Volitelný první argument určuje URL rozcestníku. Test se spouští v čistém profilu a kontroluje všech 150 úloh, porovnání pokusů, oddělení sérií, export a smazání zkušebních výsledků.

`node check-beacon.mjs` ověří tok první kapitoly se skutečným úložištěm nad náhradou localStorage v Node. Při běžícím serveru `node check-beacon.cjs` prověří stejnou kapitolu přes dotyk v mobilní a tabletové emulaci, včetně Karet, plavby, pokladu, exportu a reakce druhé karty na změnu série a výmaz.

Celou první kapitolu od nové hry po Pipovu mapu a zpět, jen klepáním a bez připraveného úložiště, projde na sedmi rozměrech `node check-chapter.cjs`. Hlídá návaznost scén: stejný obraz majáku, celou šířku a ovladače, které se nepřekrývají.

Při běžícím serveru `node check-story.cjs` prověří odchod a obnovení v každé fázi, samostatné vyřešení obou cest a průchod se starou sérií bez označení vydání. Na mobilu i tabletu s omezeným pohybem ověří signál, čočku a ovládání po volbě **Spolu** v obou trasách ve 3D i bez WebGL 2. S argumentem `--vse` spustí i kontroly `check-beacon.cjs`. Anonymní scénář pilotu je v [pilot/KAPITOLA-1.md](pilot/KAPITOLA-1.md).

Scénu zasazení čočky (klepnutí, tah, klávesnice, přerušení, obě trasy) prověří při běžícím serveru `node check-lens-stage.cjs`.

`node check-content.mjs` ověří texty první kapitoly bez serveru. `node check-routes.mjs` prověří všech 90 tras mezi moly. Test `node check-world.cjs` kontroluje dotykové cestování po mapě, návrat ze hry, přepínání zobrazení a režim omezeného pohybu.

Test `node check-colors.cjs` ve stejném prostředí kontroluje všech patnáct úrovní Míchačky. Po úspěchu porovnává přímo pixely vzoru a směsi, v posledních třech úlohách u obou dvojic. V prvních šesti prověřuje i záměnu jedné kapky.

Test `node check-bridge.cjs` prověří oba způsoby řešení finále včetně záměny podpěr. Výpočet ukazatelů zájmu ověříš příkazem `node check-engagement.mjs`. Kontrakt příběhových aktivit prověří `node check-activity-contract.mjs`. Při běžícím serveru `node check-raft-lens.cjs` prověří adaptér lens-1 pro vor (řešení, nevyvážený náklad, pomoc, odchod, nedostupnost a odpojení posluchačů). Detail domova u mola (maják, dílna, Pipův přístřešek) prověří při běžícím serveru `node check-home.cjs`; stavy lze prohlédnout v `games/home/preview.html`. Rozsvícení majáku, přílet Pipa, jeho mapu a zabydlený přístav při návratu prověří `node check-return-stage.cjs`. Při běžícím serveru `node check-returns.cjs` prověří i chování v prohlížeči a export. Význam metrik najdeš v [pravidlech měření](pilot/README.md).

## Hosting

Vystav `index.html`, `dilna.html`, `workshop.js` a adresáře `games/`, `demo/`. Dockerfile používá neprivilegovaný nginx na portu 8080.

## Původní Létající dílna

[Samostatný prototyp](http://127.0.0.1:8197/dilna.html) má šest výzev, vlastní deník a volný let. Nesdílí měření s rozcestníkem. Staré odkazy `?pilot=A` a `?pilot=B` stále vedou na samostatné úlohy bez ukládání.

Vyber až tři díly, spusť let a sleduj tečkovanou stopu. Ve čtvrté výzvě musí Mimo nést kámen. V nabídce ? lze kdykoli přepnout do volného letu. Deník obnoví vybavení klepnutím na pokus.

## Ověření

Spusť `node check.cjs` s Node 20+. Test prověří všech 42 výběrů v každé výzvě, první neúspěch a průchod až do volného letu pomocí náhradního DOM. Kontroluje i přetažení dílů, obnovení volného letu a načtení staršího deníku. Nenahrazuje test na dotykovém zařízení.

## 3D ukázka

V kořeni projektu spusť `python3 -m http.server 8197 --bind 127.0.0.1` a otevři [Nebeskou dílnu](http://127.0.0.1:8197/demo/). Vyžaduje WebGL 2 a HTTP kvůli modulům. Kamera se dá přepnout i během letu. Vybavení měníš klepnutím. Let zůstává v jedné rovině, vyhodnocení zásahu a všech šest výzev sdílí obě verze v `workshop.js`. Deník a volný režim jsou zatím pouze v původní dílně. Three.js 0.169.0 je přibalený s licencí v `demo/vendor/`.

Volitelný test `node check-3d.cjs` potřebuje běžící server, Playwright a jeho Chromium. Pro systémový Chrome nastav `CHROME_CHANNEL=chrome`. Jako argument můžeš předat jinou URL ukázky. Test přepíná kameru, ověří neúspěšný pokus, všech šest úspěchů a návrat do původní hry.

[Zlatý průsmyk](http://127.0.0.1:8197/demo/svit/) je samostatná malovaná scéna s nastavitelnou silou odrazu. Má vlastní krátký let a nemění deník.

## Mimo na rampě

[Prohlídka 360°](http://127.0.0.1:8197/demo/rampa.html) používá stejné modely jako 3D dílna. Kameru otočíš tahem a přiblížíš kolečkem, dvěma prsty nebo tlačítky. Tlačítko Křídla přepíná jejich rozevření. Obloha a vzdálené ostrovy v prohlídce tvoří panoramatické pozadí. Postava, výstroj a rampa mají vlastní geometrii.

## Mobil, tablet a k3s

V deseti hrách se rozložení přizpůsobuje viditelné ploše prohlížeče včetně změny orientace. Tlačítko se čtyřmi rohy zapíná a vypíná celou obrazovku. Pokud ji prohlížeč pro web nepovolí, lze na podporovaných zařízeních použít přidání na plochu a spuštění z ikony. Herní prvky jsou chráněné před náhodným označením textu. Rodičovské přehledy lze kopírovat.

Test `node check-screen.cjs` používá stejný Playwright a místní server jako `check-games.cjs`. Kontroluje přepnutí celé obrazovky a rozměry her v mobilní emulaci. Pro nasazení viz [návod a manifesty pro k3s](deploy/README.md).

Test `node check-story-state.mjs` prověří čistý reducer stavu majáku (obě trasy, změnu volby, dvojí odeslání, staré ID, zrušení a asistované dokončení) bez DOM. Test `node check-story-store.mjs` prověří ukládání domova po sériích: obnovu, novou sérii, druhou kartu, úplný výmaz, výpadek úložiště, poškozený záznam a novější verzi.

`node check-identity.mjs` a `node check-world-transfer.mjs` ověří smlouvu testovacího API: oddělení rodin, párování, výslovný import série, offline zápisy ze dvou zařízení, opakovaný přenos, konflikt, výmaz a nedostupné úložiště. Při běžícím serveru `node check-world-transfer.cjs` projde stejnou cestu ve dvou oddělených prohlížečích. Hra zatím na žádný server nic neposílá.

`node check-skills.mjs` simuluje model šesti dovedností (stejná historie u různých věků, nerovnoměrný profil, přestřelení, dvojí doručení, náhodné pokusy, pomoc a jiný kontext) bez DOM.

`node check-adapt.mjs` ověří mapování oblastí na úlohy a výběr obtížnosti v misích bez DOM, `node check-adapt.cjs` (Playwright, běžící server) lehčí i těžší stupeň obou cest majáku. Viz [obtížnost uvnitř misí](docs/LEARNING_MODEL.md#obtížnost-uvnitř-misí).

`node check-voice.mjs` ověří manifest Pipových nahrávek a přehrávač bez prohlížeče, s `--uplne` vyžaduje nahrávku každé repliky. `node check-voice.cjs` (Playwright, běžící server) projde obě trasy s podvrženými tichými soubory: titulky, přeskočení, chybějící klip, offline a zákaz přehrávání. Znění nahrávek je potřeba poslechnout. Postup přípravy je v [architektuře](docs/ARCHITECTURE.md#pipův-hlas).

Adaptér lens-1 Létající dílny ověří `node check-flight-story.mjs` (logika bez DOM) a `node check-flight-story.cjs` (Playwright, 3D i bez WebGL 2, vlastní server). Viz [rozhraní aktivit](docs/ACTIVITY_SDK.md).
