# Každý den něco přibyde. Jak udržet jednu Orii

[Plán Orie](README.md) · návrh výroby a provozu pro #74 a #75. Příklady formátů níže zatím žádný klient nenačítá.

## Tři hodiny, které jdou nezávisle

**Den týmu.** Každý pracovní den má vzniknout alespoň jedna konkrétní změna předveditelná ve známém místě. Třeba užitečná reakce kraba, nové použití zrcadla, odbočka nebo lepší vysvětlení důsledku. Velký mechanismus se po dobu výroby zkouší odděleně. Pro souvislé přidávání obsahu držet zásobu alespoň sedmi schválených malých příhod ve dvou až třech regionech. Pod tři dát přednost doplnění zásoby. Nekvalitní změna může počkat.

**Den vydání.** Ke každému datu lze připravit jednu další ověřenou příhodu i předem v rámci společného balíčku na týden. V budoucnu ji může server zařadit do nabídky od daného dne. Datum znamená nejdřívější dostupnost. Nic nepropadá. Offline používat poslední úplnou schválenou sadu a lokální návaznosti. Změna času zařízení nesmí rozdávat odměny. Postup publikování podléhá schválení vlastníka.

**Den dítěte.** Jedním herním krokem může být dokončení převozu, výměna nástroje či návrat s předmětem podle pravidel příhody. Posun kamery, načtení, neúspěšný pokus ani půlnoc práci Tika neposouvají. Po deseti dnech čeká dítě jeho rozdělaná věc a nejvýše dvě zajímavosti odpovídající jeho světu. Žádné desetidenní dohánění. Dítě, které hraje déle dnes, může dál objevovat stávající síť, tvořit a zkoušet obměny.

## Jak vypadá týden na jediném molu

Příklad po dokončení základní hry. Každý řádek lze vydat samostatně při splnění uvedené podmínky. Pokud hráč přišel později, platí příčiny v jeho světě. Nejdřív se dozví o přívozu v okamžiku, kdy má kam plout.

| Novinka | Kdy ji lze potkat | Co může dítě udělat a co zbude |
|---|---|---|
| Po · Klepova zkratka | Průchozí kameny | Dát Klepovi několik mušlí. Nanosí je po hráčově cestě a vznikne malý xylofon. |
| Út · Cívčin zbytek látky | Loď skutečně zakotvila | Podle větru vybrat, kde bude stín pro kraby. Ti se přesunou pod novou střechu. |
| St · Zvonkový přívoz | Dva propojené břehy | Složit motiv pro přivolání. Kdo nemá mušle, použije lodní zvon. |
| Čt · Vysoká bedna | Pluje přívoz pod nízkou lávkou | Zvednout lávku, rozdělit zásilku nebo nechat přívoz jen cestujícím. |
| Pá · Klepova kapela | Přístupný xylofon nebo zvon | Krabi napodobí hráčův motiv a poslední tón změní. Lze odpovědět i ukázat vlastní rytmus. |
| So · Pírko veze obraz | Průjezdná vysoká trasa nebo dvě malé bedny | Převézt obraz nastojato nebo rozložený a znovu jej sestavit. Zůstane viset v konkrétním domě. |
| Ne · Večerní plavba | Přivolávací motiv a aspoň jeden cestující | Vybrat trasu průvodu přes skutečné hráčovy stavby. Kdykoli jej znovu uspořádat nebo přeskočit. |

Hráč, který našel jen jeskyni, může místo látky potkat Lumi s průsvitkou a použít ji pro divadlo stínů. Kdo si přeje vozit jen cestující, zachová svůj přívoz. Obraz může později přinést sám po horní pěšině. Vydání zavádí možnost něco udělat. Teprve čin hráče mění dějiny přístavu.

## Jak vyrobit situaci, kterou svět snese

