# Oria · Mimo roste se mnou

Společný návrh [#74](https://github.com/michalmedvecky/mishmash/issues/74) a [#75](https://github.com/michalmedvecky/mishmash/issues/75) k ověření. Dokumentace popisuje zamýšlenou hru. Nemění současné vydání ani pořadí milníků v [plánu projektu](../../ROADMAP.md).

**Ráno se Mimo probudí pod lanem, na které nedosáhne. Večer po něm sjede domů.** Ze stejného místa teď vede cesta k přátelům nad zátokou. Postavil ji hráč. Za měsíc tudy vozí poštu vydra. Jednou se Mimo podívá dolů z mraků a pozná svoje molo podle křivé stříšky, kterou postavil krabům.

## Kudy začít číst

| Otázka | Návrh |
|---|---|
| Co přesně dítě uvidí a udělá od prvního dotyku? | [První cesta v sedmi šířkách obrazovky](PRVNI_CESTA.md) |
| Kdo kde žije a co se bude dít po roce hraní? | [Svět, osm krajů, obyvatelé a příběh](SVET.md) |
| Co všechno se dá ve světě hrát? | [Deset původních her a čtyřicet nových námětů ve dvaceti oblastech](HRY.md) |
| Jak poznáme, že dítě něco umí použít i jinde? | [Podrobné mechanismy, obtížnost a pohled rodiny](POKROK.md) |
| Jak každý den rozšířit i již rozehraný svět? | [Výroba, život příhody, týden na molu a plán prvních třiceti dnů](KAZDY_DEN.md) |

## Jedna hra ze dvou proudů

Svět předává hráči skutečný problém a pamatuje si výsledek. Druhý proud hledá několik způsobů, jak problém vyřešit, a sleduje, co dítě předvedlo. Dovednost se projeví v činnosti. Kdo už rozumí protizávaží, může vyjet nahoru hned. Kdo si raději pohraje s vodou, vypěstuje liánu. Oba se dostanou na stejnou římsu, ale krajina pod nimi bude jiná.

```mermaid
flowchart TD
    A["Molo pod lanem"] --> B["Pip ukáže hvězdu"]
    B --> C["Následuji Klepa"]
    B --> D["Zkouším Tikův koš"]
    C --> E["Spojím světelné kameny"]
    E --> F["Vypěstuji liánu"]
    F --> G["Zrcadlo na římse"]
    D --> G
    G --> H["Posvítím na malbu"]
    G --> I["Ukážu lodi cestu"]
    H --> J["Domů s otiskem"]
    I --> K["Domů s plátnem"]
    J --> L["Po laně na stejné molo"]
    K --> L
    L --> M["Zkusím druhou možnost"]
    M --> G
    L --> N["Připravím vlastní výpravu"]
```

První zkouška končí na proměněném molu. Výprava je navazující obsah. Nikde se na hráče nečeká s podmínkou splnit obě alternativy pro odchod.

## Šest návratů k jednomu nápadu

| Návštěva | Co chce dítě | Kdo mu odpoví | Co si do příště odnese |
|---|---|---|---|
| 1 | „Chci, aby se malý krab dostal k velkému.“ | Klep poklepe na otočný kámen. | Poprvé po něm může přejít i Mimo. |
| 2 | „Co je tam nahoře?“ | Rosa sleduje vodu, která teče vedle semene. | Stejný ohyb, jiný materiál. Liána přetrvá. |
| 3 | „Kam až posvítím?“ | Z lodě někdo zamává, z jeskyně se vrátí odlesk. | První vlastní volba a pohodlná cesta domů. |
| 4 | „Můžu dostat světlo na obě místa?“ | Lumi ukáže dvojitý odlesk v kapce. | V dílně začne pokus s hranolem, starou volbu lze zatím přepínat. |
| 5 | „Pip by mohl odnést semínko, když to tu zvládnu.“ | Pip čeká u plováku nebo letí se semenem. | Poprvé se vyplatí promyslet pořadí dvou toků. |
| 6 | „Co kdybych místo vody vedl teplo?“ | Obyvatel lázní ukáže zamrzlý výtah. | Nová možnost, jak přenést známý princip do cizího prostředí. |

Návštěvy jsou příklad jedné rodiny. Hráč si může některé spojit, některé vynechat a jít třeba po hudbě. Každý záměr má vlastní uspokojivý konec. Bez časového dluhu a bez ztráty domova.

## Co zachovat z rozpracovaných verzí

| Podklad | Jak s ním návrh počítá |
|---|---|
| [Probuzení #73](https://github.com/michalmedvecky/mishmash/pull/73) | Výtvarná a dějová reference pro úvod. Samostatnou ukázku je potřeba propojit s polohou, kamerou a uložením. |
| [Cesta #62](https://github.com/michalmedvecky/mishmash/pull/62), [čočka #60](https://github.com/michalmedvecky/mishmash/pull/60), [návrat #61](https://github.com/michalmedvecky/mishmash/pull/61) | Prověřit použitelná gesta, odchod, pomoc a jednorázovou odměnu. Krátká záchrana Pipa má proběhnout jednou. Velkou dopravu navrhujeme přesunout k dalšímu majáku. |
| [Molo #71](https://github.com/michalmedvecky/mishmash/pull/71) | Vybavení voru až poté, co znám cíl cesty. Otisk je vodítko k mlze, plátno k větru. Původní lampu s článkem a plachtu se záplatou lze stále získat v přístavu. |
| [Příběh #63](https://github.com/michalmedvecky/mishmash/pull/63) | Zachovat záhadu stínu, obě nezávislé volby, Švadleny a pohon. Úvodní tři epizody rozšířit o pobřeží a první oběh světelného signálu před odhalením stínu. |
| [Současná adaptace](../LEARNING_MODEL.md) | Zachovat šest existujících oblastí. Nové dvojice jsou autorské hypotézy. Každá potřebuje vlastní ověření, než se projeví v doporučení. |

## Jak rozhodnout o další investici

Nejdřív ověřit, že dítě po mapě následuje kraba, po pauze pozná vlastní zásah a dokáže předvést, jak se dostalo nahoru. Potom ověřit, že druhý autor dokáže k hotové cestě přidat obyvatele bez přepisování úvodu a bez ztráty starého postupu. Až budou fungovat obě věci, má smysl rozšiřovat produkci na další regiony a denní příhody.

K rozhodnutí po pilotu zůstanou velikost Mima na úzkém telefonu, názvy nových postav, vhodnost pořadí signálu a draka, věrohodnost pozorování i reálná výrobní kapacita týmu. Nejde o závazek vydat čtyřicet her za měsíc.
