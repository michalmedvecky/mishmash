# MishMash · Jak poznáme, že dítě něco objevilo?

Pracovní návrh pro děti 9–10 let. První dítě bavila stavba mostu a chtělo více úrovní. Začínáme otázkou, zda dítě po vlastním pokusu dokáže odhadnout, co způsobí jedna změna, a zda ho láká zkoušet dál i po úspěchu.

Scénář pilotu první kapitoly Tři záblesky: [KAPITOLA-1.md](KAPITOLA-1.md).

## Od prvního dotyku k vlastnímu pokusu

Pořadí pomáhá navrhovat hry. Dítě může některé kroky přeskočit. Přijímáme slova, gesta i názornou ukázku.

| Krok | Co dítě dokáže | Podle čeho to poznáme |
|---|---|---|
| 0. Ovládání | Spustit pokus a vrátit změnu | Samo nasadí a sundá díl. Potíže s dotykem zapisujeme samostatně. |
| 1. Všimnout si rozdílu | Rozlišit dva výsledky | Ukáže, který let byl vyšší nebo delší. |
| 2. Spojit příčinu s následkem | Zopakovat účinek | Znovu použije díl pro konkrétní účinek a umí ho ukázat. |
| 3. Předvídat | Odhadnout výsledek před akcí | Před startem ukáže směr změny. I chybný odhad je předpověď. |
| 4. Ověřit nápad | Ponechat stejné podmínky a změnit jednu věc | Ke stejné sestavě záměrně přidá nebo odebere jeden díl při stejném cíli. |
| 5. Vyhodnotit | Porovnat odhad s výsledkem a upravit postup | „Čekal jsem výš, ale letěl jen dál. Zkusím změnit sklon.“ |
| 6. Plánovat | Složit více kroků a pracovat s omezením | Nechá si místo na náklad a podle toho zvolí pohon. |
| 7. Přenést zkušenost | Použít princip v jiné situaci | Při změně cíle upraví sestavu a ukáže proč. Později totéž zkusí v jiné hře. |
| 8. Vytvořit vlastní výzvu | Zvolit cíl a poznat, kdy se povedl | „Dostanu se tam i bez motoru?“ Dítě vymyslí způsob ověření. |

## Deset hratelných prototypů