**Tři velikosti změn.** Většinu dnů využít existující nástroj s novou příčinou a výsledkem. Jednou za několik příhod propojit dva systémy, třeba dopravu a hudbu. Větší kapitola přidá pravidlo nebo novou vrstvu světa až po ověření na jednom místě. Orientační mix deseti přírůstků tvoří čtyři důsledky dřívější volby, dvě situace pro známý princip v jiném prostředí, dvě volné hračky, jedno propojení a jedna zásadní stopa. Jsou to vodítka pro redakci, žádné kvóty hráče.

**Rozhraní autorů.** Programátor připraví opakovatelnou činnost s ověřitelným začátkem a koncem. Autor příběhu skládá dostupné podmínky a důsledky z povoleného seznamu. Grafik dodá obrázky s kotvami, měřítkem, obrysy a klidovým stavem. Zvukař či hlasový agent naváže repliku na postavu, přepis a gesto. Autor dovedností k vybraným variantám doplní pozorování. Jedna příhoda může zůstat čistou hrou.

### Vzor karty obsahu pro vysokou bednu

```json
{
  "id": "home.ferry.tall-crate",
  "revision": 1,
  "requires": ["ferry.active", "bridge.low", "tik.available"],
  "excludes": ["ferry.passengersOnly", "crate.delivered"],
  "place": "home.bridge.west",
  "actor": "tik",
  "cue": "tik.crate.taps-bridge",
  "activity": "cargo.clearance.v1",
  "choices": [
    {"id":"raise", "needs":["winch.free"], "effects":["bridge.raise", "crate.deliver"]},
    {"id":"split", "needs":[], "effects":["tik.packSmall", "crate.deliver"]},
    {"id":"passengers", "needs":[], "effects":["ferry.reserveForPeople", "crate.returnToShop"]}
  ],
  "help": "tik.showSmallerBoxes",
  "returnTo": "home.dock",
  "memory": "home.ferry.firstDecision",
  "observation": null
}
```

Tohle je autorská ukázka, neplatí jako změna [smlouvy aktivit](../ACTIVITY_SDK.md). Stavové podmínky musí znát herní modul. Texty ani obrázky nemohou provádět kód. U každé volby zajistit dostupné rekvizity, odchod, krátkou vratnou ukázku a lokalizace. Obsazený vrátek zůstává u zahradnice. Tik ukáže menší bedny. Po přestavbě lávky mezitím v jiné kartě znovu ověřit stav před potvrzením. Když už se bedna vejde, nechat ji projet a nepokládat před dítě umělou překážku. Rezervaci pro cestující lze zrušit, původní vzpomínku tím nepřepsat. Nedokončenou zásilku lze dovézt i pěšky.

### Kdy přidat událost

1. Obnovit přijatý záměr a vykreslit už existující výsledek. Nepřepočítávat rozehranou situaci náhodně.
2. Vybrat kandidáty podle místa, vztahů a skutečných předpokladů. Vyřadit stejnou nedávnou příčinu, kolize obsazených postav a nástrojů, nesplnitelné varianty a příběhové prozrazení.
3. Pro každý nabídnutý cíl projít cesty tam i zpět. Zaručit alespoň jednu dostupnou cestu k řešení s pomocí. Samostatně zkontrolovat, že dvě současné nabídky nezablokují stejný jediný předmět. Vždy umožnit vrácení zapůjčeného nástroje.
4. Zvýhodnit viditelný následek čerstvé volby a dosud nevyužité místo. U rovnocenných příležitostí použít [priority](POKROK.md). Uložit vybranou variantu, aby ji otevření mapy nevyměnilo. Vynechat další nabídku, pokud by zastínila rozehraný cíl.
5. Jakmile hráč rozhodne, ověřit revizi i dostupnost a trvale spojit následek s jedinečným ID dané akce. Animaci přehrát nad novým stavem. Při opravě hráčem přidat novou událost a zachovat historii objevu. Výtvor lze měnit bez opakovaného získávání daru.

## Rozšiřování bez ničení starých světů

| Co roste | Pravidlo kompatibility | Zkouška před přijetím |
|---|---|---|
| Terén | Ukotvit doma stavby k trvalému místu a místní poloze. Přidávat odbočky, výšková patra a pásy. Pro nový díl obvodu rezervovat v mlze prázdný oblouk. | Vložení zátoky nesmí posunout hráčovu loď na souš ani odpojit staré kotviště. |
| Obyvatelé | Jedna postava má jednu polohu, činnost a dostupnost. Obraz v mapě čte týž stav. | Tik nemůže zároveň táhnout koš a obsluhovat jinou práci. Při vytížení použít ruční kliku a zarážku. |
| Příběh | Trvalý objev, aktuální poloha, vratná volba, rozehraný úkol a první vzpomínka mají různé významy. | Již zachráněný Pip nesmí znovu volat o první záchranu. Rozdělanou starou trasu nejdřív dokončit původními pravidly. |
| Obsah | Stálý identifikátor, zvlášť verze balíčku, pravidla hry, pozorování a formátu uložení. Oprava zvuku nemění důkaz. | Při změně pravidel uprostřed plavby dokončit rozjetou verzi. V případě nutné opravy nabídnout bezpečný návrat i s nákladem. |
| Profil | Stav světa a pozorování spojit ID události, selhání analytiky nesmí blokovat hru. Synchronizace ověřuje revizi. | Dvojí doručení, odpojené zařízení, výmaz, smyčka připojení, odmítnutí staré fronty po výmazu. |

**Vydání a návrat.** Připravit manifest se seznamem verzí, závislostí, jazyků a kontrolních součtů. Stáhnout pozadí, obrázky, hlasy a pravidla bokem. Přepnout až po ověření celé sady na bezpečném místě. Ponechat dostupnou předchozí sadu i závislosti rozehraných příhod. Před převodem vytvořit místní pracovní kopii, ověřit odkazy, průchodnost a jedinečnost odměn a teprve poté přepnout. Znovuprovedení převodu musí dát týž výsledek. Při nedostatku místa ponechat funkční starší verzi a ukázat stav uložení.

Při chybě zastavit nové nabídky postižené příhody. Znovu nasadit poslední kompatibilní sadu jen tehdy, pokud umí číst i uchovat už vzniklé změny. Jinak ponechat nová data chráněná a dodat dopřednou opravu. Původní záloha nesmí potichu přepsat mezitím odehraný svět. Při neznámé verzi odmítnout zápis. Při selhání úložiště zřetelně přiznat režim jen pro tuto relaci. Dvě záložky potřebují jednoho zapisujícího vlastníka a kontrolu revize při zápisu. U síťové synchronizace zachovat obě konfliktní varianty podle [datového návrhu](../DATA_MODEL.md). Ověření obnovy patří do #21.

## Jeden vývojový den v GitHubu

| Fáze | Vlastník a výstup | Kdy pokračovat |
|---|---|---|
| Ráno | Koordinátor zkontroluje main, otevřená PR, chyby po návratu a zásobu hotových situací. Vybere jednu věc, kterou večer ukáže na známém místě. | V issue je jednoduchá věta hráče, výchozí stav, dotčené moduly, blokující čísla a ověřitelný následek. |
| Návrh | Autor světa načrtne stav před a po. Autor dovedností dodá jeden projev nebo výslovně žádný. | Existují i cesta s pomocí, odchod, druhé použití a případ „už vyřešeno dřív“. |
| Výroba | Oddělené větve pro mechanismus, scénu, obsah a zkoušky podle velikosti. Každá issue má jediného vlastníka. | Smlouva je potvrzená, každá větev běží samostatně nad syntetickým stavem. |
| Spojení | Jediný integrátor vlastní vstup do světa a sdílený registr. V dočasné pracovní kopii zkusí souběžné verze proti přesným SHA. | Projde celá cesta včetně dříve sloučených scén a souběžně změněných modulů. |
| Kontrola | Jiný agent nebo člověk zopakuje hraniční případ, uvede vlastní výsledek, zařízení a omezení. | K dispozici je důkaz před změnou a po ní, výsledek testů a způsob návratu. |
| Večer | Autor ukáže krátký průchod od známého místa přes novinku až po opětovné otevření. Koordinátor aktualizuje issue a stav kandidáta na vydání. | Přijmout, vrátit s reprodukcí nebo odložit. Nedokončené věci zůstanou mimo veřejnou nabídku. |