Každá verze má jednu hlavní otázku. Všechny hry jsou v [rozcestníku](http://127.0.0.1:8197/). Poslední sloupec obsahuje náměty pro další verze.

| Hra | Jedna hlavní mechanika | Co sledujeme | Jak odlišit náhodu |
|---|---|---|---|
| 1. Létající dílna | Nastav sklon a motor pro průlet kruhy | Záměrná změna a porovnání | Změň protivítr a porovnej dráhy. |
| 2. Ozvěna | Zopakuj dva až čtyři tóny ve správném pořadí | Rozpoznání rozdílu | Obrať pořadí tónů. Pokud dítě neslyší rozdíl, použij vizuální variantu. |
| 3. Kuličková dráha | Kombinuj výšku a povrch dráhy | Předpověď dojezdu | Před puštěním nech dítě ukázat místo zastavení na nové dráze. |
| 4. Míchačka barev | Dodrž počet kapek a najdi poměr | Zopakování účinku | Namíchej podobný odstín z jiného základu. |
| 5. Most pro brouka | Rozlož váhu beden do tří úseků | Ověření jedné změny | Stejný náklad a jiná poloha slabého místa. |
| 6. Zahrada kanálů | Rozděl vodu ze dvou nádrží mezi tři záhony | Oprava omylu | Přesuň suchý záhon a nech dítě upravit trasu. |
| 7. Pošťák | Naprogramuj cestu přes jeden až tři klíče s omezením kroků | Plánování a hledání chyby | Změň jedinou překážku a pozoruj opravu plánu. |
| 8. Vor | Vyvaž hmotnost krát vzdálenost od středu | Rovnováha při omezení | Stejná hmotnost, jiný tvar paluby. |
| 9. Větrný vozík | Vyber plachtu, kola a zátěž podle větru | Přenos postupu z dílny | Bez rady sleduj, zda dítě izoluje jeden vliv i na zemi. |
| 10. Ostrov vynálezců | Sestav stroj pro vybranou cestu v rámci rozpočtu | Vlastní otázka a kritérium úspěchu | Ověř změnu konstrukce při volbě jiného cíle. |

## Nejdřív vlastní zkouška

Začni u [rozcestníku](http://127.0.0.1:8197/). Projdi patnáct úloh v každé z deseti her. Aspoň jednou udělej úmyslnou chybu, změň jeden vstup a zkus to znovu. Potom zkus uspět jinak. Další úloha se otevře po splnění všech předchozích úloh ve stejné hře a sérii. Ke splněným úlohám se lze vracet. Žádné hodnocení není třeba zapisovat.

[Pro rodiče](http://127.0.0.1:8197/#stats) ukáže výsledky automaticky. Tlačítko **Začít novou sérii** oddělí další hraní. Vlastní zkoušky ponech v samostatných sériích. Před případným pozdějším testem s dětmi začni čistou sérii a ověř, že se na zařízení data ukládají.

### Co dokládá hra

- Tato sada výzev používá v záznamech `edition: 2`. Při prvním otevření po aktualizaci se aktivní série obsahující staré hry uzavře a začne nová. Staré pokusy zůstávají dostupné. Pro srovnání vybírej série ze stejné verze.
- První rozbalení nápovědy v otevřené úloze vytváří událost `hint`. Následující pokusy v této úloze mají `hinted: true`, i po skrytí rady. Otevření ještě nedokazuje využití rady.

- Každé otevření hry a změna úlohy má záznam. Obnovení stránky se počítá jako otevření. Série se při obnovení zachová.
- Po dokončení pokusu uložíme nastavení, posloupnost úprav od předchozího pokusu (sousední změny stejného ovladače sloučíme), výsledek simulace a úspěch. Předčasně ukončený let se nepočítá jako neúspěch.
- Ve stejné otevřené úloze sledujeme počet změněných vstupů a další pokus po úspěchu. Číslo úlohy i přechod do jiné hry ukončí srovnávanou řadu. U Pošťáka je celá trasa jedním vstupem, u Ostrova je volba cíle také vstup. Změnu cíle lze odlišit v exportu.
- Dobrovolný tip platí pro aktuální nastavení. Po změně ovladače se zruší. Správný tip může být i očekávaný neúspěch. Pokusy bez tipu do jmenovatele správnosti nevstupují.
- Pro každou sérii a úlohu zvlášť zobrazujeme pořadí prvního úspěchu a počet různých úspěšných nastavení. Srovnávej stejné úlohy, samotná rychlost ani počet pokusů nejsou známka dovednosti.

### Jak rozhodovat o dalších úpravách

Hledáme opakované pokusy s jednou změnou, další řešení po zásahu a návrat ke hře. To jsou pozorovatelné projevy. Pohnutky, předchozí zkušenost nebo zásah dospělého z nich určit nelze. Nevyvozuj z rozdílu mezi neznámými hráči učení jednoho dítěte. Pro další iteraci vyber vždy jednu změnu mechaniky a srovnej ji na stejných úlohách v nové sérii.

Data zůstávají v prohlížeči. Úplný export JSON má verzi 1 a obsahuje všechny série na daném zařízení. Do Gitu patří jen shrnutí poznatků, bez záznamů jednotlivých hráčů.

### Pro rodiče a doporučení pro další hraní

Každá hra má patnáct úrovní. Původní postup zůstává zachovaný. Počítáme různé vyzkoušené úrovně v jedné sérii, včetně dosud nevyřešených. První výhru hodnotíme i přes návraty do rozehrané úlohy. Započteme každé otevření nápovědy před ní. Pokusy po úspěchu jsou v přehledu vedené zvlášť.

Od tří vyzkoušených úrovní označíme řešení jako rychlé, pokud se alespoň dvě třetiny vyzkoušených úrovní povedly nejvýše na druhý pokus bez otevření rady. Pak zkoumáme stejný podíl bez omezení počtu pokusů. Jinak uvedeme převahu řešení po nápovědě, pokud se týká více než poloviny vyřešených úloh. Ve zbývajících případech uvádíme hledání postupu. Jsou to pracovní hranice pro prototyp bez ověření na dětech.

Samostatný soubor `mishmash-dovednosti.json` má schéma `mishmash.skills.v2`. Zahrnuje pouze vybranou sérii vydání 2. Obsahuje zadání v češtině, popisy dovedností, výsledky po úrovních, první úspěch, otevření nápovědy, dobrovolné předpovědi, změny jednoho vstupu, další pokusy a počty různých řešení. Neobsahuje identifikaci série ani surové události. Před předáním externí službě obsah zkontroluj.

### Most pro brouka

Úlohy 7–9 vyhrazují volný prostor pro loď, 10–12 přidávají přesun jedné modré bedny. V úlohách 13 a 14 se samostatně zkoušejí dvě zátěže na téže stavbě. Finále v 15 spojuje všechna tři pravidla. Výsledek obou zkoušek tvoří jediný pokus. Prohození barev dvou podpěr na stejných místech se při počítání různých řešení ignoruje.

### Zájem o hraní

V přehledu i v exportu pro AI používáme pro každou hru a sérii zvlášť jen události s `study: 1`. Návštěva znamená otevření úlohy. Nové načtení stránky vytvoří lokální náhodný identifikátor relace, každá návštěva má vlastní pořadí. AI dostane jen souhrny bez těchto identifikátorů. Historická data před zavedením měření nadále dokládají postup.

- Návraty sledují, po kolika dalších výběrech už hrané hry na rozcestníku došlo k pokusu. Obnovení stránky se za výběr nepovažuje.
- Pokračování sleduje, po kolika nově vyřešených úlohách kromě poslední následuje rovnou pokus v další dosud nesplněné úloze ve stejné relaci.
- Odchod po chybě počítáme na návštěvu s alespoň jedním neúspěchem. Výslovný přechod jinam po posledním neúspěchu se započítá. Zavření okna nebo obnovení bez známého výsledku dalšího hraní se vykazuje zvlášť jako neznámý konec.
- Čas do prvního pokusu měříme od otevření po stisk spouště u prvního dokončeného pokusu. Skrytí stránky čas pozastaví. Medián může zahrnovat i jiné přestávky.
- Po neúspěchu zjišťujeme, v kolika bezprostředně navazujících pokusech ve stejné úloze se změnilo nastavení.
- Opakování sleduje, v kolika návštěvách již vyřešené úlohy proběhl další pokus.

Pomlčka značí chybějící příležitost. Žádný z těchto údajů neurčuje motivaci ani frustraci dítěte. V samotné hře se ukazatele nezobrazují.

## Nová pravidla

V patnácté úloze se pravidla z předchozích částí propojí. V exportu pro AI najdeš u každé úlohy v poli `mechanic` její téma. Při hodnocení porovnej první pokus s dalšími úlohami se stejným pravidlem.

| Hra | 7–9 | 10–12 | 13–14 |
| --- | --- | --- | --- |
| Létající dílna | Klapky ve stoupavém proudu | Shození zásilky | Dva různé větry |
| Ozvěna | Posun celé melodie | Volba prvního tónu | Délka tónů |
| Kuličková dráha | Odrazový můstek | Brzdná rohož | Odraz od stěny |
| Míchačka barev | Zesvětlení bílou | Fialová dvojdávka a omezené zásoby | Dvě nádobky |
| Most pro brouka | Průplav pro loď | Přesun bedny | Dva náklady |
| Zahrada kanálů | Přesměrování vody | Odměřování vody | Dvě várky |
| Pošťák | Tlačítko a závora | Teleport | Jednosměrky |
| Vor | Vodní závaží | Přesun košíku | Mělčina |
| Větrný vozík | Poryv větru | Kopec | Křehký náklad |
| Ostrov vynálezců | Dva úseky | Výměna pohonu | Zásilka |