Dražší kreativní model vyhradit pro nové herní principy, návaznost velkých kapitol a sporné konflikty návrhu. Rutinní varianty, testovací data, ověřené adaptéry a lokalizaci mohou zpracovat levnější agenti. Výchozí předání se řídí [AGENTS.md](../../AGENTS.md). Sdílený soubor jako `games/home/home.js` mění v jedné vlně jediný člověk či agent. Další dodávají izolované moduly a testy. Do závislého PR uvést SHA základní větve a po její změně zopakovat společné kontroly.

### Příklad zadání do existující šablony issue

**Název** · Klep po návratu nosí mušle přes postavenou cestu.

**Důvod** · Dítě pozná, že jeho řešení někdo potřebuje i po skončení příhody.

**Vstupy a hranice** · Dva uložené stavy, cesta chybí nebo je průchozí. Vlastníkem je autor chování Klepa. Nemění odměny, úložiště ani úvodní dialog. Závisí na schválené cestě a bezpečném obnovení. V živé issue doplnit skutečná čísla závislostí.

**Hotovo** · Bez cesty krab počká. S cestou přejde, položí mušli, vrátí se a nechá dítěti volný průchod. Při zmenšeném pohybu dvě klidové polohy a nová mušle. Po pěti otevřeních jedna mušle, bez duplicit zvuku a bez překrytí ovládání. Při vypnutí změny zůstává cesta funkční. Přiložit snímky obou stavů a automatický test návratu. Žádná nová pozorování dítěte.

## Prvních třicet vývojových dnů

Pracovní pořadí ověření, žádný příslib termínů. Jeden řádek může zabrat několik dnů. Rozpracované větve nejdřív porovnat s aktuálním stavem. Skutečné úkoly a jejich pořadí spravují GitHub Issues. Před rozpisem další vlny předvést předchozí celek.

| Den | Večerní ukázka | Co nesmí selhat |
|---|---|---|
| 01 | Stejný přístav ve třech stavech, před záchranou, po ní a při návratu | Použít syntetické stavy, původní profil zůstane beze změny |
| 02 | Mimo přejde šev mezi dvěma částmi břehu | Držení, klepnutí, klávesnice, návrat doleva |
| 03 | Kamera obsáhne sedm šířek výřezu | Stejné proporce na telefonu i širokém monitoru |
| 04 | Probuzení a hlas v mlze z #72 přímo v pohyblivém pobřeží | Srozumitelné i potichu, bez opakování staré záchrany |
| 05 | Loď, velryba a Pip reagují na světlo | Shoda siluet, žádný překryv mušle, uší ani titulků |
| 06 | Klep odvede Mima od mapy | Dítě dojde k první tůni bez pokynu dospělého |
| 07 | První kamenná zatáčka a přechod | Dítě i krábě použijí tentýž kámen |
| 08 | Druhá zatáčka obráceně | Rada až na žádost, hratelná i bez tahu prstem |
| 09 | Přerušit a vrátit se k rozdělané zatáčce | Poloha, rozpracování, žádná zdvojená událost |
| 10 | Rodina krabů používá hotovou cestu | Po znovuotevření beze změny počtu odměn |
| 11 | Mušle jako svobodný hudební nástroj | Lze přeskočit, rytmus čitelný očima |
| 12 | Pramen a otočné koleno s viditelnou vodou | Všechny čtyři orientace, žádná falešná předpověď |
| 13 | Výstup po liáně | Zůstane po přesměrování vody i po uložení |
| 14 | Druhá cesta košem | Lze ji udělat první, žádná povinná zahrada |
| 15 | Jediné zrcadlo, náhled obou cílů | Přesměrování během práce i po ní |
| 16 | Otisk z jeskyně | Rozpracovaný otisk přežije odchod |
| 17 | Přistání obchodnice | Nezduplikuje se plátno ani při dvou kartách |
| 18 | Sjezd po laně k síti | Cesta funguje oběma směry i s pomocí |
| 19 | Oddálení na zátoku a glóbus | Stav aktérů a světla je shodný ve třech měřítkách |
| 20 | Přechod přes nulu obvodu, návrat na molo | Žádný skok, druhý Mimo ani druhá odměna |
| 21 | Dvě návštěvy bez vysvětlování | Zapsat konkrétní zaváhání, upravit nejhorší místo před pokračováním |
| 22 | První nová vedlejší příhoda zavedená pouze daty | Neexistující kotva a chybějící překlad zastaví přípravu balíčku |
| 23 | Otevření včerejšího světa po doplnění příhody | Staré záměry mají přednost, nová hra nečeká na kalendář |
| 24 | Suché korýtko a dobrovolný pokus | Odlišit zkoušení, rozhodnutí, pomoc a opakování |
| 25 | Stejný princip na jiném zařízení v lázních | Nové prostředí bez přidání druhého pravidla |
| 26 | Plovák se dvěma záhony a Pipem | Obě role, oba způsoby pomoci a stejný květ |
| 27 | Syntetická rodičovská karta ze dvou prostředí | Doložený počet, omezení závěru a viditelná chybějící data |
| 28 | Dvě odlišné preference nad stejným světem | Jiná nabídka, identický výsledek hodnocení a zachování ruční volby |
| 29 | Nedokončené stažení, offline návrat a starý formát | Zůstane úplná hratelná sada, výmaz se neobnoví |
| 30 | Druhý autor přidá použití téže lávky bez úprav jádra | Nezávislé přehrání cizího uloženého syntetického světa, krátký záznam změny a návratu |

**Po prvním měsíci** držet souběžně tři rozdílné horizonty. Dnes doplnit reakci v obydlené oblasti, tento týden propojit dvě existující činnosti a pro další kapitolu ověřit jeden nový princip na zkušebním úseku. Jednou týdně vyřadit kandidáty, které jen přebarvují nedávný problém. Jednou měsíčně začít čerstvý svět i obnovit nejstarší podporovaný, nejvíc přestavěný a dlouho neotevřený. Pokud nové příhody vytlačují původní záměr dítěte, zmenšit počet nabídek.

## Co ověřovat průběžně

- **Při každém PR** zkontrolovat odkazy a ID, dosažitelnost cílů i cesty zpět, české repliky, anglické titulky, dostupnost zvuků, kompatibilitu starých stavů, opakování událostí a jednoznačnost odměn. Spustit odpovídající [stávající kontroly](../../README.md).
- **Před spojením modulů** projít obě pořadí cest, nabídnutou i zvolenou obtížnost, hlas zapnutý i vypnutý, odchod v přechodu, pomoc, opakovaný dotyk, klávesnici, úzký i široký výřez, velké titulky, omezený pohyb a běh bez WebGL 2. Kontrolovat dotykové oblasti i skutečně viditelné obrysy. Zkouška v simulátoru se vykazuje zvlášť od telefonu a tabletu.
- **V noci v budoucí automatizaci** projít malé stavové grafy úplně, dlouhé světy výběrem reprodukovatelných kombinací. Uložit semínko a nejkratší nalezený sled akcí vedoucí k chybě. Hledat nedosažitelný návrat, vyčerpanou pomoc, dvojí obsazení postavy, duplicitní odměnu, ztracené dílo a stále tutéž nabídku. Přidat syntetického hráče, který stále odchází, volí opačné pořadí, žádá pomoc, přeskakuje nebo hraje bez připojení.
- **Před vydáním** nezávisle přehrát změnu na zařízení, doložit omezení a zkusit bezpečný návrat. Blokující jsou ztráta dat, nevratné uváznutí, odhalení cizího profilu a nečitelná povinná akce. Zajímavost hodnotit podle toho, jaký vlastní cíl hráč po návratu sledoval, co si sám upravil a zda uměl spokojeně skončit.
